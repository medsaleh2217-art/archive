import { getRichScriptForLesson, PYTHON_LESSON_RICH_SCRIPTS } from './pythonCourseScripts';
import { PYTHON_LESSON_EXTRA_SCRIPTS } from './pythonCourseScriptsExtra';
import { PURE_ARABIC_SPEECH_PART_1 } from './pythonPureArabicPart1';
import { PURE_ARABIC_SPEECH_PART_2 } from './pythonPureArabicPart2';

export type PythonTrackId =
  | 'lists'
  | 'strings'
  | 'dicts'
  | 'sets_tuples'
  | 'control_flow'
  | 'functions';

export type PythonTileState =
  | 'default'
  | 'active'
  | 'added'
  | 'removed'
  | 'match'
  | 'scan'
  | 'swap'
  | 'return';

export interface PythonVisualTile {
  id: string;
  value: string;
  keyLabel?: string;
  indexLabel?: string;
  state?: PythonTileState;
  badge?: string;
}

export interface PythonMemoryRow {
  varName: string;
  kind?: 'list' | 'str' | 'dict' | 'set' | 'tuple' | 'scalar' | 'stack' | 'branch';
  tiles: PythonVisualTile[];
  noteAr?: string;
  noteFr?: string;
}

export type PythonLessonPhase =
  | 'intro'
  | 'setup'
  | 'step'
  | 'output'
  | 'tip'
  | 'check';

export interface PythonAnimationFrame {
  activeLine: number;
  visibleLines: number;
  highlightToken?: string;
  rows: PythonMemoryRow[];
  output?: string;
  captionAr: string;
  captionFr: string;
  /** Hand-crafted 100% pure Modern Standard Arabic text specifically for smooth TTS playback */
  speechAr?: string;
  durationMs?: number;
  phase?: PythonLessonPhase;
  phaseLabelAr?: string;
  phaseLabelFr?: string;
  cardHeadlineAr?: string;
  cardHeadlineFr?: string;
  checkAnswerAr?: string;
  checkAnswerFr?: string;
}

export interface PythonAnimatedLesson {
  id: string;
  track: PythonTrackId;
  chipLabel: string;
  signature: string;
  titleAr: string;
  titleFr: string;
  summaryAr: string;
  summaryFr: string;
  codeLines: string[];
  frames: PythonAnimationFrame[];
}

export const MIN_LESSON_DURATION_MS = 90_000;

export interface PythonTrackMeta {
  id: PythonTrackId;
  labelAr: string;
  labelFr: string;
  shortAr: string;
  shortFr: string;
  accentHex: string;
}

export const PYTHON_TRACKS: PythonTrackMeta[] = [
  {
    id: 'lists',
    labelAr: 'القوائم (list)',
    labelFr: 'Listes (list)',
    shortAr: 'القوائم',
    shortFr: 'Listes',
    accentHex: '#FACC15',
  },
  {
    id: 'strings',
    labelAr: 'النصوص (str)',
    labelFr: 'Chaînes (str)',
    shortAr: 'النصوص',
    shortFr: 'Chaînes',
    accentHex: '#38BDF8',
  },
  {
    id: 'dicts',
    labelAr: 'القواميس (dict)',
    labelFr: 'Dictionnaires (dict)',
    shortAr: 'القواميس',
    shortFr: 'Dicts',
    accentHex: '#34D399',
  },
  {
    id: 'sets_tuples',
    labelAr: 'المجموعات والـ Tuples',
    labelFr: 'Sets & Tuples',
    shortAr: 'Sets & Tuples',
    shortFr: 'Sets & Tuples',
    accentHex: '#FB923C',
  },
  {
    id: 'control_flow',
    labelAr: 'الحلقات والشروط',
    labelFr: 'Boucles & Conditions',
    shortAr: 'الحلقات والشروط',
    shortFr: 'Flux',
    accentHex: '#F472B6',
  },
  {
    id: 'functions',
    labelAr: 'الدوال والعودية',
    labelFr: 'Fonctions & Récursion',
    shortAr: 'الدوال',
    shortFr: 'Fonctions',
    accentHex: '#60A5FA',
  },
];

const listTile = (
  id: string,
  value: string,
  state: PythonTileState = 'default',
  extra?: Partial<Pick<PythonVisualTile, 'indexLabel' | 'badge' | 'keyLabel'>>,
): PythonVisualTile => ({
  id,
  value,
  state,
  ...extra,
});

