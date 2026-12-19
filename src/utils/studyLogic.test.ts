import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL,
  buildMistralCandidateModels,
  buildModuleCheatSheetData,
  buildScheduledTaskNotification,
  canIncludePdfBase64InRequest,
  canDeleteMaterial,
  canManageMaterial,
  canViewMaterial,
  clampFocusDurationMinutes,
  clampQuestionCount,
  computeModuleReadiness,
  computeNextCardSchedule,
  computePodcastTurnWindows,
  computeTaskCompletionStats,
  countDueFlashcards,
  countMaterialsByCategory,
  countMindMapNodes,
  dedupeGeneratedChallenges,
  deriveTitleFromFileName,
  detectImageMimeFromBytes,
  detectImageMimeFromFileName,
  estimateBase64Length,
  evaluateCodeChallenge,
  extractCleanAiErrorMessage,
  extractCohortYears,
  extractUploadedPdfFileName,
  filterChallengesBySelectedMaterials,
  filterMaterials,
  findActivePodcastTurnIndex,
  findDueUnnotifiedTasks,
  FOCUS_TIMER_PRESETS_MINUTES,
  groupModulesByCode,
  groupTasksByScheduleDay,
  isAdminEmail,
  isCorruptedBinaryText,
  isImageFileName,
  isImageMaterialRecord,
  isMistralTierOrAccessError,
  joinBase64Chunks,
  mergePodcastAudioResult,
  orderFlashcardsForReview,
  parseCodeTemplateBlanks,
  parseSafeJsonText,
  parseTaskScheduledTimestampMs,
  partitionMaterialsByStatus,
  recordChallengeAttempt,
  removeMaterialById,
  resolveChallengeTexts,
  resolvePodcastAudioForLang,
  resolvePodcastAudioPayload,
  resolveSelectedMaterials,
  sanitizeFileName,
  sanitizeScheduleTime,
  selectFlashcardSourceMaterials,
  selectMindMapSourceMaterials,
  selectPodcastSourceMaterials,
  selectTestMeSourceMaterials,
  sortStudyTasks,
  splitBase64IntoChunks,
  toggleIdInList,
  upsertMaterials,
} from './studyLogic';
import { findPdfHeaderOffset, normalizePdfBytes } from './pdfStorage';
import type {
  AcademicModule,
  CodeChallenge,
  CohortMaterial,
  MindMapData,
  StudyTaskItem,
} from '../types';

const sampleMaterials: CohortMaterial[] = [
  {
    id: 'm1',
    moduleId: 'python',
    title: 'TD 03 : Récursivité',
    category: 'td',
    cohortYear: '2025-2026',
    fileType: 'markdown',
    fileName: 'td03_recursivite.md',
    content: 'def somme(n): return 0 if n == 0 else n + somme(n-1)',
    summaryFr: 'Exercices sur les fonctions récursives.',
    ownerId: 'seed',
    ownerName: 'Délégation DA2I',
    visibility: 'cohort',
    createdAtMs: 2000,
  },
  {
    id: 'm2',
    moduleId: 'python',
    title: 'Cours 01 : Listes et Dictionnaires',
    category: 'cours',
    cohortYear: '2024-2025',
    fileType: 'markdown',
    fileName: 'cours01_listes.md',
    content: 'Compréhensions de listes en Python.',
    summaryFr: 'Bases des collections Python.',
    ownerId: 'seed',
    ownerName: 'Délégation DA2I',
    visibility: 'cohort',
    createdAtMs: 1000,
  },
  {
    id: 'm3',
    moduleId: 'java',
    title: 'TD 01 : Héritage',
    category: 'td',
    cohortYear: '2025-2026',
    fileType: 'code',
    fileName: 'Compte.java',
    content: 'public class Compte {}',
    summaryFr: 'Classes et héritage.',
    ownerId: 'seed',
    ownerName: 'Délégation DA2I',
    visibility: 'cohort',
    createdAtMs: 3000,
  },
];

test('filterMaterials filters by module, category, cohort, and search query', () => {
  const pythonAll = filterMaterials(sampleMaterials, {
    moduleId: 'python',
    category: 'all',
    cohortYear: 'all',
    searchQuery: '',
  });
  assert.equal(pythonAll.length, 2);
  assert.equal(pythonAll[0].id, 'm1');

  const pythonTd = filterMaterials(sampleMaterials, {
    moduleId: 'python',
    category: 'td',
    cohortYear: '2025-2026',
    searchQuery: 'récursivité',
  });
  assert.equal(pythonTd.length, 1);
  assert.equal(pythonTd[0].id, 'm1');
});

