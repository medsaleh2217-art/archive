import type { PythonSfxKind } from '../utils/pythonSfx';

export type CompareAccent = 'rose' | 'amber' | 'emerald' | 'sky';

export interface CompareCardDef {
  id: string;
  label: string;
  accent: CompareAccent;
  codeLines: string[];
  varLabel?: string;
  takeawayEn: string;
  takeawayAr: string;
}

export interface CompareCardState {
  activeLine?: number;
  lineTone?: 'default' | 'rose' | 'amber' | 'emerald' | 'sky';
  varValue?: string;
  condText?: string;
  condOk?: boolean;
  statusTag?: string;
  statusTone?: 'rose' | 'amber' | 'emerald';
  jumpArrow?: boolean;
  outputs: string[];
  outputTone?: 'emerald' | 'rose' | 'amber' | 'sky';
}

export interface CompareStep {
  durationMs: number;
  sfx: PythonSfxKind;
  activeCardId?: string;
  showTakeawayIds?: string[];
  cards: Record<string, CompareCardState>;
}

export interface PythonCompareLesson {
  id: string;
  chipLabel: string;
  titleAr: string;
  titleEn: string;
  subtitleEn: string;
  subtitleAr: string;
  cards: CompareCardDef[];
  steps: CompareStep[];
}

