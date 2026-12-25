import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { extractText } from 'unpdf';
import {
  buildMistralCandidateModels,
  clampQuestionCount,
  dedupeGeneratedChallenges,
  detectImageMimeFromBytes,
  detectImageMimeFromFileName,
  extractCleanAiErrorMessage,
  isAdminEmail,
  isCorruptedBinaryText,
  isImageFileName,
  isMistralTierOrAccessError,
  resolvePodcastAudioPayload,
  type SupportedImageMime,
} from './src/utils/studyLogic.ts';
import { prepareArabicTextForSpeech } from './src/utils/arabicNarration.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_VERCEL = Boolean(process.env.VERCEL);
const SEED_DATA_DIR = path.join(__dirname, 'data');
const SEED_UPLOADS_DIR = path.join(SEED_DATA_DIR, 'uploads');
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'da2i-data') : SEED_DATA_DIR;
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const MATERIALS_STORE_PATH = path.join(DATA_DIR, 'cohort-materials.json');
const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

let cachedAiClient: GoogleGenAI | null = null;
let cachedTtsClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function getTtsAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedTtsClient) {
    // speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsClient;
}

function readStoredMaterials(): unknown[] {
  try {
    const candidatePath = fs.existsSync(MATERIALS_STORE_PATH)
      ? MATERIALS_STORE_PATH
      : IS_VERCEL
      ? path.join(SEED_DATA_DIR, 'cohort-materials.json')
      : MATERIALS_STORE_PATH;
    if (!fs.existsSync(candidatePath)) return [];
    const raw = fs.readFileSync(candidatePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredMaterials(items: unknown[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(MATERIALS_STORE_PATH, JSON.stringify(items, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Unable to persist cohort-materials.json locally:', err);
  }
}

function resolveExistingUploadPath(fileName: string): string | null {
  const runtimePath = path.join(UPLOADS_DIR, fileName);
  if (runtimePath.startsWith(`${UPLOADS_DIR}${path.sep}`) && fs.existsSync(runtimePath)) {
    return runtimePath;
  }
  if (IS_VERCEL) {
    const seedPath = path.join(SEED_UPLOADS_DIR, fileName);
    if (seedPath.startsWith(`${SEED_UPLOADS_DIR}${path.sep}`) && fs.existsSync(seedPath)) {
      return seedPath;
    }
  }
  return null;
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, runtime: IS_VERCEL ? 'vercel' : 'node' });
  });

  // Upload and store PDF files (supports raw application/pdf binary or JSON base64)
  app.post(
    '/api/upload-pdf',
    express.raw({ type: ['application/pdf', 'application/octet-stream'], limit: '25mb' }),
    async (req, res) => {
      try {
        let rawBuffer: Buffer | null = null;

        if (Buffer.isBuffer(req.body)) {
          rawBuffer = req.body;
        } else if (typeof req.body?.pdfBase64 === 'string' && req.body.pdfBase64.trim()) {
          const cleanedBase64 = req.body.pdfBase64
            .replace(/^data:[^;]*;base64,/i, '')
            .trim();
          rawBuffer = Buffer.from(cleanedBase64, 'base64');
        }

        if (!rawBuffer || rawBuffer.length === 0) {
          res.status(400).json({ error: 'PDF payload is required.' });
          return;
        }

        if (rawBuffer.length > MAX_PDF_BYTES) {
          res.status(400).json({ error: 'PDF exceeds the 15 MB size limit.' });
          return;
        }

        const headerOffset = rawBuffer.subarray(0, 1024).indexOf('%PDF-', 0, 'ascii');
        if (headerOffset === -1) {
          res.status(400).json({ error: 'Invalid PDF file signature.' });
          return;
        }

        const normalizedBuffer = headerOffset === 0 ? rawBuffer : rawBuffer.subarray(headerOffset);

        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }

        const storedFileName = `pdf_${Date.now()}_${crypto.randomUUID().slice(0, 8)}.pdf`;
        const targetPath = path.join(UPLOADS_DIR, storedFileName);
        fs.writeFileSync(targetPath, normalizedBuffer);

        res.status(201).json({
          pdfUrl: `/api/files/${storedFileName}`,
          fileSizeBytes: normalizedBuffer.length,
        });
      } catch (error) {
        console.error('PDF upload error:', error);
        res.status(500).json({
          error: error instanceof Error ? error.message : 'Failed to store PDF file.',
        });
      }
    }
  );

  // Upload and store image files (JPEG, PNG, WebP)
  app.post(
    '/api/upload-image',
    express.raw({
      type: ['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'],
      limit: '25mb',
    }),
    async (req, res) => {
      try {
        let rawBuffer: Buffer | null = null;

        if (Buffer.isBuffer(req.body)) {
          rawBuffer = req.body;
        } else if (typeof req.body?.imageBase64 === 'string' && req.body.imageBase64.trim()) {
          const cleanedBase64 = req.body.imageBase64
            .replace(/^data:[^;]*;base64,/i, '')
            .trim();
          rawBuffer = Buffer.from(cleanedBase64, 'base64');
        }

        if (!rawBuffer || rawBuffer.length === 0) {
          res.status(400).json({ error: 'Image payload is required.' });
          return;
        }

        if (rawBuffer.length > MAX_IMAGE_BYTES) {
          res.status(400).json({ error: 'Image exceeds the 12 MB size limit.' });
          return;
        }

        const detectedMime = detectImageMimeFromBytes(new Uint8Array(rawBuffer));
        if (!detectedMime) {
          res.status(400).json({ error: 'Unsupported or invalid image signature (JPEG/PNG/WebP only).' });
          return;
        }

        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }

        const ext = detectedMime === 'image/png' ? 'png' : detectedMime === 'image/webp' ? 'webp' : 'jpg';
        const storedFileName = `img_${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`;
        const targetPath = path.join(UPLOADS_DIR, storedFileName);
        fs.writeFileSync(targetPath, rawBuffer);

        res.status(201).json({
          fileUrl: `/api/files/${storedFileName}`,
          fileSizeBytes: rawBuffer.length,
          mimeType: detectedMime,
        });
      } catch (error) {
        console.error('Image upload error:', error);
        res.status(500).json({
          error: error instanceof Error ? error.message : 'Failed to store image file.',
        });
      }
    }
  );

  // Serve stored PDF and image files inline (or downloadable via browser)
  app.get('/api/files/:fileName', (req, res) => {
    const requested = req.params.fileName;
    if (!/^[a-zA-Z0-9._-]+\.(pdf|jpg|jpeg|png|webp)$/i.test(requested)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }

    const filePath = resolveExistingUploadPath(requested);
    if (!filePath) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    const lower = requested.toLowerCase();
    const contentType = lower.endsWith('.pdf')
      ? 'application/pdf'
      : detectImageMimeFromFileName(lower) ?? 'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${requested}"`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  // Serve synthesized podcast WAV audio files
  app.get('/api/files/audio/:fileName', (req, res) => {
    const requested = req.params.fileName;
    if (!/^[a-zA-Z0-9._-]+\.wav$/.test(requested)) {
      res.status(400).json({ error: 'Invalid audio file name.' });
      return;
    }

    const filePath = resolveExistingUploadPath(requested);
    if (!filePath) {
      res.status(404).json({ error: 'Audio file not found.' });
      return;
    }

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Disposition', `inline; filename="${requested}"`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  // Expose AI engine availability booleans without revealing any keys
  app.get('/api/ai/capabilities', (_req, res) => {
    res.json({
      mistralConfigured: Boolean(process.env.MISTRAL_API_KEY?.trim()),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Shared cohort file store (works seamlessly alongside Firebase Firestore sync)
  app.get('/api/cohort-materials', (_req, res) => {
    const items = readStoredMaterials() as Array<Record<string, unknown>>;
    const enriched = items.map((item) => {
      const isBinary = item?.fileType === 'pdf' || item?.fileType === 'image';
      if (isBinary && typeof item.pdfUrl === 'string') {
        const match = /^\/api\/files\/([a-zA-Z0-9._-]+\.(?:pdf|jpg|jpeg|png|webp))$/i.exec(item.pdfUrl);
        if (match) {
          const existsOnDisk = Boolean(resolveExistingUploadPath(match[1]));
          return { ...item, serverFileMissing: !existsOnDisk };
        }
      }
      return item;
    });
    res.json({ items: enriched });
  });

  const sanitizeMaterialRecord = (body: any, forcedId?: string) => {
    const id = forcedId ?? (typeof body?.id === 'string' ? body.id.trim().slice(0, 128) : '');
    const isPdf = body?.fileType === 'pdf';
    const isImage = body?.fileType === 'image';
    const isBinary = isPdf || isImage;
    const hasValidBinaryUrl =
      typeof body?.pdfUrl === 'string' &&
      /^(\/api\/files\/[a-zA-Z0-9._-]+\.(?:pdf|jpg|jpeg|png|webp)|firestore:\/\/[a-zA-Z0-9._\/-]+)$/i.test(
        body.pdfUrl
      );

    if (
      !body ||
      !id ||
      typeof body.moduleId !== 'string' ||
      typeof body.title !== 'string' ||
      !body.title.trim() ||
      (!isBinary && (typeof body.content !== 'string' || !body.content.trim())) ||
      (isBinary && !hasValidBinaryUrl)
    ) {
      return null;
    }

    const cleanContent =
      typeof body.content === 'string' && !isCorruptedBinaryText(body.content)
        ? body.content.slice(0, 80000)
        : '';

    return {
      id,
      moduleId: body.moduleId.slice(0, 64),
      title: body.title.trim().slice(0, 160),
      category: ['cours', 'td', 'devoir', 'examen'].includes(body.category) ? body.category : 'cours',
      cohortYear: typeof body.cohortYear === 'string' ? body.cohortYear.slice(0, 32) : '2025-2026',
      fileType: ['markdown', 'code', 'text', 'pdf', 'image'].includes(body.fileType)
        ? body.fileType
        : 'markdown',
      fileName: typeof body.fileName === 'string' ? body.fileName.slice(0, 140) : 'document.md',
      content: cleanContent,
      ...(hasValidBinaryUrl ? { pdfUrl: body.pdfUrl } : {}),
      ...(typeof body.fileSizeBytes === 'number' && body.fileSizeBytes > 0
        ? { fileSizeBytes: Math.round(body.fileSizeBytes) }
        : {}),
      ...(typeof body.pageCount === 'number' && body.pageCount > 0
        ? { pageCount: Math.round(body.pageCount) }
        : {}),
      ...(typeof body.pdfStoredInFirestore === 'boolean'
        ? { pdfStoredInFirestore: body.pdfStoredInFirestore }
        : {}),
      ...(typeof body.pdfChunkCount === 'number'
        ? { pdfChunkCount: Math.round(body.pdfChunkCount) }
        : {}),
      summaryFr:
        typeof body.summaryFr === 'string' && body.summaryFr.trim()
          ? body.summaryFr.trim().slice(0, 600)
          : body.title.trim().slice(0, 160),
      ownerId: typeof body.ownerId === 'string' ? body.ownerId.slice(0, 128) : 'cohort-student',
      ownerName: typeof body.ownerName === 'string' ? body.ownerName.slice(0, 100) : 'Étudiant Promo',
      ...(typeof body.ownerEmail === 'string' ? { ownerEmail: body.ownerEmail.slice(0, 160) } : {}),
      visibility: body.visibility === 'private' ? 'private' : 'cohort',
      status: ['approved', 'pending', 'rejected'].includes(body.status) ? body.status : 'approved',
      createdAtMs: typeof body.createdAtMs === 'number' ? body.createdAtMs : Date.now(),
    };
  };

  const deleteOrphanBinary = (pdfUrl: string | undefined, remainingItems: Array<{ pdfUrl?: string }>) => {
    if (!pdfUrl || typeof pdfUrl !== 'string') return;
    const stillReferenced = remainingItems.some((item) => item.pdfUrl === pdfUrl);
    const match = /^\/api\/files\/([a-zA-Z0-9._-]+\.(?:pdf|jpg|jpeg|png|webp))$/i.exec(pdfUrl);
    if (!stillReferenced && match) {
      const candidatePath = path.join(UPLOADS_DIR, match[1]);
      if (
        candidatePath.startsWith(`${UPLOADS_DIR}${path.sep}`) &&
        fs.existsSync(candidatePath)
      ) {
        try {
          fs.unlinkSync(candidatePath);
        } catch (err) {
          console.error('Failed to delete uploaded binary:', err);
        }
      }
    }
  };

  app.post('/api/cohort-materials', (req, res) => {
    const sanitized = sanitizeMaterialRecord(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid material payload.' });
      return;
    }

    const existing = readStoredMaterials() as Array<{ id?: string }>;
    const next = [sanitized, ...existing.filter((item) => item.id !== sanitized.id)].slice(0, 200);
    writeStoredMaterials(next);
    res.status(201).json({ item: sanitized });
  });

  app.put('/api/cohort-materials/:id', (req, res) => {
    const targetId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!targetId || targetId.length > 128) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }

    const existing = readStoredMaterials() as Array<{
      id?: string;
      pdfUrl?: string;
      createdAtMs?: number;
    }>;
    const prevItem = existing.find((item) => item.id === targetId);
    const sanitized = sanitizeMaterialRecord(req.body, targetId);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid material payload.' });
      return;
    }

    const updated = {
      ...sanitized,
      createdAtMs: typeof prevItem?.createdAtMs === 'number' ? prevItem.createdAtMs : sanitized.createdAtMs,
    };

    const hasExisting = Boolean(prevItem);
    const next = hasExisting
      ? existing.map((item) => (item.id === targetId ? updated : item))
      : [updated, ...existing].slice(0, 200);

    writeStoredMaterials(next);

    if (prevItem?.pdfUrl && prevItem.pdfUrl !== updated.pdfUrl) {
      deleteOrphanBinary(prevItem.pdfUrl, next);
    }

    res.json({ item: updated });
  });

  async function verifyAdminBearerToken(authHeader: string | undefined): Promise<boolean> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    const idToken = authHeader.slice(7).trim();
    if (!idToken) return false;
    try {
      const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
      const cfgRaw = fs.readFileSync(cfgPath, 'utf8');
      const cfg = JSON.parse(cfgRaw) as { apiKey?: string };
      const webApiKey = process.env.FIREBASE_WEB_API_KEY || cfg.apiKey;
      if (!webApiKey) return false;

      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(webApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!lookupRes.ok) return false;
      const data = (await lookupRes.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const user = data.users?.[0];
      if (!user) return false;
      return isAdminEmail(user.email, Boolean(user.emailVerified));
    } catch {
      return false;
    }
  }

  app.delete('/api/cohort-materials/:id', async (req, res) => {
    const isAdmin = await verifyAdminBearerToken(req.headers.authorization);
    if (!isAdmin) {
      res.status(403).json({ error: 'Only the administrator can delete files.' });
      return;
    }

    const targetId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!targetId || targetId.length > 128) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }

    const existing = readStoredMaterials() as Array<{ id?: string; pdfUrl?: string }>;
    const removedItem = existing.find((item) => item.id === targetId);
    const next = existing.filter((item) => item.id !== targetId);

    if (removedItem) {
      writeStoredMaterials(next);
    }

    deleteOrphanBinary(removedItem?.pdfUrl, next);

    res.json({ ok: true, deletedId: targetId, removed: Boolean(removedItem) });
  });

  interface AiMaterialPayload {
    id?: string;
    title?: string;
    category?: string;
    cohortYear?: string;
    fileType?: string;
    fileName?: string;
    content?: string;
    summaryFr?: string;
    pdfUrl?: string;
    pdfBase64?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }

  function resolvePdfBufferForMaterial(mat: AiMaterialPayload): Buffer | null {
    if (typeof mat.pdfUrl === 'string') {
      const match = /^\/api\/files\/([a-zA-Z0-9._-]+\.pdf)$/.exec(mat.pdfUrl.trim());
      if (match) {
        const candidatePath = resolveExistingUploadPath(match[1]);
        if (candidatePath) {
          return fs.readFileSync(candidatePath);
        }
      }
    }
    if (typeof mat.pdfBase64 === 'string' && mat.pdfBase64.trim()) {
      const cleaned = mat.pdfBase64.replace(/^data:[^;]*;base64,/i, '').trim();
      const decoded = Buffer.from(cleaned, 'base64');
      const headerIdx = decoded.subarray(0, 1024).indexOf('%PDF-', 0, 'ascii');
      if (headerIdx !== -1) {
        return headerIdx === 0 ? decoded : decoded.subarray(headerIdx);
      }
    }
    return null;
  }

  function resolveImageDataForMaterial(
    mat: AiMaterialPayload
  ): { buffer: Buffer; mimeType: SupportedImageMime } | null {
    if (typeof mat.pdfUrl === 'string') {
      const match = /^\/api\/files\/([a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp))$/i.exec(mat.pdfUrl.trim());
      if (match) {
        const candidatePath = resolveExistingUploadPath(match[1]);
        if (candidatePath) {
          const buf = fs.readFileSync(candidatePath);
          const mime =
            detectImageMimeFromBytes(new Uint8Array(buf)) ??
            detectImageMimeFromFileName(match[1]);
          if (buf.length > 0 && mime) {
            return { buffer: buf, mimeType: mime };
          }
        }
      }
    }
    if (typeof mat.imageBase64 === 'string' && mat.imageBase64.trim()) {
      const cleaned = mat.imageBase64.replace(/^data:[^;]*;base64,/i, '').trim();
      const decoded = Buffer.from(cleaned, 'base64');
      const detectedMime =
        detectImageMimeFromBytes(new Uint8Array(decoded)) ??
        (mat.imageMimeType === 'image/jpeg' ||
        mat.imageMimeType === 'image/png' ||
        mat.imageMimeType === 'image/webp'
          ? (mat.imageMimeType as SupportedImageMime)
          : null);
      if (decoded.length > 0 && detectedMime) {
        return { buffer: decoded, mimeType: detectedMime };
      }
    }
    return null;
  }

  function buildGeminiMaterialParts(materials: AiMaterialPayload[]): {
    parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
    sourceTitles: string[];
    usableCount: number;
  } {
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    const sourceTitles: string[] = [];
    let totalBinaryBytes = 0;
    let totalTextChars = 0;
    let usableCount = 0;

    let inlinePdfCount = 0;
    let inlineImageCount = 0;

    for (const mat of materials.slice(0, 20)) {
      if (!mat || typeof mat !== 'object') continue;
      const title = typeof mat.title === 'string' && mat.title.trim() ? mat.title.trim() : 'Document';
      const category = typeof mat.category === 'string' ? mat.category.toUpperCase() : 'DOC';
      const fileName = typeof mat.fileName === 'string' ? mat.fileName : 'document';
      const cohort = typeof mat.cohortYear === 'string' ? mat.cohortYear : '';
      sourceTitles.push(title);

      const safeContent =
        typeof mat.content === 'string' && !isCorruptedBinaryText(mat.content)
          ? mat.content.trim()
          : '';

      if (mat.fileType === 'pdf') {
        const pdfBuffer = resolvePdfBufferForMaterial(mat);
        parts.push({
          text: `\n=== SOURCE DOCUMENT: "${title}" [${category}${cohort ? ` · Promo ${cohort}` : ''} · file: ${fileName}] ===`,
        });

        if (
          pdfBuffer &&
          pdfBuffer.length > 0 &&
          inlinePdfCount < 3 &&
          totalBinaryBytes + pdfBuffer.length <= 3_500_000
        ) {
          inlinePdfCount += 1;
          totalBinaryBytes += pdfBuffer.length;
          usableCount += 1;
          parts.push({
            inlineData: {
              mimeType: 'application/pdf',
              data: pdfBuffer.toString('base64'),
            },
          });
        } else if (safeContent) {
          const remaining = Math.max(0, 30000 - totalTextChars);
          if (remaining > 0) {
            const slice = safeContent.slice(0, remaining);
            totalTextChars += slice.length;
            usableCount += 1;
            parts.push({ text: slice });
          }
        } else if (typeof mat.summaryFr === 'string' && mat.summaryFr.trim()) {
          parts.push({ text: `Summary: ${mat.summaryFr.trim()}` });
        }
        continue;
      }

      if (mat.fileType === 'image' || isImageFileName(fileName)) {
        const imageData = resolveImageDataForMaterial(mat);
        parts.push({
          text: `\n=== SOURCE IMAGE DOCUMENT: "${title}" [${category}${cohort ? ` · Promo ${cohort}` : ''} · file: ${fileName}] ===\nCarefully inspect every line of text, question, SQL query, code snippet, table, schema, or mathematical formula visible inside this image.`,
        });

        if (
          imageData &&
          imageData.buffer.length > 0 &&
          inlineImageCount < 6 &&
          totalBinaryBytes + imageData.buffer.length <= 3_500_000
        ) {
          inlineImageCount += 1;
          totalBinaryBytes += imageData.buffer.length;
          usableCount += 1;
          parts.push({
            inlineData: {
              mimeType: imageData.mimeType,
              data: imageData.buffer.toString('base64'),
            },
          });
        } else if (safeContent) {
          const remaining = Math.max(0, 30000 - totalTextChars);
          if (remaining > 0) {
            const slice = safeContent.slice(0, remaining);
            totalTextChars += slice.length;
            usableCount += 1;
            parts.push({ text: slice });
          }
        } else if (typeof mat.summaryFr === 'string' && mat.summaryFr.trim()) {
          parts.push({ text: `Summary: ${mat.summaryFr.trim()}` });
        }
        continue;
      }

      if (safeContent) {
        const remaining = Math.max(0, 30000 - totalTextChars);
        if (remaining > 0) {
          const slice = safeContent.slice(0, remaining);
          totalTextChars += slice.length;
          usableCount += 1;
          parts.push({
            text: `\n=== SOURCE DOCUMENT: "${title}" [${category}${cohort ? ` · Promo ${cohort}` : ''} · file: ${fileName}] ===\n${slice}`,
          });
        }
      }
    }

    return { parts, sourceTitles, usableCount };
  }

  function isQuotaError(error: unknown): boolean {
    const msg = error instanceof Error ? error.message : String(error ?? '');
    return /429|RESOURCE_EXHAUSTED|quota/i.test(msg);
  }

  function formatAiErrorResponse(error: unknown, fallbackMsg: string): { status: number; message: string } {
    const raw = error instanceof Error ? error.message : String(error ?? '');
    if (isQuotaError(error)) {
      return {
        status: 429,
        message: 'Limite de requêtes IA atteinte temporairement. Réessayez dans quelques instants.',
      };
    }
    const clean = extractCleanAiErrorMessage(raw);
    if (/API_KEY_INVALID|API key not valid|GEMINI_API_KEY is not configured/i.test(clean)) {
      return {
        status: 503,
        message: 'مفتاح Gemini API غير صالح أو غير مضاف في إعدادات الخادم (GEMINI_API_KEY).',
      };
    }
    if (clean) {
      return { status: 500, message: clean };
    }
    return { status: 500, message: fallbackMsg };
  }

  async function generateContentWithFallback(
    ai: GoogleGenAI,
    params: {
      contents: unknown;
      config: Record<string, unknown>;
    }
  ) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: params.contents as never,
        config: params.config as never,
      });
    } catch (primaryErr) {
      const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr ?? '');
      const isTransientOrQuota =
        isQuotaError(primaryErr) || /500|502|503|504|INTERNAL|UNAVAILABLE|fetch failed/i.test(msg);
      if (!isTransientOrQuota) {
        throw primaryErr;
      }
      await new Promise((r) => setTimeout(r, 500));
      const fallbackConfig = { ...params.config };
      delete fallbackConfig.thinkingConfig;
      return await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: params.contents as never,
        config: fallbackConfig as never,
      });
    }
  }

  // AI Route 1: NotebookLM-style Mind Map grounded strictly in uploaded Cours (or TD fallback)
  app.post('/api/ai/mindmap', async (req, res) => {
    try {
      const { moduleId, moduleTitleFr, materials, sourceKind, uiLang } = req.body ?? {};
      const materialList: AiMaterialPayload[] = Array.isArray(materials) ? materials : [];
      if (!moduleId || !moduleTitleFr || materialList.length === 0) {
        res.status(400).json({
          error: 'At least one uploaded Cours or TD file is required to extract a mind map.',
        });
        return;
      }

      const { parts, sourceTitles, usableCount } = buildGeminiMaterialParts(materialList);
      if (usableCount === 0) {
        res.status(400).json({
          error: 'Could not read content from the provided Cours/TD files.',
        });
        return;
      }

      const ai = getAiClient();
      const noteLanguage = uiLang === 'ar' ? 'Arabic (with French CS technical terms kept)' : 'French';
      const resolvedKind = sourceKind === 'td' ? 'td' : 'cours';

      const promptPart = {
        text: `Analyze ONLY the attached ${resolvedKind.toUpperCase()} document(s) for the university module "${moduleTitleFr}".
Build a structured NotebookLM-style hierarchical mind map strictly extracted from the concepts, definitions, formulas, and sections actually inside those attached document(s). Do NOT invent outside chapters or generic syllabus filler that is not present in the attached documents.

CRITICAL LANGUAGE RULES:
1. rootLabel MUST be in French (concise module/course title, e.g. "${moduleTitleFr}" or the main French course theme from the PDF).
2. EVERY branch.label MUST be strictly in French (short 2-5 words, e.g. "Modèle relationnel", "Algèbre de Boole", "Structures de données").
3. EVERY subtopic.label MUST be strictly in French (short 2-5 words).
4. rootNote, branch.note, and subtopic.note may be written in ${noteLanguage} to help the student revise.
5. Cite the exact document title in sourceRef.
6. Include 4 to 7 main branches, and 2 to 4 subtopics under each branch.`,
      };

      const response = await generateContentWithFallback(ai, {
        contents: { parts: [...parts, promptPart] },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rootLabel: { type: Type.STRING },
              rootNote: { type: Type.STRING },
              branches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    note: { type: Type.STRING },
                    sourceRef: { type: Type.STRING },
                    subtopics: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          label: { type: Type.STRING },
                          note: { type: Type.STRING },
                          example: { type: Type.STRING },
                        },
                        required: ['id', 'label', 'note'],
                      },
                    },
                  },
                  required: ['id', 'label', 'note', 'sourceRef', 'subtopics'],
                },
              },
            },
            required: ['rootLabel', 'rootNote', 'branches'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const sourceMaterialIds = materialList
        .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
        .filter((id) => id.length > 0);
      res.json({
        mindMap: {
          moduleId,
          ...parsed,
          generatedByAi: true,
          sourceKind: resolvedKind,
          sourceTitles,
          sourceMaterialIds,
        },
      });
    } catch (error) {
      console.error('AI MindMap error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to generate mind map.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 2: Flashcards grounded strictly in uploaded module materials
  app.post('/api/ai/flashcards', async (req, res) => {
    try {
      const { moduleTitleFr, materials, count, existingFronts } = req.body ?? {};
      const materialList: AiMaterialPayload[] = Array.isArray(materials) ? materials : [];
      if (!moduleTitleFr || materialList.length === 0) {
        res.status(400).json({
          error: 'At least one uploaded file is required to generate flashcards.',
        });
        return;
      }

      const requestedCount = clampQuestionCount(count, 1, 20, 6);
      const avoidFronts = Array.isArray(existingFronts)
        ? existingFronts
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .slice(0, 20)
        : [];

      const { parts, usableCount } = buildGeminiMaterialParts(materialList);
      if (usableCount === 0) {
        res.status(400).json({ error: 'Could not read content from the uploaded files.' });
        return;
      }

      const avoidBlock =
        avoidFronts.length > 0
          ? `\nDo NOT repeat or rephrase these already covered questions:\n- ${avoidFronts.join('\n- ')}`
          : '';

      const ai = getAiClient();
      const response = await generateContentWithFallback(ai, {
        contents: {
          parts: [
            ...parts,
            {
              text: `Generate EXACTLY ${requestedCount} diverse, high-value study flashcards for the French university module "${moduleTitleFr}".
Base EVERY question and answer strictly on facts, definitions, formulas, exercises, or code found inside the attached document(s). Do NOT invent outside material.
Coverage & Diversity Rules:
- Scan EVERY attached document from start to finish and extract distinct ideas across ALL sections and exercises.
- Spread the ${requestedCount} cards across DIFFERENT concepts, exercises, and documents—NEVER generate two cards that test the exact same idea with slightly reworded phrasing.${avoidBlock}
Relational Algebra Formatting Rule (CRITICAL if the document contains Algèbre relationnelle / π / σ / ⋈):
- Put the exact KaTeX LaTeX formula inside "formulaLatex" wrapped in \\boxed{...} using standard LaTeX commands: \\pi_{...}, \\sigma_{...}, \\bowtie_{...}, \\lor, \\land, \\neq, \\cup, \\cap, \\setminus, \\times, \\div, \\rho_{...} (for example: \\boxed{\\pi_{NomF}(\\sigma_{(VilleU='Londres'\\lor VilleU='Paris')\\land Couleur='Rouge'}((F\\bowtie_{F.NF=PUF.NF}PUF)\\bowtie_{PUF.NU=U.NU}U\\bowtie_{PUF.NP=P.NP}P))}).
Field Rules:
- frontFr: concise conceptual, query, or code question in French.
- backAr: clear, accurate explanation in Arabic (keeping French CS terms).
- backFr: clear, accurate explanation in French.
- codeSnippet: optional short relevant SQL/code line from the document (empty string if not applicable).
- formulaLatex: optional KaTeX math formula wrapped in \\boxed{...} (empty string if not a math/algebra card).
- sourceRef: exact source document title and section/exercise if known.`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    frontFr: { type: Type.STRING },
                    backAr: { type: Type.STRING },
                    backFr: { type: Type.STRING },
                    codeSnippet: { type: Type.STRING },
                    formulaLatex: { type: Type.STRING },
                    sourceRef: { type: Type.STRING },
                  },
                  required: ['id', 'frontFr', 'backAr', 'backFr', 'sourceRef'],
                },
              },
            },
            required: ['cards'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"cards":[]}').trim());
      const cards = Array.isArray(parsed.cards) ? parsed.cards.slice(0, requestedCount) : [];
      res.json({ cards });
    } catch (error) {
      console.error('AI Flashcards error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to generate flashcards.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 3: "اختبرني / Testez-moi" Code Challenges deduced strictly from uploaded TD files
  app.post('/api/ai/challenges', async (req, res) => {
    try {
      const {
        moduleId,
        moduleTitleFr,
        programmingLang,
        materials,
        mode,
        count,
        existingPrompts,
      } = req.body ?? {};
      const materialList: AiMaterialPayload[] = Array.isArray(materials) ? materials : [];
      if (!moduleId || !moduleTitleFr || materialList.length === 0) {
        res.status(400).json({
          error: 'At least one uploaded TD file is required for TestMe challenges.',
        });
        return;
      }

      const requestedCount = clampQuestionCount(count, 1, 12, 1);
      const avoidPrompts = Array.isArray(existingPrompts)
        ? existingPrompts
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .slice(0, 18)
        : [];

      const { parts, usableCount } = buildGeminiMaterialParts(materialList);
      if (usableCount === 0) {
        res.status(400).json({ error: 'Could not read content from the uploaded TD files.' });
        return;
      }

      const targetMode: 'fill_blanks' | 'bug_fix' | 'mcq' =
        mode === 'bug_fix' ? 'bug_fix' : mode === 'mcq' ? 'mcq' : 'fill_blanks';
      const isSqlModule = String(moduleId) === 'sql';
      const ai = getAiClient();

      const avoidBlock =
        avoidPrompts.length > 0
          ? `\n- ALREADY COVERED IDEAS (DO NOT repeat, reuse, or slightly rephrase any of these):\n  * ${avoidPrompts.join('\n  * ')}`
          : '';

      const raRules = isSqlModule
        ? `\nRELATIONAL ALGEBRA SPECIAL RULE (if the attached TD covers Algèbre relationnelle / π / σ / ⋈ / projection / sélection / jointure / division):
- Set isRelationalAlgebra: true and languageLabel: "Algèbre relationnelle".
- Format ALL relational algebra expressions in valid KaTeX LaTeX wrapped in \\boxed{...}, using \\pi_{...}, \\sigma_{...}, \\bowtie_{...}, \\lor, \\land, \\neq, \\cup, \\cap, \\setminus, \\times, \\div, \\rho_{...} (example: \\boxed{\\pi_{NomF}(\\sigma_{(VilleU='Londres'\\lor VilleU='Paris')\\land Couleur='Rouge'}((F\\bowtie_{F.NF=PUF.NF}PUF)\\bowtie_{PUF.NU=U.NU}U\\bowtie_{PUF.NP=P.NP}P))}).
- Keep exact parentheses around OR (\\lor) when combined with AND (\\land).`
        : '';

      const diversityRules = `CRITICAL SEARCH & DIVERSITY MANDATE:
1. First, read and inventory EVERY SINGLE EXERCISE, problem, question, and distinct technical idea across ALL pages of ALL attached TD document(s) (do NOT stop at Exercise 1).
2. Generate EXACTLY ${requestedCount} distinct challenges covering ALL major ideas/exercises across the selected TD(s) as evenly as possible.
3. STRICT ANTI-REPETITION RULE: NEVER take one single idea/exercise and just rephrase the prompt or swap trivial literals to make multiple questions. Every single item in the array MUST target a genuinely DIFFERENT exercise, sub-problem, query pattern, algorithm, or concept from the TD(s).
4. Set "topicTag" on each item to identify the exact exercise and concept it covers (e.g. "Exercice 1 : Récursivité", "Exercice 2 : Jointures SQL", "Exercice 3 : Division relationnelle") so each item clearly handles a different idea from the TD.${raRules}${avoidBlock}`;

      const promptInstructions =
        targetMode === 'mcq'
          ? `Create ${requestedCount} distinct Multiple-Choice (QCM) challenges strictly grounded in ALL exercises of the attached TD document(s):
${diversityRules}
MIX BOTH QUESTION DIRECTIONS evenly across the ${requestedCount} items:
- Format "mcq_formula" (Question -> choose exact solution/formula):
  * promptFr & promptAr ask a question from the TD (e.g. "Donner les noms des fournisseurs...").
  * mcqOptions has 4 plausible options ("a","b","c","d"), each with its formula in "latex" (wrapped in \\boxed{...} for relational algebra!) or code/text in "textFr".
  * 1 exact correct option + 3 realistic wrong distractors (e.g., missing parentheses around \\lor, wrong join key, wrong projected column, missing condition).
- Format "mcq_meaning" (Formula/Solution shown -> choose which question it answers):
  * latexFormula holds the exact boxed KaTeX expression (or codeTemplate holds the snippet).
  * promptFr & promptAr ask: "À quelle question correspond l'expression suivante ?" / "أي سؤال تمثّله العبارة التالية؟"
  * mcqOptions has 4 distinct natural-language question descriptions ("a","b","c","d") with textFr & textAr (and empty latex).
  * 1 exact match + 3 realistic wrong interpretations.
Also set:
- correctOptionId: the exact id ("a", "b", "c", or "d") of the correct option.
- correctTokens: [correctOptionId] and wordBank: ["a","b","c","d"] (for compatibility).
- codeTemplate: same formula/code string as latexFormula (or empty string for mcq_formula).
- explanationFr & explanationAr: clear explanation referencing the exact TD exercise.`
          : targetMode === 'bug_fix'
          ? `Create ${requestedCount} distinct "fix the bug" slot-completion challenges that STRICTLY mirror the exact exercises, solution methods, variable/function names, and syntax present across the attached TD document(s). Do NOT invent unrelated techniques not taught in these TDs:
${diversityRules}
Per-challenge rules:
- format: "code_slots".
- sourceTdTitle: exact title of the TD file containing this exercise.
- topicTag: short exercise + concept label (e.g. "Ex. 2 — Jointure / INNER JOIN").
- languageLabel: "${programmingLang}" (or "Algèbre relationnelle" if the exercise is relational algebra).
- buggyCode: a short broken snippet (1-8 lines) containing a realistic mistake in that exact TD exercise's method.
- codeTemplate: the same snippet where the buggy part(s) are replaced by 1 to 3 placeholders formatted literally as ___1___, ___2___ (and optionally ___3___).
- latexFormula: if relational algebra, the KaTeX formula with the exact same ___1___, ___2___ placeholders so the student sees the boxed math formula live! Otherwise empty string.
- correctTokens: exact array of tokens that fix the bug when placed in ___1___, ___2___, ...
- wordBank: shuffled array containing all correctTokens PLUS 2 plausible distractor tokens.
- promptFr: concise question in natural academic French matching the TD terminology (1-2 sentences, shown by default).
- promptAr: clear, faithful Arabic translation and explanation of promptFr (keeping technical keywords in English/French).
- explanationFr (clear French explanation referencing the TD exercise/method) and explanationAr (clear Arabic translation/explanation for the student).`
          : `Create ${requestedCount} distinct "complete the exercise/program" slot-completion challenges that STRICTLY mirror the exact exercises, solution methods, formulas, variable/function names, and syntax present across the attached TD document(s). Do NOT invent unrelated approaches:
${diversityRules}
Per-challenge rules:
- format: "code_slots".
- sourceTdTitle: exact title of the TD file containing this exercise.
- topicTag: short exercise + concept label (e.g. "Ex. 3 — Sélection et Projection").
- languageLabel: "${programmingLang}" (or "Algèbre relationnelle" if the exercise is relational algebra).
- codeTemplate: a short snippet (1-8 lines) taken directly from or faithfully adapting that TD exercise, containing 1 to 3 placeholders formatted literally as ___1___, ___2___ (and optionally ___3___).
- latexFormula: if relational algebra, the exact KaTeX formula containing the same ___1___, ___2___ placeholders so the student completes the boxed mathematical formula! Otherwise empty string.
- correctTokens: exact array of tokens matching the placeholders in order.
- wordBank: shuffled array containing all correctTokens PLUS 2 plausible distractor tokens.
- promptFr: concise question in natural academic French matching the TD terminology (1-2 sentences, shown by default).
- promptAr: clear, faithful Arabic translation and explanation of promptFr (keeping technical keywords in English/French).
- explanationFr (clear French explanation referencing the TD exercise/method) and explanationAr (clear Arabic translation/explanation for the student).`;

      const response = await generateContentWithFallback(ai, {
        contents: {
          parts: [
            ...parts,
            {
              text: `You are a computer science TA for the DA2I specialization ("${moduleTitleFr}", language: ${programmingLang}).
${promptInstructions}`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              challenges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sourceTdTitle: { type: Type.STRING },
                    topicTag: { type: Type.STRING },
                    format: { type: Type.STRING },
                    isRelationalAlgebra: { type: Type.BOOLEAN },
                    latexFormula: { type: Type.STRING },
                    languageLabel: { type: Type.STRING },
                    promptAr: { type: Type.STRING },
                    promptFr: { type: Type.STRING },
                    buggyCode: { type: Type.STRING },
                    codeTemplate: { type: Type.STRING },
                    correctTokens: { type: Type.ARRAY, items: { type: Type.STRING } },
                    wordBank: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctOptionId: { type: Type.STRING },
                    mcqOptions: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          textFr: { type: Type.STRING },
                          textAr: { type: Type.STRING },
                          latex: { type: Type.STRING },
                        },
                        required: ['id', 'textFr'],
                      },
                    },
                    explanationAr: { type: Type.STRING },
                    explanationFr: { type: Type.STRING },
                  },
                  required: [
                    'sourceTdTitle',
                    'topicTag',
                    'languageLabel',
                    'promptAr',
                    'promptFr',
                    'codeTemplate',
                    'correctTokens',
                    'wordBank',
                    'explanationAr',
                    'explanationFr',
                  ],
                },
              },
            },
            required: ['challenges'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"challenges":[]}').trim()) as {
        challenges?: Array<Record<string, any>>;
      };
      const rawList = Array.isArray(parsed.challenges) ? parsed.challenges : [];
      const deduped = dedupeGeneratedChallenges(
        rawList.map((item) => {
          const rawOptions = Array.isArray(item.mcqOptions)
            ? item.mcqOptions
                .filter((opt: any) => opt && typeof opt.id === 'string' && typeof opt.textFr === 'string')
                .map((opt: any) => ({
                  id: String(opt.id),
                  textFr: String(opt.textFr),
                  textAr: typeof opt.textAr === 'string' ? opt.textAr : undefined,
                  latex: typeof opt.latex === 'string' && opt.latex.trim() ? opt.latex : undefined,
                }))
            : undefined;
          const inferredFormat: 'code_slots' | 'mcq_formula' | 'mcq_meaning' =
            targetMode === 'mcq'
              ? item.format === 'mcq_meaning'
                ? 'mcq_meaning'
                : 'mcq_formula'
              : 'code_slots';

          return {
            sourceTdTitle: typeof item.sourceTdTitle === 'string' ? item.sourceTdTitle : 'TD',
            topicTag: typeof item.topicTag === 'string' ? item.topicTag : undefined,
            format: inferredFormat,
            isRelationalAlgebra: Boolean(item.isRelationalAlgebra),
            latexFormula:
              typeof item.latexFormula === 'string' && item.latexFormula.trim()
                ? item.latexFormula
                : undefined,
            mcqOptions: rawOptions && rawOptions.length >= 2 ? rawOptions : undefined,
            correctOptionId:
              typeof item.correctOptionId === 'string' && item.correctOptionId.trim()
                ? item.correctOptionId.trim()
                : rawOptions?.[0]?.id,
            languageLabel:
              typeof item.languageLabel === 'string' && item.languageLabel.trim()
                ? item.languageLabel
                : String(programmingLang || 'code'),
            promptAr: typeof item.promptAr === 'string' ? item.promptAr : '',
            promptFr: typeof item.promptFr === 'string' ? item.promptFr : '',
            buggyCode:
              targetMode === 'bug_fix' && typeof item.buggyCode === 'string'
                ? item.buggyCode
                : undefined,
            codeTemplate: typeof item.codeTemplate === 'string' ? item.codeTemplate : '',
            correctTokens: Array.isArray(item.correctTokens)
              ? item.correctTokens.map((t) => String(t))
              : [],
            wordBank: Array.isArray(item.wordBank) ? item.wordBank.map((t) => String(t)) : [],
            explanationAr: typeof item.explanationAr === 'string' ? item.explanationAr : '',
            explanationFr: typeof item.explanationFr === 'string' ? item.explanationFr : '',
          };
        }),
        avoidPrompts
      );

      const baseTs = Date.now();
      const validChallenges = deduped
        .filter((c) =>
          targetMode === 'mcq'
            ? Boolean(c.mcqOptions && c.mcqOptions.length >= 2 && c.correctOptionId)
            : c.correctTokens.length > 0 && c.wordBank.length > 0
        )
        .slice(0, requestedCount)
        .map((item, idx) => ({
          id: `ai-${targetMode}-${baseTs}-${idx}`,
          kind: targetMode,
          moduleId: String(moduleId),
          ...item,
        }));

      if (validChallenges.length === 0) {
        res.status(502).json({ error: 'Could not extract valid distinct TD challenges.' });
        return;
      }

      res.json({
        challenges: validChallenges,
        challenge: validChallenges[0],
      });
    } catch (error) {
      console.error('AI Challenge error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to generate TD challenge.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 4: Post-reading idea extraction & structuring
  app.post('/api/ai/extract-notes', async (req, res) => {
    try {
      const { moduleId, moduleTitleFr, material, userIdeas } = req.body ?? {};
      if (!moduleId || !moduleTitleFr || !material) {
        res.status(400).json({ error: 'moduleId, moduleTitleFr, and material are required.' });
        return;
      }

      const { parts, usableCount } = buildGeminiMaterialParts([material]);
      const cleanedIdeas = typeof userIdeas === 'string' ? userIdeas.trim() : '';
      if (usableCount === 0 && !cleanedIdeas) {
        res.status(400).json({ error: 'Provide either readable file content or your study ideas.' });
        return;
      }

      const ai = getAiClient();
      const response = await generateContentWithFallback(ai, {
        contents: {
          parts: [
            ...parts,
            {
              text: `The student just finished reading "${material.title || 'this document'}" in module "${moduleTitleFr}".
Student's raw ideas / questions:
${cleanedIdeas || '(The student did not type custom notes — extract the top key takeaways directly from the attached document.)'}

Structure and clarify these ideas strictly grounded in the document:
- title: short clear title in French (with optional concise Arabic context).
- structuredSummaryFr: crisp 2-3 sentence synthesis in French.
- structuredSummaryAr: crisp 2-3 sentence synthesis in Arabic (keeping French CS terms).
- keyPoints: 3 to 5 bullet takeaways mixing clear Arabic explanation and exact French terms.
- codeOrFormula: optional short code snippet or formula from the document (empty string if none).`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              structuredSummaryFr: { type: Type.STRING },
              structuredSummaryAr: { type: Type.STRING },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              codeOrFormula: { type: Type.STRING },
            },
            required: ['title', 'structuredSummaryFr', 'structuredSummaryAr', 'keyPoints'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ note: parsed });
    } catch (error) {
      console.error('AI Extract Notes error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to extract study notes.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 5: Suggest realistic revision schedule tasks from uploaded module files
  app.post('/api/ai/study-plan', async (req, res) => {
    try {
      const { materialsSummary, existingTasks, todayIso, uiLang } = req.body ?? {};
      const list = Array.isArray(materialsSummary) ? materialsSummary : [];
      if (list.length === 0) {
        res.status(400).json({ error: 'Upload at least one file before generating an AI study plan.' });
        return;
      }

      const ai = getAiClient();
      const langLabel = uiLang === 'ar' ? 'Arabic with French module/document titles' : 'French';
      const response = await generateContentWithFallback(ai, {
        contents: `Today is ${todayIso || new Date().toISOString().slice(0, 10)}.
Create 4 to 6 concrete timed revision sessions (a realistic daily time schedule) based ONLY on the student's uploaded materials below:
${JSON.stringify(list).slice(0, 12000)}

Existing tasks (avoid duplicates and overlapping slots):
${JSON.stringify(Array.isArray(existingTasks) ? existingTasks.slice(0, 15) : [])}

Rules:
- Each task must reference an exact moduleId from the materials list above.
- Write title in ${langLabel}.
- dueDate format YYYY-MM-DD (spread across today and the next 3-5 days).
- dueTime format HH:MM (24h, e.g. "09:00", "11:00", "15:00", "18:30", non-overlapping on the same day).
- durationMinutes: integer 45, 60, or 90.
- priority must be one of: high, medium, normal.
- kind must be one of: cours, td, devoir, examen, revision.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    moduleId: { type: Type.STRING },
                    title: { type: Type.STRING },
                    dueDate: { type: Type.STRING },
                    dueTime: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    priority: { type: Type.STRING },
                    kind: { type: Type.STRING },
                  },
                  required: ['moduleId', 'title', 'dueDate', 'dueTime', 'durationMinutes', 'priority', 'kind'],
                },
              },
            },
            required: ['tasks'],
          },
        },
      });

      const parsed = extractJsonObject((response.text ?? '{"tasks":[]}').trim());
      res.json({ tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [] });
    } catch (error) {
      console.error('AI Study Plan error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to generate study plan.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  async function buildMistralMaterialText(materials: AiMaterialPayload[]): Promise<{
    corpusText: string;
    sourceTitles: string[];
    usableCount: number;
  }> {
    const sections: string[] = [];
    const sourceTitles: string[] = [];
    let totalChars = 0;
    let usableCount = 0;
    const maxTotalChars = 28000;

    for (const mat of materials.slice(0, 6)) {
      if (!mat || typeof mat !== 'object') continue;
      const title = typeof mat.title === 'string' && mat.title.trim() ? mat.title.trim() : 'Document';
      const category = typeof mat.category === 'string' ? mat.category.toUpperCase() : 'DOC';
      const fileName = typeof mat.fileName === 'string' ? mat.fileName : 'document';
      sourceTitles.push(title);

      let extractedBody = '';
      const safeContent =
        typeof mat.content === 'string' && !isCorruptedBinaryText(mat.content)
          ? mat.content.trim()
          : '';

      if (mat.fileType === 'pdf') {
        const pdfBuffer = resolvePdfBufferForMaterial(mat);
        if (pdfBuffer && pdfBuffer.length > 0) {
          try {
            const pdfResult = await extractText(new Uint8Array(pdfBuffer), { mergePages: true });
            extractedBody = typeof pdfResult?.text === 'string' ? pdfResult.text.trim() : '';
          } catch (pdfErr) {
            console.warn(`PDF text extraction fallback for ${fileName}:`, pdfErr);
          }
        }
        if (!extractedBody && safeContent) {
          extractedBody = safeContent;
        }
        if (!extractedBody && typeof mat.summaryFr === 'string' && mat.summaryFr.trim()) {
          extractedBody = `Résumé : ${mat.summaryFr.trim()}`;
        }
      } else if (mat.fileType === 'image' || isImageFileName(fileName)) {
        if (safeContent) {
          extractedBody = safeContent;
        }
      } else if (safeContent) {
        extractedBody = safeContent;
      }

      if (extractedBody) {
        const remaining = Math.max(0, maxTotalChars - totalChars);
        if (remaining > 0) {
          const slice = extractedBody.slice(0, remaining);
          totalChars += slice.length;
          usableCount += 1;
          sections.push(
            `=== SOURCE DOCUMENT: "${title}" [${category} · file: ${fileName}] ===\n${slice}`
          );
        }
      }
    }

    return {
      corpusText: sections.join('\n\n'),
      sourceTitles,
      usableCount,
    };
  }

  function extractJsonObject(rawText: string): any {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const jsonSlice =
      firstBrace !== -1 && lastBrace > firstBrace
        ? cleaned.slice(firstBrace, lastBrace + 1)
        : cleaned;
    return JSON.parse(jsonSlice);
  }

  class MistralApiError extends Error {
    status: number;
    isTierOrQuota: boolean;

    constructor(message: string, status: number, isTierOrQuota: boolean) {
      super(message);
      this.name = 'MistralApiError';
      this.status = status;
      this.isTierOrQuota = isTierOrQuota;
    }
  }

  async function discoverMistralModels(apiKey: string): Promise<string[]> {
    try {
      const response = await fetch('https://api.mistral.ai/v1/models', {
        method: 'GET',
        headers: {
          authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(2500),
      });
      if (!response.ok) return [];
      const payload = (await response.json().catch(() => ({}))) as {
        data?: Array<{ id?: unknown }>;
      };
      if (!Array.isArray(payload?.data)) return [];
      return payload.data
        .map((entry) => (typeof entry?.id === 'string' ? entry.id.trim() : ''))
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  async function callMistralPodcastGenerator(
    apiKey: string,
    corpusText: string,
    instructionText: string,
    isArchPresentation = false
  ): Promise<{ parsed: any; modelUsed: string }> {
    const discoveredIds = await discoverMistralModels(apiKey);
    const candidateModels = buildMistralCandidateModels(discoveredIds).slice(0, 2);
    let lastError = 'Mistral API error';
    let lastStatus = 500;
    let lastIsTierOrQuota = false;

    for (const model of candidateModels) {
      let response: Response;
      try {
        response = await fetch('https://api.mistral.ai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.3,
            ...(isArchPresentation ? { max_tokens: 6500 } : {}),
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'user',
                content: `${corpusText}\n\n${instructionText}`,
              },
            ],
          }),
          signal: AbortSignal.timeout(isArchPresentation ? (IS_VERCEL ? 18000 : 28000) : 9000),
        });
      } catch (fetchErr) {
        lastError = fetchErr instanceof Error ? fetchErr.message : 'Mistral network timeout';
        lastStatus = 504;
        lastIsTierOrQuota = false;
        continue;
      }

      const payload = (await response.json().catch(() => ({}))) as any;
      if (response.ok) {
        const rawContent = payload?.choices?.[0]?.message?.content;
        const textOutput =
          typeof rawContent === 'string'
            ? rawContent
            : Array.isArray(rawContent)
            ? rawContent.map((part: any) => part?.text ?? '').join('')
            : '{}';
        return {
          parsed: extractJsonObject(textOutput),
          modelUsed: payload?.model || model,
        };
      }

      const errMsg =
        payload?.message || payload?.error?.message || `Mistral HTTP ${response.status}`;
      const tierOrAccess = isMistralTierOrAccessError(response.status, errMsg);
      lastError = errMsg;
      lastStatus = response.status;
      lastIsTierOrQuota = tierOrAccess;

      if (response.status === 401) {
        throw new MistralApiError(errMsg, response.status, true);
      }
      if (tierOrAccess) {
        continue;
      }
      throw new MistralApiError(errMsg, response.status, false);
    }

    throw new MistralApiError(lastError, lastStatus, lastIsTierOrQuota);
  }

  async function generatePodcastWithGemini(
    materialList: AiMaterialPayload[],
    podcastPrompt: string,
    isArchPresentation = false
  ): Promise<{ parsed: any; sourceTitles: string[]; modelUsed: string }> {
    const built = buildGeminiMaterialParts(materialList);
    const ai = getAiClient();

    const turnProperties: Record<string, any> = {
      id: { type: Type.STRING },
      speaker: { type: Type.STRING },
      chapterTitleFr: { type: Type.STRING },
      chapterTitleAr: { type: Type.STRING },
      textFr: { type: Type.STRING },
      textAr: { type: Type.STRING },
      slideBulletFr: { type: Type.STRING },
      slideBulletAr: { type: Type.STRING },
      codeOrFormula: { type: Type.STRING },
    };

    const turnRequired = [
      'id',
      'speaker',
      'chapterTitleFr',
      'chapterTitleAr',
      'textFr',
      'textAr',
      'slideBulletFr',
      'slideBulletAr',
    ];

    if (isArchPresentation) {
      turnProperties.visualType = { type: Type.STRING };
      turnProperties.functionsAr = { type: Type.ARRAY, items: { type: Type.STRING } };
      turnProperties.functionsFr = { type: Type.ARRAY, items: { type: Type.STRING } };
      turnProperties.rulesAr = { type: Type.ARRAY, items: { type: Type.STRING } };
      turnProperties.rulesFr = { type: Type.ARRAY, items: { type: Type.STRING } };
      turnProperties.exampleAr = { type: Type.STRING };
      turnProperties.exampleFr = { type: Type.STRING };
      turnProperties.sourceFileRef = { type: Type.STRING };
      turnProperties.termsFromDoc = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            fr: { type: Type.STRING },
            ar: { type: Type.STRING },
            anchor: { type: Type.STRING },
          },
          required: ['fr', 'ar'],
        },
      };
      turnProperties.estimatedSeconds = { type: Type.NUMBER };
      turnRequired.push(
        'visualType',
        'functionsAr',
        'functionsFr',
        'rulesAr',
        'rulesFr',
        'termsFromDoc',
        'estimatedSeconds'
      );
    }

    const podcastConfig = {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          titleFr: { type: Type.STRING },
          titleAr: { type: Type.STRING },
          overviewFr: { type: Type.STRING },
          overviewAr: { type: Type.STRING },
          turns: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: turnProperties,
              required: turnRequired,
            },
          },
          keyTakeawaysFr: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyTakeawaysAr: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'titleFr',
          'titleAr',
          'overviewFr',
          'overviewAr',
          'turns',
          'keyTakeawaysFr',
          'keyTakeawaysAr',
        ],
      },
    };

    const runWithParts = async (parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>) => {
      const response = await generateContentWithFallback(ai, {
        contents: {
          parts: [...parts, { text: podcastPrompt }],
        },
        config: podcastConfig,
      });
      return extractJsonObject((response.text ?? '{}').trim());
    };

    if (built.usableCount > 0) {
      try {
        const parsed = await runWithParts(built.parts);
        return {
          parsed,
          sourceTitles: built.sourceTitles,
          modelUsed: 'gemini-3.5-flash-lite',
        };
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr ?? '');
        const shouldRetryTextOnly =
          /INVALID_ARGUMENT|400|document|pdf|page|SyntaxError|JSON|Unexpected/i.test(msg);
        if (!shouldRetryTextOnly) {
          throw primaryErr;
        }
        console.warn('Gemini inline PDF podcast failed; retrying text-only extraction:', msg);
      }
    }

    const textBuilt = await buildMistralMaterialText(materialList);
    if (textBuilt.usableCount === 0 || !textBuilt.corpusText.trim()) {
      throw new Error('READABLE_MATERIAL_EMPTY');
    }

    const parsed = await runWithParts([{ text: textBuilt.corpusText }]);
    return {
      parsed,
      sourceTitles: textBuilt.sourceTitles,
      modelUsed: 'gemini-3.5-flash-lite',
    };
  }

  // AI Route 6: Deep-Dive Academic Podcast & Visual Storyboard (Mistral AI primary + Gemini fallback)
  app.post('/api/ai/podcast', async (req, res) => {
    try {
      const { moduleId, moduleTitleFr, materials, engine, focusPrompt, language } = req.body ?? {};
      const materialList: AiMaterialPayload[] = Array.isArray(materials) ? materials : [];
      if (!moduleId || !moduleTitleFr || materialList.length === 0) {
        res.status(400).json({
          error: 'At least one uploaded file in this module is required to generate a podcast.',
        });
        return;
      }

      const requestedEngine = engine === 'gemini' ? 'gemini' : 'mistral';
      const chosenLang: 'ar' | 'fr' = language === 'ar' ? 'ar' : 'fr';
      const cleanedFocus = typeof focusPrompt === 'string' ? focusPrompt.trim().slice(0, 400) : '';
      const isArchPresentation = moduleId === 'arch';

      const validArchVisualTypes = new Set([
        'ram',
        'cpu',
        'buses',
        'hierarchy',
        'ieee754',
        'binary',
        'logic_gates',
        'karnaugh',
        'rom',
        'overview',
      ]);

      const podcastPrompt = isArchPresentation
        ? `You are a distinguished Computer Architecture & Digital Logic professor directing a 3D UNIVERSITY-LEVEL EDUCATIONAL ANIMATION & VIRTUAL LAB ("مختبر افتراضي ثلاثي الأبعاد") for the DA2I module "${moduleTitleFr}".
Base EVERY definition, hardware interaction, rule, formula, French term, and worked example STRICTLY on the attached uploaded course/TD documents. Do NOT invent unrelated chapters or substitute outside textbook wording.
${cleanedFocus ? `Student's requested focus topic: "${cleanedFocus}".` : 'Follow the exact structure, concepts, and progression presented in the attached uploaded documents.'}

STRICT UPLOADED-FILE TERMINOLOGY RULE (CRITICAL — ZERO HALLUCINATION):
- Copy EVERY French academic term, acronym, register name, law name, and definition VERBATIM as it appears in the attached uploaded PDF/slides (exact spelling, accents, capitalization, and wording used by the professor in the uploaded files).
- NEVER invent, paraphrase, translate back from Arabic, or inject generic textbook terms that do NOT actually appear in the attached documents.
- For EVERY scene, populate "termsFromDoc" with 3 to 5 EXACT French terms copied verbatim from the attached file(s) discussed on that scene, paired with:
  * "fr": the exact verbatim French term/acronym from the uploaded document
  * "ar": its concise, accurate Arabic meaning
  * "anchor": the closest 3D component anchor strictly from: "case" | "motherboard" | "cpu" | "uc" | "ual" | "registers" | "ram" | "rom" | "ssd" | "chipset" | "bus_data" | "bus_addr" | "bus_ctrl"
- Populate "sourceFileRef" with the exact filename/title of the uploaded document that this scene is drawn from.
- Weave those exact verbatim French terms naturally into textAr, functionsAr, rulesAr, and exampleAr (keeping the French term verbatim right beside its Arabic explanation).

MANDATORY 3D LAB DEPTH, SYNCHRONIZATION & DURATION REQUIREMENTS:
- Produce 8 to 10 exhaustive sequential 3D scenes/slides (ALL with "speaker": "Prof" — calm authoritative university professor lecturing).
- Total natural spoken duration at normal 1.0x speed MUST be AT LEAST 3 to 4.5 minutes (about 25–35 seconds per scene).
- EVERY SINGLE SCENE'S voice-over (${chosenLang === 'ar' ? 'textAr' : 'textFr'}) MUST contain 4 to 6 rich, crystal-clear, step-by-step teaching sentences (approximately 450 to 650 characters per scene!) that:
  1) Visually guide the student to what is shown on the 3D model right now.
  2) Explain the EXACT function and internal mechanism step by step (never just naming parts!).
  3) Mention the EXACT verbatim French terms from the uploaded document alongside their Arabic explanation.
  4) State the exact mathematical/logical rules or formulas from the document (matching rulesAr/rulesFr and codeOrFormula).
  5) Give a concrete worked numerical/hardware example or common exam trap from the document.
- For each scene, choose the BEST matching "visualType" strictly from:
  "ram" | "cpu" | "buses" | "hierarchy" | "ieee754" | "binary" | "logic_gates" | "karnaugh" | "rom" | "overview"

PRIMARY SPOKEN LANGUAGE SELECTED BY STUDENT: ${chosenLang === 'ar' ? 'ARABIC (العربية)' : 'FRENCH (Français)'}.
- ${
            chosenLang === 'ar'
              ? 'Write textAr, titleAr, overviewAr, chapterTitleAr, slideBulletAr, functionsAr, rulesAr, exampleAr, and keyTakeawaysAr as the primary exhaustive Modern Standard Arabic lecture while quoting the exact verbatim French terms from the uploaded documents. Also provide faithful, rich French equivalents in the *Fr fields.'
              : 'Write textFr, titleFr, overviewFr, chapterTitleFr, slideBulletFr, functionsFr, rulesFr, exampleFr, and keyTakeawaysFr as the primary exhaustive academic French lecture using the exact verbatim terms from the uploaded documents. Also provide faithful, rich Arabic equivalents in the *Ar fields.'
          }

Return STRICT JSON ONLY (no markdown fences) with this exact shape:
{
  "titleFr": "Formal presentation title using terminology from the uploaded files",
  "titleAr": "عنوان العرض التقديمي بالعربية مع المصطلح الفرنسي من الملف",
  "overviewFr": "2-3 sentence French presentation overview grounded strictly in the uploaded files",
  "overviewAr": "ملخص واضح للعرض التقديمي بالعربية مبني حرفياً على الملفات المرفوعة",
  "turns": [
    {
      "id": "s1",
      "speaker": "Prof",
      "visualType": "ram",
      "sourceFileRef": "Exact uploaded document title",
      "termsFromDoc": [
        { "fr": "exact verbatim French term from the uploaded file", "ar": "المعنى بالعربية", "anchor": "ram" }
      ],
      "chapterTitleFr": "Slide heading in French using exact document wording",
      "chapterTitleAr": "عنوان الشريحة بالعربية",
      "slideBulletFr": "Core takeaway sentence shown on slide header (FR)",
      "slideBulletAr": "الفكرة المحورية الظاهرة أعلى الشريحة (AR)",
      "functionsFr": ["3 to 4 crisp bullet points explaining exact roles/functions in French"],
      "functionsAr": ["3 إلى 4 نقاط واضحة تشرح الوظائف الأساسية بالعربية مع المصطلحات الفرنسية من الملف"],
      "rulesFr": ["2 to 3 exact rules, properties, or laws in French from the uploaded file"],
      "rulesAr": ["2 إلى 3 قواعد أو قوانين أساسية بالعربية مطابقة للملف المرفوع"],
      "codeOrFormula": "Clean Unicode/ASCII formula or bit-layout rule directly from the file (NEVER raw LaTeX backslashes)",
      "exampleFr": "1 concrete worked example or exam trap in French from the file",
      "exampleAr": "مثال تطبيقي محلول خطوة بخطوة أو فخ امتحاني شائع من الملف المرفوع",
      "textFr": "Exhaustive 4-6 sentence professor lecture script (450-650 chars) using exact document terms.",
      "textAr": "شرح أستاذ جامعي مفصل ومطوّل من 4 إلى 6 جمل مترابطة (450 إلى 650 حرفاً) يذكر المصطلحات الفرنسية الحرفية من الملف المرفوع ويشرح الوظائف والقواعد والمثال التطبيقي.",
      "estimatedSeconds": 30
    }
  ],
  "keyTakeawaysFr": ["4 to 6 crisp French exam rules/takeaways from the uploaded files"],
  "keyTakeawaysAr": ["4 إلى 6 خلاصات وقواعد أساسية للامتحان بالعربية"]
}`
        : `You are producing an in-depth university study podcast & visual explainer storyboard for the DA2I module "${moduleTitleFr}".
Base EVERY explanation, example, formula, and concept STRICTLY on the attached course/TD documents. Do NOT invent outside chapters.
${cleanedFocus ? `Student's requested focus topic: "${cleanedFocus}".` : 'Cover the deepest, most important concepts and exam traps across the attached documents.'}

Produce a 2-speaker educational dialogue between:
- "Prof": seasoned DA2I lecturer who explains deep mechanisms clearly, gives concrete intuition, and connects theory to code/TD exercises.
- "Etudiant": curious DA2I student who asks sharp clarifying questions and summarizes edge cases.

PRIMARY SPOKEN LANGUAGE SELECTED BY STUDENT: ${chosenLang === 'ar' ? 'ARABIC (العربية)' : 'FRENCH (Français)'}.
LANGUAGE REQUIREMENTS (CRITICAL):
- ${
            chosenLang === 'ar'
              ? 'The student specifically chose ARABIC for this podcast: write textAr, titleAr, overviewAr, chapterTitleAr, slideBulletAr, and keyTakeawaysAr as the primary, deeply engaging, natural spoken Modern Standard Arabic university podcast dialogue (2-3 rich sentences per turn, easy for Arabic speech synthesis to read smoothly, keeping essential CS technical keywords/code names accurate). Also provide complete accurate French versions in textFr, titleFr, overviewFr, chapterTitleFr, slideBulletFr, and keyTakeawaysFr.'
              : 'The student specifically chose FRENCH for this podcast: write textFr, titleFr, overviewFr, chapterTitleFr, slideBulletFr, and keyTakeawaysFr as the primary, rich academic spoken French dialogue (2-3 clear sentences per turn). Also provide complete clear Arabic versions in textAr, titleAr, overviewAr, chapterTitleAr, slideBulletAr, and keyTakeawaysAr keeping essential CS technical terms in French/English.'
          }

Return STRICT JSON ONLY (no markdown fences) with this exact shape:
{
  "titleFr": "Concise French episode title",
  "titleAr": "عنوان الحلقة بالعربية مع المصطلحات التقنية",
  "overviewFr": "2-sentence French episode overview",
  "overviewAr": "ملخص واضح للحلقة بالعربية (جملتان)",
  "turns": [
    {
      "id": "t1",
      "speaker": "Prof" | "Etudiant",
      "chapterTitleFr": "Short chapter heading in French",
      "chapterTitleAr": "عنوان الفصل بالعربية",
      "textFr": "Natural spoken French dialogue turn (2-3 clear sentences)",
      "textAr": "شرح وترجمة واضحة ومعمّقة للحوار باللغة العربية مع الحفاظ على المصطلحات العلمية بالفرنسية",
      "slideBulletFr": "1 crisp takeaway bullet shown on the video slide in French",
      "slideBulletAr": "نقطة ملخصة بالعربية تظهر على الشريحة",
      "codeOrFormula": "Optional short code line, SQL query, or clean Unicode/ASCII formula (use Σ, ×, ÷, ^, ≤ — NEVER raw LaTeX backslashes like \\sum)"
    }
  ],
  "keyTakeawaysFr": ["3 to 5 concise French exam takeaways"],
  "keyTakeawaysAr": ["3 to 5 concise Arabic exam takeaways"]
}

Generate 8 to 10 alternating turns ("Prof", "Etudiant", "Prof", ...).`;

      let parsed: any;
      let modelUsed = '';
      let sourceTitles: string[] = [];
      let engineUsed: 'mistral' | 'gemini' = requestedEngine;

      const hasVisualImages = materialList.some((m) => resolveImageDataForMaterial(m) !== null);

      if (requestedEngine === 'mistral' && !(hasVisualImages && process.env.GEMINI_API_KEY?.trim())) {
        const mistralKey = process.env.MISTRAL_API_KEY?.trim();
        const geminiKey = process.env.GEMINI_API_KEY?.trim();
        if (!mistralKey) {
          res.status(503).json({
            errorCode: 'MISSING_MISTRAL_KEY',
            error:
              'مفتاح Mistral AI (MISTRAL_API_KEY) غير مضاف بعد. أنشئ مفتاحاً مجانياً من console.mistral.ai ثم أضفه في Settings > Secrets.',
          });
          return;
        }

        const built = await buildMistralMaterialText(materialList);
        sourceTitles = built.sourceTitles;
        if (built.usableCount === 0 || !built.corpusText.trim()) {
          res.status(400).json({ error: 'Could not read content from the uploaded module files.' });
          return;
        }

        try {
          const mistralResult = await callMistralPodcastGenerator(
            mistralKey,
            built.corpusText,
            podcastPrompt,
            isArchPresentation
          );
          parsed = mistralResult.parsed;
          modelUsed = mistralResult.modelUsed;
        } catch (mistralErr) {
          const errMessage = mistralErr instanceof Error ? mistralErr.message : String(mistralErr ?? '');
          const isTierRestricted =
            (mistralErr instanceof MistralApiError && mistralErr.isTierOrQuota) ||
            isMistralTierOrAccessError(500, errMessage);

          if (geminiKey) {
            console.warn(
              'Mistral podcast generation unavailable on current subscription tier; falling back to Gemini:',
              errMessage
            );
            const geminiResult = await generatePodcastWithGemini(
              materialList,
              podcastPrompt,
              isArchPresentation
            );
            parsed = geminiResult.parsed;
            sourceTitles = geminiResult.sourceTitles;
            modelUsed = geminiResult.modelUsed;
            engineUsed = 'gemini';
          } else if (isTierRestricted) {
            res.status(503).json({
              errorCode: 'MISTRAL_TIER_ERROR',
              error:
                'النموذج المطلوب غير متاح في باقة Mistral الحالية، يرجى استخدام محرك Gemini المدمج.',
            });
            return;
          } else {
            throw mistralErr;
          }
        }
      } else {
        const geminiResult = await generatePodcastWithGemini(
          materialList,
          podcastPrompt,
          isArchPresentation
        );
        parsed = geminiResult.parsed;
        sourceTitles = geminiResult.sourceTitles;
        modelUsed = geminiResult.modelUsed;
        engineUsed = 'gemini';
      }

      const toCleanStringArray = (val: unknown): string[] =>
        Array.isArray(val)
          ? val
              .map((item) => String(item ?? '').trim())
              .filter((s) => s.length > 0)
              .slice(0, 6)
          : [];

      const validArchAnchors = new Set([
        'case',
        'motherboard',
        'cpu',
        'uc',
        'ual',
        'registers',
        'ram',
        'rom',
        'ssd',
        'chipset',
        'bus_data',
        'bus_addr',
        'bus_ctrl',
      ]);

      const rawTurns = Array.isArray(parsed?.turns) ? parsed.turns : [];
      const sanitizedTurns = rawTurns.map((turn: any, idx: number) => {
        const rawVisual = typeof turn?.visualType === 'string' ? turn.visualType.trim().toLowerCase() : '';
        const visualType = validArchVisualTypes.has(rawVisual) ? rawVisual : undefined;
        const functionsAr = toCleanStringArray(turn?.functionsAr);
        const functionsFr = toCleanStringArray(turn?.functionsFr);
        const rulesAr = toCleanStringArray(turn?.rulesAr);
        const rulesFr = toCleanStringArray(turn?.rulesFr);
        const exampleAr = typeof turn?.exampleAr === 'string' ? turn.exampleAr.trim() : '';
        const exampleFr = typeof turn?.exampleFr === 'string' ? turn.exampleFr.trim() : '';
        const sourceFileRef =
          typeof turn?.sourceFileRef === 'string' ? turn.sourceFileRef.trim().slice(0, 140) : '';
        const termsFromDoc = Array.isArray(turn?.termsFromDoc)
          ? turn.termsFromDoc
              .map((entry: any) => {
                const fr = typeof entry?.fr === 'string' ? entry.fr.trim().slice(0, 120) : '';
                const ar = typeof entry?.ar === 'string' ? entry.ar.trim().slice(0, 120) : '';
                const rawAnchor =
                  typeof entry?.anchor === 'string' ? entry.anchor.trim().toLowerCase() : '';
                if (!fr || !ar) return null;
                return {
                  fr,
                  ar,
                  ...(validArchAnchors.has(rawAnchor) ? { anchor: rawAnchor } : {}),
                };
              })
              .filter(Boolean)
              .slice(0, 6)
          : [];
        const rawSec = Number(turn?.estimatedSeconds);
        const textForEst = chosenLang === 'ar' ? String(turn?.textAr || '') : String(turn?.textFr || '');
        const fallbackSec = Math.max(18, Math.round(textForEst.length / 15));
        const estimatedSeconds =
          Number.isFinite(rawSec) && rawSec >= 12 && rawSec <= 90 ? Math.round(rawSec) : fallbackSec;

        return {
          id:
            typeof turn?.id === 'string' && turn.id.trim()
              ? turn.id.trim()
              : isArchPresentation
              ? `s${idx + 1}`
              : `t${idx + 1}`,
          speaker: isArchPresentation
            ? 'Prof'
            : turn?.speaker === 'Etudiant'
            ? 'Etudiant'
            : 'Prof',
          chapterTitleFr: String(turn?.chapterTitleFr || `Chapitre ${idx + 1}`),
          chapterTitleAr: String(turn?.chapterTitleAr || `المحور ${idx + 1}`),
          textFr: String(turn?.textFr || ''),
          textAr: String(turn?.textAr || ''),
          slideBulletFr: String(turn?.slideBulletFr || ''),
          slideBulletAr: String(turn?.slideBulletAr || ''),
          ...(typeof turn?.codeOrFormula === 'string' && turn.codeOrFormula.trim()
            ? { codeOrFormula: turn.codeOrFormula.trim() }
            : {}),
          ...(visualType ? { visualType } : {}),
          ...(functionsAr.length > 0 ? { functionsAr } : {}),
          ...(functionsFr.length > 0 ? { functionsFr } : {}),
          ...(rulesAr.length > 0 ? { rulesAr } : {}),
          ...(rulesFr.length > 0 ? { rulesFr } : {}),
          ...(exampleAr ? { exampleAr } : {}),
          ...(exampleFr ? { exampleFr } : {}),
          ...(termsFromDoc.length > 0 ? { termsFromDoc } : {}),
          ...(sourceFileRef ? { sourceFileRef } : {}),
          ...(isArchPresentation ? { estimatedSeconds } : {}),
        };
      });

      const sourceMaterialIds = materialList
        .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
        .filter((id) => id.length > 0);

      res.json({
        episode: {
          id: `pod_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
          moduleId,
          engine: engineUsed,
          modelUsed,
          language: chosenLang,
          titleFr: String(parsed?.titleFr || `Deep Dive : ${moduleTitleFr}`),
          titleAr: String(parsed?.titleAr || `شرح معمق: ${moduleTitleFr}`),
          overviewFr: String(parsed?.overviewFr || ''),
          overviewAr: String(parsed?.overviewAr || ''),
          sourceTitles,
          sourceMaterialIds,
          turns: sanitizedTurns,
          keyTakeawaysFr: Array.isArray(parsed?.keyTakeawaysFr) ? parsed.keyTakeawaysFr : [],
          keyTakeawaysAr: Array.isArray(parsed?.keyTakeawaysAr) ? parsed.keyTakeawaysAr : [],
          createdAtMs: Date.now(),
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'READABLE_MATERIAL_EMPTY') {
        res.status(400).json({ error: 'Could not read content from the uploaded module files.' });
        return;
      }
      console.error('AI Podcast error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to generate podcast episode.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Shared TTS quota cooldown helpers (prevents repeated 429 ApiError spam on exhausted daily quotas)
  let flashTtsCooldownUntil = 0;
  let pythonNarrationCooldownUntil = 0;
  const parseRetryDelaySeconds = (err: unknown): number => {
    const raw = err instanceof Error ? err.message : String(err ?? '');
    const match = raw.match(/"retryDelay"\s*:\s*"(\d+)s"/);
    if (match) {
      const sec = Number(match[1]);
      if (Number.isFinite(sec) && sec > 0) return Math.min(sec, 24 * 60 * 60);
    }
    return 15 * 60;
  };
  const isQuotaExhaustedError = (err: unknown): boolean => {
    const raw = err instanceof Error ? err.message : String(err ?? '');
    return raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.toLowerCase().includes('quota');
  };

  // AI Route 7: Multi-speaker Podcast Audio Synthesis (Lite default for single speaker, Flash TTS for multi-speaker with quota cooldown)
  app.post('/api/ai/podcast-audio', async (req, res) => {
    try {
      const { turns, spokenLang, singleSlide } = req.body ?? {};
      const isSingleSlide = Boolean(singleSlide);
      const maxTurns = isSingleSlide ? 1 : IS_VERCEL ? 5 : 6;
      const maxLineChars = isSingleSlide ? 1200 : IS_VERCEL ? 175 : 210;
      const turnList = Array.isArray(turns) ? turns.slice(0, maxTurns) : [];
      if (turnList.length === 0) {
        res.status(400).json({ error: 'Podcast turns are required for audio synthesis.' });
        return;
      }

      const useArabicAudio = spokenLang === 'ar';
      const trimAtWordBoundary = (raw: string, maxChars = maxLineChars): string => {
        const normalized = raw.replace(/\s+/g, ' ').trim();
        if (normalized.length <= maxChars) return normalized;
        const sliced = normalized.slice(0, maxChars);
        const lastSpace = sliced.lastIndexOf(' ');
        return lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace).trim() : sliced;
      };

      const ttsAi = getTtsAiClient();
      let base64Audio = '';
      let usedAudioModel = isSingleSlide ? 'gemini-3.8-flash-lite-tts' : 'gemini-3.8-flash-tts';

      if (isSingleSlide) {
        const slide = turnList[0];
        const rawLine =
          (useArabicAudio ? slide?.textAr : slide?.textFr) || slide?.textFr || slide?.textAr || '';
        const slideScript = trimAtWordBoundary(String(rawLine), maxLineChars);
        if (!slideScript) {
          res.status(400).json({ error: 'No spoken lecture script found for this slide.' });
          return;
        }
        const stylePrompt = useArabicAudio
          ? 'Clear, authoritative, warm Arabic-speaking computer architecture university professor lecturing at a natural, steady pace in Modern Standard Arabic'
          : 'Clear, authoritative, warm French-speaking computer architecture university professor lecturing at a natural, steady pace';

        // Default to gemini-3.8-flash-lite-tts for single-speaker lecture audio
        // (avoids exhausting gemini-3.8-flash-tts's low free-tier daily quota).
        const liteRes = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: slideScript,
                  speechMetadata: { style: stylePrompt },
                } as never,
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' },
              },
            },
          } as never,
        });
        base64Audio = liteRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
      } else {
        const ttsParts = turnList
          .map((turn: any) => {
            const speaker = turn?.speaker === 'Etudiant' ? 'Etudiant' : 'Prof';
            const line =
              (useArabicAudio ? turn?.textAr : turn?.textFr) || turn?.textFr || turn?.textAr || '';
            const cleanedLine = trimAtWordBoundary(String(line), maxLineChars);
            if (!cleanedLine) return null;
            return {
              text: `${speaker}: ${cleanedLine}`,
              speechMetadata: {
                speaker,
                style: useArabicAudio
                  ? speaker === 'Prof'
                    ? 'Clear, warm, articulate Arabic-speaking university lecturer in Modern Standard Arabic'
                    : 'Engaged, curious Arabic-speaking university student in Modern Standard Arabic'
                  : speaker === 'Prof'
                  ? 'Clear, warm, articulate French-speaking university professor'
                  : 'Engaged, curious French-speaking computer science student',
              },
            };
          })
          .filter((part): part is NonNullable<typeof part> => Boolean(part));

        if (ttsParts.length === 0) {
          res.status(400).json({ error: 'No spoken dialogue lines found.' });
          return;
        }

        const runLiteMultiFallback = async () => {
          usedAudioModel = 'gemini-3.8-flash-lite-tts';
          const singleNarratorScript = ttsParts
            .map((p) => p.text.replace(/^(Prof|Etudiant):\s*/i, ''))
            .join(' ')
            .slice(0, 950);
          const liteResponse = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: singleNarratorScript,
                    speechMetadata: {
                      style: useArabicAudio
                        ? 'Clear, engaging Arabic-speaking university lecturer in Modern Standard Arabic'
                        : 'Clear, engaging French-speaking university lecturer',
                    },
                  } as never,
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Charon' },
                },
              },
            } as never,
          });
          return liteResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
        };

        if (Date.now() < flashTtsCooldownUntil) {
          base64Audio = await runLiteMultiFallback();
        } else {
          try {
            const ttsResponse = await ttsAi.models.generateContent({
              model: 'gemini-3.8-flash-tts',
              contents: [
                {
                  role: 'user',
                  parts: ttsParts as never,
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                      {
                        speaker: 'Prof',
                        voiceConfig: {
                          prebuiltVoiceConfig: { voiceName: 'Charon' },
                        },
                      },
                      {
                        speaker: 'Etudiant',
                        voiceConfig: {
                          prebuiltVoiceConfig: { voiceName: 'Kore' },
                        },
                      },
                    ],
                  },
                },
              } as never,
            });
            base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
          } catch (multiSpeakerErr) {
            if (isQuotaExhaustedError(multiSpeakerErr)) {
              const delaySec = parseRetryDelaySeconds(multiSpeakerErr);
              flashTtsCooldownUntil = Date.now() + delaySec * 1000;
              console.warn(
                `Multi-speaker flash TTS quota reached; using gemini-3.8-flash-lite-tts for next ${delaySec}s.`
              );
            } else {
              console.warn('Multi-speaker TTS fallback to lite:', multiSpeakerErr);
            }
            base64Audio = await runLiteMultiFallback();
          }
        }
      }

      if (!base64Audio) {
        res.status(502).json({ error: 'TTS model returned empty audio output.' });
        return;
      }

      const audioFileName = `podcast_${Date.now()}_${crypto.randomUUID().slice(0, 8)}.wav`;
      const delivery = resolvePodcastAudioPayload(base64Audio, {
        isServerless: IS_VERCEL,
        audioFileName,
      });

      if (delivery.inlineDataUrl) {
        res.json({
          audioUrl: delivery.inlineDataUrl,
          audioModel: usedAudioModel,
          spokenLang: useArabicAudio ? 'ar' : 'fr',
        });
        return;
      }

      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const targetPath = path.join(UPLOADS_DIR, audioFileName);
      fs.writeFileSync(targetPath, Buffer.from(base64Audio, 'base64'));

      res.json({
        audioUrl: `/api/files/audio/${audioFileName}`,
        audioModel: usedAudioModel,
        spokenLang: useArabicAudio ? 'ar' : 'fr',
      });
    } catch (error) {
      if (isQuotaExhaustedError(error)) {
        const retryAfterSec = parseRetryDelaySeconds(error);
        console.warn(`TTS quota exhausted (retry after ~${retryAfterSec}s); client should fall back cleanly.`);
        res.status(429).json({
          quotaExceeded: true,
          retryAfterSec,
          error: 'TTS daily quota reached. Using browser speech synthesis fallback.',
        });
        return;
      }
      console.error('AI Podcast Audio error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to synthesize podcast audio.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 7b: Cached Arabic/French Narration for Animated Python Course

  app.post('/api/ai/python-narration', async (req, res) => {
    try {
      const { text, lang } = req.body ?? {};
      const rawText = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 750) : '';
      const useArabic = lang !== 'fr';
      const isAlreadyPureArabic =
        useArabic && !/[A-Za-z\[\]{}()<>\"'→←∪∩×=+|&]/.test(rawText);
      const cleanText = useArabic
        ? isAlreadyPureArabic
          ? rawText
          : prepareArabicTextForSpeech(rawText)
        : rawText;
      if (!cleanText) {
        res.status(400).json({ error: 'Narration text is required.' });
        return;
      }

      const hash = crypto
        .createHash('sha256')
        .update(`v2:${useArabic ? 'ar' : 'fr'}:${cleanText}`)
        .digest('hex')
        .slice(0, 20);
      const audioFileName = `py_narr_v2_${hash}.wav`;

      if (!IS_VERCEL) {
        const cachedPath = path.join(UPLOADS_DIR, audioFileName);
        if (fs.existsSync(cachedPath)) {
          res.json({
            audioUrl: `/api/files/audio/${audioFileName}`,
            cached: true,
          });
          return;
        }
      }

      const now = Date.now();
      if (now < pythonNarrationCooldownUntil) {
        const retryAfterSeconds = Math.max(60, Math.ceil((pythonNarrationCooldownUntil - now) / 1000));
        res.json({
          audioUrl: null,
          fallback: 'speech_synthesis',
          reason: 'quota_cooldown',
          retryAfterSeconds,
        });
        return;
      }

      const ttsAi = getTtsAiClient();
      const ttsModels = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
      let base64Audio = '';
      let lastError: unknown = null;
      let sawQuotaLimit = false;
      let retryDelaySeconds = 15 * 60;

      for (const modelName of ttsModels) {
        try {
          const ttsResponse = await ttsAi.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: {
                      style: useArabic
                        ? 'Warm, smooth, calm Modern Standard Arabic (Fusha) teacher speaking clearly with gentle natural pauses and zero harshness'
                        : 'Clear, calm, articulate French-speaking computer science instructor explaining Python step by step',
                    },
                  } as never,
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Charon' },
                },
              },
            } as never,
          });

          base64Audio =
            ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
          if (base64Audio) break;
        } catch (modelErr) {
          lastError = modelErr;
          if (isQuotaExhaustedError(modelErr)) {
            sawQuotaLimit = true;
            retryDelaySeconds = Math.max(retryDelaySeconds, parseRetryDelaySeconds(modelErr));
            continue;
          }
          break;
        }
      }

      if (!base64Audio) {
        if (sawQuotaLimit) {
          pythonNarrationCooldownUntil = Date.now() + retryDelaySeconds * 1000;
          res.json({
            audioUrl: null,
            fallback: 'speech_synthesis',
            reason: 'quota_exhausted',
            retryAfterSeconds: retryDelaySeconds,
          });
          return;
        }
        const formatted = formatAiErrorResponse(lastError, 'TTS model returned empty audio output.');
        res.status(formatted.status).json({ error: formatted.message });
        return;
      }

      const delivery = resolvePodcastAudioPayload(base64Audio, {
        isServerless: IS_VERCEL,
        audioFileName,
      });
      if (delivery.inlineDataUrl) {
        res.json({
          audioUrl: delivery.inlineDataUrl,
          cached: false,
        });
        return;
      }

      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      fs.writeFileSync(path.join(UPLOADS_DIR, audioFileName), Buffer.from(base64Audio, 'base64'));
      res.json({
        audioUrl: `/api/files/audio/${audioFileName}`,
        cached: false,
      });
    } catch (error) {
      if (isQuotaExhaustedError(error)) {
        const retryAfterSeconds = parseRetryDelaySeconds(error);
        pythonNarrationCooldownUntil = Date.now() + retryAfterSeconds * 1000;
        res.json({
          audioUrl: null,
          fallback: 'speech_synthesis',
          reason: 'quota_exhausted',
          retryAfterSeconds,
        });
        return;
      }
      const formatted = formatAiErrorResponse(error, 'Failed to synthesize Arabic narration.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 7b: Convert uploaded Python TD 2 PDF or pasted exercises into multi-method animated video lessons
  app.post('/api/ai/python-td-video', async (req, res) => {
    try {
      const { materials, pastedText } = req.body ?? {};
      const materialList: AiMaterialPayload[] = Array.isArray(materials) ? materials : [];
      const cleanPaste = typeof pastedText === 'string' ? pastedText.trim() : '';

      if (materialList.length === 0 && cleanPaste.length < 10) {
        res.status(400).json({ error: 'Provide a TD file or pasted exercise text.' });
        return;
      }

      const contentParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (materialList.length > 0) {
        const built = buildGeminiMaterialParts(materialList);
        if (built.usableCount === 0 && cleanPaste.length < 10) {
          res.status(400).json({ error: 'Could not read content from the selected TD file.' });
          return;
        }
        contentParts.push(...built.parts);
      }
      if (cleanPaste) {
        contentParts.push({ text: `Pasted Python TD exercises:\n${cleanPaste.slice(0, 12000)}` });
      }

      const ai = getAiClient();
      const response = await generateContentWithFallback(ai, {
        contents: {
          parts: [
            ...contentParts,
            {
              text: `You are a Python professor for DA2I university students.
Read EVERY exercise in the attached TD document/text (up to 6 exercises).
For EACH exercise, produce 2 to 3 genuinely DIFFERENT solution methods (e.g. Method 1: simple classic loop, Method 2: Pythonic/built-in shortcut, Method 3: optimized/alternative algorithm).
For EACH method, create an interactive animated video sequence in CLEAR MODERN STANDARD ARABIC (plus concise French titles/labels) following this exact order of step phases:
1. "problem" (المطلب: explain what is asked)
2. "analysis" (التحليل: inputs, goal, edge cases)
3. "strategy" (الطريقة: why this method works and its Big-O complexity)
4. "code" (1-2 steps revealing lines smoothly with visibleLines/activeLine)
5. "trace" (1-2 steps showing live variable values in vars[])
6. "output" (show the real Python output string in "output")
7. "summary" (الخلاصة: pros, cons, when to use it in exams)

Rules:
- Keep Python code clean, concise (<= 14 lines), and 100% syntactically valid.
- Every sfx MUST be one of: "step", "condTrue", "condFalse", "output", "stop", "whoosh", "summary", "complete".
- Every var tone MUST be one of: "default", "sky", "amber", "emerald", "rose".
- durationMs between 2200 and 4500.
- activeLine is 1-indexed inside codeLines.`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              exercises: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    chipLabel: { type: Type.STRING },
                    titleAr: { type: Type.STRING },
                    titleFr: { type: Type.STRING },
                    statementAr: { type: Type.STRING },
                    statementFr: { type: Type.STRING },
                    exampleInput: { type: Type.STRING },
                    exampleOutput: { type: Type.STRING },
                    inputsAr: { type: Type.STRING },
                    goalAr: { type: Type.STRING },
                    edgeCasesAr: { type: Type.STRING },
                    methods: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          methodNum: { type: Type.INTEGER },
                          titleAr: { type: Type.STRING },
                          titleFr: { type: Type.STRING },
                          levelTagAr: { type: Type.STRING },
                          levelTagFr: { type: Type.STRING },
                          complexity: { type: Type.STRING },
                          prosAr: { type: Type.STRING },
                          consAr: { type: Type.STRING },
                          whenToUseAr: { type: Type.STRING },
                          codeLines: { type: Type.ARRAY, items: { type: Type.STRING } },
                          steps: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                phase: { type: Type.STRING },
                                badgeAr: { type: Type.STRING },
                                badgeFr: { type: Type.STRING },
                                headlineAr: { type: Type.STRING },
                                headlineFr: { type: Type.STRING },
                                noteAr: { type: Type.STRING },
                                noteFr: { type: Type.STRING },
                                visibleLines: { type: Type.INTEGER },
                                activeLine: { type: Type.INTEGER },
                                highlightToken: { type: Type.STRING },
                                vars: {
                                  type: Type.ARRAY,
                                  items: {
                                    type: Type.OBJECT,
                                    properties: {
                                      name: { type: Type.STRING },
                                      value: { type: Type.STRING },
                                      tone: { type: Type.STRING },
                                    },
                                    required: ['name', 'value'],
                                  },
                                },
                                output: { type: Type.STRING },
                                durationMs: { type: Type.INTEGER },
                                sfx: { type: Type.STRING },
                              },
                              required: ['phase', 'headlineAr', 'noteAr', 'visibleLines', 'durationMs', 'sfx'],
                            },
                          },
                        },
                        required: ['methodNum', 'titleAr', 'codeLines', 'steps'],
                      },
                    },
                  },
                  required: ['number', 'titleAr', 'statementAr', 'methods'],
                },
              },
            },
            required: ['exercises'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"exercises":[]}').trim());
      const exercises = Array.isArray(parsed.exercises) ? parsed.exercises.slice(0, 6) : [];
      if (exercises.length === 0) {
        res.status(502).json({ error: 'No exercises could be extracted from this TD.' });
        return;
      }
      res.json({ exercises });
    } catch (error) {
      console.error('AI Python TD Video error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to generate TD video solutions.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 8: Interactive Quick Question inside an active Podcast episode
  app.post('/api/ai/podcast-ask', async (req, res) => {
    try {
      const { moduleTitleFr, episode, materials, question, spokenLang } = req.body ?? {};
      const cleanQuestion = typeof question === 'string' ? question.trim() : '';
      if (!moduleTitleFr || !cleanQuestion) {
        res.status(400).json({ error: 'A question and module title are required.' });
        return;
      }

      const materialList: AiMaterialPayload[] = Array.isArray(materials) ? materials : [];
      const { parts } = buildGeminiMaterialParts(materialList);

      const episodeTranscript = Array.isArray(episode?.turns)
        ? episode.turns
            .slice(0, 10)
            .map(
              (turn: any, idx: number) =>
                `Turn ${idx + 1} (${turn?.speaker === 'Etudiant' ? 'Etudiant' : 'Prof'}): ${
                  turn?.chapterTitleFr || ''
                }\nFR: ${turn?.textFr || ''}\nAR: ${turn?.textAr || ''}`
            )
            .join('\n\n')
        : '';

      const ai = getAiClient();
      const targetLangHint =
        spokenLang === 'ar'
          ? 'The student is currently listening in Arabic, so make answerAr rich, clear, and conversational while keeping French CS terms; also provide concise answerFr.'
          : 'The student is currently listening in French, so make answerFr rich, clear, and pedagogical; also provide accurate answerAr.';

      const response = await generateContentWithFallback(ai, {
        contents: {
          parts: [
            ...parts,
            {
              text: `You are the university professor answering a student's quick follow-up question right inside the podcast episode for module "${moduleTitleFr}".
Active Episode Title: ${episode?.titleFr || moduleTitleFr}
Active Episode Transcript Context:
${episodeTranscript.slice(0, 5000)}

Student Question: "${cleanQuestion}"

Rules:
- Base your answer strictly on the podcast context and attached module documents.
- Be direct, clear, and pedagogical (3-6 sentences), giving a concrete example if helpful.
- ${targetLangHint}
- Return codeOrFormula only if a code snippet or formula genuinely clarifies the answer (otherwise empty string).`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answerAr: { type: Type.STRING },
              answerFr: { type: Type.STRING },
              codeOrFormula: { type: Type.STRING },
            },
            required: ['answerAr', 'answerFr'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        answer: {
          id: `qa_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
          question: cleanQuestion,
          answerAr: String(parsed?.answerAr || parsed?.answerFr || ''),
          answerFr: String(parsed?.answerFr || parsed?.answerAr || ''),
          ...(typeof parsed?.codeOrFormula === 'string' && parsed.codeOrFormula.trim()
            ? { codeOrFormula: parsed.codeOrFormula.trim() }
            : {}),
          createdAtMs: Date.now(),
        },
      });
    } catch (error) {
      console.error('AI Podcast Ask error:', error);
      const formatted = formatAiErrorResponse(error, 'Failed to answer podcast question.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Route 9: Interactive Beginner-First Python TD 2 Professor ("Why?" & "What if?")
  app.post('/api/ai/td2-tutor', async (req, res) => {
    try {
      const { exercise, method, activeStep, question, history, uiLang } = req.body ?? {};
      const cleanQuestion = typeof question === 'string' ? question.trim().slice(0, 1000) : '';
      if (!cleanQuestion) {
        res.status(400).json({ error: 'يرجى كتابة سؤالك للأستاذ أولاً.' });
        return;
      }

      const exTitle = typeof exercise?.titleAr === 'string' ? exercise.titleAr.slice(0, 200) : 'TD 2 Python';
      const exStatement = typeof exercise?.statementAr === 'string' ? exercise.statementAr.slice(0, 1000) : '';
      const exExampleIn = typeof exercise?.exampleInput === 'string' ? exercise.exampleInput.slice(0, 300) : '';
      const exExampleOut = typeof exercise?.exampleOutput === 'string' ? exercise.exampleOutput.slice(0, 300) : '';

      const methodTitle = typeof method?.titleAr === 'string' ? method.titleAr.slice(0, 200) : '';
      const codeLines: string[] = Array.isArray(method?.codeLines)
        ? method.codeLines.filter((l: unknown): l is string => typeof l === 'string').slice(0, 60)
        : [];
      const numberedCode = codeLines.map((line, i) => `${i + 1}: ${line}`).join('\n');

      const stepLine =
        activeStep && typeof activeStep.activeLine === 'number' ? activeStep.activeLine : null;
      const stepHeadline =
        activeStep && typeof activeStep.headlineAr === 'string' ? activeStep.headlineAr.slice(0, 250) : '';
      const stepWhy =
        activeStep && typeof activeStep.whyAr === 'string' ? activeStep.whyAr.slice(0, 400) : '';

      const safeHistory = Array.isArray(history)
        ? history
            .filter(
              (h: unknown): h is { role: string; text: string } =>
                Boolean(h && typeof h === 'object' && typeof (h as { text?: unknown }).text === 'string'),
            )
            .slice(-6)
            .map((h) => `${h.role === 'user' ? 'الطالب' : 'الأستاذ'}: ${h.text.slice(0, 500)}`)
            .join('\n')
        : '';

      const ai = getAiClient();
      const langNote =
        uiLang === 'fr'
          ? 'Give a rich, beginner-friendly French explanation in answerFr and a clear Modern Standard Arabic equivalent in answerAr.'
          : 'Give a warm, patient, beginner-friendly explanation in CLEAR Modern Standard Arabic (العربية الفصحى) in answerAr (keep Python keywords exact inside backticks or short snippets so beginners recognize them), and a concise French summary in answerFr.';

      const promptText = `You are a patient, master Python university professor tutoring a complete beginner inside DA2I TD 2.
Exercise: ${exTitle}
Statement: ${exStatement}
Example Input: ${exExampleIn}
Expected Output: ${exExampleOut}
Active Method: ${methodTitle}
Numbered Python Code:
${numberedCode}

Current Video Step: ${stepLine ? `Line ${stepLine}` : 'Overview'} — ${stepHeadline}
${stepWhy ? `Step Why: ${stepWhy}` : ''}

${safeHistory ? `Recent Conversation:\n${safeHistory}\n` : ''}
Student Question: "${cleanQuestion}"

Teaching Rules:
1. Talk directly to a beginner like a real caring professor ("يا بني / لاحظ هنا / سؤال ممتاز...").
2. If the student asks "ماذا لو..." (what if we remove/change/move a line, operator, indentation, parameter, or variable):
   - Explain CLEARLY **why** the original line exists.
   - Show the EXACT effect on execution: either the exact Python error (NameError, SyntaxError, TypeError, ValueError, ZeroDivisionError) OR the exact changed output.
   - Compare Before vs After concisely.
3. Also mention any other helpful beginner trap related to that line if relevant.
4. Keep answerAr crisp (3-6 sentences, max 900 chars, zero repetition, no walls of markdown).
5. Keep answerFr concise (2-4 sentences, max 600 chars).
6. Put a short modified Python snippet ONLY if it clarifies the change in "changedCodeSnippet" (max 15 lines, else empty string).
7. Put the exact resulting output or error name in "predictedOutput" (max 200 chars, e.g. "NameError: name 'ch2' is not defined" or "['etudiants']" or empty string).
8. Provide 2-3 natural follow-up "ماذا لو...؟" questions in Arabic inside "followUpWhatIfs" (keep each under 65 chars).
9. Do NOT repeat words, characters, or lines. Keep JSON compact and valid.
10. ${langNote}`;

      const schemaConfig = {
        type: Type.OBJECT,
        properties: {
          answerAr: { type: Type.STRING },
          answerFr: { type: Type.STRING },
          changedCodeSnippet: { type: Type.STRING },
          predictedOutput: { type: Type.STRING },
          followUpWhatIfs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['answerAr', 'answerFr'],
      };

      const safeParseTutorPayload = (rawText: string): Record<string, unknown> | null => {
        const cleaned = rawText
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        if (!cleaned) return null;
        try {
          const parsed = JSON.parse(cleaned);
          return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
        } catch {
          // Recover cleanly if a model ever truncates mid-string near the token cap
          const decodeJsonFragment = (key: string): string => {
            const re = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)`);
            const match = cleaned.match(re);
            if (!match || !match[1]) return '';
            const safeSlice = match[1].replace(/\\+$/, '');
            try {
              return JSON.parse(`"${safeSlice}"`);
            } catch {
              return safeSlice.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
            }
          };
          const answerAr = decodeJsonFragment('answerAr').trim();
          const answerFr = decodeJsonFragment('answerFr').trim();
          if (!answerAr && !answerFr) return null;
          return {
            answerAr: answerAr.slice(0, 2000),
            answerFr: answerFr.slice(0, 1500),
            changedCodeSnippet: decodeJsonFragment('changedCodeSnippet').slice(0, 1200),
            predictedOutput: decodeJsonFragment('predictedOutput').slice(0, 400),
            followUpWhatIfs: [],
          };
        }
      };

      const callTutor = async (maxTokens: number, extraRule = '') =>
        generateContentWithFallback(ai, {
          contents: {
            parts: [{ text: extraRule ? `${promptText}\n${extraRule}` : promptText }],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            maxOutputTokens: maxTokens,
            responseMimeType: 'application/json',
            responseSchema: schemaConfig,
          },
        });

      let response = await callTutor(1600);
      let parsed = safeParseTutorPayload(String(response.text ?? ''));

      if (!parsed || (!String(parsed.answerAr || '').trim() && !String(parsed.answerFr || '').trim())) {
        response = await callTutor(
          1000,
          'CRITICAL: Respond concisely in valid closed JSON with short answerAr (max 5 sentences) and answerFr (max 3 sentences).',
        );
        parsed = safeParseTutorPayload(String(response.text ?? ''));
      }

      if (!parsed) {
        res.status(502).json({
          error: 'تعذّر تنسيق ردّ الأستاذ الذكي هذه المرة، يرجى إعادة إرسال السؤال.',
        });
        return;
      }

      const followUpWhatIfs = Array.isArray(parsed.followUpWhatIfs)
        ? parsed.followUpWhatIfs
            .filter((q: unknown): q is string => typeof q === 'string' && q.trim().length > 0)
            .map((q) => q.trim().slice(0, 90))
            .slice(0, 3)
        : [];

      const answerAr = String(parsed.answerAr || parsed.answerFr || '').trim().slice(0, 2500);
      const answerFr = String(parsed.answerFr || parsed.answerAr || '').trim().slice(0, 2000);
      const changedCodeSnippet =
        typeof parsed.changedCodeSnippet === 'string' ? parsed.changedCodeSnippet.trim().slice(0, 1500) : '';
      const predictedOutput =
        typeof parsed.predictedOutput === 'string' ? parsed.predictedOutput.trim().slice(0, 400) : '';

      res.json({
        reply: {
          id: `td2qa_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
          question: cleanQuestion,
          answerAr,
          answerFr,
          ...(changedCodeSnippet ? { changedCodeSnippet } : {}),
          ...(predictedOutput ? { predictedOutput } : {}),
          followUpWhatIfs,
          createdAtMs: Date.now(),
        },
      });
    } catch (error) {
      console.error('AI TD 2 Tutor error:', error);
      const formatted = formatAiErrorResponse(error, 'تعذر الاتصال بالأستاذ الذكي حالياً، حاول بعد لحظة.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  return app;
}
