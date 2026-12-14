const DB_NAME = 'da2i_pdf_archive_v1';
const STORE_NAME = 'pdfs';

export type RemotePdfLoader = (materialId: string) => Promise<Uint8Array | null>;

let registeredRemotePdfLoader: RemotePdfLoader | null = null;
let registeredRemoteBinaryLoader: RemotePdfLoader | null = null;

export function registerRemotePdfLoader(loader: RemotePdfLoader | null): void {
  registeredRemotePdfLoader = loader;
}

export function registerRemoteBinaryLoader(loader: RemotePdfLoader | null): void {
  registeredRemoteBinaryLoader = loader;
}

/**
 * Checks whether raw bytes contain the PDF header (`%PDF-`) within the first 1024 bytes.
 * Returns the byte offset of `%PDF-`, or -1 if invalid.
 */
export function findPdfHeaderOffset(bytes: Uint8Array): number {
  if (!bytes || bytes.length < 5) return -1;
  const searchLimit = Math.min(bytes.length - 5, 1024);
  for (let i = 0; i <= searchLimit; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return i;
    }
  }
  return -1;
}

export function normalizePdfBytes(bytes: Uint8Array): Uint8Array | null {
  const offset = findPdfHeaderOffset(bytes);
  if (offset === -1) return null;
  return offset === 0 ? bytes : bytes.subarray(offset);
}

function openPdfDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalPdfBytes(keys: string[], bytes: Uint8Array): Promise<void> {
  const cleanKeys = keys.filter((k) => typeof k === 'string' && k.trim().length > 0);
  if (cleanKeys.length === 0 || bytes.length === 0) return;

  const db = await openPdfDb();
  if (!db) return;

  const copy = new Uint8Array(bytes).buffer;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const key of cleanKeys) {
        store.put(copy, key);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadLocalPdfBytes(keys: string[]): Promise<Uint8Array | null> {
  const cleanKeys = keys.filter((k) => typeof k === 'string' && k.trim().length > 0);
  if (cleanKeys.length === 0) return null;

  const db = await openPdfDb();
  if (!db) return null;

  try {
    for (const key of cleanKeys) {
      const buffer = await new Promise<ArrayBuffer | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(key);
          req.onsuccess = () => {
            const val = req.result;
            if (val instanceof ArrayBuffer) {
              resolve(val);
            } else if (val instanceof Uint8Array) {
              resolve(new Uint8Array(val).buffer);
            } else {
              resolve(null);
            }
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });

      if (buffer) {
        const normalized = normalizePdfBytes(new Uint8Array(buffer));
        if (normalized) return normalized;
      }
    }
    return null;
  } finally {
    db.close();
  }
}
export async function hasLocalPdfBytes(keys: string[]): Promise<boolean> {
  const bytes = await loadLocalPdfBytes(keys);
  return Boolean(bytes && bytes.length > 0);
}
export async function resolvePdfBytes(
  pdfUrl?: string,
  materialId?: string
): Promise<Uint8Array | null> {
  const lookupKeys = [pdfUrl ?? '', materialId ?? ''].filter(Boolean);

  const localCached = await loadLocalPdfBytes(lookupKeys);
  if (localCached) {
    return localCached;
  }

  if (materialId && registeredRemotePdfLoader) {
    try {
      const remoteBytes = await registeredRemotePdfLoader(materialId);
      if (remoteBytes) {
        const normalized = normalizePdfBytes(remoteBytes);
        if (normalized) {
          void saveLocalPdfBytes(lookupKeys, normalized);
          return normalized;
        }
      }
    } catch {
      // Fallback to server file endpoint if Firestore chunk lookup fails
    }
  }

  if (pdfUrl && pdfUrl.startsWith('/api/files/')) {
    try {
      const res = await fetch(pdfUrl, { cache: 'no-store' });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        const normalized = normalizePdfBytes(new Uint8Array(buf));
        if (normalized) {
          void saveLocalPdfBytes(lookupKeys, normalized);
          return normalized;
        }
      }
    } catch {
      // Server unavailable
    }
  }

  return null;
}