test('groupModulesByCode orders C14L231..C14L234 buckets properly', () => {
  const sampleMods: AcademicModule[] = [
    {
      id: 'python',
      moduleGroup: 'C14L232',
      moduleGroupTitleFr: 'Développement Logiciel & Web',
      credits: '3,0',
      code: 'C14L232',
      titleFr: 'Programmation Python',
      semesterFr: 'Module C14L232 · DA2I',
      programmingLang: 'python',
      descriptionFr: 'Python',
      topicsFr: ['Listes'],
    },
    {
      id: 'unix',
      moduleGroup: 'C14L231',
      moduleGroupTitleFr: 'Architecture & Systèmes',
      credits: '3,0',
      code: 'C14L231',
      titleFr: 'Projets Unix',
      semesterFr: 'Module C14L231 · DA2I',
      programmingLang: 'bash',
      descriptionFr: 'Unix',
      topicsFr: ['Shell'],
    },
  ];
  const grouped = groupModulesByCode(sampleMods);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].groupCode, 'C14L231');
  assert.equal(grouped[1].groupCode, 'C14L232');
});

test('extractCohortYears returns sorted unique cohort labels descending', () => {
  const years = extractCohortYears(sampleMaterials);
  assert.deepEqual(years, ['2025-2026', '2024-2025']);
});

test('countMaterialsByCategory counts accurately per module', () => {
  const counts = countMaterialsByCategory(sampleMaterials, 'python');
  assert.deepEqual(counts, {
    all: 2,
    cours: 1,
    td: 1,
    devoir: 0,
    examen: 0,
  });
});

test('evaluateCodeChallenge grades fill_blanks and bug_fix code slots accurately', () => {
  const challenge: CodeChallenge = {
    id: 'fb1',
    kind: 'fill_blanks',
    moduleId: 'python',
    sourceTdTitle: 'TD 03',
    languageLabel: 'python',
    promptAr: 'أكمل الكود',
    promptFr: 'Complétez le code',
    codeTemplate: 'if n ___1___ 0:\n    return ___2___',
    correctTokens: ['==', '1'],
    wordBank: ['==', '!=', '1', '0'],
    explanationAr: 'حالة الأساس للعامل n == 0 ترجع 1.',
    explanationFr: 'Le cas de base pour factorielle(0) retourne 1.',
  };

  const incomplete = evaluateCodeChallenge(challenge, ['==', null]);
  assert.equal(incomplete.isCorrect, false);
  assert.equal(incomplete.filledCount, 1);
  assert.deepEqual(incomplete.perBlankCorrect, [true, false]);

  const complete = evaluateCodeChallenge(challenge, ['==', '1']);
  assert.equal(complete.isCorrect, true);
  assert.deepEqual(complete.perBlankCorrect, [true, true]);

  const bugFix: CodeChallenge = {
    ...challenge,
    id: 'bf1',
    kind: 'bug_fix',
    buggyCode: 'if n != 0:\n    return 0',
  };
  assert.equal(evaluateCodeChallenge(bugFix, ['==', '1']).isCorrect, true);
  assert.equal(evaluateCodeChallenge(bugFix, ['!=', '0']).isCorrect, false);
});

test('parseCodeTemplateBlanks splits text and blank indices cleanly', () => {
  const segments = parseCodeTemplateBlanks('for i in ___1___(len(___2___)):');
  assert.equal(segments.length, 5);
  assert.deepEqual(segments[1], { type: 'blank', value: '___1___', blankIndex: 0 });
  assert.deepEqual(segments[3], { type: 'blank', value: '___2___', blankIndex: 1 });
});

test('resolveChallengeTexts defaults to French and switches to Arabic when translation is toggled', () => {
  const sample = {
    promptFr: 'Complétez la requête SQL pour filtrer les étudiants admis.',
    promptAr: 'أكمل استعلام SQL لتصفية الطلبة الناجحين.',
    explanationFr: 'La clause WHERE filtre les lignes avant le regroupement.',
    explanationAr: 'تُستعمل WHERE لتصفية الأسطر حسب الشرط المطلوب.',
  };

  const frDefault = resolveChallengeTexts(sample, false);
  assert.equal(frDefault.promptText, sample.promptFr);
  assert.equal(frDefault.explanationText, sample.explanationFr);
  assert.equal(frDefault.isArabic, false);

  const arTranslated = resolveChallengeTexts(sample, true);
  assert.equal(arTranslated.promptText, sample.promptAr);
  assert.equal(arTranslated.explanationText, sample.explanationAr);
  assert.equal(arTranslated.isArabic, true);
});

test('countMindMapNodes counts root, branches, and subtopics', () => {
  const map: MindMapData = {
    moduleId: 'python',
    rootLabel: 'Python',
    rootNote: 'Core',
    branches: [
      {
        id: 'b1',
        label: 'Listes',
        note: 'Mutable',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 's1', label: 'Slice', note: 'a[1:3]' },
          { id: 's2', label: 'Append', note: 'O(1)' },
        ],
      },
    ],
  };
  assert.equal(countMindMapNodes(map), 4);
});

test('toggleIdInList adds and removes IDs while respecting max limit', () => {
  let list = toggleIdInList([], 'c1');
  assert.deepEqual(list, ['c1']);
  list = toggleIdInList(list, 'c2');
  assert.deepEqual(list, ['c1', 'c2']);
  list = toggleIdInList(list, 'c1');
  assert.deepEqual(list, ['c2']);
});

test('sanitizeFileName replaces unsafe characters', () => {
  assert.equal(sanitizeFileName('TD 03 (Récursivité).py'), 'TD_03__R_cursivit__.py');
});

