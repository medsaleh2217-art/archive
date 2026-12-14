import type {
  AcademicModule,
  CodeChallenge,
  CohortMaterial,
  MaterialCategory,
  MindMapData,
  ModuleGroupCode,
  PodcastEpisode,
  PodcastLang,
  StudyTaskItem,
} from '../types';

export interface MaterialFilterOptions {
  moduleId: string;
  category: MaterialCategory | 'all';
  cohortYear: string;
  searchQuery: string;
}

export function filterMaterials(
  materials: CohortMaterial[],
  options: MaterialFilterOptions
): CohortMaterial[] {
  const q = options.searchQuery.trim().toLowerCase();

  return materials
    .filter((item) => {
      if (item.moduleId !== options.moduleId) return false;
      if (options.category !== 'all' && item.category !== options.category) return false;
      if (options.cohortYear !== 'all' && item.cohortYear !== options.cohortYear) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summaryFr.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export interface ModuleGroupBucket {
  groupCode: ModuleGroupCode;
  groupTitleFr: string;
  subjects: AcademicModule[];
}

export function groupModulesByCode(modules: AcademicModule[]): ModuleGroupBucket[] {
  const order: ModuleGroupCode[] = ['C14L231', 'C14L232', 'C14L233', 'C14L234'];
  const buckets = new Map<ModuleGroupCode, ModuleGroupBucket>();

  for (const mod of modules) {
    const existing = buckets.get(mod.moduleGroup);
    if (existing) {
      existing.subjects.push(mod);
    } else {
      buckets.set(mod.moduleGroup, {
        groupCode: mod.moduleGroup,
        groupTitleFr: mod.moduleGroupTitleFr,
        subjects: [mod],
      });
    }
  }

  return order
    .map((code) => buckets.get(code))
    .filter((bucket): bucket is ModuleGroupBucket => Boolean(bucket));
}

export function extractCohortYears(materials: CohortMaterial[]): string[] {
  const set = new Set<string>();
  for (const item of materials) {
    if (item.cohortYear) {
      set.add(item.cohortYear);
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function countMaterialsByCategory(
  materials: CohortMaterial[],
  moduleId: string
): Record<MaterialCategory | 'all', number> {
  const counts: Record<MaterialCategory | 'all', number> = {
    all: 0,
    cours: 0,
    td: 0,
    devoir: 0,
    examen: 0,
  };

  for (const item of materials) {
    if (item.moduleId !== moduleId) continue;
    counts.all += 1;
    if (item.category in counts) {
      counts[item.category] += 1;
    }
  }
  return counts;
}

export interface CodeSlotEvaluation {
  isCorrect: boolean;
  perBlankCorrect: boolean[];
  filledCount: number;
  totalBlanks: number;
}

export function evaluateCodeChallenge(
  challenge: CodeChallenge,
  selectedTokens: Array<string | null>
): CodeSlotEvaluation {
  const totalBlanks = challenge.correctTokens.length;
  const perBlankCorrect: boolean[] = [];
  let filledCount = 0;

  for (let i = 0; i < totalBlanks; i++) {
    const token = selectedTokens[i] ?? null;
    if (token !== null && token.length > 0) {
      filledCount += 1;
    }
    perBlankCorrect.push(token === challenge.correctTokens[i]);
  }

  return {
    isCorrect:
      filledCount === totalBlanks &&
      perBlankCorrect.length === totalBlanks &&
      perBlankCorrect.every(Boolean),
    perBlankCorrect,
    filledCount,
    totalBlanks,
  };
}

export interface ResolvedChallengeTexts {
  promptText: string;
  explanationText: string;
  isArabic: boolean;
}

export function resolveChallengeTexts(
  challenge: Pick<CodeChallenge, 'promptFr' | 'promptAr' | 'explanationFr' | 'explanationAr'>,
  showArabicTranslation: boolean
): ResolvedChallengeTexts {
  if (showArabicTranslation) {
    const promptAr = challenge.promptAr?.trim();
    const explanationAr = challenge.explanationAr?.trim();
    return {
      promptText: promptAr || challenge.promptFr || '',
      explanationText: explanationAr || challenge.explanationFr || '',
      isArabic: Boolean(promptAr || explanationAr),
    };
  }
  const promptFr = challenge.promptFr?.trim();
  const explanationFr = challenge.explanationFr?.trim();
  return {
    promptText: promptFr || challenge.promptAr || '',
    explanationText: explanationFr || challenge.explanationAr || '',
    isArabic: !promptFr && Boolean(challenge.promptAr?.trim()),
  };
}

export interface BlankSegment {
  type: 'text' | 'blank';
  value: string;
  blankIndex?: number;
}

export function parseCodeTemplateBlanks(template: string): BlankSegment[] {
  const regex = /___(\d+)___/g;
  const segments: BlankSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        value: template.slice(lastIndex, match.index),
      });
    }
    const blankNumber = Number.parseInt(match[1], 10);
    segments.push({
      type: 'blank',
      value: match[0],
      blankIndex: Number.isNaN(blankNumber) ? 0 : blankNumber - 1,
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < template.length) {
    segments.push({
      type: 'text',
      value: template.slice(lastIndex),
    });
  }

  return segments;
}

export function countMindMapNodes(map: MindMapData): number {
  let count = 1; // root
  for (const branch of map.branches) {
    count += 1;
    count += branch.subtopics.length;
  }
  return count;
}

export function toggleIdInList(list: string[], id: string, maxItems = 100): string[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  const next = [...list, id];
  return next.slice(-maxItems);
}

export function formatBytesApprox(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes += code < 128 ? 1 : code < 2048 ? 2 : 3;
  }
  return bytes;
}

export function sanitizeFileName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'document.txt';
  return trimmed.replace(/[^a-zA-Z0-9._\-]/g, '_').slice(0, 120);
}

export function removeMaterialById(
  materials: CohortMaterial[],
  materialId: string
): CohortMaterial[] {
  return materials.filter((item) => item.id !== materialId);
}

export function extractUploadedPdfFileName(pdfUrl?: string): string | null {
  if (typeof pdfUrl !== 'string') return null;
  const match = /^\/api\/files\/([a-zA-Z0-9._-]+\.pdf)$/.exec(pdfUrl.trim());
  return match ? match[1] : null;
}

export function upsertMaterials(
  existing: CohortMaterial[],
  incoming: CohortMaterial[]
): CohortMaterial[] {
  const incomingIds = new Set(incoming.map((item) => item.id));
  const remaining = existing.filter((item) => !incomingIds.has(item.id));
  return [...incoming, ...remaining];
}

export function deriveTitleFromFileName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

export interface MindMapSourceSelection {
  sourceKind: 'cours' | 'td' | 'none';
  files: CohortMaterial[];
}

/**
 * Mind Maps must strictly come from the module's uploaded Cours files,
 * or fallback to uploaded TD files if no Cours exist. Never from empty/static mocks.
 */
export function selectMindMapSourceMaterials(
  materials: CohortMaterial[],
  moduleId: string
): MindMapSourceSelection {
  const moduleDocs = materials.filter((item) => item.moduleId === moduleId);
  const cours = moduleDocs.filter((item) => item.category === 'cours');
  if (cours.length > 0) {
    return { sourceKind: 'cours', files: cours };
  }
  const tds = moduleDocs.filter((item) => item.category === 'td');
  if (tds.length > 0) {
    return { sourceKind: 'td', files: tds };
  }
  return { sourceKind: 'none', files: [] };
}

/**
 * TestMe ("اختبرني") challenges must strictly come from the module's uploaded TD files.
 */
export function selectTestMeSourceMaterials(
  materials: CohortMaterial[],
  moduleId: string
): CohortMaterial[] {
  return materials.filter((item) => item.moduleId === moduleId && item.category === 'td');
}

export function selectFlashcardSourceMaterials(
  materials: CohortMaterial[],
  moduleId: string
): CohortMaterial[] {
  return materials.filter((item) => item.moduleId === moduleId);
}

const PRIORITY_RANK: Record<StudyTaskItem['priority'], number> = {
  high: 0,
  medium: 1,
  normal: 2,
};

export function sortStudyTasks(tasks: StudyTaskItem[]): StudyTaskItem[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    const dateCompare = a.dueDate.localeCompare(b.dueDate);
    if (dateCompare !== 0) return dateCompare;
    const timeA = a.dueTime || '23:59';
    const timeB = b.dueTime || '23:59';
    const timeCompare = timeA.localeCompare(timeB);
    if (timeCompare !== 0) return timeCompare;
    const prioCompare = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (prioCompare !== 0) return prioCompare;
    return b.createdAtMs - a.createdAtMs;
  });
}