export async function deleteLocalPdfBytes(keys: string[]): Promise<void> {
  const cleanKeys = keys.filter((k) => typeof k === 'string' && k.trim().length > 0);
  if (cleanKeys.length === 0) return;

  const db = await openPdfDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const key of cleanKeys) {
        store.delete(key);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function extractPdfTextClientSide(
  bytes: Uint8Array,
  maxChars = 14000
): Promise<string> {
  if (!bytes || bytes.length === 0) return '';
  try {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const workerMod = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
    (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = workerMod;

    const task = pdfjsLib.getDocument({
      data: bytes.slice(),
      useWorkerFetch: false,
      useWasm: false,
      isOffscreenCanvasSupported: false,
      isImageDecoderSupported: false,
      disableWorkerRendering: true,
      disableFontFace: true,
    });
    const doc = await task.promise;
    const chunks: string[] = [];
    let totalLen = 0;

    try {
      const pageLimit = Math.min(doc.numPages, 25);
      for (let p = 1; p <= pageLimit && totalLen < maxChars; p++) {
        const page = await doc.getPage(p);
        const textContent = await page.getTextContent();
        const pageText = (textContent.items as Array<{ str?: string }>)
          .map((item) => (typeof item?.str === 'string' ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (pageText) {
          const remaining = maxChars - totalLen;
          const slice = pageText.slice(0, remaining);
          chunks.push(slice);
          totalLen += slice.length + 1;
        }
      }
    } finally {
      await doc.cleanup();
      await task.destroy().catch(() => {});
    }

    return chunks.join('\n').trim();
  } catch {
    return '';
  }
}

export async function saveLocalBinaryBytes(keys: string[], bytes: Uint8Array): Promise<void> {
  return saveLocalPdfBytes(keys, bytes);
}

export async function loadLocalBinaryBytes(keys: string[]): Promise<Uint8Array | null> {
  const cleanKeys = keys.filter((k) => typeof k === 'string' && k.trim().length > 0);
  if (cleanKeys.length === 0) return null;

  const db = await openPdfDb();
  if (!db) return null;

  try {
    for (const key of cleanKeys) {
      const buffer = await new Promise<ArrayBuffer | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(key);
          req.onsuccess = () => {
            const val = req.result;
            if (val instanceof ArrayBuffer) {
              resolve(val);
            } else if (val instanceof Uint8Array) {
              resolve(new Uint8Array(val).buffer);
            } else {
              resolve(null);
            }
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });

      if (buffer && buffer.byteLength > 0) {
        return new Uint8Array(buffer);
      }
    }
    return null;
  } finally {
    db.close();
  }
}

export async function resolveMaterialImageBytes(
  fileUrl?: string,
  materialId?: string
): Promise<Uint8Array | null> {
  const lookupKeys = [fileUrl ?? '', materialId ?? ''].filter(Boolean);

  const localCached = await loadLocalBinaryBytes(lookupKeys);
  if (localCached && localCached.length > 0) {
    return localCached;
  }

  const remoteLoader = registeredRemoteBinaryLoader ?? registeredRemotePdfLoader;
  if (materialId && remoteLoader) {
    try {
      const remoteBytes = await remoteLoader(materialId);
      if (remoteBytes && remoteBytes.length > 0) {
        void saveLocalBinaryBytes(lookupKeys, remoteBytes);
        return remoteBytes;
      }
    } catch {
      // Fallback to server file endpoint
    }
  }

  if (fileUrl && fileUrl.startsWith('/api/files/')) {
    try {
      const res = await fetch(fileUrl, { cache: 'no-store' });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        if (bytes.length > 0) {
          void saveLocalBinaryBytes(lookupKeys, bytes);
          return bytes;
        }
      }
    } catch {
      // Server unavailable
    }
  }

  return null;
}

export async function compressImageBytesForAi(
  bytes: Uint8Array,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  maxDim = 1800,
  maxBytes = 900_000
): Promise<{ bytes: Uint8Array; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  if (bytes.length <= maxBytes) {
    return { bytes, mimeType };
  }
  if (typeof document === 'undefined' || typeof Blob === 'undefined') {
    return { bytes, mimeType };
  }

  const blob = new Blob([bytes.slice().buffer], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || maxDim) * scale));
    const height = Math.max(1, Math.round((img.height || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { bytes, mimeType };
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.86)
    );
    if (!outBlob) {
      return { bytes, mimeType };
    }
    const outBytes = new Uint8Array(await outBlob.arrayBuffer());
    return { bytes: outBytes, mimeType: 'image/jpeg' };
  } catch {
    return { bytes, mimeType };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}