test('findPdfHeaderOffset and normalizePdfBytes accept standard and BOM-prefixed PDFs and reject HTML/JSON', () => {
  const clean = new TextEncoder().encode('%PDF-1.7\n...');
  assert.equal(findPdfHeaderOffset(clean), 0);
  assert.equal(normalizePdfBytes(clean)?.length, clean.length);

  const bomPrefixed = new Uint8Array([0xef, 0xbb, 0xbf, 0x0a, ...clean]);
  assert.equal(findPdfHeaderOffset(bomPrefixed), 4);
  const normalized = normalizePdfBytes(bomPrefixed);
  assert.ok(normalized);
  assert.equal(new TextDecoder().decode(normalized.slice(0, 5)), '%PDF-');

  const htmlError = new TextEncoder().encode('<!doctype html><html>404</html>');
  assert.equal(findPdfHeaderOffset(htmlError), -1);
  assert.equal(normalizePdfBytes(htmlError), null);
});

test('removeMaterialById removes matching material without mutating input', () => {
  const remaining = removeMaterialById(sampleMaterials, 'm2');
  assert.equal(remaining.length, 2);
  assert.deepEqual(
    remaining.map((m) => m.id),
    ['m1', 'm3']
  );
  assert.equal(sampleMaterials.length, 3);
  assert.equal(removeMaterialById(sampleMaterials, 'nonexistent').length, 3);
});

test('extractUploadedPdfFileName validates safe /api/files/*.pdf routes only', () => {
  assert.equal(extractUploadedPdfFileName('/api/files/pdf_123_abc.pdf'), 'pdf_123_abc.pdf');
  assert.equal(extractUploadedPdfFileName('/api/files/../secret.pdf'), null);
  assert.equal(extractUploadedPdfFileName('https://evil.com/x.pdf'), null);
  assert.equal(extractUploadedPdfFileName(undefined), null);
});

test('upsertMaterials updates existing items and prepends batches without duplicates', () => {
  const editedM1: CohortMaterial = {
    ...sampleMaterials[0],
    title: 'TD 03 : Récursivité (Corrigé)',
    category: 'devoir',
  };
  const addedM4: CohortMaterial = {
    ...sampleMaterials[1],
    id: 'm4',
    title: 'Cours 02 : Tuples',
    createdAtMs: 5000,
  };
  const updated = upsertMaterials(sampleMaterials, [addedM4, editedM1]);
  assert.equal(updated.length, 4);
  assert.equal(updated[0].id, 'm4');
  assert.equal(updated[1].id, 'm1');
  assert.equal(updated[1].title, 'TD 03 : Récursivité (Corrigé)');
  assert.equal(updated[1].category, 'devoir');
});

test('deriveTitleFromFileName strips extension and formats separators cleanly', () => {
  assert.equal(deriveTitleFromFileName('Devoir_01-Logique_Combinatoire.pdf'), 'Devoir 01 Logique Combinatoire');
  assert.equal(deriveTitleFromFileName('td02.py'), 'td02');
});

test('selectMindMapSourceMaterials prefers Cours, falls back to TD, and returns none when empty', () => {
  const pySelection = selectMindMapSourceMaterials(sampleMaterials, 'python');
  assert.equal(pySelection.sourceKind, 'cours');
  assert.equal(pySelection.files.length, 1);
  assert.equal(pySelection.files[0].id, 'm2');

  const javaSelection = selectMindMapSourceMaterials(sampleMaterials, 'java');
  assert.equal(javaSelection.sourceKind, 'td');
  assert.equal(javaSelection.files.length, 1);
  assert.equal(javaSelection.files[0].id, 'm3');

  const sqlSelection = selectMindMapSourceMaterials(sampleMaterials, 'sql');
  assert.equal(sqlSelection.sourceKind, 'none');
  assert.equal(sqlSelection.files.length, 0);
});

test('selectTestMeSourceMaterials returns strictly TD files and selectFlashcardSourceMaterials returns module files', () => {
  const pyTds = selectTestMeSourceMaterials(sampleMaterials, 'python');
  assert.equal(pyTds.length, 1);
  assert.equal(pyTds[0].category, 'td');

  const emptyTds = selectTestMeSourceMaterials(sampleMaterials, 'sql');
  assert.equal(emptyTds.length, 0);

  assert.equal(selectFlashcardSourceMaterials(sampleMaterials, 'python').length, 2);
  assert.equal(selectFlashcardSourceMaterials(sampleMaterials, 'sql').length, 0);
});

