import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePodcastTurnWindows,
  computeTaskCompletionStats,
  countMaterialsByCategory,
  countMindMapNodes,
  deriveTitleFromFileName,
  evaluateCodeChallenge,
  extractCohortYears,
  extractUploadedPdfFileName,
  filterMaterials,
  findActivePodcastTurnIndex,
  groupModulesByCode,
  parseCodeTemplateBlanks,
  removeMaterialById,
  resolveChallengeTexts,
  sanitizeFileName,
  selectFlashcardSourceMaterials,
  selectMindMapSourceMaterials,
  selectPodcastSourceMaterials,
  selectTestMeSourceMaterials,
  sortStudyTasks,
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