export function computeTaskCompletionStats(tasks: StudyTaskItem[]): {
  total: number;
  completed: number;
  pending: number;
  pct: number;
} {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, pending, pct };
}

const PODCAST_CATEGORY_RANK: Record<MaterialCategory, number> = {
  cours: 0,
  td: 1,
  devoir: 2,
  examen: 3,
};

/**
 * Selects uploaded files for deep-dive podcast generation (prioritizing Cours, then TD, then Devoir/Examen).
 */
export function selectPodcastSourceMaterials(
  materials: CohortMaterial[],
  moduleId: string
): CohortMaterial[] {
  return materials
    .filter((item) => item.moduleId === moduleId)
    .sort((a, b) => {
      const rankDiff = PODCAST_CATEGORY_RANK[a.category] - PODCAST_CATEGORY_RANK[b.category];
      if (rankDiff !== 0) return rankDiff;
      return b.createdAtMs - a.createdAtMs;
    });
}

export interface PodcastTimeWindow {
  startSec: number;
  endSec: number;
}

export function computePodcastTurnWindows(
  turns: Array<{ textFr: string; textAr: string }>,
  spokenLang: 'fr' | 'ar',
  totalDurationSec: number
): PodcastTimeWindow[] {
  if (turns.length === 0) return [];
  const safeTotal = totalDurationSec > 0 ? totalDurationSec : turns.length * 10;
  const weights = turns.map((turn) => {
    const raw = (spokenLang === 'ar' ? turn.textAr : turn.textFr) || turn.textFr || turn.textAr;
    return Math.max(12, raw.trim().length);
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cursor = 0;
  return weights.map((weight, idx) => {
    const duration = (weight / totalWeight) * safeTotal;
    const startSec = cursor;
    const endSec = idx === weights.length - 1 ? safeTotal : cursor + duration;
    cursor = endSec;
    return { startSec, endSec };
  });
}

export function findActivePodcastTurnIndex(
  windows: PodcastTimeWindow[],
  currentTimeSec: number
): number {
  if (windows.length === 0) return 0;
  const clamped = Math.max(0, currentTimeSec);
  for (let i = 0; i < windows.length; i++) {
    if (clamped < windows[i].endSec) {
      return i;
    }
  }
  return windows.length - 1;
}

export function resolvePodcastAudioForLang(
  episode: Pick<PodcastEpisode, 'language' | 'audioUrl' | 'audioModel' | 'audioUrls' | 'audioModels'> | null | undefined,
  lang: PodcastLang
): { audioUrl?: string; audioModel?: string } {
  if (!episode) return {};
  const mappedUrl = episode.audioUrls?.[lang];
  const mappedModel = episode.audioModels?.[lang];
  if (mappedUrl) {
    return { audioUrl: mappedUrl, audioModel: mappedModel };
  }
  const legacyLang: PodcastLang = episode.language ?? 'fr';
  if (episode.audioUrl && legacyLang === lang) {
    return { audioUrl: episode.audioUrl, audioModel: episode.audioModel };
  }
  return {};
}

export function mergePodcastAudioResult(
  episode: PodcastEpisode,
  lang: PodcastLang,
  audioUrl: string,
  audioModel?: string
): PodcastEpisode {
  const nextAudioUrls: Partial<Record<PodcastLang, string>> = {
    ...(episode.audioUrls ?? {}),
    ...(episode.audioUrl && !episode.audioUrls?.[episode.language ?? 'fr']
      ? { [episode.language ?? 'fr']: episode.audioUrl }
      : {}),
    [lang]: audioUrl,
  };
  const nextAudioModels: Partial<Record<PodcastLang, string>> = {
    ...(episode.audioModels ?? {}),
    ...(episode.audioModel && !episode.audioModels?.[episode.language ?? 'fr']
      ? { [episode.language ?? 'fr']: episode.audioModel }
      : {}),
    ...(audioModel ? { [lang]: audioModel } : {}),
  };

  return {
    ...episode,
    audioUrls: nextAudioUrls,
    audioModels: nextAudioModels,
    audioUrl,
    ...(audioModel ? { audioModel } : {}),
  };
}

export const ADMIN_EMAIL = 'medsaleh2217@gmail.com';

export function isAdminEmail(email?: string | null, emailVerified = true): boolean {
  if (!emailVerified || typeof email !== 'string') return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function getEffectiveMaterialStatus(
  material: Pick<CohortMaterial, 'status'>
): 'approved' | 'pending' | 'rejected' {
  if (material.status === 'pending' || material.status === 'rejected') {
    return material.status;
  }
  return 'approved';
}

export function canViewMaterial(
  material: Pick<CohortMaterial, 'visibility' | 'status' | 'ownerId'>,
  viewerUid: string | null,
  viewerIsAdmin: boolean
): boolean {
  if (viewerIsAdmin) return true;
  const effectiveStatus = getEffectiveMaterialStatus(material);
  if (material.visibility === 'cohort' && effectiveStatus === 'approved') {
    return true;
  }
  return Boolean(viewerUid && material.ownerId === viewerUid);
}

export function canManageMaterial(
  material: Pick<CohortMaterial, 'ownerId' | 'status'>,
  viewerUid: string | null,
  viewerIsAdmin: boolean
): boolean {
  if (viewerIsAdmin) return true;
  if (!viewerUid || material.ownerId !== viewerUid) return false;
  return getEffectiveMaterialStatus(material) !== 'approved';
}

export function partitionMaterialsByStatus(materials: CohortMaterial[]): {
  pending: CohortMaterial[];
  approved: CohortMaterial[];
  rejected: CohortMaterial[];
} {
  const pending: CohortMaterial[] = [];
  const approved: CohortMaterial[] = [];
  const rejected: CohortMaterial[] = [];
  for (const item of materials) {
    const status = getEffectiveMaterialStatus(item);
    if (status === 'pending') pending.push(item);
    else if (status === 'rejected') rejected.push(item);
    else approved.push(item);
  }
  pending.sort((a, b) => b.createdAtMs - a.createdAtMs);
  approved.sort((a, b) => b.createdAtMs - a.createdAtMs);
  rejected.sort((a, b) => b.createdAtMs - a.createdAtMs);
  return { pending, approved, rejected };
}

export function splitBase64IntoChunks(base64: string, maxChunkChars = 600_000): string[] {
  if (!base64) return [];
  const step = Math.max(1024, maxChunkChars);
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += step) {
    chunks.push(base64.slice(i, i + step));
  }
  return chunks;
}

export function joinBase64Chunks(chunks: string[]): string {
  return chunks.join('');
}

const MISTRAL_PREFERRED_CHAT_MODELS = [
  'mistral-small-latest',
  'open-mistral-nemo',
  'ministral-8b-latest',
  'ministral-3b-latest',
  'mistral-medium-latest',
  'mistral-large-latest',
  'open-mistral-7b',
];

const MISTRAL_NON_CHAT_MODEL_PATTERN =
  /embed|ocr|moderation|voxtral|transcribe|audio|tts|speech|whisper/i;

export function isMistralTierOrAccessError(status: number, message: string): boolean {
  if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) {
    return true;
  }
  return /subscription|tier|plan|access|quota|credit|not available|not enabled|insufficient|rate limit/i.test(
    message
  );
}

export function buildMistralCandidateModels(discoveredModelIds: string[]): string[] {
  const cleanDiscovered = Array.from(
    new Set(
      discoveredModelIds
        .map((id) => (typeof id === 'string' ? id.trim() : ''))
        .filter((id) => id.length > 0 && !MISTRAL_NON_CHAT_MODEL_PATTERN.test(id))
    )
  );

  if (cleanDiscovered.length === 0) {
    return [...MISTRAL_PREFERRED_CHAT_MODELS];
  }

  const discoveredSet = new Set(cleanDiscovered);
  const preferredAvailable = MISTRAL_PREFERRED_CHAT_MODELS.filter((m) => discoveredSet.has(m));
  const preferredSet = new Set(preferredAvailable);
  const remainingDiscovered = cleanDiscovered.filter((id) => !preferredSet.has(id));

  return [...preferredAvailable, ...remainingDiscovered];
}

export function resolvePodcastAudioPayload(
  base64Audio: string,
  options: { isServerless: boolean; audioFileName: string; maxInlineBase64Chars?: number }
): { inlineDataUrl: string | null; writeFileName: string | null } {
  const maxChars = options.maxInlineBase64Chars ?? 3_900_000;
  if (options.isServerless && base64Audio.length > 0 && base64Audio.length <= maxChars) {
    return {
      inlineDataUrl: `data:audio/wav;base64,${base64Audio}`,
      writeFileName: null,
    };
  }
  return {
    inlineDataUrl: null,
    writeFileName: options.audioFileName,
  };
}

export function estimateBase64Length(byteLength: number): number {
  if (!Number.isFinite(byteLength) || byteLength <= 0) return 0;
  return Math.ceil(byteLength / 3) * 4;
}

export function canIncludePdfBase64InRequest(
  byteLength: number,
  usedBase64Chars: number,
  maxTotalBase64Chars = 2_700_000,
  maxSinglePdfBytes = 1_600_000
): boolean {
  if (!Number.isFinite(byteLength) || byteLength <= 0 || byteLength > maxSinglePdfBytes) {
    return false;
  }
  return usedBase64Chars + estimateBase64Length(byteLength) <= maxTotalBase64Chars;
}

export function parseSafeJsonText(
  rawText: string,
  status: number
): { ok: boolean; data: Record<string, any> | null; errorMessage?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: status >= 200 && status < 300,
      data: null,
      errorMessage:
        status === 413
          ? 'حجم البيانات المرسلة كبير جداً على الخادم (413). حاول تقليل عدد الملفات أو حجمها.'
          : status >= 400
          ? `استجابة فارغة من الخادم (${status})`
          : undefined,
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, any>;
    return { ok: true, data: parsed };
  } catch {
    const isTooLarge = status === 413 || /request entity too large|payload too large|body exceeded/i.test(trimmed);
    const isTimeout = status === 504 || /gateway timeout|function_invocation_timeout|timed out/i.test(trimmed);
    return {
      ok: false,
      data: null,
      errorMessage: isTooLarge
        ? 'حجم الملفات المرسلة تجاوز الحد الأقصى للخادم (4.5 MB). سيتم الاعتماد على النصوص المستخلصة لتفادي الخطأ.'
        : isTimeout
        ? 'استغرق الخادم وقتاً أطول من المسموح (504). جرب إعادة المحاولة أو تقليل عدد الملفات.'
        : `استجابة غير متوقعة من الخادم (${status || 'error'}): ${trimmed.slice(0, 120)}`,
    };
  }
}