test('sortStudyTasks and computeTaskCompletionStats order pending tasks first and compute accurate progress', () => {
  const tasks: StudyTaskItem[] = [
    {
      id: 't1',
      moduleId: 'sql',
      title: 'Done task',
      dueDate: '2026-12-10',
      priority: 'high',
      kind: 'cours',
      completed: true,
      createdAtMs: 1,
    },
    {
      id: 't2',
      moduleId: 'python',
      title: 'Later task',
      dueDate: '2026-12-15',
      dueTime: '14:00',
      priority: 'normal',
      kind: 'td',
      completed: false,
      createdAtMs: 2,
    },
    {
      id: 't3',
      moduleId: 'java',
      title: 'Urgent today',
      dueDate: '2026-12-12',
      dueTime: '10:00',
      priority: 'high',
      kind: 'examen',
      completed: false,
      createdAtMs: 3,
    },
  ];
  const sorted = sortStudyTasks(tasks);
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['t3', 't2', 't1']
  );
  assert.deepEqual(computeTaskCompletionStats(tasks), {
    total: 3,
    completed: 1,
    pending: 2,
    pct: 33,
  });
});

test('selectPodcastSourceMaterials prioritizes Cours before TD and returns empty for empty modules', () => {
  const pyPodcastSources = selectPodcastSourceMaterials(sampleMaterials, 'python');
  assert.equal(pyPodcastSources.length, 2);
  assert.equal(pyPodcastSources[0].category, 'cours');
  assert.equal(pyPodcastSources[1].category, 'td');
  assert.equal(selectPodcastSourceMaterials(sampleMaterials, 'sql').length, 0);
});

test('computePodcastTurnWindows and findActivePodcastTurnIndex map playback time accurately', () => {
  const turns = [
    { textFr: 'Short turn.', textAr: 'جملة قصيرة' },
    { textFr: 'Much longer technical explanation of recursive functions and stack frames.', textAr: 'شرح مطول للدوال العودية وإطارات المكدس في الذاكرة' },
  ];
  const windows = computePodcastTurnWindows(turns, 'fr', 100);
  assert.equal(windows.length, 2);
  assert.equal(windows[0].startSec, 0);
  assert.ok(windows[0].endSec > 10 && windows[0].endSec < 35);
  assert.equal(windows[1].endSec, 100);

  assert.equal(findActivePodcastTurnIndex(windows, 0), 0);
  assert.equal(findActivePodcastTurnIndex(windows, windows[0].endSec + 1), 1);
  assert.equal(findActivePodcastTurnIndex(windows, 200), 1);
});

test('isAdminEmail recognizes verified admin email case-insensitively and rejects unverified or other emails', () => {
  assert.equal(isAdminEmail(ADMIN_EMAIL, true), true);
  assert.equal(isAdminEmail('MedSaleh2217@gmail.com ', true), true);
  assert.equal(isAdminEmail(ADMIN_EMAIL, false), false);
  assert.equal(isAdminEmail('student@univ.mr', true), false);
  assert.equal(isAdminEmail(null, true), false);
});

test('canViewMaterial and canManageMaterial enforce moderation visibility and permissions', () => {
  const approvedCohort = { visibility: 'cohort' as const, status: 'approved' as const, ownerId: 'u1' };
  const pendingStudent = { visibility: 'cohort' as const, status: 'pending' as const, ownerId: 'u1' };
  const rejectedStudent = { visibility: 'cohort' as const, status: 'rejected' as const, ownerId: 'u1' };

  assert.equal(canViewMaterial(approvedCohort, null, false), true);
  assert.equal(canViewMaterial(pendingStudent, null, false), false);
  assert.equal(canViewMaterial(pendingStudent, 'u2', false), false);
  assert.equal(canViewMaterial(pendingStudent, 'u1', false), true);
  assert.equal(canViewMaterial(pendingStudent, 'adminUid', true), true);
  assert.equal(canViewMaterial(rejectedStudent, 'u2', false), false);

  assert.equal(canManageMaterial(approvedCohort, 'u1', false), false);
  assert.equal(canManageMaterial(pendingStudent, 'u1', false), true);
  assert.equal(canManageMaterial(pendingStudent, 'u2', false), false);
  assert.equal(canManageMaterial(approvedCohort, 'adminUid', true), true);
  assert.equal(canDeleteMaterial(false), false);
  assert.equal(canDeleteMaterial(true), true);
});

test('partitionMaterialsByStatus groups pending, approved, and rejected submissions cleanly', () => {
  const partitioned = partitionMaterialsByStatus([
    { ...sampleMaterials[0], status: 'pending' },
    { ...sampleMaterials[1], status: 'approved' },
    { ...sampleMaterials[2], status: 'rejected' },
  ]);
  assert.equal(partitioned.pending.length, 1);
  assert.equal(partitioned.approved.length, 1);
  assert.equal(partitioned.rejected.length, 1);
});

test('splitBase64IntoChunks and joinBase64Chunks roundtrip cleanly', () => {
  const payload = 'A'.repeat(2500) + 'B'.repeat(1200);
  const chunks = splitBase64IntoChunks(payload, 1024);
  assert.equal(chunks.length, 4);
  assert.equal(joinBase64Chunks(chunks), payload);
});

