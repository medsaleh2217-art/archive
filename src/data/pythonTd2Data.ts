import type { PythonSfxKind } from '../utils/pythonSfx';

export type Td2StepPhase =
  | 'problem'
  | 'analysis'
  | 'strategy'
  | 'code'
  | 'trace'
  | 'output'
  | 'summary';

export interface Td2VarChip {
  name: string;
  value: string;
  tone?: 'default' | 'sky' | 'amber' | 'emerald' | 'rose';
}

export interface Td2WhatIfItem {
  question: string;
  outcome: string;
}

export interface Td2MethodStep {
  phase: Td2StepPhase;
  badgeAr: string;
  badgeFr: string;
  headlineAr: string;
  headlineFr: string;
  noteAr: string;
  noteFr: string;
  /** Hand-crafted 100% pure Modern Standard Arabic (العربية الفصحى) narration script for crystal-clear voice playback */
  speechTextAr?: string;
  /** Beginner-first explanation: WHY do we write this exact line or token? */
  whyAr?: string;
  /** Concrete "What if...?" possibilities showing what changes if removed, moved, or altered */
  whatIfsAr?: Td2WhatIfItem[];
  visibleLines: number;
  activeLine?: number;
  highlightToken?: string;
  vars: Td2VarChip[];
  output?: string;
  durationMs: number;
  sfx: PythonSfxKind;
}

export interface Td2MethodSolution {
  id: string;
  methodNum: number;
  labelAr: string;
  labelFr: string;
  titleAr: string;
  titleFr: string;
  levelTagAr: string;
  levelTagFr: string;
  complexity: string;
  fileLabel?: string;
  isProfessorSolution?: boolean;
  prosAr: string;
  consAr: string;
  whenToUseAr: string;
  /** Quick 1-click beginner "What if?" prompts for the interactive AI Professor chat below the video */
  suggestedQuestionsAr?: string[];
  codeLines: string[];
  steps: Td2MethodStep[];
}

export interface Td2Exercise {
  id: string;
  number: number;
  chipLabel: string;
  titleAr: string;
  titleFr: string;
  statementAr: string;
  statementFr: string;
  exampleInput: string;
  exampleOutput: string;
  inputsAr: string;
  goalAr: string;
  edgeCasesAr: string;
  isCustom?: boolean;
  sourceTitle?: string;
  methods: Td2MethodSolution[];
}

export const TD2_PHASE_ORDER: Td2StepPhase[] = [
  'problem',
  'analysis',
  'strategy',
  'code',
  'trace',
  'output',
  'summary',
];

export const TD2_PHASE_LABELS: Record<Td2StepPhase, { ar: string; fr: string }> = {
  problem: { ar: 'المطلب', fr: 'Énoncé' },
  analysis: { ar: 'التحليل', fr: 'Analyse' },
  strategy: { ar: 'الطريقة', fr: 'Approche' },
  code: { ar: 'الكود', fr: 'Code' },
  trace: { ar: 'التتبع', fr: 'Trace' },
  output: { ar: 'النتيجة', fr: 'Résultat' },
  summary: { ar: 'الخلاصة', fr: 'Bilan' },
};

const VALID_SFX: Set<PythonSfxKind> = new Set([
  'step',
  'condTrue',
  'condFalse',
  'output',
  'stop',
  'whoosh',
  'summary',
  'complete',
]);

function makeIntroSteps(
  ex: {
    statementAr: string;
    statementFr: string;
    inputsAr: string;
    goalAr: string;
    edgeCasesAr: string;
    speechProblemAr: string;
    speechAnalysisAr: string;
  },
  method: {
    methodNum: number;
    badgeAr?: string;
    badgeFr?: string;
    titleAr: string;
    titleFr: string;
    levelTagAr: string;
    complexity: string;
    strategyNoteAr: string;
    strategyNoteFr: string;
    speechStrategyAr: string;
  },
): Td2MethodStep[] {
  return [
    {
      phase: 'problem',
      badgeAr: 'المطلب',
      badgeFr: 'Énoncé',
      headlineAr: 'أولاً: قراءة مطلب التمرين من TD2_Python.pdf',
      headlineFr: '1. Lire l’énoncé du TD2_Python.pdf',
      noteAr: ex.statementAr,
      noteFr: ex.statementFr,
      speechTextAr: ex.speechProblemAr,
      visibleLines: 0,
      vars: [],
      durationMs: 7000,
      sfx: 'whoosh',
    },
    {
      phase: 'analysis',
      badgeAr: 'التحليل',
      badgeFr: 'Analyse',
      headlineAr: 'ثانياً: تحليل المدخلات والمطلوب والحالات الخاصة',
      headlineFr: '2. Analyser entrées, objectif et cas limites',
      noteAr: `المدخلات: ${ex.inputsAr} · المطلوب: ${ex.goalAr}`,
      noteFr: 'Entrées → Objectif → Cas limites',
      speechTextAr: ex.speechAnalysisAr,
      visibleLines: 0,
      vars: [],
      durationMs: 7200,
      sfx: 'step',
    },
    {
      phase: 'strategy',
      badgeAr: method.badgeAr || `الطريقة ${method.methodNum}`,
      badgeFr: method.badgeFr || `Méthode ${method.methodNum}`,
      headlineAr: `${method.titleAr} (${method.levelTagAr} · ${method.complexity})`,
      headlineFr: `${method.titleFr} (${method.complexity})`,
      noteAr: method.strategyNoteAr,
      noteFr: method.strategyNoteFr,
      speechTextAr: method.speechStrategyAr,
      visibleLines: 0,
      vars: [],
      durationMs: 6800,
      sfx: 'condTrue',
    },
  ];
}

function makeSummaryStep(
  codeLen: number,
  output: string,
  prosAr: string,
  whenToUseAr: string,
  complexity: string,
  speechSummaryAr: string,
): Td2MethodStep {
  return {
    phase: 'summary',
    badgeAr: 'الخلاصة',
    badgeFr: 'Bilan',
    headlineAr: 'خلاصة الطريقة ومتى نستخدمها في الامتحان',
    headlineFr: 'Bilan de la méthode',
    noteAr: `${prosAr} — التعقيد: ${complexity}. ${whenToUseAr}`,
    noteFr: `Complexité : ${complexity}`,
    speechTextAr: speechSummaryAr,
    visibleLines: codeLen,
    vars: [],
    output,
    durationMs: 7000,
    sfx: 'complete',
  };
}