const RAW_PYTHON_ANIMATED_LESSONS: PythonAnimatedLesson[] = [
  // =========================================================================
  // 1. LISTS (11 lessons — matches the exact reference flow)
  // =========================================================================
  {
    id: 'list-append',
    track: 'lists',
    chipLabel: 'append',
    signature: 'append()',
    titleAr: 'إضافة عنصر في النهاية',
    titleFr: 'Ajouter un élément à la fin',
    summaryAr: 'تُضيف عنصراً واحداً إلى نهاية القائمة مباشرةً (in-place).',
    summaryFr: 'Ajoute un seul élément à la fin de la liste existante (in-place).',
    codeLines: [
      'x = ["Sara", "Ali", "Omar"]',
      'x.append("Mona")',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a', 'Ali'),
              listTile('o', 'Omar'),
            ],
          },
        ],
        captionAr: 'نُنشئ قائمة تحتوي على ثلاثة أسماء.',
        captionFr: 'On crée une liste avec trois prénoms.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'append',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a', 'Ali'),
              listTile('o', 'Omar'),
              listTile('m', 'Mona', 'added', { badge: '+' }),
            ],
          },
        ],
        captionAr: 'تُضاف "Mona" مباشرةً في آخر القائمة.',
        captionFr: '"Mona" est ajoutée directement en dernière position.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a', 'Ali'),
              listTile('o', 'Omar'),
              listTile('m', 'Mona', 'active'),
            ],
          },
        ],
        output: "['Sara', 'Ali', 'Omar', 'Mona']",
        captionAr: 'الطباعة تُظهر القائمة بعد التعديل.',
        captionFr: 'L’affichage montre la liste modifiée.',
      },
    ],
  },
  {
    id: 'list-clear',
    track: 'lists',
    chipLabel: 'clear',
    signature: 'clear()',
    titleAr: 'تفريغ القائمة بالكامل',
    titleFr: 'Vider toute la liste',
    summaryAr: 'تحذف جميع عناصر القائمة وتتركها فارغة [].',
    summaryFr: 'Supprime tous les éléments et laisse une liste vide [].',
    codeLines: [
      'x = ["Sara", "Ali", "Omar"]',
      'x.clear()',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a', 'Ali'),
              listTile('o', 'Omar'),
            ],
          },
        ],
        captionAr: 'القائمة تحتوي على 3 عناصر.',
        captionFr: 'La liste contient 3 éléments.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'clear',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'removed'),
              listTile('a', 'Ali', 'removed'),
              listTile('o', 'Omar', 'removed'),
            ],
          },
        ],
        captionAr: 'تتم إزالة جميع العناصر دفعةً واحدة.',
        captionFr: 'Tous les éléments sont supprimés d’un coup.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [],
            noteAr: 'قائمة فارغة []',
            noteFr: 'Liste vide []',
          },
        ],
        output: '[]',
        captionAr: 'تُصبح القائمة فارغة تماماً: [].',
        captionFr: 'La liste devient totalement vide : [].',
      },
    ],
  },
  {
    id: 'list-copy',
    track: 'lists',
    chipLabel: 'copy',
    signature: 'copy()',
    titleAr: 'نسخة من القائمة',
    titleFr: 'Copier une liste',
    summaryAr: 'تُنشئ قائمةً جديدةً مستقلة تحتوي على نفس العناصر.',
    summaryFr: 'Crée une nouvelle liste indépendante contenant les mêmes éléments.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Ali"]',
      'y = x.copy()',
      'print(y)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
            ],
          },
        ],
        captionAr: 'القائمة الأصلية x في الذاكرة.',
        captionFr: 'La liste originale x en mémoire.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'copy',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'active'),
              listTile('a1', 'Ali', 'active'),
              listTile('o', 'Omar', 'active'),
              listTile('a2', 'Ali', 'active'),
            ],
          },
          {
            varName: 'y',
            kind: 'list',
            tiles: [
              listTile('ys', 'Sara', 'added'),
              listTile('ya1', 'Ali', 'added'),
              listTile('yo', 'Omar', 'added'),
              listTile('ya2', 'Ali', 'added'),
            ],
            noteAr: 'نسخة مستقلة',
            noteFr: 'Copie indépendante',
          },
        ],
        captionAr: 'تُنسَخ العناصر إلى قائمة جديدة مستقلة y.',
        captionFr: 'Les éléments sont dupliqués dans une nouvelle liste y.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
            ],
          },
          {
            varName: 'y',
            kind: 'list',
            tiles: [
              listTile('ys', 'Sara'),
              listTile('ya1', 'Ali'),
              listTile('yo', 'Omar'),
              listTile('ya2', 'Ali'),
            ],
          },
        ],
        output: "['Sara', 'Ali', 'Omar', 'Ali']",
        captionAr: 'تعديل y لاحقاً لن يغيّر x.',
        captionFr: 'Modifier y plus tard ne changera pas x.',
      },
    ],
  },
  {
    id: 'list-count',
    track: 'lists',
    chipLabel: 'count',
    signature: 'count()',
    titleAr: 'عدد مرات التكرار',
    titleFr: 'Compter les occurrences',
    summaryAr: 'تُعيد عدد العناصر التي تطابق القيمة المحددة.',
    summaryFr: 'Retourne le nombre de fois qu’une valeur apparaît dans la liste.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Ali"]',
      'print(x.count("Ali"))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
            ],
          },
        ],
        captionAr: 'نبحث عن عدد مرات ظهور "Ali".',
        captionFr: 'On compte combien de fois "Ali" apparaît.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'count',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali', 'match', { badge: '1' }),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali', 'default'),
            ],
          },
        ],
        captionAr: 'التطابق الأول عند العنصر الثاني (1).',
        captionFr: 'Première occurrence trouvée (1).',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'count',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali', 'match', { badge: '1' }),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali', 'match', { badge: '2' }),
            ],
          },
        ],
        output: '2',
        captionAr: 'الاسم "Ali" موجود مرتين، إذن الناتج 2.',
        captionFr: '"Ali" apparaît deux fois, donc le résultat est 2.',
      },
    ],
  },
  {
    id: 'list-extend',
    track: 'lists',
    chipLabel: 'extend',
    signature: 'extend()',
    titleAr: 'تمديد القائمة بعناصر أخرى',
    titleFr: 'Étendre avec une autre liste',
    summaryAr: 'تُضيف عناصر قائمة أخرى (أو أي iterable) إلى نهاية القائمة.',
    summaryFr: 'Ajoute tous les éléments d’une autre liste à la fin.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Ali"]',
      'x.extend(["Mona", "Zaid"])',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
            ],
          },
        ],
        captionAr: 'القائمة الأساسية x فيها 4 أسماء.',
        captionFr: 'La liste de départ x contient 4 prénoms.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'extend',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
              listTile('m', 'Mona', 'added', { badge: '+' }),
              listTile('z', 'Zaid', 'added', { badge: '+' }),
            ],
          },
        ],
        captionAr: 'تُضاف "Mona" و"Zaid" كعناصر منفصلة لا كقائمة متداخلة.',
        captionFr: '"Mona" et "Zaid" sont ajoutées séparément (pas imbriquées).',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
              listTile('m', 'Mona', 'active'),
              listTile('z', 'Zaid', 'active'),
            ],
          },
        ],
        output: "['Sara', 'Ali', 'Omar', 'Ali', 'Mona', 'Zaid']",
        captionAr: 'أصبح طول القائمة الآن 6 عناصر.',
        captionFr: 'La liste contient maintenant 6 éléments.',
      },
    ],
  },
  {
    id: 'list-index',
    track: 'lists',
    chipLabel: 'index',
    signature: 'index()',
    titleAr: 'إيجاد موقع أول تطابق',
    titleFr: 'Trouver l’indice du premier élément',
    summaryAr: 'تُرجع الفهرس (index) لأول عنصر يطابق القيمة المطلوبة.',
    summaryFr: 'Retourne l’indice (index) de la première occurrence trouvée.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Ali"]',
      'print(x.index("Omar"))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('a1', 'Ali', 'default', { indexLabel: '1' }),
              listTile('o', 'Omar', 'default', { indexLabel: '2' }),
              listTile('a2', 'Ali', 'default', { indexLabel: '3' }),
            ],
          },
        ],
        captionAr: 'الترقيم في بايثون يبدأ دائماً من الفهرس 0.',
        captionFr: 'L’indexation en Python commence toujours à 0.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'index',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'scan', { indexLabel: '0' }),
              listTile('a1', 'Ali', 'scan', { indexLabel: '1' }),
              listTile('o', 'Omar', 'default', { indexLabel: '2' }),
              listTile('a2', 'Ali', 'default', { indexLabel: '3' }),
            ],
          },
        ],
        captionAr: 'تفحص القائمة من اليسار لليمين: 0 ثم 1...',
        captionFr: 'Parcours de gauche à droite : 0 puis 1...',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'index',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('a1', 'Ali', 'default', { indexLabel: '1' }),
              listTile('o', 'Omar', 'match', { indexLabel: '2', badge: '2' }),
              listTile('a2', 'Ali', 'default', { indexLabel: '3' }),
            ],
          },
        ],
        output: '2',
        captionAr: 'وُجد "Omar" في الفهرس 2.',
        captionFr: '"Omar" est trouvé à l’indice 2.',
      },
    ],
  },
  {
    id: 'list-insert',
    track: 'lists',
    chipLabel: 'insert',
    signature: 'insert()',
    titleAr: 'إدراج عنصر في موقع محدد',
    titleFr: 'Insérer à une position précise',
    summaryAr: 'تُدرج عنصراً في الفهرس المحدد وتُزيح العناصر التالية لليمين.',
    summaryFr: 'Insère un élément à l’indice donné en décalant la suite à droite.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar"]',
      'x.insert(1, "Lina")',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('a', 'Ali', 'default', { indexLabel: '1' }),
              listTile('o', 'Omar', 'default', { indexLabel: '2' }),
            ],
          },
        ],
        captionAr: 'نريد إدراج "Lina" في الفهرس 1.',
        captionFr: 'On veut insérer "Lina" à l’indice 1.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'insert',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('l', 'Lina', 'added', { indexLabel: '1', badge: '+' }),
              listTile('a', 'Ali', 'swap', { indexLabel: '2' }),
              listTile('o', 'Omar', 'swap', { indexLabel: '3' }),
            ],
          },
        ],
        captionAr: 'يُزاح "Ali" و"Omar" خطوةً واحدة نحو اليمين.',
        captionFr: '"Ali" et "Omar" sont décalés d’un cran vers la droite.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('l', 'Lina', 'active', { indexLabel: '1' }),
              listTile('a', 'Ali', 'default', { indexLabel: '2' }),
              listTile('o', 'Omar', 'default', { indexLabel: '3' }),
            ],
          },
        ],
        output: "['Sara', 'Lina', 'Ali', 'Omar']",
        captionAr: 'أصبحت "Lina" الآن في الفهرس 1.',
        captionFr: '"Lina" occupe maintenant l’indice 1.',
      },
    ],
  },
  {
    id: 'list-pop',
    track: 'lists',
    chipLabel: 'pop',
    signature: 'pop()',
    titleAr: 'حذف وإرجاع عنصر',
    titleFr: 'Retirer et retourner un élément',
    summaryAr: 'تحذف العنصر في الفهرس المحدد (أو الأخير) وتُعيد قيمته.',
    summaryFr: 'Supprime l’élément à l’indice indiqué (ou le dernier) et le retourne.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar"]',
      'val = x.pop(1)',
      'print(val, x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('a', 'Ali', 'default', { indexLabel: '1' }),
              listTile('o', 'Omar', 'default', { indexLabel: '2' }),
            ],
          },
        ],
        captionAr: 'نستدعي pop(1) لحذف العنصر ذي الفهرس 1.',
        captionFr: 'On appelle pop(1) pour retirer l’élément d’indice 1.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'pop',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('a', 'Ali', 'removed', { indexLabel: '1', badge: '×' }),
              listTile('o', 'Omar', 'default', { indexLabel: '2' }),
            ],
          },
          {
            varName: 'val',
            kind: 'scalar',
            tiles: [listTile('v', 'Ali', 'return')],
          },
        ],
        captionAr: 'تُخرج "Ali" من القائمة وتُخزَّن في val.',
        captionFr: '"Ali" sort de la liste et est stocké dans val.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara', 'default', { indexLabel: '0' }),
              listTile('o', 'Omar', 'default', { indexLabel: '1' }),
            ],
          },
          {
            varName: 'val',
            kind: 'scalar',
            tiles: [listTile('v', 'Ali', 'active')],
          },
        ],
        output: "Ali ['Sara', 'Omar']",
        captionAr: 'يتقلص حجم القائمة وتبقى القيمة المحذوفة في val.',
        captionFr: 'La liste rétrécit et val conserve l’élément retiré.',
      },
    ],
  },
  {
    id: 'list-remove',
    track: 'lists',
    chipLabel: 'remove',
    signature: 'remove()',
    titleAr: 'حذف أول ظهور لقيمة',
    titleFr: 'Supprimer la première occurrence',
    summaryAr: 'تحذف أول عنصر يساوي القيمة الممررة (وليس جميع النسخ).',
    summaryFr: 'Supprime uniquement la première occurrence de la valeur donnée.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Ali"]',
      'x.remove("Ali")',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali'),
            ],
          },
        ],
        captionAr: 'الاسم "Ali" يتكرر مرتين في القائمة.',
        captionFr: '"Ali" apparaît deux fois dans la liste.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'remove',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a1', 'Ali', 'removed', { badge: '×' }),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali', 'default'),
            ],
          },
        ],
        captionAr: 'تُحذف فقط النسخة الأولى من "Ali".',
        captionFr: 'Seule la première occurrence de "Ali" est supprimée.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('o', 'Omar'),
              listTile('a2', 'Ali', 'active'),
            ],
          },
        ],
        output: "['Sara', 'Omar', 'Ali']",
        captionAr: 'النسخة الثانية من "Ali" تبقى في مكانها.',
        captionFr: 'La deuxième occurrence de "Ali" reste présente.',
      },
    ],
  },
  {
    id: 'list-reverse',
    track: 'lists',
    chipLabel: 'reverse',
    signature: 'reverse()',
    titleAr: 'عكس ترتيب القائمة',
    titleFr: 'Inverser l’ordre de la liste',
    summaryAr: 'تعكس ترتيب العناصر في مكانها مباشرةً دون إنشاء قائمة جديدة.',
    summaryFr: 'Inverse l’ordre des éléments sur place (in-place).',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Mona"]',
      'x.reverse()',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a', 'Ali'),
              listTile('o', 'Omar'),
              listTile('m', 'Mona'),
            ],
          },
        ],
        captionAr: 'الترتيب الأصلي من اليسار إلى اليمين.',
        captionFr: 'Ordre initial de gauche à droite.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'reverse',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('m', 'Mona', 'swap'),
              listTile('o', 'Omar', 'swap'),
              listTile('a', 'Ali', 'swap'),
              listTile('s', 'Sara', 'swap'),
            ],
          },
        ],
        captionAr: 'تُعكس المواقع من آخر عنصر إلى الأول.',
        captionFr: 'Les positions sont inversées bout à bout.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('m', 'Mona', 'active'),
              listTile('o', 'Omar'),
              listTile('a', 'Ali'),
              listTile('s', 'Sara', 'active'),
            ],
          },
        ],
        output: "['Mona', 'Omar', 'Ali', 'Sara']",
        captionAr: 'أصبح الأخير أولاً والأول أخيراً.',
        captionFr: 'Le dernier élément est devenu le premier.',
      },
    ],
  },
  {
    id: 'list-sort',
    track: 'lists',
    chipLabel: 'sort',
    signature: 'sort()',
    titleAr: 'فرز القائمة تصاعدياً',
    titleFr: 'Trier la liste par ordre croissant',
    summaryAr: 'تُرتّب العناصر تصاعدياً (أبجدياً أو رقمياً) مباشرةً في نفس القائمة.',
    summaryFr: 'Trie les éléments sur place par ordre croissant.',
    codeLines: [
      'x = ["Sara", "Ali", "Omar", "Mona"]',
      'x.sort()',
      'print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('s', 'Sara'),
              listTile('a', 'Ali'),
              listTile('o', 'Omar'),
              listTile('m', 'Mona'),
            ],
          },
        ],
        captionAr: 'القائمة غير مرتبة حالياً.',
        captionFr: 'La liste n’est pas encore triée.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'sort',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('a', 'Ali', 'swap'),
              listTile('m', 'Mona', 'swap'),
              listTile('o', 'Omar', 'swap'),
              listTile('s', 'Sara', 'swap'),
            ],
          },
        ],
        captionAr: 'يتم الترتيب أبجدياً: A ثم M ثم O ثم S.',
        captionFr: 'Tri alphabétique : A, M, O, S.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('a', 'Ali', 'match'),
              listTile('m', 'Mona', 'match'),
              listTile('o', 'Omar', 'match'),
              listTile('s', 'Sara', 'match'),
            ],
          },
        ],
        output: "['Ali', 'Mona', 'Omar', 'Sara']",
        captionAr: 'القائمة أصبحت مرتبة تصاعدياً.',
        captionFr: 'La liste est maintenant triée.',
      },
    ],
  },

  // =========================================================================
  // 2. STRINGS (8 lessons)
  // =========================================================================
  {
    id: 'str-upper',
    track: 'strings',
    chipLabel: 'upper',
    signature: 'upper()',
    titleAr: 'تحويل النص إلى أحرف كبيرة',
    titleFr: 'Convertir en majuscules',
    summaryAr: 'تُعيد نصاً جديداً بأحرف كبيرة دون تغيير النص الأصلي (immutable).',
    summaryFr: 'Retourne une nouvelle chaîne en majuscules sans modifier l’originale.',
    codeLines: [
      's = "da2i"',
      'u = s.upper()',
      'print(u)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('c0', 'd'),
              listTile('c1', 'a'),
              listTile('c2', '2'),
              listTile('c3', 'i'),
            ],
          },
        ],
        captionAr: 'النص الأصلي يحتوي على أحرف صغيرة.',
        captionFr: 'La chaîne initiale est en minuscules.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'upper',
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('c0', 'd'),
              listTile('c1', 'a'),
              listTile('c2', '2'),
              listTile('c3', 'i'),
            ],
            noteAr: 'لا تتغير',
            noteFr: 'Inchangée',
          },
          {
            varName: 'u',
            kind: 'str',
            tiles: [
              listTile('u0', 'D', 'added'),
              listTile('u1', 'A', 'added'),
              listTile('u2', '2', 'added'),
              listTile('u3', 'I', 'added'),
            ],
          },
        ],
        output: 'DA2I',
        captionAr: 'يُنشأ نص جديد u بأحرف كبيرة وتبقى s كما هي.',
        captionFr: 'Une nouvelle chaîne u est créée ; s reste intacte.',
      },
    ],
  },
  {
    id: 'str-lower',
    track: 'strings',
    chipLabel: 'lower',
    signature: 'lower()',
    titleAr: 'تحويل النص إلى أحرف صغيرة',
    titleFr: 'Convertir en minuscules',
    summaryAr: 'مفيدة جداً عند مقارنة أسماء المستخدمين بغض النظر عن حالة الأحرف.',
    summaryFr: 'Très utile pour comparer des textes sans sensibilité à la casse.',
    codeLines: [
      's = "PYTHON"',
      'print(s.lower())',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('p', 'P'),
              listTile('y', 'Y'),
              listTile('t', 'T'),
              listTile('h', 'H'),
              listTile('o', 'O'),
              listTile('n', 'N'),
            ],
          },
        ],
        captionAr: 'النص الأصلي بأحرف كبيرة.',
        captionFr: 'Chaîne d’origine en majuscules.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'lower',
        rows: [
          {
            varName: 'out',
            kind: 'str',
            tiles: [
              listTile('p2', 'p', 'match'),
              listTile('y2', 'y', 'match'),
              listTile('t2', 't', 'match'),
              listTile('h2', 'h', 'match'),
              listTile('o2', 'o', 'match'),
              listTile('n2', 'n', 'match'),
            ],
          },
        ],
        output: 'python',
        captionAr: 'تُعاد جميع الأحرف بحالة صغيرة.',
        captionFr: 'Tous les caractères passent en minuscules.',
      },
    ],
  },
  {
    id: 'str-strip',
    track: 'strings',
    chipLabel: 'strip',
    signature: 'strip()',
    titleAr: 'إزالة المسافات الزائدة',
    titleFr: 'Supprimer les espaces autour',
    summaryAr: 'تحذف المسافات من بداية ونهاية النص فقط.',
    summaryFr: 'Supprime les espaces en début et fin de chaîne uniquement.',
    codeLines: [
      's = "  Ali  "',
      'print(s.strip())',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('sp1', '␣', 'removed'),
              listTile('a', 'A'),
              listTile('l', 'l'),
              listTile('i', 'i'),
              listTile('sp2', '␣', 'removed'),
            ],
          },
        ],
        captionAr: 'هناك مسافات فارغة على الطرفين.',
        captionFr: 'Des espaces superflus entourent le mot.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'strip',
        rows: [
          {
            varName: 'out',
            kind: 'str',
            tiles: [
              listTile('a2', 'A', 'active'),
              listTile('l2', 'l', 'active'),
              listTile('i2', 'i', 'active'),
            ],
          },
        ],
        output: 'Ali',
        captionAr: 'تختفي المسافات الطرفية وتبقى الكلمة نظيفة.',
        captionFr: 'Les espaces externes disparaissent.',
      },
    ],
  },
  {
    id: 'str-split',
    track: 'strings',
    chipLabel: 'split',
    signature: 'split()',
    titleAr: 'تقطيع النص إلى قائمة',
    titleFr: 'Découper en liste',
    summaryAr: 'تُقسّم النص حسب الفاصل المحدد وتُرجع قائمة من المقاطع.',
    summaryFr: 'Découpe la chaîne selon le séparateur et retourne une liste.',
    codeLines: [
      's = "Sara,Ali,Omar"',
      'parts = s.split(",")',
      'print(parts)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'scalar',
            tiles: [listTile('full', '"Sara,Ali,Omar"')],
          },
        ],
        captionAr: 'نص واحد مفصول بفاصلة.',
        captionFr: 'Une seule chaîne séparée par des virgules.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'split',
        rows: [
          {
            varName: 'parts',
            kind: 'list',
            tiles: [
              listTile('p0', 'Sara', 'added', { indexLabel: '0' }),
              listTile('p1', 'Ali', 'added', { indexLabel: '1' }),
              listTile('p2', 'Omar', 'added', { indexLabel: '2' }),
            ],
          },
        ],
        output: "['Sara', 'Ali', 'Omar']",
        captionAr: 'تتحول كل كلمة إلى عنصر مستقل داخل قائمة.',
        captionFr: 'Chaque mot devient un élément de la liste.',
      },
    ],
  },
  {
    id: 'str-join',
    track: 'strings',
    chipLabel: 'join',
    signature: 'join()',
    titleAr: 'دمج عناصر القائمة في نص',
    titleFr: 'Joindre une liste en texte',
    summaryAr: 'عملية عكس split(): تدمج نصوص القائمة بفاصل تختاره.',
    summaryFr: 'Inverse de split() : assemble les éléments avec un séparateur.',
    codeLines: [
      'names = ["Sara", "Ali", "Omar"]',
      'res = "-".join(names)',
      'print(res)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'names',
            kind: 'list',
            tiles: [
              listTile('n0', 'Sara'),
              listTile('n1', 'Ali'),
              listTile('n2', 'Omar'),
            ],
          },
        ],
        captionAr: 'ثلاثة عناصر نصية منفصلة.',
        captionFr: 'Trois éléments séparés dans une liste.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'join',
        rows: [
          {
            varName: 'res',
            kind: 'scalar',
            tiles: [listTile('joined', '"Sara-Ali-Omar"', 'added')],
          },
        ],
        output: 'Sara-Ali-Omar',
        captionAr: 'دُمجت العناصر باستخدام الفاصل "-".',
        captionFr: 'Les éléments sont reliés par le séparateur "-".',
      },
    ],
  },
  {
    id: 'str-replace',
    track: 'strings',
    chipLabel: 'replace',
    signature: 'replace()',
    titleAr: 'استبدال نص بنص آخر',
    titleFr: 'Remplacer un sous-texte',
    summaryAr: 'تستبدل كل ظهور للجزء القديم بالجديد وتُعيد نصاً جديداً.',
    summaryFr: 'Remplace chaque occurrence de l’ancien texte par le nouveau.',
    codeLines: [
      's = "I like Java"',
      'print(s.replace("Java", "Python"))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'list',
            tiles: [
              listTile('w0', 'I'),
              listTile('w1', 'like'),
              listTile('w2', 'Java', 'removed'),
            ],
          },
        ],
        captionAr: 'نستبدل "Java" بـ "Python".',
        captionFr: 'On remplace "Java" par "Python".',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'replace',
        rows: [
          {
            varName: 'out',
            kind: 'list',
            tiles: [
              listTile('w0b', 'I'),
              listTile('w1b', 'like'),
              listTile('w2b', 'Python', 'added'),
            ],
          },
        ],
        output: 'I like Python',
        captionAr: 'يظهر النص الجديد بالكلمة المستبدلة.',
        captionFr: 'La nouvelle chaîne contient "Python".',
      },
    ],
  },
  {
    id: 'str-find',
    track: 'strings',
    chipLabel: 'find',
    signature: 'find()',
    titleAr: 'البحث عن موقع نص فرعي',
    titleFr: 'Chercher une sous-chaîne',
    summaryAr: 'تُرجع موقع أول تطابق، أو -1 إذا لم تجد النص (دون خطأ).',
    summaryFr: 'Retourne l’indice du premier résultat, ou -1 si absent.',
    codeLines: [
      's = "hello"',
      'print(s.find("ll"))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('h', 'h', 'scan', { indexLabel: '0' }),
              listTile('e', 'e', 'scan', { indexLabel: '1' }),
              listTile('l1', 'l', 'default', { indexLabel: '2' }),
              listTile('l2', 'l', 'default', { indexLabel: '3' }),
              listTile('o', 'o', 'default', { indexLabel: '4' }),
            ],
          },
        ],
        captionAr: 'نفحص الحروف من اليسار للعثور على "ll".',
        captionFr: 'Recherche de "ll" depuis l’indice 0.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'find',
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('h', 'h', 'default', { indexLabel: '0' }),
              listTile('e', 'e', 'default', { indexLabel: '1' }),
              listTile('l1', 'l', 'match', { indexLabel: '2', badge: '2' }),
              listTile('l2', 'l', 'match', { indexLabel: '3' }),
              listTile('o', 'o', 'default', { indexLabel: '4' }),
            ],
          },
        ],
        output: '2',
        captionAr: 'تبدأ "ll" عند الفهرس 2.',
        captionFr: '"ll" commence à l’indice 2.',
      },
    ],
  },
  {
    id: 'str-slice',
    track: 'strings',
    chipLabel: 'slice',
    signature: 's[2:6]',
    titleAr: 'تقطيع النص بالفهارس (Slicing)',
    titleFr: 'Découpage par indices (Slicing)',
    summaryAr: 'يأخذ الحروف من start (شامل) إلى end (غير شامل).',
    summaryFr: 'Extrait de start (inclus) jusqu’à end (exclu).',
    codeLines: [
      's = "PYTHON"',
      'print(s[1:4])',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'str',
            tiles: [
              listTile('p', 'P', 'default', { indexLabel: '0' }),
              listTile('y', 'Y', 'active', { indexLabel: '1' }),
              listTile('t', 'T', 'active', { indexLabel: '2' }),
              listTile('h', 'H', 'active', { indexLabel: '3' }),
              listTile('o', 'O', 'default', { indexLabel: '4' }),
              listTile('n', 'N', 'default', { indexLabel: '5' }),
            ],
          },
        ],
        captionAr: 'الفهرس 1 شامل و4 غير شامل (أي 1 و2 و3).',
        captionFr: 'L’indice 1 est inclus et 4 exclu (1, 2, 3).',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: '[1:4]',
        rows: [
          {
            varName: 'slice',
            kind: 'str',
            tiles: [
              listTile('y2', 'Y', 'match', { indexLabel: '1' }),
              listTile('t2', 'T', 'match', { indexLabel: '2' }),
              listTile('h2', 'H', 'match', { indexLabel: '3' }),
            ],
          },
        ],
        output: 'YTH',
        captionAr: 'الناتج هو "YTH".',
        captionFr: 'Le résultat est "YTH".',
      },
    ],
  },

  // =========================================================================
  // 3. DICTIONARIES (6 lessons)
  // =========================================================================
  {
    id: 'dict-keys',
    track: 'dicts',
    chipLabel: 'keys',
    signature: 'keys()',
    titleAr: 'استخراج جميع المفاتيح',
    titleFr: 'Obtenir toutes les clés',
    summaryAr: 'تُعيد جميع مفاتيح القاموس على شكل dict_keys.',
    summaryFr: 'Retourne la vue contenant toutes les clés du dictionnaire.',
    codeLines: [
      'd = {"nom": "Ali", "age": 20}',
      'print(list(d.keys()))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [
              listTile('k1', 'Ali', 'default', { keyLabel: 'nom' }),
              listTile('k2', '20', 'default', { keyLabel: 'age' }),
            ],
          },
        ],
        captionAr: 'القاموس يخزن أزواج (مفتاح : قيمة).',
        captionFr: 'Le dictionnaire stocke des paires clé : valeur.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'keys',
        rows: [
          {
            varName: 'keys',
            kind: 'list',
            tiles: [
              listTile('ko1', 'nom', 'active'),
              listTile('ko2', 'age', 'active'),
            ],
          },
        ],
        output: "['nom', 'age']",
        captionAr: 'تم استخراج المفاتيح فقط دون القيم.',
        captionFr: 'Seules les clés sont extraites.',
      },
    ],
  },
  {
    id: 'dict-values',
    track: 'dicts',
    chipLabel: 'values',
    signature: 'values()',
    titleAr: 'استخراج جميع القيم',
    titleFr: 'Obtenir toutes les valeurs',
    summaryAr: 'تُعيد جميع القيم المخزنة داخل القاموس.',
    summaryFr: 'Retourne la vue contenant toutes les valeurs du dictionnaire.',
    codeLines: [
      'd = {"nom": "Ali", "age": 20}',
      'print(list(d.values()))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [
              listTile('v1', 'Ali', 'default', { keyLabel: 'nom' }),
              listTile('v2', '20', 'default', { keyLabel: 'age' }),
            ],
          },
        ],
        captionAr: 'لدينا زوجان داخل القاموس d.',
        captionFr: 'Nous avons deux paires dans d.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'values',
        rows: [
          {
            varName: 'vals',
            kind: 'list',
            tiles: [
              listTile('vo1', 'Ali', 'match'),
              listTile('vo2', '20', 'match'),
            ],
          },
        ],
        output: "['Ali', 20]",
        captionAr: 'استُخرجت القيم وحدها.',
        captionFr: 'Seules les valeurs sont récupérées.',
      },
    ],
  },
  {
    id: 'dict-items',
    track: 'dicts',
    chipLabel: 'items',
    signature: 'items()',
    titleAr: 'استخراج الأزواج (مفتاح، قيمة)',
    titleFr: 'Obtenir les paires (clé, valeur)',
    summaryAr: 'مثالية للتكرار عبر المفاتيح والقيم معاً في حلقة for.',
    summaryFr: 'Idéale pour parcourir clés et valeurs ensemble avec for.',
    codeLines: [
      'd = {"nom": "Ali", "age": 20}',
      'print(list(d.items()))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [
              listTile('i1', 'Ali', 'default', { keyLabel: 'nom' }),
              listTile('i2', '20', 'default', { keyLabel: 'age' }),
            ],
          },
        ],
        captionAr: 'كل زوج سيتحول إلى tuple من عنصرين.',
        captionFr: 'Chaque paire devient un tuple (clé, valeur).',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'items',
        rows: [
          {
            varName: 'items',
            kind: 'list',
            tiles: [
              listTile('t1', "('nom', 'Ali')", 'added'),
              listTile('t2', "('age', 20)", 'added'),
            ],
          },
        ],
        output: "[('nom', 'Ali'), ('age', 20)]",
        captionAr: 'قائمة من الأزواج الجاهزة للحلقة.',
        captionFr: 'Liste de tuples prêts pour une boucle.',
      },
    ],
  },
  {
    id: 'dict-get',
    track: 'dicts',
    chipLabel: 'get',
    signature: 'get()',
    titleAr: 'قراءة آمنة مع قيمة افتراضية',
    titleFr: 'Lecture sécurisée avec défaut',
    summaryAr: 'تجنب خطأ KeyError بإرجاع قيمة افتراضية إذا لم يوجد المفتاح.',
    summaryFr: 'Évite KeyError en retournant une valeur par défaut si la clé manque.',
    codeLines: [
      'd = {"nom": "Ali"}',
      'print(d.get("ville", "NKC"))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [listTile('g1', 'Ali', 'default', { keyLabel: 'nom' })],
          },
        ],
        captionAr: 'المفتاح "ville" غير موجود في القاموس.',
        captionFr: 'La clé "ville" n’existe pas dans le dictionnaire.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'get',
        rows: [
          {
            varName: 'res',
            kind: 'scalar',
            tiles: [listTile('defv', 'NKC', 'return', { badge: 'افتراضي' })],
          },
        ],
        output: 'NKC',
        captionAr: 'تُعاد القيمة الافتراضية "NKC" بدون خطأ.',
        captionFr: 'La valeur par défaut "NKC" est renvoyée sans erreur.',
      },
    ],
  },
  {
    id: 'dict-update',
    track: 'dicts',
    chipLabel: 'update',
    signature: 'update()',
    titleAr: 'تحديث أو إضافة مفاتيح',
    titleFr: 'Mettre à jour ou ajouter des clés',
    summaryAr: 'تُحدّث المفاتيح الموجودة وتُضيف المفاتيح الجديدة مباشرةً.',
    summaryFr: 'Modifie les clés existantes et ajoute les nouvelles.',
    codeLines: [
      'd = {"nom": "Ali", "age": 20}',
      'd.update({"age": 21, "note": 16})',
      'print(d)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [
              listTile('u1', 'Ali', 'default', { keyLabel: 'nom' }),
              listTile('u2', '20', 'default', { keyLabel: 'age' }),
            ],
          },
        ],
        captionAr: 'قبل التحديث: العمر 20 ولا يوجد مفتاح note.',
        captionFr: 'Avant : age=20 et pas de clé note.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'update',
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [
              listTile('u1', 'Ali', 'default', { keyLabel: 'nom' }),
              listTile('u2', '21', 'swap', { keyLabel: 'age', badge: 'تعديل' }),
              listTile('u3', '16', 'added', { keyLabel: 'note', badge: '+' }),
            ],
          },
        ],
        output: "{'nom': 'Ali', 'age': 21, 'note': 16}",
        captionAr: 'عُدّل age إلى 21 وأُضيف note بقيمة 16.',
        captionFr: 'age passe à 21 et note=16 est ajouté.',
      },
    ],
  },
  {
    id: 'dict-pop',
    track: 'dicts',
    chipLabel: 'pop',
    signature: 'pop()',
    titleAr: 'حذف مفتاح وإرجاع قيمته',
    titleFr: 'Supprimer une clé et retourner sa valeur',
    summaryAr: 'تُزيل الزوج المحدد من القاموس وتُرجع قيمته.',
    summaryFr: 'Retire la paire correspondant à la clé et retourne sa valeur.',
    codeLines: [
      'd = {"nom": "Ali", "age": 20}',
      'a = d.pop("age")',
      'print(a, d)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [
              listTile('dp1', 'Ali', 'default', { keyLabel: 'nom' }),
              listTile('dp2', '20', 'removed', { keyLabel: 'age', badge: '×' }),
            ],
          },
        ],
        captionAr: 'نستهدف المفتاح "age" لإزالته.',
        captionFr: 'La clé "age" est ciblée pour suppression.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'pop',
        rows: [
          {
            varName: 'd',
            kind: 'dict',
            tiles: [listTile('dp1b', 'Ali', 'default', { keyLabel: 'nom' })],
          },
          {
            varName: 'a',
            kind: 'scalar',
            tiles: [listTile('dpa', '20', 'return')],
          },
        ],
        output: "20 {'nom': 'Ali'}",
        captionAr: 'أُزيل "age" وحُفظت القيمة 20 في المتغير a.',
        captionFr: '"age" est retiré et 20 est stocké dans a.',
      },
    ],
  },

  // =========================================================================
  // 4. SETS & TUPLES (5 lessons)
  // =========================================================================
  {
    id: 'set-add',
    track: 'sets_tuples',
    chipLabel: 'add',
    signature: 'set.add()',
    titleAr: 'إضافة عنصر فريد إلى المجموعة',
    titleFr: 'Ajouter un élément unique au set',
    summaryAr: 'المجموعة (set) لا تقبل التكرار، فتُضيف العنصر فقط إن لم يكن موجوداً.',
    summaryFr: 'Un set n’accepte pas les doublons.',
    codeLines: [
      's = {1, 2}',
      's.add(3)',
      's.add(2)',
      'print(s)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 's',
            kind: 'set',
            tiles: [listTile('n1', '1'), listTile('n2', '2')],
          },
        ],
        captionAr: 'مجموعة تحتوي على 1 و2.',
        captionFr: 'Un set contenant 1 et 2.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'add',
        rows: [
          {
            varName: 's',
            kind: 'set',
            tiles: [
              listTile('n1', '1'),
              listTile('n2', '2'),
              listTile('n3', '3', 'added', { badge: '+' }),
            ],
          },
        ],
        captionAr: 'أُضيف العدد 3 لأنه غير موجود مسبقاً.',
        captionFr: '3 est ajouté car il était absent.',
      },
      {
        activeLine: 3,
        visibleLines: 4,
        highlightToken: 'add(2)',
        rows: [
          {
            varName: 's',
            kind: 'set',
            tiles: [
              listTile('n1', '1'),
              listTile('n2', '2', 'scan', { badge: 'موجود' }),
              listTile('n3', '3'),
            ],
          },
        ],
        output: '{1, 2, 3}',
        captionAr: 'العدد 2 موجود مسبقاً لذلك يتم تجاهل التكرار.',
        captionFr: '2 existe déjà, le doublon est ignoré.',
      },
    ],
  },
  {
    id: 'set-union',
    track: 'sets_tuples',
    chipLabel: 'union',
    signature: 'union()',
    titleAr: 'اتحاد مجموعتين (∪)',
    titleFr: 'Union de deux sets (∪)',
    summaryAr: 'تجمع جميع العناصر الفريدة من المجموعتين معاً.',
    summaryFr: 'Regroupe tous les éléments uniques des deux ensembles.',
    codeLines: [
      'a = {1, 2}',
      'b = {2, 3}',
      'print(a.union(b))',
    ],
    frames: [
      {
        activeLine: 2,
        visibleLines: 2,
        rows: [
          {
            varName: 'a',
            kind: 'set',
            tiles: [listTile('a1', '1'), listTile('a2', '2', 'active')],
          },
          {
            varName: 'b',
            kind: 'set',
            tiles: [listTile('b2', '2', 'active'), listTile('b3', '3')],
          },
        ],
        captionAr: 'العدد 2 مشترك بين a وb.',
        captionFr: '2 est présent dans les deux ensembles.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        highlightToken: 'union',
        rows: [
          {
            varName: 'a ∪ b',
            kind: 'set',
            tiles: [
              listTile('u1', '1', 'match'),
              listTile('u2', '2', 'match'),
              listTile('u3', '3', 'match'),
            ],
          },
        ],
        output: '{1, 2, 3}',
        captionAr: 'الاتحاد يحتوي على كل العناصر دون تكرار.',
        captionFr: 'L’union contient chaque élément une seule fois.',
      },
    ],
  },
  {
    id: 'set-intersection',
    track: 'sets_tuples',
    chipLabel: 'inter',
    signature: 'intersection()',
    titleAr: 'تقاطع مجموعتين (∩)',
    titleFr: 'Intersection de deux sets (∩)',
    summaryAr: 'تُعيد فقط العناصر المشتركة الموجودة في كلتا المجموعتين.',
    summaryFr: 'Retourne uniquement les éléments communs aux deux sets.',
    codeLines: [
      'a = {1, 2, 3}',
      'b = {2, 3, 4}',
      'print(a.intersection(b))',
    ],
    frames: [
      {
        activeLine: 2,
        visibleLines: 2,
        rows: [
          {
            varName: 'a',
            kind: 'set',
            tiles: [
              listTile('ia1', '1'),
              listTile('ia2', '2', 'match'),
              listTile('ia3', '3', 'match'),
            ],
          },
          {
            varName: 'b',
            kind: 'set',
            tiles: [
              listTile('ib2', '2', 'match'),
              listTile('ib3', '3', 'match'),
              listTile('ib4', '4'),
            ],
          },
        ],
        captionAr: 'نبحث عن العناصر المشتركة بين a وb.',
        captionFr: 'On garde les éléments communs à a et b.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        highlightToken: 'intersection',
        rows: [
          {
            varName: 'a ∩ b',
            kind: 'set',
            tiles: [
              listTile('r2', '2', 'added'),
              listTile('r3', '3', 'added'),
            ],
          },
        ],
        output: '{2, 3}',
        captionAr: 'العنصران المشتركان هما 2 و3 فقط.',
        captionFr: 'Seuls 2 et 3 appartiennent aux deux ensembles.',
      },
    ],
  },
  {
    id: 'tuple-unpack',
    track: 'sets_tuples',
    chipLabel: 'unpack',
    signature: 'a, b = t',
    titleAr: 'تفكيك الصف (Tuple Unpacking)',
    titleFr: 'Dépaquetage de tuple',
    summaryAr: 'توزيع قيم الـ tuple مباشرةً على عدة متغيرات في سطر واحد.',
    summaryFr: 'Affecte les valeurs d’un tuple à plusieurs variables en une ligne.',
    codeLines: [
      'point = (18, 12)',
      'x, y = point',
      'print(x, y)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'point',
            kind: 'tuple',
            tiles: [
              listTile('pt0', '18', 'default', { indexLabel: '0' }),
              listTile('pt1', '12', 'default', { indexLabel: '1' }),
            ],
          },
        ],
        captionAr: 'tuple ثابت يحتوي على إحداثيين.',
        captionFr: 'Un tuple immuable contenant deux coordonnées.',
      },
      {
        activeLine: 2,
        visibleLines: 3,
        highlightToken: 'x, y',
        rows: [
          {
            varName: 'x',
            kind: 'scalar',
            tiles: [listTile('vx', '18', 'added')],
          },
          {
            varName: 'y',
            kind: 'scalar',
            tiles: [listTile('vy', '12', 'added')],
          },
        ],
        output: '18 12',
        captionAr: 'أخذ x القيمة الأولى وy القيمة الثانية.',
        captionFr: 'x reçoit la première valeur et y la seconde.',
      },
    ],
  },
  {
    id: 'tuple-count',
    track: 'sets_tuples',
    chipLabel: 'count',
    signature: 'tuple.count()',
    titleAr: 'العد داخل tuple ثابت',
    titleFr: 'Compter dans un tuple',
    summaryAr: 'بما أن الـ tuple غير قابل للتعديل، فأهم دواله count() وindex().',
    summaryFr: 'Un tuple étant immuable, il expose surtout count() et index().',
    codeLines: [
      'notes = (10, 15, 10, 18)',
      'print(notes.count(10))',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'notes',
            kind: 'tuple',
            tiles: [
              listTile('tn0', '10', 'match', { badge: '1' }),
              listTile('tn1', '15'),
              listTile('tn2', '10', 'match', { badge: '2' }),
              listTile('tn3', '18'),
            ],
          },
        ],
        captionAr: 'نفحص كم مرة تكررت العلامة 10.',
        captionFr: 'On compte les occurrences de la note 10.',
      },
      {
        activeLine: 2,
        visibleLines: 2,
        highlightToken: 'count',
        rows: [
          {
            varName: 'res',
            kind: 'scalar',
            tiles: [listTile('tc', '2', 'return')],
          },
        ],
        output: '2',
        captionAr: 'تكررت العلامة 10 مرتين.',
        captionFr: 'La note 10 apparaît 2 fois.',
      },
    ],
  },

  // =========================================================================
  // 5. CONTROL FLOW (4 lessons)
  // =========================================================================
  {
    id: 'cf-for',
    track: 'control_flow',
    chipLabel: 'for',
    signature: 'for i in range()',
    titleAr: 'تتبع حلقة for خطوةً بخطوة',
    titleFr: 'Tracer une boucle for',
    summaryAr: 'تتغير قيمة i تلقائياً من 0 حتى n-1 مع كل دورة.',
    summaryFr: 'La variable i prend successivement les valeurs 0 à n-1.',
    codeLines: [
      'total = 0',
      'for i in range(3):',
      '    total += i',
      'print(total)',
    ],
    frames: [
      {
        activeLine: 2,
        visibleLines: 3,
        highlightToken: 'range(3)',
        rows: [
          {
            varName: 'i',
            kind: 'scalar',
            tiles: [listTile('fi0', '0', 'active')],
          },
          {
            varName: 'total',
            kind: 'scalar',
            tiles: [listTile('ft0', '0', 'default')],
          },
        ],
        captionAr: 'الدورة الأولى: i = 0 → total = 0 + 0 = 0.',
        captionFr: 'Tour 1 : i = 0 → total = 0.',
      },
      {
        activeLine: 3,
        visibleLines: 3,
        highlightToken: 'total += i',
        rows: [
          {
            varName: 'i',
            kind: 'scalar',
            tiles: [listTile('fi1', '1', 'active')],
          },
          {
            varName: 'total',
            kind: 'scalar',
            tiles: [listTile('ft1', '1', 'swap')],
          },
        ],
        captionAr: 'الدورة الثانية: i = 1 → total = 0 + 1 = 1.',
        captionFr: 'Tour 2 : i = 1 → total = 1.',
      },
      {
        activeLine: 4,
        visibleLines: 4,
        rows: [
          {
            varName: 'i',
            kind: 'scalar',
            tiles: [listTile('fi2', '2', 'active')],
          },
          {
            varName: 'total',
            kind: 'scalar',
            tiles: [listTile('ft2', '3', 'match')],
          },
        ],
        output: '3',
        captionAr: 'الدورة الثالثة: i = 2 → total = 1 + 2 = 3.',
        captionFr: 'Tour 3 : i = 2 → total = 3.',
      },
    ],
  },
  {
    id: 'cf-while',
    track: 'control_flow',
    chipLabel: 'while',
    signature: 'while n > 0',
    titleAr: 'حلقة while التنازلية',
    titleFr: 'Boucle while décrémentale',
    summaryAr: 'تستمر الحلقة طالما الشرط صحيح وتتوقف فور أن يصبح خطأً.',
    summaryFr: 'La boucle répète tant que la condition reste vraie.',
    codeLines: [
      'n = 3',
      'while n > 0:',
      '    print(n)',
      '    n -= 1',
    ],
    frames: [
      {
        activeLine: 2,
        visibleLines: 4,
        highlightToken: 'n > 0',
        rows: [
          {
            varName: 'n',
            kind: 'scalar',
            tiles: [listTile('w3', '3', 'match', { badge: 'True' })],
          },
        ],
        output: '3',
        captionAr: '3 > 0 صحيح ← يطبع 3 ثم تصبح n = 2.',
        captionFr: '3 > 0 est vrai → affiche 3 puis n = 2.',
      },
      {
        activeLine: 2,
        visibleLines: 4,
        highlightToken: 'n > 0',
        rows: [
          {
            varName: 'n',
            kind: 'scalar',
            tiles: [listTile('w2', '2', 'match', { badge: 'True' })],
          },
        ],
        output: '3\n2',
        captionAr: '2 > 0 صحيح ← يطبع 2 ثم تصبح n = 1.',
        captionFr: '2 > 0 est vrai → affiche 2 puis n = 1.',
      },
      {
        activeLine: 2,
        visibleLines: 4,
        highlightToken: 'n > 0',
        rows: [
          {
            varName: 'n',
            kind: 'scalar',
            tiles: [listTile('w0', '0', 'removed', { badge: 'False' })],
          },
        ],
        output: '3\n2\n1',
        captionAr: 'عند n = 0 يصبح الشرط False وتتوقف الحلقة.',
        captionFr: 'Quand n = 0, la condition est fausse : arrêt.',
      },
    ],
  },
  {
    id: 'cf-if',
    track: 'control_flow',
    chipLabel: 'if/elif',
    signature: 'if / elif / else',
    titleAr: 'اختيار المسار الشرطي',
    titleFr: 'Branchement conditionnel',
    summaryAr: 'يتوقف التنفيذ عند أول شرط يتحقق فقط ولا يفحص الباقي.',
    summaryFr: 'Exécute uniquement la première branche vraie.',
    codeLines: [
      'note = 14',
      'if note >= 16: res = "TB"',
      'elif note >= 12: res = "Bien"',
      'else: res = "Pass"',
    ],
    frames: [
      {
        activeLine: 2,
        visibleLines: 4,
        highlightToken: 'note >= 16',
        rows: [
          {
            varName: 'note',
            kind: 'branch',
            tiles: [
              listTile('b1', '14 >= 16 ?', 'removed', { badge: 'False' }),
              listTile('b2', '14 >= 12 ?', 'default'),
              listTile('b3', 'else', 'default'),
            ],
          },
        ],
        captionAr: 'الشرط الأول خطأ، فننتقل إلى elif.',
        captionFr: 'Premier test faux, on passe à elif.',
      },
      {
        activeLine: 3,
        visibleLines: 4,
        highlightToken: 'note >= 12',
        rows: [
          {
            varName: 'note',
            kind: 'branch',
            tiles: [
              listTile('b1b', '14 >= 16 ?', 'removed', { badge: 'False' }),
              listTile('b2b', '14 >= 12 ?', 'match', { badge: 'True' }),
              listTile('b3b', 'else', 'default'),
            ],
          },
        ],
        output: 'res = "Bien"',
        captionAr: 'الشرط الثاني صحيح ← res = "Bien" ونتجاهل else.',
        captionFr: 'Deuxième test vrai → res = "Bien".',
      },
    ],
  },
  {
    id: 'cf-break',
    track: 'control_flow',
    chipLabel: 'break',
    signature: 'break / continue',
    titleAr: 'إيقاف أو تخطي الدورة',
    titleFr: 'Interrompre ou sauter un tour',
    summaryAr: 'continue تتخطى الدورة الحالية، أما break فتنهي الحلقة فوراً.',
    summaryFr: 'continue passe au tour suivant ; break arrête la boucle.',
    codeLines: [
      'for x in [1, 2, 3, 4]:',
      '    if x == 3: break',
      '    print(x)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 3,
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('bk1', '1', 'match'),
              listTile('bk2', '2', 'match'),
              listTile('bk3', '3', 'removed', { badge: 'STOP' }),
              listTile('bk4', '4', 'default'),
            ],
          },
        ],
        captionAr: 'نطبع 1 و2 ثم نصل إلى x == 3.',
        captionFr: '1 et 2 s’affichent, puis on arrive à x == 3.',
      },
      {
        activeLine: 2,
        visibleLines: 3,
        highlightToken: 'break',
        rows: [
          {
            varName: 'x',
            kind: 'list',
            tiles: [
              listTile('bk1b', '1', 'active'),
              listTile('bk2b', '2', 'active'),
              listTile('bk3b', '3', 'removed', { badge: 'break' }),
              listTile('bk4b', '4', 'scan'),
            ],
          },
        ],
        output: '1\n2',
        captionAr: 'تُنهي break الحلقة فوراً فلا يُطبع 3 ولا 4.',
        captionFr: 'break stoppe la boucle avant 3 et 4.',
      },
    ],
  },

  // =========================================================================
  // 6. FUNCTIONS & RECURSION (3 lessons)
  // =========================================================================
  {
    id: 'fn-call',
    track: 'functions',
    chipLabel: 'def',
    signature: 'def / return',
    titleAr: 'استدعاء دالة وإرجاع نتيجة',
    titleFr: 'Appel de fonction & return',
    summaryAr: 'تستقبل الدالة وسيطاً (parameter) وتعيد القيمة المحسوبة عبر return.',
    summaryFr: 'La fonction reçoit un argument et renvoie un résultat via return.',
    codeLines: [
      'def double(n):',
      '    return n * 2',
      'res = double(7)',
    ],
    frames: [
      {
        activeLine: 3,
        visibleLines: 3,
        highlightToken: 'double(7)',
        rows: [
          {
            varName: 'stack',
            kind: 'stack',
            tiles: [listTile('sf1', 'double(n=7)', 'active', { badge: 'دخول' })],
          },
        ],
        captionAr: 'نستدعي double بتمرير n = 7.',
        captionFr: 'Appel de double avec n = 7.',
      },
      {
        activeLine: 2,
        visibleLines: 3,
        highlightToken: 'return',
        rows: [
          {
            varName: 'res',
            kind: 'scalar',
            tiles: [listTile('sr1', '14', 'return', { badge: 'return' })],
          },
        ],
        output: '14',
        captionAr: 'تُرجع الدالة 7 × 2 = 14 وتُخزَّن في res.',
        captionFr: 'La fonction retourne 14 dans res.',
      },
    ],
  },
  {
    id: 'fn-fact',
    track: 'functions',
    chipLabel: 'fact(3)',
    signature: 'Recursion Stack',
    titleAr: 'مكدس الاستدعاء في العاملي fact(3)',
    titleFr: 'Pile d’appels récursive fact(3)',
    summaryAr: 'كل استدعاء يُضاف إلى المكدس (push) ثم يُفرّغ بالعودة (pop).',
    summaryFr: 'Chaque appel s’empile jusqu’au cas de base puis retourne.',
    codeLines: [
      'def fact(n):',
      '    if n <= 1: return 1',
      '    return n * fact(n - 1)',
      'print(fact(3))',
    ],
    frames: [
      {
        activeLine: 4,
        visibleLines: 4,
        highlightToken: 'fact(3)',
        rows: [
          {
            varName: 'stack',
            kind: 'stack',
            tiles: [
              listTile('f3', 'fact(3) → 3 * fact(2)', 'active'),
              listTile('f2', 'fact(2) → 2 * fact(1)', 'scan'),
            ],
          },
        ],
        captionAr: 'تُكدَّس الاستدعاءات نزولاً حتى الوصول لحالة الأساس.',
        captionFr: 'Les appels s’empilent jusqu’au cas de base.',
      },
      {
        activeLine: 2,
        visibleLines: 4,
        highlightToken: 'return 1',
        rows: [
          {
            varName: 'stack',
            kind: 'stack',
            tiles: [
              listTile('f3b', 'fact(3) → 3 * fact(2)', 'default'),
              listTile('f2b', 'fact(2) → 2 * fact(1)', 'default'),
              listTile('f1b', 'fact(1) → returns 1', 'added', { badge: 'base' }),
            ],
          },
        ],
        captionAr: 'عند n = 1 يتحقق شرط التوقف وتبدأ العودة.',
        captionFr: 'À n = 1, le cas de base retourne 1.',
      },
      {
        activeLine: 3,
        visibleLines: 4,
        rows: [
          {
            varName: 'stack',
            kind: 'stack',
            tiles: [
              listTile('f3c', 'fact(3) → 3 * 2 = 6', 'match', { badge: '✓' }),
            ],
          },
        ],
        output: '6',
        captionAr: 'تتضاعف النتائج أثناء الرجوع: 1 → 2 → 6.',
        captionFr: 'Les retours remontent : 1 → 2 → 6.',
      },
    ],
  },
  {
    id: 'fn-comprehension',
    track: 'functions',
    chipLabel: 'comp',
    signature: '[x*2 for x in nums]',
    titleAr: 'فهم القوائم (List Comprehension)',
    titleFr: 'Liste en compréhension',
    summaryAr: 'طريقة بايثون المختصرة والسريعة لبناء قائمة جديدة في سطر واحد.',
    summaryFr: 'Syntaxe concise Python pour construire une liste en une ligne.',
    codeLines: [
      'nums = [1, 2, 3, 4]',
      'sq = [x * 2 for x in nums]',
      'print(sq)',
    ],
    frames: [
      {
        activeLine: 1,
        visibleLines: 1,
        rows: [
          {
            varName: 'nums',
            kind: 'list',
            tiles: [
              listTile('lc0', '1'),
              listTile('lc1', '2'),
              listTile('lc2', '3'),
              listTile('lc3', '4'),
            ],
          },
        ],
        captionAr: 'القائمة المصدر تحتوي على أربعة أعداد.',
        captionFr: 'Liste source contenant 4 nombres.',
      },
      {
        activeLine: 2,
        visibleLines: 3,
        highlightToken: 'x * 2',
        rows: [
          {
            varName: 'nums',
            kind: 'list',
            tiles: [
              listTile('lc0b', '1', 'scan'),
              listTile('lc1b', '2', 'scan'),
              listTile('lc2b', '3', 'scan'),
              listTile('lc3b', '4', 'scan'),
            ],
          },
          {
            varName: 'sq',
            kind: 'list',
            tiles: [
              listTile('sq0', '2', 'added'),
              listTile('sq1', '4', 'added'),
              listTile('sq2', '6', 'added'),
              listTile('sq3', '8', 'added'),
            ],
          },
        ],
        output: '[2, 4, 6, 8]',
        captionAr: 'يُضرب كل عنصر في 2 لبناء القائمة الجديدة sq.',
        captionFr: 'Chaque élément est multiplié par 2 dans sq.',
      },
    ],
  },
];