test('resolvePodcastAudioForLang and mergePodcastAudioResult isolate French and Arabic audio tracks properly', () => {
  const legacyFrEpisode = {
    id: 'pod_1',
    moduleId: 'python',
    engine: 'gemini' as const,
    modelUsed: 'gemini-3.5-flash-lite',
    titleFr: 'Python',
    titleAr: 'بايثون',
    overviewFr: 'Aperçu',
    overviewAr: 'ملخص',
    sourceTitles: ['Cours 1'],
    turns: [],
    keyTakeawaysFr: [],
    keyTakeawaysAr: [],
    audioUrl: '/api/files/audio/fr.wav',
    audioModel: 'gemini-3.8-flash-tts',
    createdAtMs: 1000,
  };

  assert.deepEqual(resolvePodcastAudioForLang(legacyFrEpisode, 'fr'), {
    audioUrl: '/api/files/audio/fr.wav',
    audioModel: 'gemini-3.8-flash-tts',
  });
  assert.deepEqual(resolvePodcastAudioForLang(legacyFrEpisode, 'ar'), {});

  const withArabicAdded = mergePodcastAudioResult(
    legacyFrEpisode,
    'ar',
    '/api/files/audio/ar.wav',
    'gemini-3.8-flash-lite-tts'
  );

  assert.deepEqual(resolvePodcastAudioForLang(withArabicAdded, 'fr'), {
    audioUrl: '/api/files/audio/fr.wav',
    audioModel: 'gemini-3.8-flash-tts',
  });
  assert.deepEqual(resolvePodcastAudioForLang(withArabicAdded, 'ar'), {
    audioUrl: '/api/files/audio/ar.wav',
    audioModel: 'gemini-3.8-flash-lite-tts',
  });
});

test('isMistralTierOrAccessError classifies subscription tier and HTTP access errors accurately', () => {
  assert.equal(
    isMistralTierOrAccessError(400, 'This model is not available in your subscription tier'),
    true
  );
  assert.equal(isMistralTierOrAccessError(403, 'Forbidden'), true);
  assert.equal(isMistralTierOrAccessError(500, 'This model is not available in your subscription tier'), true);
  assert.equal(isMistralTierOrAccessError(500, 'Internal server error'), false);
});

test('buildMistralCandidateModels filters non-chat models and prioritizes tier-enabled chat models', () => {
  assert.deepEqual(
    buildMistralCandidateModels([
      'mistral-embed',
      'mistral-ocr-latest',
      'ministral-8b-latest',
      'mistral-small-2506',
      'mistral-small-latest',
      'voxtral-mini-latest',
    ]),
    ['mistral-small-latest', 'ministral-8b-latest', 'mistral-small-2506']
  );

  const fallbackList = buildMistralCandidateModels([]);
  assert.ok(fallbackList.includes('mistral-small-latest'));
  assert.ok(fallbackList.includes('open-mistral-nemo'));
});

test('resolvePodcastAudioPayload uses inline WAV data URL on serverless when within size limit', () => {
  const smallAudio = 'AAAA'.repeat(100);
  assert.deepEqual(
    resolvePodcastAudioPayload(smallAudio, {
      isServerless: true,
      audioFileName: 'pod.wav',
    }),
    {
      inlineDataUrl: `data:audio/wav;base64,${smallAudio}`,
      writeFileName: null,
    }
  );

  assert.deepEqual(
    resolvePodcastAudioPayload(smallAudio, {
      isServerless: false,
      audioFileName: 'pod.wav',
    }),
    {
      inlineDataUrl: null,
      writeFileName: 'pod.wav',
    }
  );

  assert.deepEqual(
    resolvePodcastAudioPayload(smallAudio, {
      isServerless: true,
      audioFileName: 'pod.wav',
      maxInlineBase64Chars: 50,
    }),
    {
      inlineDataUrl: null,
      writeFileName: 'pod.wav',
    }
  );
});

test('canIncludePdfBase64InRequest enforces Vercel 4.5MB safe request budget', () => {
  assert.equal(estimateBase64Length(300), 400);
  assert.equal(canIncludePdfBase64InRequest(1_000_000, 0), true);
  assert.equal(canIncludePdfBase64InRequest(2_500_000, 0), false);
  assert.equal(canIncludePdfBase64InRequest(1_000_000, 2_000_000), false);
});

test('parseSafeJsonText handles valid JSON and Vercel 413 plain text gracefully', () => {
  const valid = parseSafeJsonText('{"ok":true}', 200);
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.data, { ok: true });

  const tooLarge = parseSafeJsonText('Request Entity Too Large', 413);
  assert.equal(tooLarge.ok, false);
  assert.equal(tooLarge.data, null);
  assert.ok(tooLarge.errorMessage?.includes('4.5 MB'));
});