export const PYTHON_TD2_EXERCISES: Td2Exercise[] = [
  // =========================================================================
  // EXERCICE 1 — TD2_Python.pdf & td2 correction.py
  // =========================================================================
  {
    id: 'td2-ex1',
    number: 1,
    chipLabel: 'Ex 1 · كلمات ≥ 7',
    titleAr: 'استخراج الكلمات التي طولها 7 أحرف أو أكثر',
    titleFr: 'Mots d’une phrase de longueur ≥ 7',
    statementAr:
      'اكتب دالة f تستقبل جملة s وتُعيد قائمة بكل الكلمات الموجودة فيها والتي طولها أكبر من أو يساوي 7 أحرف.',
    statementFr:
      'Écrire une fonction f qui prend une chaîne s et retourne la liste des mots de longueur ≥ 7.',
    exampleInput: 's = "Bonjour les etudiants de Master MAI"',
    exampleOutput: "['Bonjour', 'etudiants']",
    inputsAr: 'سلسلة نصية s تمثل جملة مفصولة بمسافات',
    goalAr: 'قائمة كلمات تحتوي فقط الكلمات التي length >= 7',
    edgeCasesAr:
      'كلمة "Bonjour" طولها 7 تماماً فتُقبل (≥ 7)، بينما "Master" طولها 6 فتُرفض. ملاحظة: ملف الأستاذ سمّى الدالة my_function.',
    methods: [
      {
        id: 'td2-ex1-m1',
        methodNum: 1,
        labelAr: 'الطريقة 1 · حل الأستاذ',
        labelFr: 'Méthode 1 · Prof',
        titleAr: 'حلقة for + split() + append()',
        titleFr: 'Correction du prof : for + split() + append()',
        levelTagAr: 'مطابقة لـ td2 correction.py',
        levelTagFr: 'Solution prof',
        complexity: 'O(n)',
        fileLabel: 'td2 correction.py · Ex 1',
        isProfessorSolution: true,
        prosAr: 'نفس كود الأستاذ حرفياً، واضح جداً وسهل التتبع في الامتحان خطوة بخطوة',
        consAr: 'الدالة في نص التمرين اسمها f بينما سمّاها الأستاذ my_function',
        whenToUseAr: 'استخدمها دائماً إذا طُلب منك أسلوب الحلقات الكلاسيكي أو مراجعة تصحيح الأستاذ.',
        suggestedQuestionsAr: [
          'ماذا لو كتبنا mots = [] داخل حلقة for بدل خارجها؟',
          'ماذا لو غيّرنا >= 7 إلى > 7 فقط؟ ماذا سيتغير في الناتج؟',
          'ماذا لو حذفنا return mots في نهاية الدالة؟',
          'ماذا لو نسينا الأقواس في s.split() وكتبنا s.split فقط؟',
        ],
        codeLines: [
          'def my_function(s):',
          '    mots = []',
          '    for mot in s.split():',
          '        if len(mot) >= 7:',
          '            mots.append(mot)',
          '    return mots',
          '',
          'print(my_function("Bonjour les etudiants de Master MAI"))',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr:
                'اكتب دالة f تستقبل جملة s وتُعيد قائمة بكل الكلمات الموجودة فيها والتي طولها أكبر من أو يساوي 7 أحرف.',
              statementFr: 'Retourner les mots de longueur ≥ 7 dans une phrase s.',
              inputsAr: 'الجملة: "Bonjour les etudiants de Master MAI"',
              goalAr: "إرجاع ['Bonjour', 'etudiants']",
              edgeCasesAr: 'احذر من علامة >= مقابل > لأن كلمة Bonjour طولها 7 بالضبط.',
              speechProblemAr:
                'أهلاً بك يا بني في التمرين الأول من الأعمال الموجهة الثانية. المطلوب كتابة دالة تستقبل جملة نصية وتُعيد قائمة تضم فقط الكلمات التي يبلغ طولها سبعة أحرف أو أكثر.',
              speechAnalysisAr:
                'قبل كتابة أي سطر برمجي، نسأل أنفسنا: ما المدخل؟ جملة مفصولة بمسافات. وما المطلوب؟ قائمة بالكلمات الطويلة فقط. سنشرح الآن كل سطر وكلمة من كود الأستاذ نقطةً نقطة، ولماذا نكتبها، وماذا لو حذفناها أو غيّرناها.',
            },
            {
              methodNum: 1,
              badgeAr: 'حل الأستاذ',
              badgeFr: 'Solution prof',
              titleAr: 'حل الأستاذ: split() مع حلقة for',
              titleFr: 'Correction du prof',
              levelTagAr: 'td2 correction.py',
              complexity: 'O(n)',
              strategyNoteAr:
                'سنفتح الدالة بـ def، ثم ننشئ قائمة فارغة mots، ثم نقطّع الجملة بـ split()، ثم نختبر طول كل كلمة ونعيد القائمة.',
              strategyNoteFr: 'def → mots=[] → for s.split() → if len>=7 → append → return.',
              speechStrategyAr:
                'سنمشي في حل الأستاذ سطراً بسطر كأستاذ يشرح لمبتدئ: نفتح الدالة أولاً، ثم نحضّر سلة فارغة، ثم نقطّع الجملة، ثم نمرّ على كل كلمة، ونختبر طولها، وأخيراً نُرجع السلة.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'سطر 1 · def',
            badgeFr: 'Ligne 1 · def',
            headlineAr: 'نفتح الدالة بـ def ونسمّيها my_function بالمعامل s',
            headlineFr: 'Déclaration de la fonction',
            noteAr: 'def تُخبر Python أننا نُنشئ دالة؛ و s هو الصندوق الذي سيستقبل الجملة عند الاستدعاء.',
            noteFr: 'Mot-clé def + nom + paramètre s.',
            whyAr: 'لأن التمرين طلب دالة قابلة لإعادة الاستخدام مع أي جملة نمررها لها.',
            whatIfsAr: [
              { question: 'لو حذفنا النقطتين (:)؟', outcome: 'خطأ SyntaxError فوراً قبل التشغيل.' },
              { question: 'لو لم نضع المعامل s بين القوسين؟', outcome: 'عند استدعاء الدالة بجملة سيظهر TypeError.' },
              { question: 'لو سمّيناها f بدل my_function؟', outcome: 'أصح حسب ورقة التمرين، وكلاهما يعمل بنفس المنطق!' },
            ],
            speechTextAr:
              'السطر الأول: نكتب الكلمة المفتاحية ديف لفتح دالة جديدة، ثم نسمّيها ماي فنكشن كما سمّاها الأستاذ في ملفه، ونضع بين القوسين المعامل إس ليحمل الجملة التي سنرسلها للدالة. انتبه: لو نسينا النقطتين في آخر السطر فسيظهر خطأ نحوي فوراً، ولو لم نضع المعامل إس فلن تستقبل الدالة أي جملة، ولو سمّيناها إف مثل ورقة التمرين فهذا يعمل تماماً وهو الأدق لورقة الامتحان.',
            visibleLines: 1,
            activeLine: 1,
            highlightToken: 'def my_function(s):',
            vars: [
              { name: 'def', value: 'تعريف دالة', tone: 'sky' },
              { name: 'param s', value: '"Bonjour les..."', tone: 'amber' },
            ],
            durationMs: 7500,
            sfx: 'step',
          },
          {
            phase: 'code',
            badgeAr: 'سطر 2 · mots = []',
            badgeFr: 'Ligne 2 · init',
            headlineAr: 'ننشئ قائمة فارغة mots = [] قبل الحلقة',
            headlineFr: 'Initialisation de la liste vide',
            noteAr: 'موتس = [] هي سلة فارغة نضع فيها الكلمات التي تنجح في الاختبار.',
            noteFr: 'Conteneur vide pour accumuler les résultats.',
            whyAr: 'لكي يكون لدينا مكان جاهز في الذاكرة نُضيف إليه كل كلمة طويلة نجدها.',
            whatIfsAr: [
              { question: 'لو لم ننشئ mots = []؟', outcome: 'عند أول append() سيتوقف البرنامج بخطأ NameError.' },
              { question: 'لو وضعنا mots = [] داخل حلقة for؟', outcome: 'ستُفرغ القائمة في كل دورة ونخسر الكلمات السابقة وتبقى الأخيرة فقط!' },
            ],
            speechTextAr:
              'السطر الثاني: ننشئ متغيراً فارغاً على شكل قائمة نسميه موتس ونسنده إلى قوسين فارغين. لماذا ننشئه؟ لأنه السلة التي سنجمع فيها الكلمات المقبولة. وماذا لو لم ننشئه؟ عند أول إضافة سيتعطل البرنامج لأن المتغير غير معروف. والأخطر: ماذا لو وضعناه داخل حلقة فور؟ عندها ستُمسح السلة مع بداية كل كلمة جديدة، فنخسر كل الكلمات السابقة ولا تبقى معنا سوى آخر كلمة مطابقة فقط.',
            visibleLines: 2,
            activeLine: 2,
            highlightToken: 'mots = []',
            vars: [{ name: 'mots', value: '[] (سلة فارغة)', tone: 'default' }],
            durationMs: 7500,
            sfx: 'step',
          },
          {
            phase: 'code',
            badgeAr: 'سطر 3 · for & split()',
            badgeFr: 'Ligne 3 · boucle',
            headlineAr: 'نمرّ على الكلمات بـ for mot in s.split()',
            headlineFr: 'Découpage par espaces et parcours',
            noteAr: 's.split() تقطّع الجملة عند المسافات وتحوّلها إلى قائمة من 6 كلمات.',
            noteFr: 's.split() sépare la phrase en mots.',
            whyAr: 'لأننا نريد فحص كل كلمة وحدها لا كل حرف وحده!',
            whatIfsAr: [
              { question: 'لو حذفنا .split() وكتبنا for mot in s؟', outcome: 'ستمر الحلقة حرفاً بحرف، وسيكون طول كل mot هو 1 فتعود قائمة فارغة []!' },
              { question: 'لو نسينا القوسين وكتبنا s.split؟', outcome: 'خطأ TypeError لأننا لم نستدعِ الدالة فعلياً.' },
            ],
            speechTextAr:
              'السطر الثالث: نبدأ حلقة فور، ونكتب سبليت مع قوسين على النص إس. لماذا نستخدم سبليت؟ لأنها تقطع الجملة عند كل مسافة وتحوّلها إلى ست كلمات منفصلة. ماذا لو حذفنا سبليت وكتبنا فور موت إن إس مباشرة؟ عندها ستمر الحلقة حرفاً حرفاً، ويكون طول كل متغير حرفاً واحداً، فلا تنجح أي كلمة وتعود القائمة فارغة. وماذا لو نسينا القوسين بعد سبليت؟ سيقع خطأ في نوع البيانات لأن الدالة لم تُنفّذ.',
            visibleLines: 3,
            activeLine: 3,
            highlightToken: 's.split()',
            vars: [
              {
                name: 's.split()',
                value: "['Bonjour','les','etudiants','de','Master','MAI']",
                tone: 'sky',
              },
            ],
            durationMs: 7500,
            sfx: 'step',
          },
          {
            phase: 'trace',
            badgeAr: 'سطرا 4 و 5 · if & append',
            badgeFr: 'Lignes 4-5 · if',
            headlineAr: 'الشرط if len(mot) >= 7: ثم mots.append(mot)',
            headlineFr: 'Test de longueur et ajout',
            noteAr: 'len(mot) تحسب عدد حروف الكلمة الحالية؛ فإذا بلغ 7 أو أكثر أضفناها بـ append().',
            noteFr: 'Comparaison inclusive >= 7.',
            whyAr: 'للتصفية: نقبل الكلمات التي طولها 7 فأكثر فقط ونتجاهل الأقصر.',
            whatIfsAr: [
              { question: 'لو كتبنا > 7 بدل >= 7؟', outcome: 'كلمة "Bonjour" طولها 7 تماماً فتُرفض، ويصبح الناتج [\'etudiants\'] فقط!' },
              { question: 'لو وضعنا append بدون إزاحة (خارج if)؟', outcome: 'ستُضاف كل الكلمات الست مهما كان طولها!' },
              { question: 'كلمة "Master" طولها 6:', outcome: '6 ليست >= 7 فتُتجاهل.' },
            ],
            speechTextAr:
              'السطران الرابع والخامس: نكتب شرط إف لقياس طول الكلمة، ونقارن بعلامة أكبر من أو يساوي سبعة. لماذا علامة المساواة مهمة جداً؟ انظر إلى كلمة بونجور: عدد حروفها سبعة بالضبط. فلو حذفنا علامة المساواة وكتبنا أكبر من سبعة فقط، لخرجت بونجور من النتيجة وبقيت إيتوديان وحدها. ولو أخطأنا في المسافة البادئة وأخرجنا أمر الإضافة خارج شرط إف، فستُضاف كل الكلمات الست دون تصفية. أما كلمة ماستر فطولها ستة أحرف فتُستبعد.',
            visibleLines: 5,
            activeLine: 4,
            highlightToken: 'len(mot) >= 7',
            vars: [
              { name: 'Bonjour', value: 'len = 7 >= 7 ✓', tone: 'emerald' },
              { name: 'etudiants', value: 'len = 9 >= 7 ✓', tone: 'emerald' },
              { name: 'Master', value: 'len = 6 < 7 ✕', tone: 'rose' },
            ],
            durationMs: 8000,
            sfx: 'condTrue',
          },
          {
            phase: 'trace',
            badgeAr: 'سطر 6 · return',
            badgeFr: 'Ligne 6 · return',
            headlineAr: 'نُعيد النتيجة بـ return mots (خارج الحلقة!)',
            headlineFr: 'Retourner la liste complète',
            noteAr: 'موضع return بمحاذاة for (وليس داخلها) يضمن إرجاع القائمة بعد فحص كل الكلمات.',
            noteFr: 'return placé après la fin de la boucle.',
            whyAr: 'لإخراج القائمة النهائية إلى خارج الدالة حيث ينتظرها أمر print().',
            whatIfsAr: [
              { question: 'لو حذفنا return mots؟', outcome: 'الدالة تُعيد None تلقائياً ويُطبع None على الشاشة!' },
              { question: 'لو أدخلنا return mots داخل حلقة for؟', outcome: 'تتوقف الدالة من أول كلمة فقط وتُعيد [\'Bonjour\'] وتنسى \'etudiants\'!' },
            ],
            speechTextAr:
              'السطر السادس: نكتب ريتورن موتس، وانتبه جداً لمكانها، فهي بمحاذاة كلمة فور لا داخلها. لماذا نكتبها؟ لكي تُرجع الدالة القائمة النهائية لمن استدعاها. وماذا لو حذفنا ريتورن؟ ستُعيد الدالة القيمة الفارغة نون ويُطبع نون على الشاشة. وماذا لو دفعناها خطوة إلى الداخل فصارت داخل حلقة فور؟ عندها تتوقف الدالة من أول كلمة وتفحص بونجور فقط، وتنسى إيتوديان تماماً.',
            visibleLines: 6,
            activeLine: 6,
            highlightToken: 'return mots',
            vars: [{ name: 'mots', value: "['Bonjour', 'etudiants']", tone: 'emerald' }],
            durationMs: 7500,
            sfx: 'step',
          },
          {
            phase: 'output',
            badgeAr: 'سطر 8 · النتيجة',
            badgeFr: 'Ligne 8 · Sortie',
            headlineAr: 'نستدعي الدالة داخل print() فتظهر النتيجة',
            headlineFr: 'Appel et affichage',
            noteAr: "الخرج النهائي يطابق ملف الأستاذ: ['Bonjour', 'etudiants'].",
            noteFr: 'Sortie exacte du corrigé.',
            whyAr: 'لأن الدالة لا تنفّذ نفسها وحدها حتى نستدعيها ونمرر لها جملة حقيقية.',
            whatIfsAr: [
              { question: 'لو لم نكتب print() واستدعينا الدالة فقط؟', outcome: 'تعمل الدالة في الخلفية لكن لا يظهر شيء على الشاشة.' },
              { question: 'لو مررنا جملة فارغة ""؟', outcome: 's.split() تعيد [] والنتيجة النهائية [] بلا أي خطأ.' },
            ],
            speechTextAr:
              'السطر الثامن: نستدعي الدالة داخل أمر الطباعة ونمرر لها الجملة. لو لم نستدعها فلن يعمل الكود أصلاً، ولو حذفنا أمر الطباعة فستعمل في الذاكرة دون أن يظهر شيء على الشاشة. ولو كانت الجملة فارغة فستعود قائمة فارغة بلا أي خطأ. النتيجة النهائية: بونجور وإيتوديان.',
            visibleLines: 8,
            activeLine: 8,
            vars: [{ name: 'output', value: "['Bonjour', 'etudiants']", tone: 'emerald' }],
            output: "['Bonjour', 'etudiants']",
            durationMs: 7000,
            sfx: 'output',
          },
          makeSummaryStep(
            8,
            "['Bonjour', 'etudiants']",
            'حل الأستاذ مباشر وواضح 100% للمبتدئ ولا يحتاج صياغات متقدمة',
            'جرّب الآن سؤال «الأستاذ الذكي» بالأسفل عن أي تغيير يخطر في بالك!',
            'O(n)',
            'الخلاصة: أصبحت تعرف الآن دور كل سطر وماذا يحدث لو حُذف أو تغيّر مكانه. يمكنك الآن طرح أي سؤال مثل ماذا لو على الأستاذ الذكي أسفل الفيديو، أو مشاهدة الطريقة الثانية البديلة.',
          ),
        ],
      },
      {
        id: 'td2-ex1-m2',
        methodNum: 2,
        labelAr: 'الطريقة 2 · طريقة أخرى',
        labelFr: 'Méthode 2 · Alternative',
        titleAr: 'قائمة بالاختصار (List Comprehension)',
        titleFr: 'Compréhension de liste en 1 ligne',
        levelTagAr: 'لم يذكرها الأستاذ · مختصرة',
        levelTagFr: 'Alternative Pythonique',
        complexity: 'O(n)',
        fileLabel: 'ex1_alternative.py',
        isProfessorSolution: false,
        prosAr: 'تختصر 5 أسطر إلى سطر واحد أنيق وتحترم اسم الدالة f المطلوب في PDF',
        consAr: 'تحتاج التدرّب على قراءة صيغة [x for x in ... if ...] بسرعة',
        whenToUseAr: 'أفضل طريقة احترافية في الامتحان العملي إذا لم تُمنع List Comprehension.',
        suggestedQuestionsAr: [
          'كيف أقرأ List Comprehension خطوة بخطوة لو كنت مبتدئاً؟',
          'ماذا لو حذفنا القوسين المربعين [ ] حول التعبير؟',
          'ماذا لو أضفنا .lower() أو تجاهلنا علامات الترقيم؟',
          'هل هي أسرع من حلقة for التقليدية عند جملة طويلة جداً؟',
        ],
        codeLines: [
          'def f(s):',
          '    return [mot for mot in s.split() if len(mot) >= 7]',
          '',
          'print(f("Bonjour les etudiants de Master MAI"))',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr: 'نفس تمرين TD 2 لكن بطريقة مختصرة لم يذكرها الأستاذ في ملف التصحيح.',
              statementFr: 'Même exercice avec une compréhension de liste.',
              inputsAr: 'سلسلة نصية s',
              goalAr: 'دمج الحلقة والشرط والإضافة في تعبير واحد نظيف',
              edgeCasesAr: 'لو كانت الجملة فارغة تعيد [] مباشرة دون أي خطأ.',
              speechProblemAr:
                'في الطريقة الثانية للتمرين الأول، نريد نفس النتيجة: استخراج الكلمات التي طولها سبعة أحرف أو أكثر، لكن هذه المرة بأسلوب بايثون المختصر الذي لم يذكره الأستاذ.',
              speechAnalysisAr:
                'بدلاً من كتابة قائمة فارغة ثم حلقة ثم شرط ثم إضافة، سنفهم كيف ندمج هذه الأوامر الأربعة في سطر واحد، وماذا يحدث لو حذفنا أي جزء منه.',
            },
            {
              methodNum: 2,
              badgeAr: 'طريقة أخرى',
              badgeFr: 'Alternative',
              titleAr: 'List Comprehension في سطر واحد',
              titleFr: '[mot for mot in s.split() if len(mot) >= 7]',
              levelTagAr: 'لم يذكرها الأستاذ',
              complexity: 'O(n)',
              strategyNoteAr:
                'بدلاً من إنشاء mots=[] ثم append() داخل حلقة، نجمع الثلاثة في سطر واحد وتعيد الدالة f النتيجة مباشرة.',
              strategyNoteFr: 'Remplace boucle + if + append par une seule expression.',
              speechStrategyAr:
                'هنا نلتزم باسم الدالة إف كما في ورقة التمرين، ونبني القائمة مباشرة داخل أمر ريتورن.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'سطر 1 · def f(s)',
            badgeFr: 'Ligne 1 · def',
            headlineAr: 'نفتح الدالة f بالمعامل s كما طلب التمرين',
            headlineFr: 'Déclaration conforme à l’énoncé',
            noteAr: 'def f(s): تطابق تماماً الاسم المطلوب في ورقة TD2_Python.pdf.',
            noteFr: 'Respecte le nom f demandé.',
            whyAr: 'لأن بعض أنظمة التصحيح الآلي تفحص اسم الدالة f بالضبط.',
            whatIfsAr: [
              { question: 'لو مررنا عدداً مثل f(12345)؟', outcome: 'خطأ AttributeError لأن الأعداد ليس لها split().' },
            ],
            speechTextAr:
              'السطر الأول: نكتب ديف ثم إف وهو الاسم المطلوب حرفياً في ورقة التمرين، ونمرر المعامل إس. وماذا لو أرسل أحد عدداً صحيحاً بدل نص؟ سيتعطل الكود لأن الأعداد لا تقبل دالة التقطيع سبليت.',
            visibleLines: 1,
            activeLine: 1,
            highlightToken: 'def f(s):',
            vars: [{ name: 'f(s)', value: 'اسم الدالة من PDF', tone: 'sky' }],
            durationMs: 6500,
            sfx: 'step',
          },
          {
            phase: 'code',
            badgeAr: 'سطر 2 · تشريح السطر',
            badgeFr: 'Ligne 2 · Lecture',
            headlineAr: '[mot  for mot in s.split()  if len(mot) >= 7]',
            headlineFr: 'Expression compacte en 3 parties',
            noteAr: 'الأجزاء الثلاثة بالترتيب المنطقي: (1) حلقة المرور، (2) شرط التصفية، (3) العنصر المضاف.',
            noteFr: 'Parcours + filtre + ajout intégrés.',
            whyAr: 'لاختصار 5 أسطر متكررة في تعبير واحد أوضح وأسرع لمبرمجي بايثون.',
            whatIfsAr: [
              { question: 'لو حذفنا القوسين [ ]؟', outcome: 'خطأ SyntaxError! مع return يجب وجود الأقواس المربعة أو () لـ generator.' },
              { question: 'لو وضعنا else داخلها بعد if؟', outcome: 'خطأ SyntaxError لأن else تُكتب قبل for في هذه الصيغة.' },
              { question: 'لو حذفنا جزء if len(mot) >= 7؟', outcome: 'ستعيد كل كلمات الجملة الست دون أي تصفية.' },
            ],
            speechTextAr:
              'السطر الثاني هو قلب الطريقة البديلة. اقرأه هكذا: نمر على كل كلمة بعد تقطيع الجملة، فإن كان طولها سبعة أو أكثر نحتفظ بها داخل القائمة الجديدة. ماذا لو حذفنا شرط إف؟ ستعود كل الكلمات الست بلا تصفية. وماذا لو حذفنا القوسين المربعين؟ سيظهر خطأ نحوي. وماذا لو أضفنا كلمة إلس في آخر السطر؟ سيظهر خطأ نحوي أيضاً لأن لها موضعاً مختلفاً قبل حلقة فور.',
            visibleLines: 2,
            activeLine: 2,
            highlightToken: '[mot for mot in s.split() if len(mot) >= 7]',
            vars: [
              { name: 'for', value: 's.split()', tone: 'sky' },
              { name: 'if', value: 'len(mot) >= 7', tone: 'amber' },
              { name: 'result', value: "['Bonjour', 'etudiants']", tone: 'emerald' },
            ],
            durationMs: 8000,
            sfx: 'condTrue',
          },
          {
            phase: 'output',
            badgeAr: 'النتيجة والمقارنة',
            badgeFr: 'Résultat',
            headlineAr: 'نفس النتيجة بالضبط: 4 أسطر بدل 8!',
            headlineFr: 'Même sortie',
            noteAr: "تم استخراج ['Bonjour', 'etudiants'] بسرعة O(n) مع كود أقصر.",
            noteFr: 'Résultat exact.',
            whyAr: 'لإثبات أن الطريقتين متكافئتان في النتيجة النهائية.',
            whatIfsAr: [
              { question: 'لو أدخلنا "abc def"؟', outcome: 'تعود قائمة فارغة [] لأن لا توجد كلمة ≥ 7.' },
            ],
            speechTextAr:
              'في السطر الرابع نطبع نتيجة الاستدعاء فتخرج القائمة نفسها تماماً: بونجور وإيتوديان. ولو كانت كل الكلمات قصيرة فستعود قائمة فارغة بلا أي خطأ.',
            visibleLines: 4,
            activeLine: 4,
            vars: [{ name: 'output', value: "['Bonjour', 'etudiants']", tone: 'emerald' }],
            output: "['Bonjour', 'etudiants']",
            durationMs: 6500,
            sfx: 'output',
          },
          makeSummaryStep(
            4,
            "['Bonjour', 'etudiants']",
            'أنيقة، سريعة، وتُظهر إتقان أسلوب بايثون الحديث (Pythonic)',
            'اسأل الأستاذ الذكي أسفل الفيديو إن أردت مقارنة أي تعديل بين الطريقتين!',
            'O(n)',
            'الخلاصة: هذه الطريقة المختصرة أنيقة وممتازة في الامتحان العملي إذا كان مسموحاً بها. ولا تنس أنه يمكنك مناقشة الأستاذ الذكي بالأسفل في أي احتمال آخر.',
          ),
        ],
      },
    ],
  },

  // =========================================================================
  // EXERCICE 2 — TD2_Python.pdf & td2 correction.py
  // =========================================================================
  {
    id: 'td2-ex2',
    number: 2,
    chipLabel: 'Ex 2 · InsertEtoile',
    titleAr: 'إدراج النجمة (*) بين أحرف النص',
    titleFr: 'Insérer des étoiles (*) dans une chaîne',
    statementAr:
      'اكتب دالة InsertEtoile(ch) تضع علامة "*" بعد كل حرف في السلسلة النصية. مثال: "Python" ← "P*y*t*h*o*n*" و "MAI" ← "M*A*I*".',
    statementFr:
      'Écrire InsertEtoile(ch) qui insère "*" après chaque caractère (ex: "Python" → "P*y*t*h*o*n*").',
    exampleInput: 'chaine = "MAI"',
    exampleOutput: 'M*A*I*',
    inputsAr: 'سلسلة نصية ch',
    goalAr: 'نص جديد فيه نجمة * تلي كل حرف',
    edgeCasesAr: 'السلسلة الفارغة "" يجب أن تعيد "" دون نجمة زائدة.',
    methods: [
      {
        id: 'td2-ex2-m1',
        methodNum: 1,
        labelAr: 'الطريقة 1 · حل الأستاذ',
        labelFr: 'Méthode 1 · Prof',
        titleAr: 'تجميع النص بحلقة for (ch2 = ch2 + c + "*")',
        titleFr: 'Correction du prof : concaténation for',
        levelTagAr: 'مطابقة لـ td2 correction.py',
        levelTagFr: 'Solution prof',
        complexity: 'O(n)',
        fileLabel: 'td2 correction.py · Ex 2',
        isProfessorSolution: true,
        prosAr: 'مطابقة تماماً لملف الأستاذ وواضحة جداً لتتبع بناء النص حرفاً بحرف',
        consAr: 'تكرار + على النصوص الطويلة جداً أبطأ من join()',
        whenToUseAr: 'ممتازة في الامتحان النظري لإظهار فهم الحلقات وتراكم السلاسل.',
        suggestedQuestionsAr: [
          'ماذا لو لم ننشئ المتغير الفارغ ch2 = "" قبل الحلقة؟',
          'ماذا لو وضعنا ch2 = "" داخل حلقة for؟',
          'ماذا لو كتبنا ch2 = c + "*" + ch2 بالمعكوس؟',
          'ماذا لو أردنا حذف النجمة الأخيرة لتصبح "M*A*I" فقط؟',
        ],
        codeLines: [
          'def InsertEtoile(ch):',
          '    ch2 = ""',
          '    for c in ch:',
          '        ch2 = ch2 + c + "*"',
          '    return ch2',
          '',
          'chaine = "MAI"',
          'print(InsertEtoile(chaine))',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr:
                'اكتب دالة InsertEtoile(ch) تضع علامة "*" بعد كل حرف، كما في مثال الأستاذ "MAI".',
              statementFr: 'Insérer "*" après chaque caractère de ch.',
              inputsAr: 'chaine = "MAI"',
              goalAr: 'إرجاع "M*A*I*"',
              edgeCasesAr: 'النجمة تُضاف بعد كل حرف حتى الحرف الأخير كما في مثال PDF.',
              speechProblemAr:
                'التمرين الثاني من الأعمال الموجهة الثانية: دالة إدراج النجمة. يُطلب منا كتابة دالة تستقبل سلسلة نصية وتضع علامة النجمة بعد كل حرف فيها، مثل كلمة إم إيه آي.',
              speechAnalysisAr:
                'لنبدأ الآن بشرح كود الأستاذ نقطةً نقطة كأنني أستاذ أشرح لك من الصفر: كيف نفتح الدالة، لماذا ننشئ متغيراً فارغاً، وماذا يحدث لو غيّرنا أو حذفنا أي سطر.',
            },
            {
              methodNum: 1,
              badgeAr: 'حل الأستاذ',
              badgeFr: 'Solution prof',
              titleAr: 'حل الأستاذ: تجميع ch2 داخل حلقة for',
              titleFr: 'ch2 = ch2 + c + "*"',
              levelTagAr: 'td2 correction.py',
              complexity: 'O(n)',
              strategyNoteAr:
                'نفتح def InsertEtoile(ch)، ننشئ ch2=""، نمر على كل حرف c، نلصق c + "*" ثم نُعيد ch2.',
              strategyNoteFr: 'def → ch2="" → for c in ch → ch2 += c + "*" → return ch2.',
              speechStrategyAr:
                'الفكرة بسيطة: النصوص في بايثون غير قابلة للتعديل المباشر، لذلك لا نستطيع حشر نجمة داخل النص الأصلي، بل نبني نصاً جديداً فارغاً ونملأه حرفاً بنجمة في كل دورة.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'سطر 1 · def',
            badgeFr: 'Ligne 1 · def',
            headlineAr: 'نفتح الدالة بـ def ونسميها InsertEtoile بالمعامل ch',
            headlineFr: 'Déclaration de la fonction',
            noteAr: 'def تفتح دالة؛ و ch هو المعامل الذي يستقبل أي نص نمرره للدالة.',
            noteFr: 'Nom + paramètre ch.',
            whyAr: 'لجمع الكود في وحدة واحدة نقدر على استدعائها مع "MAI" أو "Python" أو أي كلمة.',
            whatIfsAr: [
              { question: 'لو كتبنا ch ككلمة "ch" بين علامتي تنصيص؟', outcome: 'خطأ SyntaxError لأن اسم المعامل لا يُحاط بعلامتي تنصيص.' },
              { question: 'لو استدعيناها بـ insertetoile (حروف صغيرة)؟', outcome: 'خطأ NameError لأن بايثون حسّاسة لحالة الأحرف!' },
            ],
            speechTextAr:
              'السطر الأول: نفتح الدالة بالكلمة المفتاحية ديف، ثم نسميها أنسيرت إتوال كما طلب التمرين، ونضع بين القوسين الباراميتر سي إتش ليحمل النص القادم. انتبه: لو أخطأنا في كتابة الحروف الكبيرة عند الاستدعاء سيظهر خطأ لأن بايثون تفرّق بين الحروف الكبيرة والصغيرة.',
            visibleLines: 1,
            activeLine: 1,
            highlightToken: 'def InsertEtoile(ch):',
            vars: [
              { name: 'def', value: 'فتح دالة', tone: 'sky' },
              { name: 'ch', value: '"MAI"', tone: 'amber' },
            ],
            durationMs: 7000,
            sfx: 'step',
          },
          {
            phase: 'code',
            badgeAr: 'سطر 2 · ch2 = ""',
            badgeFr: 'Ligne 2 · init',
            headlineAr: 'ننشئ متغيراً فارغاً ch2 = "" — لماذا؟ وماذا لو لم ننشئه؟',
            headlineFr: 'Initialiser ch2 = ""',
            noteAr: 'ch2 = "" هي البداية الفارغة التي نبني فوقها النتيجة تدريجياً.',
            noteFr: 'Accumulateur vide indispensable.',
            whyAr: 'لأننا سنكتب ch2 = ch2 + c + "*" فيجب أن تكون ch2 موجودة مسبقاً قبل قراءتها!',
            whatIfsAr: [
              { question: 'لو لم ننشئ ch2 = "" أصلاً؟', outcome: 'خطأ NameError: name "ch2" is not defined عند أول دورة!' },
              { question: 'لو وضعنا ch2 = "" داخل حلقة for؟', outcome: 'ستُمسح ch2 في كل دورة ويعود الحرف الأخير مع نجمة فقط: "I*"!' },
              { question: 'لو بدأناها بـ ch2 = " " (مسافة)؟', outcome: 'ستظهر مسافة غير مرغوبة في بداية النتيجة: " M*A*I*".' },
            ],
            speechTextAr:
              'السطر الثاني: ننشئ متغيراً فارغاً نسميه سي إتش اثنان ونعطيه نصاً فارغاً. لماذا ننشئه قبل الحلقة؟ لأننا داخل الحلقة سنقرأ قيمته القديمة ونلصق عليها حرفاً جديداً. وماذا لو لم ننشئه أصلاً؟ يتوقف البرنامج بخطأ لأن المتغير غير معرّف. وماذا لو وضعناه داخل حلقة فور؟ سيمسح كل ما بنيناه في كل دورة ولن يعود سوى الحرف الأخير مع نجمة واحدة. وماذا لو وضعنا مسافة داخل علامتي التنصيص بدل النص الفارغ؟ ستظهر مسافة زائدة في أول النتيجة.',
            visibleLines: 2,
            activeLine: 2,
            highlightToken: 'ch2 = ""',
            vars: [{ name: 'ch2', value: '"" (فارغ)', tone: 'default' }],
            durationMs: 8500,
            sfx: 'step',
          },
          {
            phase: 'code',
            badgeAr: 'سطرا 3 و 4 · for',
            badgeFr: 'Lignes 3-4 · boucle',
            headlineAr: 'الحلقة for c in ch ثم ch2 = ch2 + c + "*"',
            headlineFr: 'Accumulation lettre par lettre',
            noteAr: 'في كل دورة تأخذ c حرفاً واحداً، ثم نُضيفه مع "*" في نهاية ch2.',
            noteFr: 'Ordre de concaténation crucial.',
            whyAr: 'للمرور على كل حرف بالترتيب من اليسار لليمين وإلحاق النجمة بعده.',
            whatIfsAr: [
              { question: 'لو عكسنا الترتيب: ch2 = c + "*" + ch2؟', outcome: 'ستنقلب الكلمة تماماً وتصبح النتيجة "I*A*M*"!' },
              { question: 'لو كتبنا ch2 = ch2 + "*" + c؟', outcome: 'ستظهر النجمة قبل كل حرف: "*M*A*I" بدل بعده!' },
              { question: 'لو حذفنا ch2 + وكتبنا ch2 = c + "*"؟', outcome: 'لن تتراكم الحروف، وستظهر "I*" فقط!' },
            ],
            speechTextAr:
              'السطران الثالث والرابع: نكتب حلقة فور لتسحب حرفاً واحداً في كل دورة وتضعه في المتغير سي، ثم نضيف إلى نهاية النص المتراكم الحرف سي متبوعاً بنجمة. انظر لكل الاحتمالات: ماذا لو حذفنا كلمة سي إتش اثنان من يمين المساواة؟ لن يحدث تراكم وستُرجع آخر حرف فقط. وماذا لو وضعنا النجمة قبل الحرف؟ ستظهر النجمة قبل كل حرف لا بعده. وماذا لو وضعنا الحرف والنجمة قبل النص القديم؟ ستنعكس الكلمة كاملة فتخرج بالمقلوب.',
            visibleLines: 4,
            activeLine: 4,
            highlightToken: 'ch2 = ch2 + c + "*"',
            vars: [
              { name: 'c = "M"', value: 'ch2 → "M*"', tone: 'sky' },
              { name: 'c = "A"', value: 'ch2 → "M*A*"', tone: 'amber' },
              { name: 'c = "I"', value: 'ch2 → "M*A*I*"', tone: 'emerald' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'trace',
            badgeAr: 'سطر 5 · return',
            badgeFr: 'Ligne 5 · return',
            headlineAr: 'نُعيد النتيجة النهائية بـ return ch2',
            headlineFr: 'return placé hors de la boucle',
            noteAr: 'يجب أن يكون return بمحاذاة for لكي تنتظر الدالة اكتمال كل الأحرف.',
            noteFr: 'Attend la fin de la boucle.',
            whyAr: 'لإرسال النص المكتمل إلى مكان استدعاء الدالة.',
            whatIfsAr: [
              { question: 'لو وضعنا return ch2 داخل حلقة for؟', outcome: 'ستتوقف الدالة بعد الحرف الأول فقط وتُعيد "M*"!' },
              { question: 'لو حذفنا return ch2 واستبدلناها بـ print(ch2)؟', outcome: 'ستطبع النتيجة ثم تُعيد None، فلو كتبنا print(InsertEtoile("MAI")) سيظهر السطر الثاني None!' },
            ],
            speechTextAr:
              'السطر الخامس: نكتب ريتورن سي إتش اثنان خارج الحلقة. ماذا لو أدخلناها داخل الحلقة؟ ستخرج الدالة بعد الحرف الأول فقط وتعيد إم نجمة وتنسى باقي الكلمة. وماذا لو حذفناها أو كتبنا برينت بدلاً منها؟ عند طباعة ناتج الدالة ستظهر كلمة نون غير المرغوبة تحت النتيجة.',
            visibleLines: 5,
            activeLine: 5,
            highlightToken: 'return ch2',
            vars: [{ name: 'ch2', value: '"M*A*I*"', tone: 'emerald' }],
            durationMs: 7500,
            sfx: 'step',
          },
          {
            phase: 'output',
            badgeAr: 'سطرا 7 و 8 · النتيجة',
            badgeFr: 'Sortie finale',
            headlineAr: 'طباعة النتيجة: M*A*I*',
            headlineFr: 'Affichage final',
            noteAr: 'تطابق تام مع ملف تصحيح الأستاذ td2 correction.py.',
            noteFr: 'Résultat identique.',
            whyAr: 'لتمرير القيمة "MAI" إلى الدالة وطباعة ما تُعيده على الشاشة.',
            whatIfsAr: [
              { question: 'لو أدخلنا نصاً فارغاً ""؟', outcome: 'لن تدخل الحلقة أصلاً وتعود ch2 كما هي "" بأمان.' },
            ],
            speechTextAr:
              'أخيراً في السطرين السابع والثامن نُنشئ النص إم إيه آي ونستدعي الدالة داخل أمر الطباعة فتظهر النتيجة إم نجمة إيه نجمة آي نجمة. ولو كان النص فارغاً فلن تدخل الحلقة أصلاً وستُعيد نصاً فارغاً بأمان تام.',
            visibleLines: 8,
            activeLine: 8,
            vars: [{ name: 'output', value: 'M*A*I*', tone: 'emerald' }],
            output: 'M*A*I*',
            durationMs: 6500,
            sfx: 'output',
          },
          makeSummaryStep(
            8,
            'M*A*I*',
            'بسيطة جداً ومناسبة لفهم تراكم النصوص دون أي دوال متقدمة',
            'اسأل الأستاذ الذكي بالأسفل: كيف أحذف النجمة الأخيرة فقط؟ أو أي احتمال يخطر لك!',
            'O(n)',
            'الخلاصة: أصبحت تعرف سبب كل حرف في حل الأستاذ وجميع احتمالات الخطأ والتعديل. يمكنك الآن مناقشة الأستاذ الذكي بالأسفل أو الانتقال للطريقة الثانية.',
          ),
        ],
      },
      {
        id: 'td2-ex2-m2',
        methodNum: 2,
        labelAr: 'الطريقة 2 · طريقة أخرى',
        labelFr: 'Méthode 2 · Alternative',
        titleAr: 'الدالة الجاهزة "*".join(ch)',
        titleFr: 'Avec "*".join(ch)',
        levelTagAr: 'لم يذكرها الأستاذ · أسرع',
        levelTagFr: 'Alternative Pythonique',
        complexity: 'O(n)',
        fileLabel: 'ex2_alternative.py',
        isProfessorSolution: false,
        prosAr: 'سطر واحد فقط، أسرع بكثير مع النصوص الطويلة، وتعالج النص الفارغ بأمان',
        consAr: 'تحتاج معرفة أن join() تضع الفاصل بين العناصر فقط (وليس في النهاية)',
        whenToUseAr: 'أفضل طريقة في بايثون لدمج النصوص مع فاصل، سواء مع النجمة الأخيرة أو بدونها.',
        suggestedQuestionsAr: [
          'ماذا لو حذفنا ("*" if ch else "") وتركنا "*".join(ch) فقط؟',
          'ماذا لو كتبنا ch.join("*") بالعكس؟',
          'ماذا لو كتبنا + "*" مباشرة بلا شرط if ch else "" مع النص الفارغ؟',
          'لماذا join() أسرع من += في النصوص الكبيرة جداً؟',
        ],
        codeLines: [
          'def InsertEtoile(ch):',
          '    return "*".join(ch) + ("*" if ch else "")',
          '',
          'chaine = "MAI"',
          'print(InsertEtoile(chaine))',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr: 'نفس تمرين InsertEtoile لكن باستخدام الدالة المدمجة join() التي لم يذكرها الأستاذ.',
              statementFr: 'Même exercice avec str.join().',
              inputsAr: 'chaine = "MAI"',
              goalAr: 'إنتاج "M*A*I*" في سطر واحد بسرعة عالية',
              edgeCasesAr: 'الشرط ("*" if ch else "") يحمي الحالة "" لتعيد "" بدل "*".',
              speechProblemAr:
                'في الطريقة الثانية لتمرين إدراج النجمة، سنفعل نفس المطلوب لكن بسطر واحد سريع لم يذكره الأستاذ في ملفه.',
              speechAnalysisAr:
                'بدلاً من بناء النص حرفاً حرفاً مع نسخ كثيرة في الذاكرة، نستخدم دالة الدمج الجاهزة ونفهم بدقة لماذا أضفنا الشرط في نهاية السطر.',
            },
            {
              methodNum: 2,
              badgeAr: 'طريقة أخرى',
              badgeFr: 'Alternative',
              titleAr: 'استخدام "*".join(ch)',
              titleFr: '"*".join(ch) + ("*" if ch else "")',
              levelTagAr: 'لم يذكرها الأستاذ',
              complexity: 'O(n)',
              strategyNoteAr:
                '"*".join("MAI") يعطي "M*A*I" مباشرة، فنضيف "*" في النهاية إن لم يكن النص فارغاً ليطابق مثال PDF.',
              strategyNoteFr: 'join() insère "*" entre chaque lettre en une opération.',
              speechStrategyAr:
                'الفاصل يوضع قبل دالة الدمج والنص داخل القوسين، ثم نضع شرط أمان في النهاية للنجمة الأخيرة.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'سطر 1 و 2 · join()',
            badgeFr: 'Mécanisme',
            headlineAr: 'لماذا كتبنا "*".join(ch) وليس ch.join("*")؟',
            headlineFr: 'Ordre correct de join()',
            noteAr: 'القاعدة: الفاصل أولاً ثم .join(العناصر). والنجمة الأخيرة تُضاف فقط إذا ch غير فارغ.',
            noteFr: 'séparateur.join(itérable).',
            whyAr: 'لأن join() تضع الفاصل بين العناصر فقط وليس بعد العنصر الأخير.',
            whatIfsAr: [
              { question: 'لو كتبنا ch.join("*") بالعكس؟', outcome: 'ستحشر كلمة "MAI" بين أحرف "*" فتعود "*" فقط لأن "*" حرف واحد!' },
              { question: 'لو حذفنا + ("*" if ch else "")؟', outcome: 'ستخرج النتيجة "M*A*I" بدون النجمة الأخيرة!' },
              { question: 'لو حذفنا شرط if ch else "" وكتبنا + "*" فقط؟', outcome: 'عند إدخال نص فارغ "" ستخرج "*" بالخطأ بدل ""!' },
            ],
            speechTextAr:
              'انظر إلى السطر الثاني: نكتب النجمة أولاً ثم دالة جوين ونضع بين القوسين النص سي إتش. لماذا لم نعكسها فنكتب سي إتش جوين نجمة؟ لأن القاعدة في بايثون أن الفاصل هو الذي يستدعي الدالة، ولو عكسناها لعادت نجمة واحدة فقط. وماذا لو اكتفينا بدالة جوين وحدها؟ ستخرج النتيجة إم نجمة إيه نجمة آي بلا النجمة الأخيرة. لذلك أضفنا نجمة أخيرة بشرط ألا يكون النص فارغاً، لأنه لو لم نضع الشرط لخرجت نجمة وحيدة بالخطأ عند تمرير نص فارغ.',
            visibleLines: 2,
            activeLine: 2,
            highlightToken: '"*".join(ch)',
            vars: [
              { name: '"*".join("MAI")', value: '"M*A*I"', tone: 'sky' },
              { name: 'if ch else ""', value: '+ "*" → "M*A*I*"', tone: 'emerald' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'output',
            badgeAr: 'النتيجة',
            badgeFr: 'Résultat',
            headlineAr: 'M*A*I* · وفي حالة "" تعود "" بأمان',
            headlineFr: 'Sortie exacte',
            noteAr: 'نفس نتيجة الأستاذ تماماً في سطر واحد أسرع وأنظف.',
            noteFr: 'Même sortie.',
            whyAr: 'لتجربة الدالة والتحقق من تطابقها الكامل مع مثال الورقة.',
            whatIfsAr: [
              { question: 'لو مررنا حرفاً واحداً "A"؟', outcome: '"*".join("A") هي "A" ثم نضيف "*" فتصبح "A*" ✓.' },
            ],
            speechTextAr:
              'عند التشغيل تطبع الشاشة إم نجمة إيه نجمة آي نجمة. ولو مررنا حرفاً واحداً فقط مثل إيه فستعطي إيه متبوعة بنجمة، ولو مررنا نصاً فارغاً ستعود فارغة بأمان.',
            visibleLines: 5,
            activeLine: 5,
            vars: [{ name: 'output', value: 'M*A*I*', tone: 'emerald' }],
            output: 'M*A*I*',
            durationMs: 6500,
            sfx: 'output',
          },
          makeSummaryStep(
            5,
            'M*A*I*',
            'أفضل أداء في بايثون لأن join() تبني النص دفعة واحدة بدل النسخ المتكرر',
            'تُعد المعيار الذهبي في بايثون لإدراج فاصل بين الأحرف.',
            'O(n)',
            'الخلاصة: دالة الدمج هي المعيار الذهبي في بايثون للسرعة والنظافة. اسأل الأستاذ الذكي في الأسفل عن أي مثال أو حالة أخرى.',
          ),
        ],
      },
    ],
  },

  // =========================================================================
  // EXERCICE 3 — TD2_Python.pdf & td2 correction.py
  // =========================================================================
  {
    id: 'td2-ex3',
    number: 3,
    chipLabel: 'Ex 3 · isValid',
    titleAr: 'التحقق من صحة login و email',
    titleFr: 'Valider un login et un email (isValid)',
    statementAr:
      'اكتب دالة isValid(login, email) تعيد True/False بشرط: login حروف وأرقام فقط (isalnum)، الطول ≤ 256، وجود @ واحدة فقط، حرف واحد على الأقل قبل @، وحرف واحد على الأقل بين @ والنقطة (.).',
    statementFr:
      'Écrire isValid(login, email) vérifiant alnum, longueur ≤ 256, un seul @, caractère avant @ et entre @ et .',
    exampleInput: 'login="123ghy", email="ahmed@gmail.com"',
    exampleOutput: 'connexion avec succees',
    inputsAr: 'سلسلتان نصيتان: login و email',
    goalAr: 'إرجاع True عند تحقق الشروط الخمسة، وإلا False',
    edgeCasesAr:
      'login يحتوي "_" أو مسافة ← False · وجود "@" مرتين ← False · "a@b." (بلا نطاق بعد النقطة) يمر في كود الأستاذ لكنه يُرفض في Regex!',
    methods: [
      {
        id: 'td2-ex3-m1',
        methodNum: 1,
        labelAr: 'الطريقة 1 · حل الأستاذ',
        labelFr: 'Méthode 1 · Prof',
        titleAr: 'سلسلة شروط if (isalnum / count / split)',
        titleFr: 'Correction du prof : validations if successives',
        levelTagAr: 'مطابقة لـ td2 correction.py',
        levelTagFr: 'Solution prof',
        complexity: 'O(n)',
        fileLabel: 'td2 correction.py · Ex 3',
        isProfessorSolution: true,
        prosAr: 'كل شرط واضح ومعلّق عليه منفصلاً (Early Return)، سهلة التصحيح والتفسير',
        consAr: 'لا تفحص وجود حرف بعد النقطة (مثلاً "a@b." تعيد True!)',
        whenToUseAr: 'ممتازة جداً في الامتحان لأن كل شرط من شروط التمرين يقابله if واضح.',
        suggestedQuestionsAr: [
          'ماذا لو حذفنا فحص email.count("@") != 1 قبل split("@")؟',
          'ماذا لو كتبنا email = "a@b." بدون امتداد بعد النقطة؟',
          'ماذا لو استخدمنا isalpha() بدل isalnum() مع "123ghy"؟',
          'ماذا لو وضعنا if return True قبل آخر شرط؟',
        ],
        codeLines: [
          'def isValid(login, email):',
          '    if not login.isalnum():',
          '        return False',
          '    if len(login) > 256 or len(email) > 256:',
          '        return False',
          '    if email.count("@") != 1:',
          '        return False',
          '    avant_arobase, apres_arobase = email.split("@")',
          '    if len(avant_arobase) < 1:',
          '        return False',
          '    if "." not in apres_arobase:',
          '        return False',
          '    avant_point = apres_arobase.split(".", 1)[0]',
          '    if len(avant_point) < 1:',
          '        return False',
          '    return True',
          '',
          'email = "ahmed@gmail.com"',
          'login = "123ghy"',
          'if isValid(login, email):',
          '    print("connexion avec succees")',
          'else:',
          '    print("login ou email incorrect")',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr:
                'تحقق من 5 شروط للـ login والبريد الإلكتروني وأرجع True أو False، ثم اطبع رسالة النجاح أو الخطأ.',
              statementFr: 'Vérifier les 5 règles sur login et email.',
              inputsAr: 'login="123ghy", email="ahmed@gmail.com"',
              goalAr: 'connexion avec succees (عند True) أو login ou email incorrect',
              edgeCasesAr: 'فحص email.count("@") != 1 قبل split("@") يمنع خطأ ValueError!',
              speechProblemAr:
                'التمرين الثالث: دالة التحقق من اسم المستخدم والبريد الإلكتروني وفق خمس قواعد محددة، ثم طباعة رسالة نجاح أو خطأ.',
              speechAnalysisAr:
                'الأستاذ يستخدم أسلوب الحارس الشرطي: كلما سقط شرط واحد نُرجع خطأ فوراً ونخرج من الدالة، ولا نصل إلى صحيح إلا إذا نجحت الشروط الخمسة كلها. سنفكك الآن كل سطر ولماذا وُضع هكذا.',
            },
            {
              methodNum: 1,
              badgeAr: 'حل الأستاذ',
              badgeFr: 'Solution prof',
              titleAr: 'حل الأستاذ: حارس شرطي (Guard Clauses)',
              titleFr: 'Validations if successives',
              levelTagAr: 'td2 correction.py',
              complexity: 'O(n)',
              strategyNoteAr:
                'الأستاذ يفحص كل شرط على حدة ويعيد False فوراً عند أول مخالفة؛ فإن نجحت كل الشروط يعيد True في النهاية.',
              strategyNoteFr: 'Retourner False dès la première règle violée.',
              speechStrategyAr:
                'ميزة هذا الأسلوب أننا لا نكتب شروطاً متداخلة معقدة، بل نفحص شرطاً شرطاً ونغلق الباب مبكراً أمام أي مدخل خاطئ.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'أسطر 1 إلى 5',
            badgeFr: 'Règles 1-2',
            headlineAr: 'def isValid(login, email) + isalnum() + الطول ≤ 256',
            headlineFr: 'Vérifier alnum et longueur',
            noteAr: 'not login.isalnum() ترفض المسافات والرموز مثل "_" و "-" و "@".',
            noteFr: 'Login et longueurs valides.',
            whyAr: 'لضمان أن اسم المستخدم حروف وأرقام فقط وأن كلا المدخلين ضمن الحد المسموح 256.',
            whatIfsAr: [
              { question: 'لو استخدمنا isalpha() بدل isalnum()؟', outcome: 'سيُرفض "123ghy" خطأً لأنه يحتوي أرقاماً!' },
              { question: 'لو كتبنا and بدل or في فحص الطول؟', outcome: 'لو كان login=300 حرف و email=15 حرفاً، سيمر خطأً!' },
              { question: 'لو كان login = "ali_1"؟', outcome: 'الشرطة السفلية ليست حرفاً ولا رقماً، فتُرجع False فوراً.' },
            ],
            speechTextAr:
              'نفتح الدالة إيز فاليد بمعاملين: اسم المستخدم والبريد. أول شرط يفحص إن لم يكن اسم المستخدم حروفاً وأرقاماً فقط، فيعيد خطأ. ماذا لو استبدلناها بدالة الحروف فقط؟ عندها سيُرفض المثال واحد اثنان ثلاثة خطأً لأنه يبدأ بأرقام. الشرط الثاني يربط فحص الطول بكلمة أو. وماذا لو كتبنا و بدلاً من أو؟ عندها لن يُرفض الإدخال إلا إذا كان الاسمان معاً أطول من مئتين وستة وخمسين، وهذا خطأ منطقي كبير.',
            visibleLines: 5,
            activeLine: 2,
            highlightToken: 'login.isalnum()',
            vars: [
              { name: 'login', value: '"123ghy"', tone: 'sky' },
              { name: 'isalnum()', value: 'True ✓', tone: 'emerald' },
              { name: 'or len > 256', value: 'False ✓', tone: 'emerald' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'trace',
            badgeAr: 'أسطر 6 إلى 10',
            badgeFr: 'Règle 3',
            headlineAr: 'لماذا count("@") != 1 قبل email.split("@")؟',
            headlineFr: 'Protection contre ValueError',
            noteAr: 'فحص العدد يضمن أن split("@") ستنتج عنصرين بالضبط لتوزيعهما على متغيرين.',
            noteFr: 'Découpage sûr en 2 parties.',
            whyAr: 'لأن توزيع ناتج split("@") على متغيرين يفترض وجود "@" واحدة لا أكثر ولا أقل!',
            whatIfsAr: [
              { question: 'لو حذفنا شرط count("@") مع بريد بلا @؟', outcome: 'يتحطم البرنامج بخطأ ValueError: not enough values to unpack!' },
              { question: 'لو أدخلنا "a@b@c.com"؟', outcome: 'count("@") يساوي 2 != 1 فترفضه الدالة بأمان بـ False.' },
              { question: 'لو أدخلنا "@gmail.com"؟', outcome: 'avant_arobase يكون "" طوله 0 < 1 فترجع False.' },
            ],
            speechTextAr:
              'الآن انظر إلى الأسطر من ستة إلى عشرة: نفحص أولاً أن علامة البريد موجودة مرة واحدة فقط، وبعدها نقسم النص عليها إلى متغيرين. لماذا وضعنا الفحص قبل التقسيم؟ ماذا لو حذفناه وجاء بريد بلا علامة أو بعلامتين؟ سينهار البرنامج بخطأ عدم تطابق عدد القيم عند التفكيك. وبعد التقسيم نفحص طول ما قبل العلامة حتى نرفض بريداً مثل أت جيميل دوت كوم.',
            visibleLines: 10,
            activeLine: 8,
            highlightToken: 'email.split("@")',
            vars: [
              { name: 'count("@")', value: '1 ✓', tone: 'emerald' },
              { name: 'avant_arobase', value: '"ahmed"', tone: 'sky' },
              { name: 'apres_arobase', value: '"gmail.com"', tone: 'amber' },
            ],
            durationMs: 8500,
            sfx: 'step',
          },
          {
            phase: 'trace',
            badgeAr: 'أسطر 11 إلى 16',
            badgeFr: 'Règles 4-5',
            headlineAr: 'فحص النقطة ثم avant_point = split(".", 1)[0]',
            headlineFr: 'Théorie et faille subtile',
            noteAr: 'الرقم 1 في split(".", 1) يقطع عند أول نقطة فقط لقياس ما بين @ وأول نقطة.',
            noteFr: 'Vérifie un caractère entre @ et .',
            whyAr: 'لضمان وجود اسم مزوّد مثل gmail بين @ والنقطة ورفض "ahmed@.com".',
            whatIfsAr: [
              { question: 'لو حذفنا if "." not in apres_arobase؟', outcome: 'للبريد "ahmed@gmail" لا توجد نقطة، فتعيد split(".") عنصراً واحداً بطول 5 فيمر خطأً!' },
              { question: 'لو مررنا "a@b." (بلا نطاق بعد النقطة)؟', outcome: 'كود الأستاذ يعيد True لأنه لم يفحص ما بعد النقطة!' },
            ],
            speechTextAr:
              'في الأسطر التالية نفحص وجود نقطة في الجزء الثاني، ثم نقتطع ما قبل النقطة الأولى. ماذا لو حذفنا شرط وجود النقطة؟ لو جاء بريد مثل أحمد أت جيميل بلا نقطة أصلاً، لما وجدت الدالة نقطة ولأخذت كلمة جيميل كاملة وقبلتها خطأً. وانتبه لملاحظة ذكية جداً: كود الأستاذ لا يفحص ما بعد النقطة، لذا لو أدخل أحد بريداً ينتهي بنقطة فارغة فسيمر صحيحاً هنا، وسنعالج هذا العيب في الطريقة الثانية.',
            visibleLines: 16,
            activeLine: 13,
            highlightToken: 'apres_arobase.split(".", 1)[0]',
            vars: [
              { name: 'avant_point', value: '"gmail" (5 >= 1) ✓', tone: 'emerald' },
              { name: '"a@b." (تنبيه)', value: 'يمر في حل الأستاذ!', tone: 'rose' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'output',
            badgeAr: 'أسطر 18 إلى 23',
            badgeFr: 'Résultat',
            headlineAr: 'طباعة رسالة الأستاذ: connexion avec succees',
            headlineFr: 'Message affiché',
            noteAr: 'استدعاء الدالة داخل if/else لعرض رسالة واضحة للمستخدم.',
            noteFr: 'Branche if exécutée.',
            whyAr: 'لأن الدالة تعيد قيمة منطقية True/False ونحن نحولها لرسالة مفهومة.',
            whatIfsAr: [
              { question: 'لو فشل شرط واحد فقط؟', outcome: 'تُنفذ else وتُطبع "login ou email incorrect".' },
            ],
            speechTextAr:
              'وأخيراً نختبر الدالة داخل شرط إف وإلس: بما أن جميع الشروط تحققت وعادت الدالة بقيمة صحيح، تُطبع رسالة نجاح الاتصال. ولو فشل شرط واحد فقط لانتقل البرنامج إلى فرع إلس وطبع رسالة الخطأ.',
            visibleLines: 23,
            activeLine: 21,
            vars: [{ name: 'isValid(...)', value: 'True', tone: 'emerald' }],
            output: 'connexion avec succees',
            durationMs: 6500,
            sfx: 'output',
          },
          makeSummaryStep(
            23,
            'connexion avec succees',
            'تقسيم منظم وممتاز يطابق كل شرط في التمرين بدقة',
            'جرّب سؤال الأستاذ الذكي بالأسفل عن أي بريد مشبوه لترى كيف يمر أو يُرفض!',
            'O(n)',
            'الخلاصة: أصبحت تعرف لماذا كل شرط في حل الأستاذ ضروري وما الثغرة الدقيقة في حالة النقطة الأخيرة. انتقل للطريقة البديلة لترى كيف نعالجها.',
          ),
        ],
      },
      {
        id: 'td2-ex3-m2',
        methodNum: 2,
        labelAr: 'الطريقة 2 · طريقة أخرى',
        labelFr: 'Méthode 2 · Alternative',
        titleAr: 'التعابير النمطية (re.fullmatch)',
        titleFr: 'Expressions régulières : re.fullmatch()',
        levelTagAr: 'لم يذكرها الأستاذ · أدق',
        levelTagFr: 'Alternative Regex',
        complexity: 'O(n)',
        fileLabel: 'ex3_alternative.py',
        isProfessorSolution: false,
        prosAr: 'تختصر 10 أسطر فحص بسطر نمط واحد، وترفض أيضاً "a@b." التي تفوت الحل الأول!',
        consAr: 'تحتاج فهم رموز Regex الأساسية (^ $ + [^@])',
        whenToUseAr: 'أقوى طريقة مستخدمة فعلياً في تطوير الويب وPython للتحقق من الصيغ.',
        suggestedQuestionsAr: [
          'ماذا لو حذفنا الحرف r قبل النمط r"^..."؟',
          'ماذا لو استعملنا re.match بدل re.fullmatch؟',
          'ماذا لو حذفنا رمز ^ أو $ من بداية أو نهاية النمط؟',
          'كيف تمنع Regex حالة "a@b." التي مرت في حل الأستاذ؟',
        ],
        codeLines: [
          'import re',
          '',
          'def isValid(login, email):',
          '    if len(login) > 256 or len(email) > 256:',
          '        return False',
          '    motif = r"^[^@]+@[^@.]+[.][^@]+$"',
          '    return login.isalnum() and bool(re.fullmatch(motif, email))',
          '',
          'email = "ahmed@gmail.com"',
          'login = "123ghy"',
          'print("connexion avec succees" if isValid(login, email) else "login ou email incorrect")',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr: 'نفس التمرين isValid لكن باستخدام الوحدة القياسية re (Regex) لم يذكرها الأستاذ.',
              statementFr: 'Validation email via re.fullmatch().',
              inputsAr: 'login="123ghy", email="ahmed@gmail.com"',
              goalAr: 'تحقق صارم وأنيق يغطي أيضاً حالة النطاق الناقص مثل "a@b."',
              edgeCasesAr: 'Regex ترفض "@b.com" و "a@.com" و "a@b@c.com" و "a@b." معاً!',
              speechProblemAr:
                'في الطريقة الثانية للتمرين الثالث، نستخدم التعابير النمطية التي لم يذكرها الأستاذ، لنستبدل كل الشروط المتكررة بنمط واحد صارم.',
              speechAnalysisAr:
                'سنشرح معنى كل رمز في النمط للمبتدئ، وماذا يحدث لو غيّرنا دالة المطابقة أو حذفنا أي رمز منه.',
            },
            {
              methodNum: 2,
              badgeAr: 'طريقة أخرى',
              badgeFr: 'Alternative',
              titleAr: 'نمط Regex واحد بدل 5 شروط متتالية',
              titleFr: 're.fullmatch(r"^[^@]+@[^@.]+[.][^@]+$", email)',
              levelTagAr: 'لم يذكرها الأستاذ',
              complexity: 'O(n)',
              strategyNoteAr:
                'نستورد re ثم نبني نمطاً يصف شكل البريد الصحيح من أول حرف إلى آخر حرف.',
              strategyNoteFr: 'Un seul motif vérifie toute la structure de l’email.',
              speechStrategyAr:
                'أولاً نستورد وحدة التعابير النمطية، ثم نتحقق من الطول، ثم نقارن البريد كله بالنمط دفعة واحدة.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'أسطر 1 إلى 7',
            badgeFr: 'Motif',
            headlineAr: 'تفكيك النمط r"^[^@]+@[^@.]+[.][^@]+$"',
            headlineFr: 'Décomposition du regex',
            noteAr: '[^@]+ = حرف+ بدون @ · [.] = نقطة حرفية · bool() تحوّل النتيجة إلى True/False.',
            noteFr: 'Structure stricte garantie.',
            whyAr: 'لضمان مطابقة البريد كاملاً ورفض النقطة الفارغة في النهاية "a@b.".',
            whatIfsAr: [
              { question: 'لو كتبنا نقطة عادية . بدل [.]؟', outcome: 'النقطة في Regex تطابق أي حرف! فيمر بريد مثل "ahmed@gmailxcom" خطأً!' },
              { question: 'لو حذفنا bool()؟', outcome: 'ستعيد الدالة كائن Match أو None بدل True أو False الصريحتين.' },
              { question: 'لو استبدلنا + بـ * في [^@]+؟', outcome: 'تصبح تعني «صفر أو أكثر»، فتقبل "@b.com" و "a@b." خطأً!' },
            ],
            speechTextAr:
              'السطر السادس هو سر الطريقة: نبني النمط من أربعة أجزاء متتالية. علامة زائد تعني حرفاً واحداً على الأقل، فلو استبدلناها بنجمة لقبل البرنامج بريداً بلا اسم قبل العلامة أو بلا امتداد بعد النقطة. والنقطة وضعناها داخل قوسين مربعين لتعني النقطة الحرفية؛ لأن النقطة وحدها في التعابير النمطية تطابق أي حرف فتقبل خطأً عنواناً بلا نقطة. ثم نستدعي بول لتحويل النتيجة إلى قيمة منطقية صريحة.',
            visibleLines: 7,
            activeLine: 6,
            highlightToken: 'r"^[^@]+@[^@.]+[.][^@]+$"',
            vars: [
              { name: '[^@]+', value: '"ahmed"', tone: 'sky' },
              { name: '[^@.]+', value: '"gmail"', tone: 'amber' },
              { name: '[.][^@]+', value: '".com" (يرفض ".")', tone: 'emerald' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'trace',
            badgeAr: 'اختبار الثغرة',
            badgeFr: 'Cas limite',
            headlineAr: 'اختبار "a@b.": الأستاذ = True · Regex = False ✓',
            headlineFr: 'Regex bloque "a@b."',
            noteAr: 're.fullmatch تضمن مطابقة النص بالكامل ولا تسمح بزيادة أو نقصان.',
            noteFr: 'Validation plus robuste.',
            whyAr: 'لأننا نريد مقارنة شاملة تمنع الحالات الحدية الخطيرة.',
            whatIfsAr: [
              { question: 'لو استخدمنا re.search بدل re.fullmatch؟', outcome: 'قد تقبل "###ahmed@gmail.com###" لو غابت ^ و $!' },
            ],
            speechTextAr:
              'وهنا تظهر القوة الحقيقية لهذه الطريقة: مع البريد الناقص الذي ينتهي بنقطة فقط، حل الأستاذ يُعيد صحيح خطأً، أما تعبيرنا النمطي فيرفضه فوراً لأنه يشترط حرفاً واحداً على الأقل بعد النقطة.',
            visibleLines: 7,
            activeLine: 7,
            highlightToken: 're.fullmatch(motif, email)',
            vars: [
              { name: 'test "a@b." (الأستاذ)', value: 'True ✕', tone: 'rose' },
              { name: 'test "a@b." (Regex)', value: 'False ✓', tone: 'emerald' },
            ],
            durationMs: 7000,
            sfx: 'condFalse',
          },
          {
            phase: 'output',
            badgeAr: 'النتيجة',
            badgeFr: 'Résultat',
            headlineAr: 'connexion avec succees',
            headlineFr: 'Sortie finale',
            noteAr: 'لاحظ التعبير الشرطي المختصر (ternary) في سطر print.',
            noteFr: 'Opérateur ternaire propre.',
            whyAr: 'لاختصار جملة if/else البسيطة في سطر واحد مقروء.',
            whatIfsAr: [
              { question: 'لو أخطأ المستخدم في أي شرط؟', outcome: 'تُطبع رسالة login ou email incorrect مباشرة.' },
            ],
            speechTextAr:
              'في السطر الأخير نستخدم تعبيراً شرطياً مختصراً لطباعة رسالة نجاح الاتصال عند التحقق أو رسالة الخطأ عند الرفض.',
            visibleLines: 11,
            activeLine: 11,
            vars: [{ name: 'output', value: 'connexion avec succees', tone: 'emerald' }],
            output: 'connexion avec succees',
            durationMs: 6000,
            sfx: 'output',
          },
          makeSummaryStep(
            11,
            'connexion avec succees',
            'أقصر وأكثر صرامة وتكشف خطأ "a@b." تلقائياً',
            'ممتازة كحل متقدم في المشاريع والتمارين العملية.',
            'O(n)',
            'الخلاصة: التعابير النمطية أقصر وأكثر صرامة، لكن احرص دائماً على كتابة النقطة داخل قوسين مربعين واستخدام علامة الزائد لا النجمة.',
          ),
        ],
      },
    ],
  },

  // =========================================================================
  // EXERCICE 4 — TD2_Python.pdf & td2 correction.py
  // =========================================================================
  {
    id: 'td2-ex4',
    number: 4,
    chipLabel: 'Ex 4 · نقاط الطلبة',
    titleAr: 'إدارة نقاط الطلبة (قاموس داخل قاموس)',
    titleFr: 'Gestion des notes d’étudiants (dict imbriqué)',
    statementAr:
      'أنشئ برنامجاً بالدوال لإدارة نقاط الطلبة: (1) إدخال أسماء الطلبة و3 مواد ونقاطهم في قاموس داخل قاموس، (2) حساب معدل كل طالب، (3) عرض النقاط والمعدلات.',
    statementFr:
      'Créer des fonctions pour saisir (3 matières/étudiant), calculer la moyenne et afficher notes et moyennes.',
    exampleInput: '{"Ali": {"Math": 15.0, "Python": 17.0, "SQL": 13.0}}',
    exampleOutput: 'Ali : 15.00',
    inputsAr: 'عدد الطلبة، اسم كل طالب، و3 أزواج (مادة: نقطة)',
    goalAr: 'قاموس متداخل etudiants + قاموس معدلات moyennes مع طباعة منسّقة',
    edgeCasesAr: 'القسمة على 3 ثابتة في كود الأستاذ؛ لو تغيّر عدد المواد فالأفضل القسمة على len(matieres).',
    methods: [
      {
        id: 'td2-ex4-m1',
        methodNum: 1,
        labelAr: 'الطريقة 1 · حل الأستاذ',
        labelFr: 'Méthode 1 · Prof',
        titleAr: '4 دوال منفصلة (saisieNotes / moyenne / afficher)',
        titleFr: 'Correction du prof : 4 fonctions modulaires',
        levelTagAr: 'مطابقة لـ td2 correction.py',
        levelTagFr: 'Solution prof',
        complexity: 'O(n × 3)',
        fileLabel: 'td2 correction.py · Ex 4',
        isProfessorSolution: true,
        prosAr: 'تقسيم معماري ممتاز إلى 4 دوال مستقلة: إدخال، حساب، عرض نقاط، عرض معدلات',
        consAr: 'يستخدم القسمة الثابتة على 3 ويسمّي متغيراً محلياً moyenne نفس اسم الدالة',
        whenToUseAr: 'هذا هو الأسلوب المطلوب حرفياً في TD 2 والامتحانات الجامعية عند طلب برنامج بالدوال.',
        suggestedQuestionsAr: [
          'ماذا لو أنشأنا notes = {} خارج الحلقة الأولى بدل داخلها؟',
          'ماذا لو وضعنا total = 0 خارج حلقة الطلبة؟',
          'ماذا لو غيّرنا عدد المواد إلى 4 مع إبقاء / 3؟',
          'لماذا استعملنا float(input()) وليس int(input()) للنقطة؟',
        ],
        codeLines: [
          'def saisieNotes():',
          '    etudiants = {}',
          '    nbr_etudiants = int(input("Nombre d\'étudiants : "))',
          '    for _ in range(nbr_etudiants):',
          '        nom = input("Nom de l\'étudiant : ")',
          '        notes = {}',
          '        for i in range(3):',
          '            matiere = input(f"donner la matiere {i+1}: ")',
          '            note = float(input(f"Note en {matiere} : "))',
          '            notes[matiere] = note',
          '        etudiants[nom] = notes',
          '    return etudiants',
          '',
          'def moyenne(notes):',
          '    moyennes = {}',
          '    for nom, matieres in notes.items():',
          '        total = 0',
          '        for note in matieres.values():',
          '            total += note',
          '        moyenne = total / 3',
          '        moyennes[nom] = moyenne',
          '    return moyennes',
          '',
          'def afficher_moyennes(moyennes):',
          '    for nom, moy in moyennes.items():',
          '        print(f"{nom} : {moy:.2f}")',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr:
                'بناء برنامج منظم بالدوال لتخزين نقاط الطلبة (3 مواد لكل طالب) ثم حساب وعرض المعدل.',
              statementFr: 'Programme modulaire de gestion des notes (3 matières).',
              inputsAr: 'مثال: طالب واحد Ali بنقاط Math=15, Python=17, SQL=13',
              goalAr: 'قاموس متداخل {nom: {matiere: note}} وحساب {nom: moyenne}',
              edgeCasesAr: 'كل قيمة داخل etudiants هي قاموس فرعي يربط اسم المادة بنقطتها.',
              speechProblemAr:
                'التمرين الرابع: برنامج متكامل بالدوال لإدارة نقاط الطلبة باستخدام قاموس داخل قاموس. سنشرح الآن كل خطوة مهمة في دوال الأستاذ، ولماذا وُضع كل متغير في مكانه تحديداً.',
              speechAnalysisAr:
                'لدينا قاموس رئيسي يربط اسم كل طالب بقاموس فرعي يحمل مواده ودرجاته. انتبه جيداً لموضع تصفير المتغيرات هنا لأن أي إزاحة خاطئة تغيّر كل المعدلات.',
            },
            {
              methodNum: 1,
              badgeAr: 'حل الأستاذ',
              badgeFr: 'Solution prof',
              titleAr: 'حل الأستاذ: هيكل {nom: {matiere: note}}',
              titleFr: '4 fonctions : saisie, moyenne, affichage',
              levelTagAr: 'td2 correction.py',
              complexity: 'O(n × 3)',
              strategyNoteAr:
                'فصل المهام في دوال: saisieNotes تبني القاموس المتداخل، moyenne تحسب المعدلات، ودالتا العرض تطبعان.',
              strategyNoteFr: 'Séparer saisie, calcul et affichage en fonctions.',
              speechStrategyAr:
                'مبدأ الهندسة الجيدة: كل دالة لها وظيفة واحدة فقط، ما يسهّل قراءة البرنامج وإصلاح أي خطأ.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'دالة saisieNotes',
            badgeFr: 'Saisie',
            headlineAr: 'لماذا int() للعدد و float() للنقطة و notes = {} داخل الحلقة؟',
            headlineFr: 'Dictionnaire imbriqué',
            noteAr: 'الشرطة السفلية _ تعني أننا لا نحتاج رقم العداد، فقط التكرار.',
            noteFr: 'Réinitialiser notes = {} à chaque étudiant.',
            whyAr: 'لكل طالب قاموس مواد خاص به، والنقاط قد تكون عشرية مثل 15.5.',
            whatIfsAr: [
              { question: 'لو وضعنا notes = {} خارج الحلقة الأولى؟', outcome: 'خطأ كارثي: سيشارك كل الطلبة نفس القاموس وتُستبدل نقاط الطالب الأول بالثاني!' },
              { question: 'لو استبدلنا float() بـ int()؟', outcome: 'إذا أدخل المستخدم 14.5 سيقع خطأ ValueError!' },
              { question: 'لو أدخل نفس الطالب مادتين بنفس الاسم؟', outcome: 'القاموس يحتفظ بآخر نقطة فقط ويستبدل الأولى.' },
            ],
            speechTextAr:
              'في دالة الإدخال: نستعمل التحويل إلى عدد صحيح لعدد الطلبة، والتحويل إلى عدد عشري للدرجات لأن الطالب قد يحصل على أربعة عشر ونصف. وماذا لو وضعنا القاموس الفرعي الفارغ خارج الحلقة الأولى؟ عندها يتشارك جميع الطلبة قاموساً واحداً في الذاكرة وتختلط علامات الطالب الثاني بالأول. لذلك نُنشئه جديداً مع بداية كل طالب.',
            visibleLines: 12,
            activeLine: 6,
            highlightToken: 'notes = {}',
            vars: [
              { name: 'nom', value: '"Ali"', tone: 'amber' },
              { name: 'notes', value: '{Math:15, Python:17, SQL:13}', tone: 'sky' },
            ],
            durationMs: 8500,
            sfx: 'step',
          },
          {
            phase: 'trace',
            badgeAr: 'دالة moyenne',
            badgeFr: 'Calcul',
            headlineAr: 'لماذا total = 0 داخل حلقة الطلبة؟ ومخاطر / 3 الثابتة',
            headlineFr: 'Somme via matieres.values()',
            noteAr: 'items() تجلب (الاسم, القاموس الفرعي) و values() تجلب الدرجات وحدها.',
            noteFr: 'Double parcours items() puis values().',
            whyAr: 'لتصفير مجموع النقاط قبل بدء حساب معدل الطالب التالي.',
            whatIfsAr: [
              { question: 'لو وضعنا total = 0 خارج الحلقة الأولى؟', outcome: 'مجموع نقاط الطالب الثاني سيُضاف فوق نقاط الأول فيخرج معدله فوق 20!' },
              { question: 'لو تغيّر عدد المواد إلى 5 وبقينا نقسم على 3؟', outcome: 'معدل خاطئ تماماً! الأفضل القسمة على len(matieres).' },
              { question: 'لو كتبنا for note in matieres (بلا .values())؟', outcome: 'ستمر على أسماء المواد النصية وتفشل عملية الجمع بـ TypeError!' },
            ],
            speechTextAr:
              'في دالة المعدل: نُصفّر العداد توتال مع بداية كل طالب. ماذا لو أخرجناه خارج الحلقة؟ سيُجمع معدل الطالب الثاني فوق مجموع الأول فتظهر معدلات خيالية فوق العشرين. وماذا لو نسينا دالة القيم فاليوز؟ ستمر الحلقة على أسماء المواد النصية كالرياضيات وتتعطل عملية الجمع. وانتبه أيضاً أن القسمة على ثلاثة ثابتة: فلو أضفنا مادة رابعة مستقبلاً فستخرج كل المعدلات خاطئة ما لم نقسم على عدد المواد الفعلي.',
            visibleLines: 22,
            activeLine: 17,
            highlightToken: 'total = 0',
            vars: [
              { name: 'nom', value: '"Ali"', tone: 'amber' },
              { name: 'total', value: '45.0', tone: 'sky' },
              { name: 'moyennes["Ali"]', value: '15.0 ✓', tone: 'emerald' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'output',
            badgeAr: 'العرض · :.2f',
            badgeFr: 'Affichage',
            headlineAr: 'طباعة المعدل برقمين عشريين {moy:.2f}',
            headlineFr: 'Formatage :.2f',
            noteAr: ':.2f تعرض رقمين دائماً بعد الفاصلة (15.00 بدل 15.0 أو 13.3333333).',
            noteFr: 'Formatage propre à 2 décimales.',
            whyAr: 'لتنسيق كشف النقاط بشكل جامعي مرتب ومقروء.',
            whatIfsAr: [
              { question: 'لو حذفنا :.2f؟', outcome: 'لو كان المعدل 40 / 3 سيُطبع 13.333333333333334 بشكل غير مرتب.' },
            ],
            speechTextAr:
              'وأخيراً في دالة العرض، التنسيق برقمين عشريين يمنع ظهور سلسلة طويلة من الأرقام بعد الفاصلة مثل ثلاثة عشر فاصلة ثلاثة ثلاثة ثلاثة، ويطبع النتيجة مرتبة: علي خمسة عشر فاصلة صفر صفر.',
            visibleLines: 26,
            activeLine: 26,
            vars: [{ name: 'Ali', value: '15.00', tone: 'emerald' }],
            output: 'Moyennes des étudiants :\nAli : 15.00',
            durationMs: 6500,
            sfx: 'output',
          },
          makeSummaryStep(
            26,
            'Moyennes des étudiants :\nAli : 15.00',
            'تنظيم ممتاز للدوال يسهّل قراءة وصيانة البرنامج بالكامل',
            'ملاحظة دقيقة: سمّ المتغير الداخلي moy بدل moyenne حتى لا يغطي على اسم الدالة.',
            'O(n × 3)',
            'الخلاصة: حفظت الآن الأخطاء الثلاثة الأخطر في هذا التمرين: موضع القاموس الفرعي، وموضع تصفير المجموع، والقسمة الثابتة على ثلاثة.',
          ),
        ],
      },
      {
        id: 'td2-ex4-m2',
        methodNum: 2,
        labelAr: 'الطريقة 2 · طريقة أخرى',
        labelFr: 'Méthode 2 · Alternative',
        titleAr: 'sum() / len() + Dict Comprehension',
        titleFr: 'sum() / len() + compréhension de dict',
        levelTagAr: 'لم يذكرها الأستاذ · مرنة',
        levelTagFr: 'Alternative Pythonique',
        complexity: 'O(n × m)',
        fileLabel: 'ex4_alternative.py',
        isProfessorSolution: false,
        prosAr: 'تعمل مع أي عدد من المواد (ليس 3 فقط)، وتحمي من القسمة على صفر، وتختصر 9 أسطر بـ 4!',
        consAr: 'تحتاج التدرّب على Dict Comprehension',
        whenToUseAr: 'أفضل طريقة احترافية لحساب المعدلات في أي مشروع حقيقي أو تمرين مرن.',
        suggestedQuestionsAr: [
          'ماذا لو حذفنا الشرط if len(matieres) > 0 مع طالب بلا مواد؟',
          'كيف أرتّب الطلبة من الأعلى معدلاً إلى الأدنى؟',
          'ماذا لو أردنا استخدام معاملات (coefficients) لكل مادة؟',
        ],
        codeLines: [
          'def calcul_moyennes(etudiants):',
          '    return {',
          '        nom: sum(matieres.values()) / len(matieres)',
          '        for nom, matieres in etudiants.items()',
          '        if len(matieres) > 0',
          '    }',
          '',
          'etudiants = {',
          '    "Ali": {"Math": 15.0, "Python": 17.0, "SQL": 13.0},',
          '    "Sara": {"Math": 12.0, "Python": 18.0, "SQL": 15.0},',
          '}',
          'for nom, moy in calcul_moyennes(etudiants).items():',
          '    print(f"{nom} : {moy:.2f}")',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr: 'حساب معدل كل طالب بطريقة ديناميكية مرنة لم يذكرها الأستاذ في ملف التصحيح.',
              statementFr: 'Calcul dynamique sans constante 3 codée en dur.',
              inputsAr: 'قاموس etudiants قد يحوي طالباً بـ 3 أو 4 أو 5 مواد',
              goalAr: 'استبدال الحلقة الداخلية و / 3 بدالتي sum() و len()',
              edgeCasesAr: 'الشرط if len(matieres) > 0 يمنع خطأ ZeroDivisionError.',
              speechProblemAr:
                'في الطريقة الثانية للتمرين الرابع، نحسب المعدلات بطريقة مرنة وحديثة تعمل مع أي عدد من المواد دون تعديل الكود.',
              speechAnalysisAr:
                'الهدف التخلص من القسمة الثابتة على ثلاثة، والحماية التلقائية من القسمة على صفر إذا كان لأحد الطلبة قاموس فارغ.',
            },
            {
              methodNum: 2,
              badgeAr: 'طريقة أخرى',
              badgeFr: 'Alternative',
              titleAr: 'Dict Comprehension + sum() / len()',
              titleFr: '{nom: sum(m.values()) / len(m) ...}',
              levelTagAr: 'لم يذكرها الأستاذ',
              complexity: 'O(n × m)',
              strategyNoteAr:
                'نستخدم sum() للجمع و len() لعدّ المواد الفعلية مع شرط أمان if len(matieres) > 0.',
              strategyNoteFr: 'Plus sûr, plus court et fonctionne pour m matières.',
              speechStrategyAr:
                'تجمع هذه الطريقة بين قصر الكود والمرونة والأمان في تعبير واحد.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'أسطر 1 إلى 6',
            badgeFr: 'Astuce',
            headlineAr: 'sum(matieres.values()) / len(matieres) + شرط الأمان',
            headlineFr: 'Remplace la boucle total += note',
            noteAr: 'لا وجود لأي رقم سحري "3"، والشرط يحمي من القسمة على صفر.',
            noteFr: 'Aucune valeur magique 3.',
            whyAr: 'ليعمل الكود مع 3 أو 5 أو 10 مواد دون أي تعديل.',
            whatIfsAr: [
              { question: 'لو حذفنا if len(matieres) > 0 وطالب ليس له مواد؟', outcome: 'ينهار البرنامج بخطأ ZeroDivisionError: division by zero!' },
              { question: 'لو نسينا : (النقطتين) بين nom و sum(...)؟', outcome: 'نُنشئ Set بدل Dict ويحدث خطأ!' },
            ],
            speechTextAr:
              'نستخدم دالة الجمع الجاهزة مقسومة على طول قاموس المواد الفعلي. ماذا لو حذفنا شرط أن عدد المواد أكبر من صفر وجاء طالب جديد لم تُدخل له أي مادة بعد؟ سيتحطم البرنامج بخطأ القسمة على صفر. وماذا لو زدنا عدد المواد إلى سبع مواد؟ يعمل الكود نفسه فوراً بلا أي تعديل.',
            visibleLines: 6,
            activeLine: 3,
            highlightToken: 'sum(matieres.values()) / len(matieres)',
            vars: [
              { name: 'sum(Ali)', value: '45.0', tone: 'sky' },
              { name: 'len(Ali)', value: '3', tone: 'amber' },
              { name: 'moyenne', value: '15.00 ✓', tone: 'emerald' },
            ],
            durationMs: 7500,
            sfx: 'condTrue',
          },
          {
            phase: 'output',
            badgeAr: 'النتيجة',
            badgeFr: 'Résultat',
            headlineAr: 'Ali : 15.00 · Sara : 15.00',
            headlineFr: 'Affichage final',
            noteAr: 'كود قصير، مرن، وآمن ضد القسمة على صفر.',
            noteFr: 'Code propre et sûr.',
            whyAr: 'للتحقق من دقة النتيجة مع أكثر من طالب.',
            whatIfsAr: [
              { question: 'لو أضفنا مادة رابعة لعلي فقط؟', outcome: 'يقسم علي على 4 وتُقسم سارة على 3 تلقائياً!' },
            ],
            speechTextAr:
              'النتيجة النهائية تطبع علي وسارة بمعدل خمسة عشر فاصلة صفر صفر. وحتى لو اختلفت أعداد المواد بين طالب وآخر، يبقى الحساب صحيحاً مئة بالمئة.',
            visibleLines: 13,
            activeLine: 13,
            vars: [
              { name: 'Ali', value: '15.00', tone: 'emerald' },
              { name: 'Sara', value: '15.00', tone: 'emerald' },
            ],
            output: 'Ali : 15.00\nSara : 15.00',
            durationMs: 6500,
            sfx: 'output',
          },
          makeSummaryStep(
            13,
            'Ali : 15.00\nSara : 15.00',
            'مرنة لأي عدد مواد ومحمية من ZeroDivisionError',
            'أفضل بديل عملي عن القسمة الثابتة على 3 في حل الأستاذ.',
            'O(n × m)',
            'الخلاصة: هذه الطريقة البديلة أقصر وأكثر أماناً ومرونة من القسمة الثابتة على ثلاثة.',
          ),
        ],
      },
    ],
  },

  // =========================================================================
  // EXERCICE 5 — Page 2 de TD2_Python.pdf (titré "Exercice 3" dans le PDF)
  // =========================================================================
  {
    id: 'td2-ex5',
    number: 5,
    chipLabel: 'Ex 5 · filter + lambda',
    titleAr: 'عدّ تكرار حرف باستخدام filter و lambda',
    titleFr: 'Compter un caractère avec filter et lambda',
    statementAr:
      'التمرين الموجود في الصفحة 2 من TD2_Python.pdf (غير موجود في ملف الأستاذ): استخدم الدالة filter مع دالة lambda لحساب عدد مرات ظهور حرف محدد داخل سلسلة نصية.',
    statementFr:
      'Page 2 du PDF (non présent dans td2 correction.py) : utiliser filter + lambda pour compter un caractère.',
    exampleInput: 's = "programmation python", car = "o"',
    exampleOutput: '3',
    inputsAr: 'سلسلة نصية s وحرف مستهدف car',
    goalAr: 'عدد مرات ظهور الحرف car داخل النص s',
    edgeCasesAr: 'ملاحظة: filter() تعيد iterator لذا لا بد من تحويلها بـ list() قبل استدعاء len().',
    methods: [
      {
        id: 'td2-ex5-m1',
        methodNum: 1,
        labelAr: 'الطريقة 1 · المطلوب في PDF',
        labelFr: 'Méthode 1 · Énoncé PDF',
        titleAr: 'استخدام filter() مع lambda',
        titleFr: 'len(list(filter(lambda c: c == car, s)))',
        levelTagAr: 'المطلوب صراحةً في ص 2',
        levelTagFr: 'Exigé dans le PDF',
        complexity: 'O(n)',
        fileLabel: 'td2_page2_filter_lambda.py',
        isProfessorSolution: false,
        prosAr: 'تحقق شرط التمرين حرفياً باستعمال filter و lambda وتُظهر فهم البرمجة الدالية',
        consAr: 'تستهلك ذاكرة إضافية لقائمة list(filter(...)) المؤقتة',
        whenToUseAr: 'الطريقة الوحيدة المقبولة إذا اشترط السؤال صراحةً filter + lambda.',
        suggestedQuestionsAr: [
          'ماذا لو كتبنا len(filtres) مباشرة دون تحويلها بـ list()؟',
          'ماذا لو كتبنا = بدل == داخل lambda؟',
          'ماذا لو أردنا العدّ دون فرق بين الحرف الكبير والصغير؟',
          'ماذا لو استدعينا list(filtres) مرتين متتاليتين؟',
        ],
        codeLines: [
          'def compter_car(s, car):',
          '    filtres = filter(lambda c: c == car, s)',
          '    return len(list(filtres))',
          '',
          'print(compter_car("programmation python", "o"))',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr:
                'استخدم filter مع lambda لعدّ مرات ظهور حرف معيّن داخل سلسلة نصية (تمرين الصفحة 2 غير الموجود في ملف الأستاذ).',
              statementFr: 'Utiliser filter avec lambda pour compter car dans s.',
              inputsAr: 's = "programmation python", car = "o"',
              goalAr: 'العدد 3',
              edgeCasesAr: 'لا يمكنك كتابة len(filter(...)) مباشرة لأنها ستطلق TypeError!',
              speechProblemAr:
                'التمرين الخامس والأخير من الصفحة الثانية في ملف الأعمال الموجهة، وغير الموجود في ملف الأستاذ: عدّ مرات ظهور حرف باستخدام دالة التصفية والدالة المجهولة لامدا.',
              speechAnalysisAr:
                'هذا التمرين مليء بأخطاء شائعة للمبتدئين، لذا سنشرح كل كلمة في الكود ونطرح كل الاحتمالات: ماذا لو حذفنا دالة القائمة، وماذا لو استعملنا يساوي واحدة بدل اثنتين.',
            },
            {
              methodNum: 1,
              badgeAr: 'حل PDF ص2',
              badgeFr: 'filter + lambda',
              titleAr: 'تصفية الأحرف بـ filter + lambda ثم len(list(...))',
              titleFr: 'len(list(filter(...)))',
              levelTagAr: 'مطلوب صراحةً',
              complexity: 'O(n)',
              strategyNoteAr:
                'نفتح الدالة def compter_car(s, car)، نمرّر lambda c: c == car إلى filter()، ثم نحوّل الناتج بـ list() ونعدّ بـ len().',
              strategyNoteFr: 'Filtrer les occurrences puis compter avec len(list(...)).',
              speechStrategyAr:
                'دالة لامدا هي دالة سريعة بلا اسم تختبر كل حرف، ودالة التصفية تحتفظ فقط بالأحرف التي تنجح في الاختبار.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'سطر 1 و 2 · filter + lambda',
            badgeFr: 'filter()',
            headlineAr: 'شرح def compter_car(s, car) و filter(lambda c: c == car, s)',
            headlineFr: 'Sélection des "o"',
            noteAr: 'lambda c: c == car تعيد True لكل حرف يساوي "o" و False لغيره.',
            noteFr: 'Filtrage paresseux (itérable).',
            whyAr: 'لانتقاء كل نسخ الحرف المطلوب من النص دون كتابة حلقة for صريحة.',
            whatIfsAr: [
              { question: 'لو كتبنا c = car (يساوي واحدة)؟', outcome: 'خطأ SyntaxError لأن = إسناد وليست مقارنة!' },
              { question: 'لو استخدمنا map بدل filter؟', outcome: 'map تعيد قائمة [False, True, ...] بطول النص كله وليس الحروف المطابقة فقط!' },
            ],
            speechTextAr:
              'السطر الأول: نفتح الدالة بمعاملين هما النص إس والحرف المطلوب. السطر الثاني: نكتب دالة التصفية فيلتر وبداخلها الدالة المجهولة لامدا. هذه الدالة تفحص كل حرف سي: هل يساوي الحرف المطلوب؟ انتبه: نكتب علامتي يساوي للمقارنة، فلو كتبنا علامة واحدة لظهر خطأ نحوي. وماذا لو استبدلنا فيلتر بدالة ماب؟ ستعيد ماب قيماً منطقية بطول النص كله ولن تصفّي الحروف.',
            visibleLines: 2,
            activeLine: 2,
            highlightToken: 'filter(lambda c: c == car, s)',
            vars: [
              { name: 'car', value: '"o"', tone: 'amber' },
              { name: 'filtres', value: 'iterator (لم يُحسب بعد)', tone: 'sky' },
            ],
            durationMs: 8500,
            sfx: 'condTrue',
          },
          {
            phase: 'trace',
            badgeAr: 'سطر 3 · list() + len()',
            badgeFr: 'Conversion',
            headlineAr: 'لماذا return len(list(filtres)) وليس return len(filtres)؟',
            headlineFr: 'Conversion en liste obligatoire',
            noteAr: 'filter() تعيد iterator (كسولاً) لا يعرف طوله حتى يُحوَّل إلى list.',
            noteFr: 'iterator consommable une seule fois.',
            whyAr: 'لإجبار Python على تفريغ النتائج في قائمة يمكن قياس طولها بـ len().',
            whatIfsAr: [
              { question: 'لو حذفنا list() وكتبنا len(filtres)؟', outcome: 'خطأ TypeError: object of type "filter" has no len()!' },
              { question: 'لو استدعينا list(filtres) مرتين؟', outcome: 'الأولى تعطي [\'o\',\'o\',\'o\'] والثانية تعطي [] لأن المكرّر يُستهلك مرة واحدة!' },
            ],
            speechTextAr:
              'السطر الثالث مهم جداً: نحول ناتج التصفية إلى قائمة قبل قياس طوله. لماذا؟ ماذا لو حذفنا دالة القائمة وكتبنا قياس طول فيلتر مباشرة؟ سيظهر خطأ فوري لأن ناتج التصفية هو مكرّر لا يملك خاصية الطول. ومعلومة متقدمة مهمة: لو حولته إلى قائمة مرتين متتاليتين فستكون القائمة الثانية فارغة تماماً لأن المكرّر يُفرّغ عند قراءته الأولى.',
            visibleLines: 3,
            activeLine: 3,
            highlightToken: 'len(list(filtres))',
            vars: [
              { name: 'list(filtres)', value: "['o', 'o', 'o']", tone: 'sky' },
              { name: 'len(...)', value: '3 ✓', tone: 'emerald' },
            ],
            durationMs: 8000,
            sfx: 'step',
          },
          {
            phase: 'output',
            badgeAr: 'النتيجة',
            badgeFr: 'Résultat',
            headlineAr: 'print(...) ← 3',
            headlineFr: 'Résultat = 3',
            noteAr: 'الحرف "o" يظهر 3 مرات في "programmation python".',
            noteFr: 'Sortie exacte.',
            whyAr: 'لرؤية النتيجة النهائية عند تشغيل الملف.',
            whatIfsAr: [
              { question: 'لو بحثنا عن حرف غير موجود مثل "z"؟', outcome: 'list(filtres) تكون [] و len([]) يعيد 0 بأمان.' },
            ],
            speechTextAr:
              'عند طباعة النتيجة يظهر العدد ثلاثة، وهو عدد ظهور الحرف أو في الجملة. ولو بحثنا عن حرف غير موجود مثل زاد لعاد العدد صفراً بلا أي خطأ.',
            visibleLines: 5,
            activeLine: 5,
            vars: [{ name: 'output', value: '3', tone: 'emerald' }],
            output: '3',
            durationMs: 6000,
            sfx: 'output',
          },
          makeSummaryStep(
            5,
            '3',
            'تطبّق البرمجة الدالية (filter + lambda) كما طُلب في الورقة الثانية',
            'مثالية إذا اشترط الأستاذ استخدام filter و lambda معاً.',
            'O(n)',
            'الخلاصة: أصبحت تعرف لماذا لا بد من تحويل ناتج فيلتر إلى قائمة قبل حساب طوله. اسأل الأستاذ الذكي بالأسفل عن أي حالة أخرى.',
          ),
        ],
      },
      {
        id: 'td2-ex5-m2',
        methodNum: 2,
        labelAr: 'الطريقة 2 · طريقة أخرى',
        labelFr: 'Méthode 2 · Alternative',
        titleAr: 'الدالة الجاهزة str.count()',
        titleFr: 'Avec s.count(car)',
        levelTagAr: 'أقصر وأسرع بديل عملي',
        levelTagFr: 'Alternative Pythonique',
        complexity: 'O(n)',
        fileLabel: 'ex5_alternative.py',
        isProfessorSolution: false,
        prosAr: 'أقصر وأسرع حل في بايثون ولا ينشئ أي قائمة مؤقتة في الذاكرة',
        consAr: 'لا تستخدمها إذا اشترط نص السؤال filter + lambda صراحةً',
        whenToUseAr: 'الخيار الأول دائماً في المشاريع الحقيقية وللتأكد السريع من صحة حلك.',
        suggestedQuestionsAr: [
          'ماذا لو بحثت عن مقطع كامل مثل "pro" باستخدام count()؟',
          'كيف أجعل count() غير حساسة لحالة الأحرف ("O" و "o")؟',
          'لماذا أسرع من filter + lambda عند نص بحجم مليون حرف؟',
        ],
        codeLines: [
          'def compter_car(s, car):',
          '    return s.count(car)',
          '',
          'print(compter_car("programmation python", "o"))',
        ],
        steps: [
          ...makeIntroSteps(
            {
              statementAr: 'نفس المسألة لكن بأسرع وأبسط طريقة مدمجة في بايثون دون filter.',
              statementFr: 'Même résultat avec str.count().',
              inputsAr: 's = "programmation python", car = "o"',
              goalAr: '3 في سطر واحد وبذاكرة ثابتة O(1)',
              edgeCasesAr: 'تعمل أيضاً للبحث عن مقطع كامل وليس حرفاً واحداً فقط.',
              speechProblemAr:
                'في الطريقة الثانية للتمرين الخامس، نحل نفس مسألة عدّ تكرار الحرف بأبسط وأسرع دالة مدمجة في بايثون.',
              speechAnalysisAr:
                'متى نختارها؟ عندما لا يُجبرنا نص السؤال على دالة التصفية؛ لأنها لا تبني أي قائمة مؤقتة في الذاكرة.',
            },
            {
              methodNum: 2,
              badgeAr: 'طريقة أخرى',
              badgeFr: 'Alternative',
              titleAr: 'الدالة المدمجة s.count(car)',
              titleFr: 's.count(car)',
              levelTagAr: 'أسرع بديل',
              complexity: 'O(n)',
              strategyNoteAr: 'بايثون توفر count() مكتوبة بلغة C وتحسب التكرارات فوراً بدون أي قائمة مؤقتة.',
              strategyNoteFr: 'Implémentée en C, mémoire O(1).',
              speechStrategyAr:
                'نستدعي دالة العدّ المدمجة مباشرة داخل أمر ريتورن.',
            },
          ),
          {
            phase: 'code',
            badgeAr: 'سطر 1 و 2 · count()',
            badgeFr: 'count()',
            headlineAr: 'return s.count(car) — كل شيء في تعبير واحد',
            headlineFr: 'Comptage direct',
            noteAr: 'سريعة جداً، ولا تحتاج list() ولا len()، وتقبل حرفاً أو كلمة كاملة.',
            noteFr: 'Zéro liste intermédiaire.',
            whyAr: 'لأن count() مدمجة بلغة C وتوفّر الذاكرة والوقت معاً.',
            whatIfsAr: [
              { question: 'لو كتبنا car.count(s) بالعكس؟', outcome: 'تبحث عن الجملة الطويلة داخل حرف واحد فتعيد 0 خطأً!' },
              { question: 'لو كان النص يحتوي "O" كبيرة؟', outcome: 'count() حسّاسة لحالة الأحرف! الحل: s.lower().count(car.lower()).' },
            ],
            speechTextAr:
              'نكتب ريتورن ثم النص دوت كاونت وبداخل القوسين الحرف المطلوب. ماذا لو عكسناها فكتبنا الحرف دوت كاونت النص؟ ستبحث الدالة عن الجملة الكاملة داخل حرف واحد وتعيد صفراً خطأً. وماذا لو وُجد حرف أو كبير؟ دالة كاونت تفرّق بين الكبير والصغير، ولحل ذلك نحوّل النصين إلى حروف صغيرة قبل العدّ.',
            visibleLines: 2,
            activeLine: 2,
            highlightToken: 's.count(car)',
            vars: [
              { name: 'car', value: '"o"', tone: 'amber' },
              { name: 's.count("o")', value: '3 ✓', tone: 'emerald' },
            ],
            durationMs: 7500,
            sfx: 'condTrue',
          },
          {
            phase: 'output',
            badgeAr: 'النتيجة',
            badgeFr: 'Résultat',
            headlineAr: '3',
            headlineFr: 'Résultat = 3',
            noteAr: 'نفس النتيجة بأقل ذاكرة وأعلى سرعة.',
            noteFr: 'Sortie exacte.',
            whyAr: 'للتأكد من تطابق المخرجات مع طريقة التصفية.',
            whatIfsAr: [
              { question: 'لو بحثنا عن "pro"؟', outcome: 'تعيد 1 لأنها تعمل مع المقاطع النصية أيضاً.' },
            ],
            speechTextAr: 'تظهر النتيجة ثلاثة، مطابقة تماماً للطريقة الأولى وبأعلى سرعة.',
            visibleLines: 4,
            activeLine: 4,
            vars: [{ name: 'output', value: '3', tone: 'emerald' }],
            output: '3',
            durationMs: 5500,
            sfx: 'output',
          },
          makeSummaryStep(
            4,
            '3',
            'أسرع وأنظف حل عملي في بايثون بذاكرة ثابتة O(1)',
            'استخدمها دائماً متى لم يُشترط filter + lambda في نص الامتحان.',
            'O(n)',
            'الخلاصة: دالة العدّ هي الخيار العملي الأول دائماً متى لم يشترط نص الامتحان استخدام دالة التصفية.',
          ),
        ],
      },
    ],
  },
];

export const TD2_CUSTOM_STORAGE_KEY = 'da2i_python_td2_custom_videos_v2';

const VALID_PHASES = new Set<Td2StepPhase>(TD2_PHASE_ORDER);
const VALID_TONES = new Set(['default', 'sky', 'amber', 'emerald', 'rose']);

export function normalizeAiTdExercises(raw: unknown, sourceTitle?: string): Td2Exercise[] {
  const list = Array.isArray(raw) ? raw : [];
  const results: Td2Exercise[] = [];

  list.forEach((item, exIdx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const rawMethods = Array.isArray(obj.methods) ? obj.methods : [];
    const methods: Td2MethodSolution[] = [];

    rawMethods.forEach((mItem, mIdx) => {
      if (!mItem || typeof mItem !== 'object') return;
      const m = mItem as Record<string, unknown>;
      const codeLines = Array.isArray(m.codeLines)
        ? m.codeLines.filter((l): l is string => typeof l === 'string')
        : [];
      const rawSteps = Array.isArray(m.steps) ? m.steps : [];
      const steps: Td2MethodStep[] = rawSteps
        .map((sItem): Td2MethodStep | null => {
          if (!sItem || typeof sItem !== 'object') return null;
          const s = sItem as Record<string, unknown>;
          const phaseCandidate = String(s.phase || 'trace') as Td2StepPhase;
          const phase: Td2StepPhase = VALID_PHASES.has(phaseCandidate) ? phaseCandidate : 'trace';
          const sfxCandidate = String(s.sfx || 'step') as PythonSfxKind;
          const sfx: PythonSfxKind = VALID_SFX.has(sfxCandidate) ? sfxCandidate : 'step';
          const vars: Td2VarChip[] = Array.isArray(s.vars)
            ? s.vars
                .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
                .map((v) => ({
                  name: String(v.name ?? 'x'),
                  value: String(v.value ?? ''),
                  tone: (VALID_TONES.has(String(v.tone)) ? String(v.tone) : 'default') as Td2VarChip['tone'],
                }))
            : [];
          const whatIfsAr: Td2WhatIfItem[] | undefined = Array.isArray(s.whatIfsAr)
            ? s.whatIfsAr
                .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
                .map((w) => ({
                  question: String(w.question ?? '').trim(),
                  outcome: String(w.outcome ?? '').trim(),
                }))
                .filter((w) => w.question.length > 0 && w.outcome.length > 0)
            : undefined;
          const step: Td2MethodStep = {
            phase,
            badgeAr: String(s.badgeAr || TD2_PHASE_LABELS[phase].ar),
            badgeFr: String(s.badgeFr || TD2_PHASE_LABELS[phase].fr),
            headlineAr: String(s.headlineAr || ''),
            headlineFr: String(s.headlineFr || s.headlineAr || ''),
            noteAr: String(s.noteAr || ''),
            noteFr: String(s.noteFr || s.noteAr || ''),
            speechTextAr:
              typeof s.speechTextAr === 'string' && s.speechTextAr.trim()
                ? s.speechTextAr.trim()
                : undefined,
            whyAr: typeof s.whyAr === 'string' && s.whyAr.trim() ? s.whyAr.trim() : undefined,
            whatIfsAr: whatIfsAr && whatIfsAr.length > 0 ? whatIfsAr : undefined,
            visibleLines: Math.max(0, Math.min(codeLines.length, Number(s.visibleLines) || codeLines.length)),
            activeLine: s.activeLine !== undefined ? Number(s.activeLine) : undefined,
            highlightToken: typeof s.highlightToken === 'string' && s.highlightToken ? s.highlightToken : undefined,
            vars,
            output: typeof s.output === 'string' && s.output.length > 0 ? s.output : undefined,
            durationMs: Math.max(1500, Math.min(9500, Number(s.durationMs) || 4000)),
            sfx,
          };
          return step;
        })
        .filter((s): s is Td2MethodStep => s !== null);

      if (codeLines.length === 0 || steps.length === 0) return;

      const methodNum = Number(m.methodNum) || mIdx + 1;
      const suggestedQuestionsAr = Array.isArray(m.suggestedQuestionsAr)
        ? m.suggestedQuestionsAr.filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        : undefined;
      methods.push({
        id: `custom-ex${exIdx + 1}-m${methodNum}-${Date.now()}`,
        methodNum,
        labelAr: `الطريقة ${methodNum}`,
        labelFr: `Méthode ${methodNum}`,
        titleAr: String(m.titleAr || `طريقة الحل ${methodNum}`),
        titleFr: String(m.titleFr || `Méthode ${methodNum}`),
        levelTagAr: String(m.levelTagAr || 'مبسطة'),
        levelTagFr: String(m.levelTagFr || 'Méthode'),
        complexity: String(m.complexity || 'O(n)'),
        prosAr: String(m.prosAr || 'واضحة وسهلة التطبيق'),
        consAr: String(m.consAr || ''),
        whenToUseAr: String(m.whenToUseAr || 'مناسبة للامتحانات والتمارين.'),
        suggestedQuestionsAr,
        codeLines,
        steps,
      });
    });

    if (methods.length === 0) return;
    const number = Number(obj.number) || exIdx + 1;
    results.push({
      id: `custom-td2-ex${number}-${Date.now()}-${exIdx}`,
      number,
      chipLabel: String(obj.chipLabel || `Ex ${number}`),
      titleAr: String(obj.titleAr || `التمرين ${number}`),
      titleFr: String(obj.titleFr || `Exercice ${number}`),
      statementAr: String(obj.statementAr || ''),
      statementFr: String(obj.statementFr || obj.statementAr || ''),
      exampleInput: String(obj.exampleInput || ''),
      exampleOutput: String(obj.exampleOutput || ''),
      inputsAr: String(obj.inputsAr || 'المدخلات من نص التمرين'),
      goalAr: String(obj.goalAr || 'إخراج النتيجة المطلوبة'),
      edgeCasesAr: String(obj.edgeCasesAr || 'التحقق من القيم الفارغة أو الخاصة'),
      isCustom: true,
      sourceTitle: sourceTitle || 'TD 2',
      methods,
    });
  });

  return results;
}