function buildBreakContinuePass(): PythonCompareLesson {
  const cards: CompareCardDef[] = [
    {
      id: 'break',
      label: 'break',
      accent: 'rose',
      codeLines: [
        'for i in range(1, 6):',
        '    if i == 3:',
        '        break',
        '    print(i)',
      ],
      varLabel: 'i',
      takeawayEn: 'stops the whole loop',
      takeawayAr: 'تُوقف الحلقة كلها فوراً',
    },
    {
      id: 'continue',
      label: 'continue',
      accent: 'amber',
      codeLines: [
        'for i in range(1, 6):',
        '    if i == 3:',
        '        continue',
        '    print(i)',
      ],
      varLabel: 'i',
      takeawayEn: 'skips only this round',
      takeawayAr: 'تتخطى هذه الدورة فقط',
    },
    {
      id: 'pass',
      label: 'pass',
      accent: 'emerald',
      codeLines: [
        'for i in range(1, 6):',
        '    if i == 3:',
        '        pass',
        '    print(i)',
      ],
      varLabel: 'i',
      takeawayEn: 'does nothing at all',
      takeawayAr: 'لا تفعل أي شيء',
    },
  ];

  const base = (
    breakState: CompareCardState,
    contState: CompareCardState,
    passState: CompareCardState,
  ) => ({
    break: breakState,
    continue: contState,
    pass: passState,
  });

  const empty: CompareCardState = { outputs: [] };
  const bDone: CompareCardState = {
    varValue: '3',
    statusTag: 'stopped',
    statusTone: 'rose',
    outputs: ['1', '2'],
  };
  const cDone: CompareCardState = {
    varValue: '5',
    outputs: ['1', '2', '4', '5'],
  };
  const pDone: CompareCardState = {
    varValue: '5',
    outputs: ['1', '2', '3', '4', '5'],
  };

  const steps: CompareStep[] = [
    // break loop
    { durationMs: 520, sfx: 'step', activeCardId: 'break', cards: base({ activeLine: 1, varValue: '1', outputs: [] }, empty, empty) },
    { durationMs: 520, sfx: 'condFalse', activeCardId: 'break', cards: base({ activeLine: 2, varValue: '1', condText: '1 == 3', condOk: false, outputs: [] }, empty, empty) },
    { durationMs: 520, sfx: 'output', activeCardId: 'break', cards: base({ activeLine: 4, varValue: '1', outputs: ['1'] }, empty, empty) },
    { durationMs: 480, sfx: 'step', activeCardId: 'break', cards: base({ activeLine: 1, varValue: '2', outputs: ['1'] }, empty, empty) },
    { durationMs: 500, sfx: 'condFalse', activeCardId: 'break', cards: base({ activeLine: 2, varValue: '2', condText: '2 == 3', condOk: false, outputs: ['1'] }, empty, empty) },
    { durationMs: 500, sfx: 'output', activeCardId: 'break', cards: base({ activeLine: 4, varValue: '2', outputs: ['1', '2'] }, empty, empty) },
    { durationMs: 480, sfx: 'step', activeCardId: 'break', cards: base({ activeLine: 1, varValue: '3', outputs: ['1', '2'] }, empty, empty) },
    { durationMs: 560, sfx: 'condTrue', activeCardId: 'break', cards: base({ activeLine: 2, varValue: '3', condText: '3 == 3', condOk: true, outputs: ['1', '2'] }, empty, empty) },
    { durationMs: 760, sfx: 'stop', activeCardId: 'break', cards: base({ activeLine: 3, lineTone: 'rose', varValue: '3', statusTag: 'stopped', statusTone: 'rose', outputs: ['1', '2'] }, empty, empty) },
    { durationMs: 720, sfx: 'summary', showTakeawayIds: ['break'], cards: base(bDone, empty, empty) },

    // continue loop
    { durationMs: 460, sfx: 'whoosh', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 1, varValue: '1', outputs: [] }, empty) },
    { durationMs: 450, sfx: 'condFalse', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 2, varValue: '1', condText: '1 == 3', condOk: false, outputs: [] }, empty) },
    { durationMs: 480, sfx: 'output', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 4, varValue: '1', outputs: ['1'] }, empty) },
    { durationMs: 440, sfx: 'step', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 1, varValue: '2', outputs: ['1'] }, empty) },
    { durationMs: 440, sfx: 'condFalse', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 2, varValue: '2', condText: '2 == 3', condOk: false, outputs: ['1'] }, empty) },
    { durationMs: 460, sfx: 'output', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 4, varValue: '2', outputs: ['1', '2'] }, empty) },
    { durationMs: 460, sfx: 'step', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 1, varValue: '3', outputs: ['1', '2'] }, empty) },
    { durationMs: 520, sfx: 'condTrue', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 2, varValue: '3', condText: '3 == 3', condOk: true, outputs: ['1', '2'] }, empty) },
    { durationMs: 740, sfx: 'whoosh', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 3, lineTone: 'amber', varValue: '3', jumpArrow: true, outputs: ['1', '2'] }, empty) },
    { durationMs: 420, sfx: 'step', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 1, varValue: '4', outputs: ['1', '2'] }, empty) },
    { durationMs: 420, sfx: 'condFalse', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 2, varValue: '4', condText: '4 == 3', condOk: false, outputs: ['1', '2'] }, empty) },
    { durationMs: 460, sfx: 'output', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 4, varValue: '4', outputs: ['1', '2', '4'] }, empty) },
    { durationMs: 420, sfx: 'step', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 1, varValue: '5', outputs: ['1', '2', '4'] }, empty) },
    { durationMs: 420, sfx: 'condFalse', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 2, varValue: '5', condText: '5 == 3', condOk: false, outputs: ['1', '2', '4'] }, empty) },
    { durationMs: 480, sfx: 'output', activeCardId: 'continue', showTakeawayIds: ['break'], cards: base(bDone, { activeLine: 4, varValue: '5', outputs: ['1', '2', '4', '5'] }, empty) },
    { durationMs: 720, sfx: 'summary', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, empty) },

    // pass loop
    { durationMs: 440, sfx: 'whoosh', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 1, varValue: '1', outputs: [] }) },
    { durationMs: 420, sfx: 'condFalse', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 2, varValue: '1', condText: '1 == 3', condOk: false, outputs: [] }) },
    { durationMs: 440, sfx: 'output', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 4, varValue: '1', outputs: ['1'] }) },
    { durationMs: 420, sfx: 'step', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 1, varValue: '2', outputs: ['1'] }) },
    { durationMs: 420, sfx: 'output', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 4, varValue: '2', outputs: ['1', '2'] }) },
    { durationMs: 440, sfx: 'step', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 1, varValue: '3', outputs: ['1', '2'] }) },
    { durationMs: 520, sfx: 'condTrue', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 2, varValue: '3', condText: '3 == 3', condOk: true, outputs: ['1', '2'] }) },
    { durationMs: 580, sfx: 'step', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 3, lineTone: 'emerald', varValue: '3', outputs: ['1', '2'] }) },
    { durationMs: 480, sfx: 'output', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 4, varValue: '3', outputs: ['1', '2', '3'] }) },
    { durationMs: 420, sfx: 'step', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 1, varValue: '4', outputs: ['1', '2', '3'] }) },
    { durationMs: 440, sfx: 'output', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 4, varValue: '4', outputs: ['1', '2', '3', '4'] }) },
    { durationMs: 420, sfx: 'step', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 1, varValue: '5', outputs: ['1', '2', '3', '4'] }) },
    { durationMs: 480, sfx: 'output', activeCardId: 'pass', showTakeawayIds: ['break', 'continue'], cards: base(bDone, cDone, { activeLine: 4, varValue: '5', outputs: ['1', '2', '3', '4', '5'] }) },
    { durationMs: 1100, sfx: 'complete', showTakeawayIds: ['break', 'continue', 'pass'], cards: base(bDone, cDone, pDone) },
  ];

  return {
    id: 'cmp-loops',
    chipLabel: 'break vs continue vs pass',
    titleAr: 'مقارنة الحلقات جنباً إلى جنب',
    titleEn: 'break vs continue vs pass',
    subtitleEn: 'Same loop, side by side',
    subtitleAr: 'نفس الحلقة، شاهد الفرق بنفسك',
    cards,
    steps,
  };
}