test('sanitizeScheduleTime normalizes HH:MM times and groupTasksByScheduleDay orders daily slots chronologically', () => {
  assert.equal(sanitizeScheduleTime('9:05'), '09:05');
  assert.equal(sanitizeScheduleTime('18:30'), '18:30');
  assert.equal(sanitizeScheduleTime('25:99'), undefined);

  const grouped = groupTasksByScheduleDay([
    {
      id: 'a',
      moduleId: 'python',
      title: 'Evening review',
      dueDate: '2026-12-15',
      dueTime: '19:00',
      priority: 'high',
      kind: 'td',
      completed: false,
      createdAtMs: 1,
    },
    {
      id: 'b',
      moduleId: 'sql',
      title: 'Morning review',
      dueDate: '2026-12-15',
      dueTime: '09:00',
      priority: 'medium',
      kind: 'cours',
      completed: false,
      createdAtMs: 2,
    },
    {
      id: 'c',
      moduleId: 'java',
      title: 'Next day',
      dueDate: '2026-12-16',
      dueTime: '14:00',
      priority: 'normal',
      kind: 'revision',
      completed: false,
      createdAtMs: 3,
    },
  ]);

  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].dateIso, '2026-12-15');
  assert.deepEqual(
    grouped[0].tasks.map((t) => t.id),
    ['b', 'a']
  );
  assert.equal(grouped[1].dateIso, '2026-12-16');
});

test('extractCleanAiErrorMessage parses JSON API error payloads instead of hiding them', () => {
  assert.equal(
    extractCleanAiErrorMessage('{"error":{"code":400,"message":"API key not valid."}}'),
    'API key not valid.'
  );
  assert.equal(extractCleanAiErrorMessage('Simple error'), 'Simple error');
});

test('image helpers detect JPEG/PNG/WebP filenames, magic bytes, and corrupted UTF-8 binary text', () => {
  assert.equal(isImageFileName('Examen 2024.jpeg'), true);
  assert.equal(isImageFileName('td1.JPG'), true);
  assert.equal(isImageFileName('cours.pdf'), false);
  assert.equal(detectImageMimeFromFileName('scan.webp'), 'image/webp');

  assert.equal(detectImageMimeFromBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(
    detectImageMimeFromBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/png'
  );
  assert.equal(detectImageMimeFromBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46])), null);

  assert.equal(isCorruptedBinaryText('\uFFFD\uFFFD\uFFFD\uFFFD\x00\x10JFIF\x00\x01\x01'), true);
  assert.equal(isCorruptedBinaryText('SELECT * FROM Etudiant WHERE id = 1;\n-- شرح عربي'), false);
  assert.equal(
    isImageMaterialRecord({ fileType: 'text', fileName: 'TD1.jpeg' }),
    true
  );
});

test('clampQuestionCount enforces min/max bounds and safe numeric fallback', () => {
  assert.equal(clampQuestionCount(5, 1, 12, 4), 5);
  assert.equal(clampQuestionCount(0, 1, 12, 4), 1);
  assert.equal(clampQuestionCount(99, 1, 12, 4), 12);
  assert.equal(clampQuestionCount('invalid', 1, 12, 4), 4);
  assert.equal(clampQuestionCount(undefined, 1, 20, 6), 6);
});

test('dedupeGeneratedChallenges removes duplicate prompts, duplicate templates, and previously asked prompts', () => {
  const candidates = [
    {
      promptFr: 'Complétez la requête SELECT sur Etudiant.',
      codeTemplate: 'SELECT ___1___ FROM Etudiant;',
    },
    {
      promptFr: 'Complétez la requête SELECT sur Etudiant!',
      codeTemplate: 'SELECT ___1___ FROM Prof;',
    },
    {
      promptFr: 'Écrivez une jointure interne entre Cours et Note.',
      codeTemplate: 'SELECT * FROM Cours ___1___ Note ON Cours.id = Note.cours_id;',
    },
    {
      promptFr: 'Autre formulation sur la jointure Cours/Note.',
      codeTemplate: 'SELECT * FROM Cours ___1___ Note ON Cours.id = Note.cours_id;',
    },
    {
      promptFr: 'Déclencheur BEFORE INSERT sur Note.',
      codeTemplate: 'CREATE ___1___ trg_note BEFORE INSERT ON Note;',
    },
  ];

  const deduped = dedupeGeneratedChallenges(candidates, [
    'Déclencheur BEFORE INSERT sur Note.',
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].codeTemplate, 'SELECT ___1___ FROM Etudiant;');
  assert.equal(
    deduped[1].codeTemplate,
    'SELECT * FROM Cours ___1___ Note ON Cours.id = Note.cours_id;'
  );
});


test('resolveSelectedMaterials handles single, multiple, empty fallback, and all selections', () => {
  const td1 = sampleMaterials[0];
  const cours1 = sampleMaterials[1];
  const files = [td1, cours1];

  assert.deepEqual(
    resolveSelectedMaterials(files, ['m1']).map((f) => f.id),
    ['m1']
  );
  assert.deepEqual(
    resolveSelectedMaterials(files, ['m1', 'm2']).map((f) => f.id),
    ['m1', 'm2']
  );
  assert.deepEqual(
    resolveSelectedMaterials(files, [], true).map((f) => f.id),
    ['m1', 'm2']
  );
  assert.deepEqual(resolveSelectedMaterials(files, [], false), []);
});