export function sanitizeScheduleTime(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const match = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(raw);
  if (!match) return undefined;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return undefined;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function groupTasksByScheduleDay(
  tasks: StudyTaskItem[]
): Array<{ dateIso: string; tasks: StudyTaskItem[] }> {
  const sorted = sortStudyTasks(tasks);
  const buckets = new Map<string, StudyTaskItem[]>();
  for (const task of sorted) {
    const key = task.dueDate || 'unscheduled';
    const existing = buckets.get(key);
    if (existing) {
      existing.push(task);
    } else {
      buckets.set(key, [task]);
    }
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateIso, dayTasks]) => ({
      dateIso,
      tasks: [...dayTasks].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const timeA = sanitizeScheduleTime(a.dueTime) ?? '99:99';
        const timeB = sanitizeScheduleTime(b.dueTime) ?? '99:99';
        if (timeA !== timeB) return timeA.localeCompare(timeB);
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }),
    }));
}

export function extractCleanAiErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { message?: unknown } | unknown;
        message?: unknown;
      };
      if (
        parsed?.error &&
        typeof parsed.error === 'object' &&
        typeof (parsed.error as { message?: unknown }).message === 'string'
      ) {
        return String((parsed.error as { message: string }).message).trim().slice(0, 220);
      }
      if (typeof parsed?.message === 'string') {
        return parsed.message.trim().slice(0, 220);
      }
    } catch {
      // Fall through to raw slice
    }
  }
  return trimmed.slice(0, 220);
}

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export function detectImageMimeFromFileName(fileName?: string): SupportedImageMime | null {
  if (typeof fileName !== 'string') return null;
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

export function isImageFileName(fileName?: string): boolean {
  return detectImageMimeFromFileName(fileName) !== null;
}

export function detectImageMimeFromBytes(bytes: Uint8Array): SupportedImageMime | null {
  if (!bytes || bytes.length < 4) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function isCorruptedBinaryText(text?: string): boolean {
  if (typeof text !== 'string' || !text) return false;
  const sample = text.slice(0, 2048);
  let replacementCount = 0;
  let controlCount = 0;
  for (let i = 0; i < sample.length; i++) {
    const code = sample.charCodeAt(i);
    if (code === 0xfffd) {
      replacementCount += 1;
    } else if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) {
      controlCount += 1;
    }
  }
  if (replacementCount >= 2 || controlCount >= 3) {
    return true;
  }
  const head = sample.slice(0, 64);
  if (/^(?:\uFFFD{2,}.*(?:JFIF|Exif)|%PDF-|\x89PNG|RIFF.{4}WEBP)/i.test(head)) {
    return true;
  }
  return false;
}

export function isImageMaterialRecord(
  material: Pick<CohortMaterial, 'fileType' | 'fileName'>
): boolean {
  return material.fileType === 'image' || isImageFileName(material.fileName);
}