function buildAppendExtendInsert(): PythonCompareLesson {
  const cards: CompareCardDef[] = [
    {
      id: 'append',
      label: 'append()',
      accent: 'rose',
      codeLines: [
        'x = [1, 2]',
        'x.append([3, 4])',
        'print(x)',
      ],
      varLabel: 'len',
      takeawayEn: 'adds ONE nested item',
      takeawayAr: 'تُضيف عنصراً واحداً متداخلاً',
    },
    {
      id: 'extend',
      label: 'extend()',
      accent: 'amber',
      codeLines: [
        'x = [1, 2]',
        'x.extend([3, 4])',
        'print(x)',
      ],
      varLabel: 'len',
      takeawayEn: 'adds each item flat',
      takeawayAr: 'تُضيف كل عنصر منفصلاً',
    },
    {
      id: 'insert',
      label: 'insert()',
      accent: 'emerald',
      codeLines: [
        'x = [1, 2]',
        'x.insert(1, 9)',
        'print(x)',
      ],
      varLabel: 'len',
      takeawayEn: 'places at index & shifts',
      takeawayAr: 'تُدرج بموضع مع إزاحة الباقي',
    },
  ];

  const a1: CompareCardState = { activeLine: 1, varValue: '2', outputs: ['1', '2'] };
  const a2: CompareCardState = { activeLine: 2, lineTone: 'rose', varValue: '3', outputs: ['1', '2', '[3, 4]'] };
  const e1: CompareCardState = { activeLine: 1, varValue: '2', outputs: ['1', '2'] };
  const e2: CompareCardState = { activeLine: 2, lineTone: 'amber', varValue: '4', outputs: ['1', '2', '3', '4'] };
  const i1: CompareCardState = { activeLine: 1, varValue: '2', outputs: ['1', '2'] };
  const i2: CompareCardState = { activeLine: 2, lineTone: 'emerald', varValue: '3', outputs: ['1', '9', '2'] };

  return {
    id: 'cmp-add',
    chipLabel: 'append vs extend vs insert',
    titleAr: 'طرق الإضافة في القوائم',
    titleEn: 'append vs extend vs insert',
    subtitleEn: 'Same list [1, 2], side by side',
    subtitleAr: 'نفس القائمة [1, 2]، شاهد الفرق',
    cards,
    steps: [
      { durationMs: 650, sfx: 'step', activeCardId: 'append', cards: { append: a1, extend: { outputs: [] }, insert: { outputs: [] } } },
      { durationMs: 850, sfx: 'output', activeCardId: 'append', cards: { append: a2, extend: { outputs: [] }, insert: { outputs: [] } } },
      { durationMs: 700, sfx: 'summary', showTakeawayIds: ['append'], cards: { append: a2, extend: { outputs: [] }, insert: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'extend', showTakeawayIds: ['append'], cards: { append: a2, extend: e1, insert: { outputs: [] } } },
      { durationMs: 850, sfx: 'output', activeCardId: 'extend', showTakeawayIds: ['append'], cards: { append: a2, extend: e2, insert: { outputs: [] } } },
      { durationMs: 700, sfx: 'summary', showTakeawayIds: ['append', 'extend'], cards: { append: a2, extend: e2, insert: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'insert', showTakeawayIds: ['append', 'extend'], cards: { append: a2, extend: e2, insert: i1 } },
      { durationMs: 850, sfx: 'output', activeCardId: 'insert', showTakeawayIds: ['append', 'extend'], cards: { append: a2, extend: e2, insert: i2 } },
      { durationMs: 1100, sfx: 'complete', showTakeawayIds: ['append', 'extend', 'insert'], cards: { append: a2, extend: e2, insert: i2 } },
    ],
  };
}

function buildPopRemoveClear(): PythonCompareLesson {
  const cards: CompareCardDef[] = [
    {
      id: 'pop',
      label: 'pop(1)',
      accent: 'amber',
      codeLines: [
        'x = ["A", "B", "C", "B"]',
        'v = x.pop(1)',
        'print(v, x)',
      ],
      varLabel: 'v',
      takeawayEn: 'removes by index & returns v',
      takeawayAr: 'تحذف بالموضع وتعيد القيمة',
    },
    {
      id: 'remove',
      label: 'remove("B")',
      accent: 'rose',
      codeLines: [
        'x = ["A", "B", "C", "B"]',
        'v = x.remove("B")',
        'print(v, x)',
      ],
      varLabel: 'v',
      takeawayEn: 'removes 1st match, returns None',
      takeawayAr: 'تحذف أول تطابق وتعيد None',
    },
    {
      id: 'clear',
      label: 'clear()',
      accent: 'emerald',
      codeLines: [
        'x = ["A", "B", "C", "B"]',
        'x.clear()',
        'print(x)',
      ],
      varLabel: 'len',
      takeawayEn: 'empties the whole list',
      takeawayAr: 'تفرّغ القائمة بالكامل',
    },
  ];

  const init: CompareCardState = { activeLine: 1, outputs: ['A', 'B', 'C', 'B'] };
  const pEnd: CompareCardState = { activeLine: 2, lineTone: 'amber', varValue: 'B', condText: 'returned', condOk: true, outputs: ['A', 'C', 'B'] };
  const rEnd: CompareCardState = { activeLine: 2, lineTone: 'rose', varValue: 'None', condText: '1st B', condOk: false, outputs: ['A', 'C', 'B'] };
  const cEnd: CompareCardState = { activeLine: 2, lineTone: 'emerald', varValue: '0', statusTag: 'empty', statusTone: 'emerald', outputs: ['[ ]'] };

  return {
    id: 'cmp-del',
    chipLabel: 'pop vs remove vs clear',
    titleAr: 'طرق الحذف في القوائم',
    titleEn: 'pop vs remove vs clear',
    subtitleEn: 'Same list, different return & effect',
    subtitleAr: 'نفس القائمة، شاهد الناتج والقيمة المرجعة',
    cards,
    steps: [
      { durationMs: 650, sfx: 'step', activeCardId: 'pop', cards: { pop: init, remove: { outputs: [] }, clear: { outputs: [] } } },
      { durationMs: 850, sfx: 'condTrue', activeCardId: 'pop', cards: { pop: pEnd, remove: { outputs: [] }, clear: { outputs: [] } } },
      { durationMs: 700, sfx: 'summary', showTakeawayIds: ['pop'], cards: { pop: pEnd, remove: { outputs: [] }, clear: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'remove', showTakeawayIds: ['pop'], cards: { pop: pEnd, remove: init, clear: { outputs: [] } } },
      { durationMs: 850, sfx: 'condFalse', activeCardId: 'remove', showTakeawayIds: ['pop'], cards: { pop: pEnd, remove: rEnd, clear: { outputs: [] } } },
      { durationMs: 700, sfx: 'summary', showTakeawayIds: ['pop', 'remove'], cards: { pop: pEnd, remove: rEnd, clear: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'clear', showTakeawayIds: ['pop', 'remove'], cards: { pop: pEnd, remove: rEnd, clear: init } },
      { durationMs: 850, sfx: 'stop', activeCardId: 'clear', showTakeawayIds: ['pop', 'remove'], cards: { pop: pEnd, remove: rEnd, clear: cEnd } },
      { durationMs: 1100, sfx: 'complete', showTakeawayIds: ['pop', 'remove', 'clear'], cards: { pop: pEnd, remove: rEnd, clear: cEnd } },
    ],
  };
}

function buildFindVsIndex(): PythonCompareLesson {
  const cards: CompareCardDef[] = [
    {
      id: 'find',
      label: 'str.find()',
      accent: 'emerald',
      codeLines: [
        's = "hello"',
        'r = s.find("z")',
        'print(r)',
      ],
      varLabel: 'r',
      takeawayEn: 'returns -1 safely (no crash)',
      takeawayAr: 'تعيد 1- بأمان دون خطأ',
    },
    {
      id: 'index',
      label: 'str.index()',
      accent: 'rose',
      codeLines: [
        's = "hello"',
        'r = s.index("z")',
        'print(r)',
      ],
      varLabel: 'r',
      takeawayEn: 'raises ValueError crash',
      takeawayAr: 'تُطلق خطأ ValueError',
    },
  ];

  const f1: CompareCardState = { activeLine: 1, outputs: ['h', 'e', 'l', 'l', 'o'] };
  const f2: CompareCardState = { activeLine: 2, lineTone: 'emerald', varValue: '-1', condText: 'safe', condOk: true, outputs: ['-1'] };
  const i1: CompareCardState = { activeLine: 1, outputs: ['h', 'e', 'l', 'l', 'o'] };
  const i2: CompareCardState = { activeLine: 2, lineTone: 'rose', varValue: '!', statusTag: 'ValueError', statusTone: 'rose', outputs: ['CRASH'] };

  return {
    id: 'cmp-find',
    chipLabel: 'find vs index',
    titleAr: 'الفرق عند عدم وجود النص',
    titleEn: 'find vs index (missing value)',
    subtitleEn: 'Searching "z" in "hello"',
    subtitleAr: 'البحث عن "z" داخل "hello"',
    cards,
    steps: [
      { durationMs: 650, sfx: 'step', activeCardId: 'find', cards: { find: f1, index: { outputs: [] } } },
      { durationMs: 850, sfx: 'condTrue', activeCardId: 'find', cards: { find: f2, index: { outputs: [] } } },
      { durationMs: 700, sfx: 'summary', showTakeawayIds: ['find'], cards: { find: f2, index: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'index', showTakeawayIds: ['find'], cards: { find: f2, index: i1 } },
      { durationMs: 900, sfx: 'stop', activeCardId: 'index', showTakeawayIds: ['find'], cards: { find: f2, index: i2 } },
      { durationMs: 1100, sfx: 'complete', showTakeawayIds: ['find', 'index'], cards: { find: f2, index: i2 } },
    ],
  };
}

function buildCopyVsAlias(): PythonCompareLesson {
  const cards: CompareCardDef[] = [
    {
      id: 'alias',
      label: 'y = x',
      accent: 'rose',
      codeLines: [
        'x = [1, 2]',
        'y = x',
        'y.append(3)',
      ],
      varLabel: 'x',
      takeawayEn: 'mutates BOTH x and y!',
      takeawayAr: 'تُعدّل x و y معاً!',
    },
    {
      id: 'copy',
      label: 'y = x.copy()',
      accent: 'emerald',
      codeLines: [
        'x = [1, 2]',
        'y = x.copy()',
        'y.append(3)',
      ],
      varLabel: 'x',
      takeawayEn: 'keeps x completely safe',
      takeawayAr: 'تحفظ x مستقلة وآمنة',
    },
  ];

  const al1: CompareCardState = { activeLine: 1, varValue: '[1,2]', outputs: ['1', '2'] };
  const al2: CompareCardState = { activeLine: 3, lineTone: 'rose', varValue: '[1,2,3]', condText: 'same ref', condOk: false, outputs: ['1', '2', '3'] };
  const cp1: CompareCardState = { activeLine: 1, varValue: '[1,2]', outputs: ['1', '2'] };
  const cp2: CompareCardState = { activeLine: 3, lineTone: 'emerald', varValue: '[1,2]', condText: 'safe', condOk: true, outputs: ['1', '2'] };

  return {
    id: 'cmp-copy',
    chipLabel: 'y = x vs copy()',
    titleAr: 'فخ النسخ في القوائم',
    titleEn: 'y = x vs y = x.copy()',
    subtitleEn: 'When you append(3) to y',
    subtitleAr: 'ماذا يحدث لـ x عند تعديل y؟',
    cards,
    steps: [
      { durationMs: 650, sfx: 'step', activeCardId: 'alias', cards: { alias: al1, copy: { outputs: [] } } },
      { durationMs: 850, sfx: 'stop', activeCardId: 'alias', cards: { alias: al2, copy: { outputs: [] } } },
      { durationMs: 700, sfx: 'summary', showTakeawayIds: ['alias'], cards: { alias: al2, copy: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'copy', showTakeawayIds: ['alias'], cards: { alias: al2, copy: cp1 } },
      { durationMs: 850, sfx: 'condTrue', activeCardId: 'copy', showTakeawayIds: ['alias'], cards: { alias: al2, copy: cp2 } },
      { durationMs: 1100, sfx: 'complete', showTakeawayIds: ['alias', 'copy'], cards: { alias: al2, copy: cp2 } },
    ],
  };
}

function buildListTupleSet(): PythonCompareLesson {
  const cards: CompareCardDef[] = [
    {
      id: 'list',
      label: 'list [ ]',
      accent: 'sky',
      codeLines: [
        'a = [1, 2, 2, 3]',
        'a[0] = 9   # OK',
        'print(a)',
      ],
      varLabel: 'ok',
      takeawayEn: 'ordered, mutable, duplicates',
      takeawayAr: 'مرتبة · قابلة للتعديل · تقبل التكرار',
    },
    {
      id: 'tuple',
      label: 'tuple ( )',
      accent: 'amber',
      codeLines: [
        'b = (1, 2, 2, 3)',
        'b[0] = 9   # ERR',
        'print(b)',
      ],
      varLabel: 'ok',
      takeawayEn: 'ordered, immutable, duplicates',
      takeawayAr: 'مرتبة · ثابتة · تقبل التكرار',
    },
    {
      id: 'set',
      label: 'set { }',
      accent: 'emerald',
      codeLines: [
        'c = {1, 2, 2, 3}',
        'c.add(4)',
        'print(c)',
      ],
      varLabel: 'len',
      takeawayEn: 'unique only, no duplicates',
      takeawayAr: 'تمنع التكرار تلقائياً',
    },
  ];

  const lEnd: CompareCardState = { activeLine: 2, lineTone: 'sky', varValue: '✓', outputs: ['9', '2', '2', '3'] };
  const tEnd: CompareCardState = { activeLine: 2, lineTone: 'amber', varValue: '✕', statusTag: 'immutable', statusTone: 'rose', outputs: ['1', '2', '2', '3'] };
  const sEnd: CompareCardState = { activeLine: 2, lineTone: 'emerald', varValue: '4', outputs: ['1', '2', '3', '4'] };

  return {
    id: 'cmp-types',
    chipLabel: 'list vs tuple vs set',
    titleAr: 'مقارنة بنى البيانات الأساسية',
    titleEn: 'list vs tuple vs set',
    subtitleEn: 'Same input: 1, 2, 2, 3',
    subtitleAr: 'نفس القيم: 1، 2، 2، 3',
    cards,
    steps: [
      { durationMs: 650, sfx: 'step', activeCardId: 'list', cards: { list: { activeLine: 1, outputs: ['1', '2', '2', '3'] }, tuple: { outputs: [] }, set: { outputs: [] } } },
      { durationMs: 800, sfx: 'condTrue', activeCardId: 'list', cards: { list: lEnd, tuple: { outputs: [] }, set: { outputs: [] } } },
      { durationMs: 650, sfx: 'summary', showTakeawayIds: ['list'], cards: { list: lEnd, tuple: { outputs: [] }, set: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'tuple', showTakeawayIds: ['list'], cards: { list: lEnd, tuple: { activeLine: 1, outputs: ['1', '2', '2', '3'] }, set: { outputs: [] } } },
      { durationMs: 800, sfx: 'stop', activeCardId: 'tuple', showTakeawayIds: ['list'], cards: { list: lEnd, tuple: tEnd, set: { outputs: [] } } },
      { durationMs: 650, sfx: 'summary', showTakeawayIds: ['list', 'tuple'], cards: { list: lEnd, tuple: tEnd, set: { outputs: [] } } },
      { durationMs: 600, sfx: 'whoosh', activeCardId: 'set', showTakeawayIds: ['list', 'tuple'], cards: { list: lEnd, tuple: tEnd, set: { activeLine: 1, varValue: '3', outputs: ['1', '2', '3'] } } },
      { durationMs: 800, sfx: 'output', activeCardId: 'set', showTakeawayIds: ['list', 'tuple'], cards: { list: lEnd, tuple: tEnd, set: sEnd } },
      { durationMs: 1100, sfx: 'complete', showTakeawayIds: ['list', 'tuple', 'set'], cards: { list: lEnd, tuple: tEnd, set: sEnd } },
    ],
  };
}

export const PYTHON_COMPARE_LESSONS: PythonCompareLesson[] = [
  buildBreakContinuePass(),
  buildAppendExtendInsert(),
  buildPopRemoveClear(),
  buildCopyVsAlias(),
  buildFindVsIndex(),
  buildListTupleSet(),
];