test('filterChallengesBySelectedMaterials filters by sourceMaterialIds and falls back to sourceTdTitle', () => {
  const td1: CohortMaterial = { ...sampleMaterials[0], id: 'td1', title: 'TD 01 : SQL Joins' };
  const td2: CohortMaterial = { ...sampleMaterials[0], id: 'td2', title: 'TD 02 : Triggers' };
  const baseChallenge: Omit<CodeChallenge, 'id' | 'sourceTdTitle' | 'sourceMaterialIds'> = {
    kind: 'fill_blanks',
    moduleId: 'sql',
    languageLabel: 'sql',
    promptAr: 'أكمل',
    promptFr: 'Complétez',
    codeTemplate: 'SELECT ___1___ FROM R',
    correctTokens: ['*'],
    wordBank: ['*', 'id', 'name'],
    explanationAr: 'شرح',
    explanationFr: 'Explication',
  };

  const c1: CodeChallenge = {
    ...baseChallenge,
    id: 'c1',
    sourceTdTitle: 'TD 01 : SQL Joins',
    sourceMaterialIds: ['td1'],
  };
  const c2: CodeChallenge = {
    ...baseChallenge,
    id: 'c2',
    sourceTdTitle: 'TD 02 : Triggers',
    sourceMaterialIds: ['td2'],
  };
  const legacyC1: CodeChallenge = {
    ...baseChallenge,
    id: 'c3',
    sourceTdTitle: 'TD 01 : SQL Joins',
  };

  assert.deepEqual(
    filterChallengesBySelectedMaterials([c1, c2, legacyC1], [td1]).map((c) => c.id),
    ['c1', 'c3']
  );
  assert.deepEqual(
    filterChallengesBySelectedMaterials([c1, c2, legacyC1], [td2]).map((c) => c.id),
    ['c2']
  );
  assert.deepEqual(
    filterChallengesBySelectedMaterials([c1, c2, legacyC1], [td1, td2]).map((c) => c.id),
    ['c1', 'c2', 'c3']
  );
});

test('SM-2 spaced repetition computes intervals for hard, medium, easy and orders due cards first', () => {
  const now = 1_700_000_000_000;
  const hardRec = computeNextCardSchedule('c1', 'hard', undefined, now);
  assert.equal(hardRec.intervalDays, 0);
  assert.equal(hardRec.repetitions, 0);
  assert.equal(hardRec.mistakeCount, 1);

  const med1 = computeNextCardSchedule('c2', 'medium', undefined, now);
  assert.equal(med1.intervalDays, 1);
  const med2 = computeNextCardSchedule('c2', 'medium', med1, now + 86_400_000);
  assert.equal(med2.intervalDays, 3);

  const easy1 = computeNextCardSchedule('c3', 'easy', undefined, now);
  assert.equal(easy1.intervalDays, 4);
  const easy2 = computeNextCardSchedule('c3', 'easy', easy1, now + 4 * 86_400_000);
  assert.equal(easy2.intervalDays, 7);

  const cards = [
    { id: 'c3', frontFr: 'Easy', backAr: 'سهل', backFr: 'Facile', sourceRef: 'Cours' },
    { id: 'c2', frontFr: 'Med', backAr: 'متوسط', backFr: 'Moyen', sourceRef: 'Cours' },
    { id: 'c1', frontFr: 'Hard', backAr: 'صعب', backFr: 'Difficile', sourceRef: 'TD' },
    { id: 'c4', frontFr: 'New', backAr: 'جديد', backFr: 'Nouveau', sourceRef: 'TD' },
  ];
  const map = { c1: hardRec, c2: med2, c3: easy2 };
  const ordered = orderFlashcardsForReview(cards, map, now + 60_000);
  assert.equal(ordered[0].id, 'c1');
  assert.equal(ordered[1].id, 'c4');
  assert.equal(countDueFlashcards(cards, map, now + 60_000), 2);
});

test('recordChallengeAttempt and computeModuleReadiness detect untested files and weak topics accurately', () => {
  const challenge1: CodeChallenge = {
    id: 'ch1',
    kind: 'fill_blanks',
    moduleId: 'python',
    sourceTdTitle: 'TD 03 : Récursivité',
    sourceMaterialIds: ['m1'],
    topicTag: 'Récursivité',
    languageLabel: 'python',
    promptAr: 'أكمل',
    promptFr: 'Complétez',
    codeTemplate: 'return ___1___',
    correctTokens: ['0'],
    wordBank: ['0', '1'],
    explanationAr: 'شرح',
    explanationFr: 'Explication',
  };

  let telemetry = recordChallengeAttempt(undefined, challenge1, false, 1000);
  assert.deepEqual(telemetry.testedMaterialIds, ['m1']);
  assert.deepEqual(telemetry.mistakeChallengeIds, ['ch1']);
  assert.equal(telemetry.topicMistakes['Récursivité'], 1);

  telemetry = recordChallengeAttempt(telemetry, challenge1, true, 2000);
  assert.deepEqual(telemetry.mistakeChallengeIds, []);
  assert.equal(telemetry.topicMistakes['Récursivité'], 1);

  const readiness = computeModuleReadiness({
    moduleId: 'python',
    materials: sampleMaterials,
    challenges: [challenge1],
    cards: [
      { id: 'f1', frontFr: 'Q1', backAr: 'ج1', backFr: 'R1', sourceRef: 'Cours 01' },
    ],
    notes: [],
    progress: { masteredCardIds: ['f1'], solvedChallengeIds: ['ch1'] },
    telemetry,
  });

  assert.equal(readiness.testedMaterialsCount, 1);
  assert.equal(readiness.untestedMaterials.length, 1);
  assert.equal(readiness.untestedMaterials[0].id, 'm2');
  assert.equal(readiness.weakTopics[0].topic, 'Récursivité');
  assert.ok(readiness.scorePct >= 60 && readiness.scorePct <= 85);
});