const ALL_RICH_SCRIPTS = {
  ...PYTHON_LESSON_RICH_SCRIPTS,
  ...PYTHON_LESSON_EXTRA_SCRIPTS,
};

const ALL_PURE_ARABIC_SPEECH = {
  ...PURE_ARABIC_SPEECH_PART_1,
  ...PURE_ARABIC_SPEECH_PART_2,
};

function expandPythonLesson(raw: PythonAnimatedLesson): PythonAnimatedLesson {
  const script =
    ALL_RICH_SCRIPTS[raw.id] ??
    getRichScriptForLesson(raw.id, raw.signature, raw.titleAr, raw.summaryAr, raw.titleFr, raw.summaryFr);
  const pureSpeech = ALL_PURE_ARABIC_SPEECH[raw.id];

  const firstFrame = raw.frames[0];
  const lastFrame = raw.frames[raw.frames.length - 1];
  const finalOutput = lastFrame?.output;

  const stepDurationEach =
    raw.frames.length <= 2 ? 13_000 : 12_000;

  const expandedFrames: PythonAnimationFrame[] = [
    {
      activeLine: 1,
      visibleLines: raw.codeLines.length,
      highlightToken: raw.chipLabel,
      rows: firstFrame.rows,
      phase: 'intro',
      phaseLabelAr: 'مقدمة وتعريف',
      phaseLabelFr: 'Introduction',
      cardHeadlineAr: `${raw.signature} — ${raw.titleAr}`,
      cardHeadlineFr: `${raw.signature} — ${raw.titleFr}`,
      captionAr: script.introAr,
      captionFr: script.introFr,
      speechAr: pureSpeech?.intro,
      durationMs: 18_000,
    },
    {
      activeLine: 1,
      visibleLines: 1,
      rows: firstFrame.rows,
      phase: 'setup',
      phaseLabelAr: 'تهيئة الذاكرة',
      phaseLabelFr: 'Initialisation',
      captionAr: script.setupAr,
      captionFr: script.setupFr,
      speechAr: pureSpeech?.setup,
      durationMs: 16_000,
    },
    ...raw.frames.map((frame, idx) => ({
      ...frame,
      // Reveal output cleanly during the dedicated Output phase and afterward
      output: undefined,
      phase: 'step' as const,
      phaseLabelAr: `التنفيذ (${idx + 1}/${raw.frames.length})`,
      phaseLabelFr: `Exécution (${idx + 1}/${raw.frames.length})`,
      speechAr: pureSpeech?.steps[idx] ?? pureSpeech?.steps[pureSpeech.steps.length - 1],
      durationMs: Math.max(frame.durationMs ?? 0, stepDurationEach),
    })),
    {
      ...lastFrame,
      activeLine: raw.codeLines.length,
      visibleLines: raw.codeLines.length,
      output: finalOutput,
      phase: 'output',
      phaseLabelAr: 'الناتج النهائي',
      phaseLabelFr: 'Résultat final',
      captionAr: script.outputAr,
      captionFr: script.outputFr,
      speechAr: pureSpeech?.output,
      durationMs: 14_000,
    },
    {
      ...lastFrame,
      activeLine: lastFrame.activeLine,
      visibleLines: raw.codeLines.length,
      output: finalOutput,
      phase: 'tip',
      phaseLabelAr: 'قاعدة للامتحان',
      phaseLabelFr: 'Astuce examen',
      cardHeadlineAr: 'تنبيه مهم للامتحان',
      cardHeadlineFr: 'Point clé pour l’examen',
      captionAr: script.examTipAr,
      captionFr: script.examTipFr,
      speechAr: pureSpeech?.tip,
      durationMs: 18_000,
    },
    {
      ...lastFrame,
      activeLine: raw.codeLines.length,
      visibleLines: raw.codeLines.length,
      output: finalOutput,
      phase: 'check',
      phaseLabelAr: 'اختبر فهمك',
      phaseLabelFr: 'Vérification',
      cardHeadlineAr: script.checkQuestionAr,
      cardHeadlineFr: script.checkQuestionFr,
      checkAnswerAr: script.checkAnswerAr,
      checkAnswerFr: script.checkAnswerFr,
      captionAr: `${script.checkQuestionAr} الإجابة: ${script.checkAnswerAr}`,
      captionFr: `${script.checkQuestionFr} Réponse : ${script.checkAnswerFr}`,
      speechAr: pureSpeech?.check,
      durationMs: 14_000,
    },
  ];

  // Guarantee strict >= 90s minimum even for tiny edge cases
  const totalMs = expandedFrames.reduce((sum, f) => sum + (f.durationMs ?? 0), 0);
  if (totalMs < MIN_LESSON_DURATION_MS) {
    const deficit = MIN_LESSON_DURATION_MS - totalMs;
    expandedFrames[0].durationMs = (expandedFrames[0].durationMs ?? 0) + deficit;
  }

  return {
    ...raw,
    frames: expandedFrames,
  };
}

export const PYTHON_ANIMATED_LESSONS: PythonAnimatedLesson[] =
  RAW_PYTHON_ANIMATED_LESSONS.map(expandPythonLesson);

export function getLessonTotalDurationMs(lesson: PythonAnimatedLesson): number {
  return lesson.frames.reduce((sum, frame) => sum + (frame.durationMs ?? 12_000), 0);
}

export function getLessonFrameOffsetsMs(lesson: PythonAnimatedLesson): number[] {
  const offsets: number[] = [];
  let acc = 0;
  for (const frame of lesson.frames) {
    offsets.push(acc);
    acc += frame.durationMs ?? 12_000;
  }
  return offsets;
}

export function formatVideoClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getPythonLessonsByTrack(track: PythonTrackId): PythonAnimatedLesson[] {
  return PYTHON_ANIMATED_LESSONS.filter((lesson) => lesson.track === track);
}