test('buildModuleCheatSheetData prioritizes hard cards and mistake challenges first', () => {
  const cards = [
    { id: 'f_easy', frontFr: 'Easy', backAr: 'سهل', backFr: 'Facile', sourceRef: 'Cours' },
    { id: 'f_hard', frontFr: 'Hard', backAr: 'صعب', backFr: 'Difficile', sourceRef: 'TD' },
  ];
  const scheduleMap = {
    f_easy: computeNextCardSchedule('f_easy', 'easy'),
    f_hard: computeNextCardSchedule('f_hard', 'hard'),
  };
  const chOk: CodeChallenge = {
    id: 'ok',
    kind: 'fill_blanks',
    moduleId: 'python',
    sourceTdTitle: 'TD 01',
    languageLabel: 'python',
    promptAr: 'س',
    promptFr: 'Q',
    codeTemplate: 'x = ___1___',
    correctTokens: ['1'],
    wordBank: ['1'],
    explanationAr: 'ش',
    explanationFr: 'E',
  };
  const chErr: CodeChallenge = { ...chOk, id: 'err' };
  const sheet = buildModuleCheatSheetData({
    moduleId: 'python',
    notes: [],
    cards,
    challenges: [chOk, chErr],
    mindMap: null,
    scheduleMap,
    telemetry: {
      testedMaterialIds: [],
      attemptedChallengeIds: ['err'],
      mistakeChallengeIds: ['err'],
      topicMistakes: {},
    },
  });

  assert.equal(sheet.priorityCards[0].card.id, 'f_hard');
  assert.equal(sheet.priorityCards[0].difficulty, 'hard');
  assert.equal(sheet.keyChallenges[0].challenge.id, 'err');
  assert.equal(sheet.keyChallenges[0].isMistake, true);
});

test('FOCUS_TIMER_PRESETS_MINUTES includes 20, 25, 30, 45, 60 and clampFocusDurationMinutes validates custom durations', () => {
  assert.deepEqual([...FOCUS_TIMER_PRESETS_MINUTES], [20, 25, 30, 45, 60]);
  assert.equal(clampFocusDurationMinutes(20), 20);
  assert.equal(clampFocusDurationMinutes(60), 60);
  assert.equal(clampFocusDurationMinutes(0), 1);
  assert.equal(clampFocusDurationMinutes(500), 180);
  assert.equal(clampFocusDurationMinutes('bad'), 25);
});

test('findDueUnnotifiedTasks detects due pending tasks cleanly and buildScheduledTaskNotification formats linked file/TD/flashcard messages', () => {
  const scheduled = new Date(2026, 11, 17, 14, 30, 0, 0).getTime();
  assert.equal(parseTaskScheduledTimestampMs('2026-12-17', '14:30'), scheduled);
  assert.equal(parseTaskScheduledTimestampMs('2026-02-31', '14:30'), null);

  const tasks: StudyTaskItem[] = [
    {
      id: 'due_td',
      moduleId: 'python',
      title: 'حل تمرين التكرار',
      dueDate: '2026-12-17',
      dueTime: '14:30',
      priority: 'high',
      kind: 'td',
      targetType: 'td',
      targetMaterialId: 'm1',
      targetMaterialTitle: 'TD 03 : Récursivité',
      notifyOnDevice: true,
      completed: false,
      createdAtMs: 1,
    },
    {
      id: 'already_notified',
      moduleId: 'python',
      title: 'مراجعة البطاقات',
      dueDate: '2026-12-17',
      dueTime: '14:15',
      priority: 'medium',
      kind: 'revision',
      targetType: 'flashcards',
      completed: false,
      createdAtMs: 2,
    },
    {
      id: 'future_task',
      moduleId: 'sql',
      title: 'مراجعة SQL',
      dueDate: '2026-12-17',
      dueTime: '16:00',
      priority: 'normal',
      kind: 'cours',
      completed: false,
      createdAtMs: 3,
    },
  ];

  const dueNow = findDueUnnotifiedTasks(tasks, ['already_notified'], scheduled + 60_000);
  assert.deepEqual(
    dueNow.map((t) => t.id),
    ['due_td']
  );

  const msgArTd = buildScheduledTaskNotification(tasks[0], 'Programmation Python', 'ar');
  assert.ok(msgArTd.title.includes('TD 03 : Récursivité'));
  assert.ok(msgArTd.body.includes('Programmation Python'));

  const msgFrCards = buildScheduledTaskNotification(tasks[1], 'Programmation Python', 'fr');
  assert.ok(msgFrCards.title.includes('flashcards'));
});









