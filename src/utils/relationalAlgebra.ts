export interface RaTableSchema {
  name: string;
  labelAr: string;
  labelFr: string;
  columns: Array<{ name: string; isKey?: boolean; isFk?: boolean; noteAr?: string; noteFr?: string }>;
}

export interface RaWorkedStep {
  phase: 'joins' | 'sigma' | 'pi' | 'extra';
  titleAr: string;
  titleFr: string;
  explanationAr: string;
  explanationFr: string;
  latex: string;
}

export interface RaWorkedExample {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  titleAr: string;
  titleFr: string;
  questionFr: string;
  questionAr: string;
  finalLatex: string;
  sqlEquivalent: string;
  steps: RaWorkedStep[];
  featured?: boolean;
}

export interface RaPracticeExercise {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  titleAr: string;
  titleFr: string;
  promptFr: string;
  promptAr: string;
  hintAr: string;
  hintFr: string;
  starterExpression?: string;
  acceptedAnswers: string[];
  solutionLatex: string;
  sqlEquivalent: string;
  steps: RaWorkedStep[];
}

export interface RaOperatorInfo {
  symbol: string;
  latex: string;
  nameAr: string;
  nameFr: string;
  roleAr: string;
  roleFr: string;
  syntaxLatex: string;
  exampleLatex: string;
  sqlHint: string;
}

export const USER_FEATURED_RA_LATEX = String.raw`\boxed{
\pi_{NomF}
\left(
\sigma_{
(VilleU='Londres'\lor VilleU='Paris')
\land Couleur='Rouge'
}
\left(
(F\bowtie_{F.NF=PUF.NF}PUF)
\bowtie_{PUF.NU=U.NU}U
\bowtie_{PUF.NP=P.NP}P
\right)
\right)
}`;

export const RA_SCHEMA_TABLES: RaTableSchema[] = [
  {
    name: 'F',
    labelAr: 'المورّدون (Fournisseurs)',
    labelFr: 'Fournisseurs',
    columns: [
      { name: 'NF', isKey: true, noteAr: 'رقم المورّد', noteFr: 'N° fournisseur' },
      { name: 'NomF', noteAr: 'اسم المورّد', noteFr: 'Nom' },
      { name: 'Statut', noteAr: 'الحالة', noteFr: 'Statut' },
      { name: 'VilleF', noteAr: 'المدينة', noteFr: 'Ville' },
    ],
  },
  {
    name: 'P',
    labelAr: 'القطع (Produits)',
    labelFr: 'Produits / Pièces',
    columns: [
      { name: 'NP', isKey: true, noteAr: 'رقم القطعة', noteFr: 'N° produit' },
      { name: 'NomP', noteAr: 'اسم القطعة', noteFr: 'Nom' },
      { name: 'Couleur', noteAr: 'اللون', noteFr: 'Couleur' },
      { name: 'Poids', noteAr: 'الوزن', noteFr: 'Poids' },
    ],
  },
  {
    name: 'U',
    labelAr: 'المصانع (Usines)',
    labelFr: 'Usines',
    columns: [
      { name: 'NU', isKey: true, noteAr: 'رقم المصنع', noteFr: 'N° usine' },
      { name: 'NomU', noteAr: 'اسم المصنع', noteFr: 'Nom' },
      { name: 'VilleU', noteAr: 'المدينة', noteFr: 'Ville' },
    ],
  },
  {
    name: 'PUF',
    labelAr: 'جدول الربط والتوريد',
    labelFr: 'Livraisons (jointure)',
    columns: [
      { name: 'NP', isKey: true, isFk: true, noteAr: 'مرجع P', noteFr: 'FK -> P' },
      { name: 'NU', isKey: true, isFk: true, noteAr: 'مرجع U', noteFr: 'FK -> U' },
      { name: 'NF', isKey: true, isFk: true, noteAr: 'مرجع F', noteFr: 'FK -> F' },
      { name: 'Quantité', noteAr: 'الكمية', noteFr: 'Quantité' },
    ],
  },
];

export const RA_OPERATORS_GUIDE: RaOperatorInfo[] = [
  {
    symbol: 'π',
    latex: '\\pi',
    nameAr: 'الإسقاط (Projection)',
    nameFr: 'Projection',
    roleAr: 'يختار الأعمدة المطلوبة فقط في النتيجة (مثل SELECT).',
    roleFr: 'Sélectionne uniquement les colonnes voulues (équivalent SELECT).',
    syntaxLatex: '\\pi_{col_1, col_2}(R)',
    exampleLatex: '\\pi_{NomF, VilleF}(F)',
    sqlHint: 'SELECT DISTINCT NomF, VilleF FROM F',
  },
  {
    symbol: 'σ',
    latex: '\\sigma',
    nameAr: 'الاختيار / التصفية (Sélection)',
    nameFr: 'Sélection / Restriction',
    roleAr: 'يصفّي الأسطر حسب شرط معيّن (مثل WHERE).',
    roleFr: 'Filtre les lignes selon une condition (équivalent WHERE).',
    syntaxLatex: '\\sigma_{condition}(R)',
    exampleLatex: "\\sigma_{Couleur='Rouge' \\land Poids>10}(P)",
    sqlHint: "SELECT * FROM P WHERE Couleur = 'Rouge' AND Poids > 10",
  },
  {
    symbol: '⋈',
    latex: '\\bowtie',
    nameAr: 'الربط / الضم (Jointure)',
    nameFr: 'Jointure',
    roleAr: 'يربط جدولين عبر تطابق المفتاح الأجنبي مع المفتاح الأساسي (مثل JOIN ... ON).',
    roleFr: 'Combine deux relations sur une égalité de clés (JOIN ... ON).',
    syntaxLatex: 'R \\bowtie_{R.A = S.A} S',
    exampleLatex: 'F \\bowtie_{F.NF = PUF.NF} PUF',
    sqlHint: 'FROM F JOIN PUF ON F.NF = PUF.NF',
  },
  {
    symbol: '∧ / ∨',
    latex: '\\land \\; / \\; \\lor',
    nameAr: 'الروابط المنطقية (و / أو)',
    nameFr: 'ET / OU logiques',
    roleAr: '∧ تعني AND و∨ تعني OR. ضع الأقواس دائماً حول OR عند دمجها مع AND!',
    roleFr: '∧ = ET (AND), ∨ = OU (OR). Toujours parenthéser le OU avec un ET !',
    syntaxLatex: '(A \\lor B) \\land C',
    exampleLatex: "(VilleU='Londres' \\lor VilleU='Paris') \\land Couleur='Rouge'",
    sqlHint: "WHERE (VilleU='Londres' OR VilleU='Paris') AND Couleur='Rouge'",
  },
  {
    symbol: '∪',
    latex: '\\cup',
    nameAr: 'الاتحاد (Union)',
    nameFr: 'Union',
    roleAr: 'يجمع أسطر علاقتين متوافقتين في الأعمدة دون تكرار.',
    roleFr: 'Réunit les lignes de deux relations de même schéma.',
    syntaxLatex: 'R \\cup S',
    exampleLatex: "\\pi_{NF}(\\sigma_{Couleur='Rouge'}(P\\bowtie PUF)) \\cup \\pi_{NF}(\\sigma_{Couleur='Vert'}(P\\bowtie PUF))",
    sqlHint: 'SELECT ... UNION SELECT ...',
  },
  {
    symbol: '∩',
    latex: '\\cap',
    nameAr: 'التقاطع (Intersection)',
    nameFr: 'Intersection',
    roleAr: 'يعيد الأسطر المشتركة بين العلاقتين فقط.',
    roleFr: 'Retourne les lignes présentes dans les deux relations.',
    syntaxLatex: 'R \\cap S',
    exampleLatex: "\\pi_{NF}(\\sigma_{NU='U1'}(PUF)) \\cap \\pi_{NF}(\\sigma_{NU='U2'}(PUF))",
    sqlHint: 'SELECT ... INTERSECT SELECT ...',
  },
  {
    symbol: '−',
    latex: '-',
    nameAr: 'الفرق (Différence)',
    nameFr: 'Différence',
    roleAr: 'الأسطر الموجودة في الأولى وغير الموجودة في الثانية.',
    roleFr: 'Lignes présentes dans R mais absentes de S.',
    syntaxLatex: 'R - S',
    exampleLatex: '\\pi_{NF}(F) - \\pi_{NF}(PUF)',
    sqlHint: 'SELECT NF FROM F EXCEPT SELECT NF FROM PUF',
  },
  {
    symbol: '÷',
    latex: '\\div',
    nameAr: 'القسمة (Division)',
    nameFr: 'Division',
    roleAr: 'تُستعمل لأسئلة «كل / جميع» (مثل: المورّدون الذين زوّدوا جميع المصانع).',
    roleFr: 'Pour les requêtes « tous / toutes » (ex : toutes les usines).',
    syntaxLatex: 'R(A, B) \\div S(B)',
    exampleLatex: '\\pi_{NF, NU}(PUF) \\div \\pi_{NU}(U)',
    sqlHint: 'WHERE NOT EXISTS (...)',
  },
  {
    symbol: 'ρ',
    latex: '\\rho',
    nameAr: 'إعادة التسمية (Renommage)',
    nameFr: 'Renommage',
    roleAr: 'يغيّر اسم علاقة أو أعمدة (مفيد عند الربط الذاتي لنفس الجدول).',
    roleFr: 'Renomme une relation ou des attributs (auto-jointure).',
    syntaxLatex: '\\rho_{F_2}(F)',
    exampleLatex: 'F \\bowtie_{F.VilleF = F_2.VilleF \\land F.NF \\neq F_2.NF} \\rho_{F_2}(F)',
    sqlHint: 'FROM F JOIN F AS F2 ON ...',
  },
];

export const RA_WORKED_EXAMPLES: RaWorkedExample[] = [
  {
    id: 'ex-featured-londres-paris-rouge',
    difficulty: 'hard',
    featured: true,
    titleAr: 'المثال الأساسي: أسماء مورّدي القطع الحمراء لمصانع لندن أو باريس',
    titleFr: 'Exemple clé : Fournisseurs livrant un produit rouge à Londres ou Paris',
    questionFr:
      "Donner les noms des fournisseurs qui fournissent au moins un produit de couleur 'Rouge' à une usine située à 'Londres' ou à 'Paris'.",
    questionAr:
      "أعطِ أسماء المورّدين (NomF) الذين يزوّدون قطعة واحدة على الأقل لونها 'Rouge' لمصنع موجود في 'Londres' أو 'Paris'.",
    finalLatex: USER_FEATURED_RA_LATEX,
    sqlEquivalent: `SELECT DISTINCT F.NomF
FROM F
JOIN PUF ON F.NF = PUF.NF
JOIN U   ON PUF.NU = U.NU
JOIN P   ON PUF.NP = P.NP
WHERE (U.VilleU = 'Londres' OR U.VilleU = 'Paris')
  AND P.Couleur = 'Rouge';`,
    steps: [
      {
        phase: 'joins',
        titleAr: 'الخطوة 1: حدّد الجداول واربطها بـ ⋈ (نبدأ من الداخل!)',
        titleFr: 'Étape 1 : Relier les tables nécessaires avec ⋈ (de l’intérieur)',
        explanationAr:
          'نحتاج NomF من جدول F، وVilleU من جدول U، وCouleur من جدول P، وجدول الربط PUF الذي يجمع المفاتيح الثلاثة. نربطها بالتتابع:',
        explanationFr:
          'On a besoin de NomF (F), VilleU (U), Couleur (P) et de la table de liaison PUF. On les relie sur leurs clés :',
        latex: String.raw`(F \bowtie_{F.NF=PUF.NF} PUF) \bowtie_{PUF.NU=U.NU} U \bowtie_{PUF.NP=P.NP} P`,
      },
      {
        phase: 'sigma',
        titleAr: 'الخطوة 2: طبّق شروط التصفية بـ σ (انتبه للأقواس!)',
        titleFr: 'Étape 2 : Ajouter la sélection σ (attention aux parenthèses !)',
        explanationAr:
          "نريد المدينة 'Londres' أو (∨) 'Paris' ومعاً (∧) اللون 'Rouge'. لأن أولوية ∧ أقوى من ∨، نضع قوسين حول شرطي المدينة.",
        explanationFr:
          "La priorité de ∧ étant plus forte que ∨, on met des parenthèses autour de (VilleU='Londres' ∨ VilleU='Paris').",
        latex: String.raw`\sigma_{(VilleU='Londres'\lor VilleU='Paris')\land Couleur='Rouge'}\left((F\bowtie_{F.NF=PUF.NF}PUF)\bowtie_{PUF.NU=U.NU}U\bowtie_{PUF.NP=P.NP}P\right)`,
      },
      {
        phase: 'pi',
        titleAr: 'الخطوة 3: اختر العمود المطلوب في الخارج بـ π',
        titleFr: 'Étape 3 : Envelopper avec la projection π à l’extérieur',
        explanationAr:
          'السؤال يطلب أسماء المورّدين فقط (NomF)، لذا نحيط كل العبارة السابقة بالإسقاط π_{NomF}(...) ونضعها في إطار.',
        explanationFr:
          'On demande uniquement le nom des fournisseurs (NomF), on termine donc par la projection π_{NomF}(...).',
        latex: USER_FEATURED_RA_LATEX,
      },
    ],
  },
  {
    id: 'ex-simple-projection',
    difficulty: 'easy',
    titleAr: 'مثال سهل: قطع حمراء بوزن أكبر من 12',
    titleFr: 'Simple : Produits rouges de poids > 12',
    questionFr: "Donner le numéro et le nom des produits de couleur 'Rouge' et de poids supérieur à 12.",
    questionAr: "أعطِ رقم واسم القطع (NP, NomP) التي لونها 'Rouge' ووزنها أكبر من 12.",
    finalLatex: String.raw`\boxed{\pi_{NP,NomP}\left(\sigma_{Couleur='Rouge'\land Poids>12}(P)\right)}`,
    sqlEquivalent: `SELECT DISTINCT NP, NomP
FROM P
WHERE Couleur = 'Rouge' AND Poids > 12;`,
    steps: [
      {
        phase: 'joins',
        titleAr: 'الخطوة 1: جدول واحد يكفي',
        titleFr: 'Étape 1 : Une seule table suffit',
        explanationAr: 'كل الأعمدة (NP, NomP, Couleur, Poids) موجودة داخل الجدول P، فلا نحتاج أي ربط ⋈.',
        explanationFr: 'Toutes les colonnes sont dans P : aucune jointure ⋈ n’est nécessaire.',
        latex: 'P',
      },
      {
        phase: 'sigma',
        titleAr: 'الخطوة 2: صفِّ الأسطر بـ σ',
        titleFr: 'Étape 2 : Filtrer avec σ',
        explanationAr: 'نربط الشرطين برابط و (∧).',
        explanationFr: 'On combine les deux conditions avec ∧ (ET).',
        latex: String.raw`\sigma_{Couleur='Rouge'\land Poids>12}(P)`,
      },
      {
        phase: 'pi',
        titleAr: 'الخطوة 3: أظهر الأعمدة بـ π',
        titleFr: 'Étape 3 : Projeter avec π',
        explanationAr: 'نضع الأعمدة المطلوبة NP, NomP داخل π.',
        explanationFr: 'On garde uniquement NP et NomP avec π.',
        latex: String.raw`\boxed{\pi_{NP,NomP}\left(\sigma_{Couleur='Rouge'\land Poids>12}(P)\right)}`,
      },
    ],
  },
  {
    id: 'ex-difference-unsupplied',
    difficulty: 'medium',
    titleAr: 'مثال بالفرق (−): المورّدون الذين لم يزوّدوا أي قطعة',
    titleFr: 'Différence (−) : Fournisseurs sans aucune livraison',
    questionFr: "Donner les numéros des fournisseurs qui n'ont effectué aucune livraison.",
    questionAr: 'أعطِ أرقام المورّدين (NF) الذين لا يظهرون في جدول التوريد PUF.',
    finalLatex: String.raw`\boxed{\pi_{NF}(F) - \pi_{NF}(PUF)}`,
    sqlEquivalent: `SELECT NF FROM F
EXCEPT
SELECT NF FROM PUF;`,
    steps: [
      {
        phase: 'joins',
        titleAr: 'الخطوة 1: المجموعة الكاملة',
        titleFr: 'Étape 1 : Ensemble de tous les fournisseurs',
        explanationAr: 'نستخرج جميع أرقام المورّدين من جدول F.',
        explanationFr: 'On récupère tous les NF présents dans F.',
        latex: String.raw`\pi_{NF}(F)`,
      },
      {
        phase: 'sigma',
        titleAr: 'الخطوة 2: المجموعة التي نطرحها',
        titleFr: 'Étape 2 : Fournisseurs ayant livré',
        explanationAr: 'نستخرج أرقام المورّدين الذين قاموا بتوريد واحد على الأقل من PUF.',
        explanationFr: 'On récupère les NF qui apparaissent dans PUF.',
        latex: String.raw`\pi_{NF}(PUF)`,
      },
      {
        phase: 'extra',
        titleAr: 'الخطوة 3: الطرح بالفرق (−)',
        titleFr: 'Étape 3 : Appliquer la différence (−)',
        explanationAr: 'لأن المجموعتين لهما نفس العمود NF، نطرح الثانية من الأولى.',
        explanationFr: 'Les deux relations ont le même attribut NF : on applique R − S.',
        latex: String.raw`\boxed{\pi_{NF}(F) - \pi_{NF}(PUF)}`,
      },
    ],
  },
  {
    id: 'ex-division-all-usines',
    difficulty: 'hard',
    titleAr: 'مثال بالقسمة (÷): المورّدون الذين زوّدوا جميع المصانع',
    titleFr: 'Division (÷) : Fournisseurs livrant toutes les usines',
    questionFr: 'Donner les numéros des fournisseurs qui livrent à toutes les usines.',
    questionAr: 'أعطِ أرقام المورّدين (NF) الذين يزوّدون جميع المصانع الموجودة في جدول U.',
    finalLatex: String.raw`\boxed{\pi_{NF,NU}(PUF) \div \pi_{NU}(U)}`,
    sqlEquivalent: `SELECT F.NF FROM F
WHERE NOT EXISTS (
  SELECT U.NU FROM U
  WHERE NOT EXISTS (
    SELECT 1 FROM PUF
    WHERE PUF.NF = F.NF AND PUF.NU = U.NU
  )
);`,
    steps: [
      {
        phase: 'joins',
        titleAr: 'الخطوة 1: كوّن أزواج (المورّد، المصنع)',
        titleFr: 'Étape 1 : Construire les couples (NF, NU)',
        explanationAr: 'عند وجود كلمة «جميع / كل (toutes)»، فكّر فوراً في القسمة ÷.',
        explanationFr: 'Le mot « toutes » est le signal classique de la division ÷.',
        latex: String.raw`\pi_{NF,NU}(PUF)`,
      },
      {
        phase: 'extra',
        titleAr: 'الخطوة 2: استخرج المقسوم عليه (جميع المصانع)',
        titleFr: 'Étape 2 : Ensemble cible (toutes les usines)',
        explanationAr: 'نحتاج قائمة كل أرقام المصانع NU من الجدول U.',
        explanationFr: 'On récupère tous les NU de la table U.',
        latex: String.raw`\pi_{NU}(U)`,
      },
      {
        phase: 'pi',
        titleAr: 'الخطوة 3: اقسم الأزواج على المصانع',
        titleFr: 'Étape 3 : Effectuer la division',
        explanationAr: 'القسمة تحذف عمود NU وتبقي فقط قيم NF المرتبطة بكل مصنع.',
        explanationFr: 'La division élimine NU et garde les NF liés à toutes les usines.',
        latex: String.raw`\boxed{\pi_{NF,NU}(PUF) \div \pi_{NU}(U)}`,
      },
    ],
  },
];

export const RA_PRACTICE_EXERCISES: RaPracticeExercise[] = [
  {
    id: 'prac-1-paris-nomu',
    difficulty: 'easy',
    titleAr: 'تمرين 1: أسماء المصانع الموجودة في باريس',
    titleFr: 'Exercice 1 : Usines situées à Paris',
    promptFr: "Donner le nom des usines (NomU) situées dans la ville 'Paris'.",
    promptAr: "اكتب عبارة الجبر العلائقي لإظهار أسماء المصانع (NomU) الموجودة في مدينة 'Paris'.",
    hintAr: 'ابدأ من الجدول U، ثم ضع σ للشرط، ثم π للعمود NomU في الخارج.',
    hintFr: "Partez de U, filtrez avec σ_{VilleU='Paris'}, puis projetez avec π_{NomU}.",
    starterExpression: "π_{NomU}(σ_{...}(U))",
    acceptedAnswers: [
      "π_{NomU}(σ_{VilleU='Paris'}(U))",
      "\\pi_{NomU}(\\sigma_{VilleU='Paris'}(U))",
    ],
    solutionLatex: String.raw`\boxed{\pi_{NomU}\left(\sigma_{VilleU='Paris'}(U)\right)}`,
    sqlEquivalent: "SELECT DISTINCT NomU FROM U WHERE VilleU = 'Paris';",
    steps: [
      {
        phase: 'joins',
        titleAr: 'الجدول المطلوب',
        titleFr: 'Table requise',
        explanationAr: 'كل المعلومات موجودة في الجدول U.',
        explanationFr: 'Tout est dans la table U.',
        latex: 'U',
      },
      {
        phase: 'sigma',
        titleAr: 'الشرط',
        titleFr: 'Condition',
        explanationAr: "نصفّي المدينة لتكون 'Paris'.",
        explanationFr: "On filtre VilleU = 'Paris'.",
        latex: String.raw`\sigma_{VilleU='Paris'}(U)`,
      },
      {
        phase: 'pi',
        titleAr: 'الإسقاط',
        titleFr: 'Projection',
        explanationAr: 'نحتفظ باسم المصنع NomU فقط.',
        explanationFr: 'On garde NomU.',
        latex: String.raw`\boxed{\pi_{NomU}\left(\sigma_{VilleU='Paris'}(U)\right)}`,
      },
    ],
  },
  {
    id: 'prac-2-fournisseurs-bleu',
    difficulty: 'medium',
    titleAr: 'تمرين 2: أسماء المورّدين الذين يزوّدون قطعة زرقاء',
    titleFr: "Exercice 2 : Fournisseurs d'un produit Bleu",
    promptFr: "Donner les noms des fournisseurs (NomF) qui fournissent au moins un produit de couleur 'Bleu'.",
    promptAr: "اكتب عبارة الجبر العلائقي لإيجاد أسماء المورّدين (NomF) الذين زوّدوا قطعة لونها 'Bleu'.",
    hintAr: 'اربط F مع PUF على NF، ثم مع P على NP، ثم صفِّ Couleur=\'Bleu\'، ثم أسقط NomF.',
    hintFr: "Joignez F ⋈ PUF ⋈ P, filtrez Couleur='Bleu', puis projetez NomF.",
    starterExpression: "(F ⋈_{F.NF=PUF.NF} PUF) ⋈_{PUF.NP=P.NP} P",
    acceptedAnswers: [
      "π_{NomF}(σ_{Couleur='Bleu'}((F ⋈_{F.NF=PUF.NF} PUF) ⋈_{PUF.NP=P.NP} P))",
      "π_{NomF}(σ_{Couleur='Bleu'}(F ⋈_{F.NF=PUF.NF} PUF ⋈_{PUF.NP=P.NP} P))",
      "π_{NomF}(σ_{Couleur='Bleu'}(F ⋈_{F.NF=PUF.NF} (PUF ⋈_{PUF.NP=P.NP} P)))",
    ],
    solutionLatex: String.raw`\boxed{\pi_{NomF}\left(\sigma_{Couleur='Bleu'}\left((F\bowtie_{F.NF=PUF.NF}PUF)\bowtie_{PUF.NP=P.NP}P\right)\right)}`,
    sqlEquivalent: `SELECT DISTINCT F.NomF
FROM F JOIN PUF ON F.NF = PUF.NF
JOIN P ON PUF.NP = P.NP
WHERE P.Couleur = 'Bleu';`,
    steps: [
      {
        phase: 'joins',
        titleAr: 'الربط',
        titleFr: 'Jointures',
        explanationAr: 'نحتاج F و PUF و P.',
        explanationFr: 'On relie F, PUF et P.',
        latex: String.raw`(F\bowtie_{F.NF=PUF.NF}PUF)\bowtie_{PUF.NP=P.NP}P`,
      },
      {
        phase: 'sigma',
        titleAr: 'الاختيار',
        titleFr: 'Sélection',
        explanationAr: "نضيف شرط Couleur='Bleu'.",
        explanationFr: "Condition Couleur='Bleu'.",
        latex: String.raw`\sigma_{Couleur='Bleu'}\left((F\bowtie_{F.NF=PUF.NF}PUF)\bowtie_{PUF.NP=P.NP}P\right)`,
      },
      {
        phase: 'pi',
        titleAr: 'الإسقاط',
        titleFr: 'Projection',
        explanationAr: 'نختار NomF فقط في الخارج.',
        explanationFr: 'On projette sur NomF.',
        latex: String.raw`\boxed{\pi_{NomF}\left(\sigma_{Couleur='Bleu'}\left((F\bowtie_{F.NF=PUF.NF}PUF)\bowtie_{PUF.NP=P.NP}P\right)\right)}`,
      },
    ],
  },
  {
    id: 'prac-3-londres-paris-rouge',
    difficulty: 'hard',
    titleAr: 'تمرين 3 (نموذجك): مورّدو القطع الحمراء للندن أو باريس',
    titleFr: "Exercice 3 (modèle clé) : Produit Rouge à Londres ou Paris",
    promptFr:
      "Donner les noms des fournisseurs (NomF) livrant un produit de couleur 'Rouge' à une usine de 'Londres' ou 'Paris'.",
    promptAr:
      "طبّق نفس النمط الذي طلبته: أوجد أسماء المورّدين (NomF) الذين زوّدوا قطعة حمراء ('Rouge') لمصنع في 'Londres' أو 'Paris'.",
    hintAr:
      "تذكّر الأقواس حول (VilleU='Londres' ∨ VilleU='Paris') قبل ∧ Couleur='Rouge'، واربط الجداول الأربعة F و PUF و U و P.",
    hintFr:
      "N'oubliez pas les parenthèses autour de (VilleU='Londres' ∨ VilleU='Paris') avec ∧ Couleur='Rouge'.",
    acceptedAnswers: [
      "π_{NomF}(σ_{(VilleU='Londres'∨VilleU='Paris')∧Couleur='Rouge'}((F⋈_{F.NF=PUF.NF}PUF)⋈_{PUF.NU=U.NU}U⋈_{PUF.NP=P.NP}P))",
      "π_{NomF}(σ_{(VilleU='Londres'∨VilleU='Paris')∧Couleur='Rouge'}(F⋈_{F.NF=PUF.NF}PUF⋈_{PUF.NU=U.NU}U⋈_{PUF.NP=P.NP}P))",
      "π_{NomF}(σ_{Couleur='Rouge'∧(VilleU='Londres'∨VilleU='Paris')}((F⋈_{F.NF=PUF.NF}PUF)⋈_{PUF.NU=U.NU}U⋈_{PUF.NP=P.NP}P))",
      "π_{NomF}(σ_{(VilleU='Paris'∨VilleU='Londres')∧Couleur='Rouge'}((F⋈_{F.NF=PUF.NF}PUF)⋈_{PUF.NU=U.NU}U⋈_{PUF.NP=P.NP}P))",
    ],
    solutionLatex: USER_FEATURED_RA_LATEX,
    sqlEquivalent: `SELECT DISTINCT F.NomF
FROM F
JOIN PUF ON F.NF = PUF.NF
JOIN U ON PUF.NU = U.NU
JOIN P ON PUF.NP = P.NP
WHERE (U.VilleU = 'Londres' OR U.VilleU = 'Paris')
  AND P.Couleur = 'Rouge';`,
    steps: RA_WORKED_EXAMPLES[0].steps,
  },
  {
    id: 'prac-4-difference-produits',
    difficulty: 'medium',
    titleAr: 'تمرين 4: قطع لم يتم توريدها أبداً (−)',
    titleFr: 'Exercice 4 : Produits jamais livrés (−)',
    promptFr: "Donner les numéros des produits (NP) qui ne figurent dans aucune livraison.",
    promptAr: 'استعمل عملية الفرق (−) لإيجاد أرقام القطع (NP) الموجودة في P وغير الموجودة في PUF.',
    hintAr: 'اطرح π_{NP}(PUF) من π_{NP}(P).',
    hintFr: 'Faites la différence entre π_{NP}(P) et π_{NP}(PUF).',
    starterExpression: "π_{NP}(P) - ...",
    acceptedAnswers: [
      "π_{NP}(P) - π_{NP}(PUF)",
      "\\pi_{NP}(P) \\setminus \\pi_{NP}(PUF)",
      "π_{NP}(P) − π_{NP}(PUF)",
    ],
    solutionLatex: String.raw`\boxed{\pi_{NP}(P) - \pi_{NP}(PUF)}`,
    sqlEquivalent: 'SELECT NP FROM P EXCEPT SELECT NP FROM PUF;',
    steps: [
      {
        phase: 'joins',
        titleAr: 'كل القطع',
        titleFr: 'Tous les produits',
        explanationAr: 'استخرج أرقام كل القطع من P.',
        explanationFr: 'On extrait tous les NP de P.',
        latex: String.raw`\pi_{NP}(P)`,
      },
      {
        phase: 'extra',
        titleAr: 'طرح القطع المورّدة',
        titleFr: 'Retirer ceux livrés',
        explanationAr: 'نطرح أرقام القطع الموجودة في جدول PUF.',
        explanationFr: 'On retranche les NP présents dans PUF.',
        latex: String.raw`\boxed{\pi_{NP}(P) - \pi_{NP}(PUF)}`,
      },
    ],
  },
  {
    id: 'prac-5-division-tous-produits',
    difficulty: 'hard',
    titleAr: 'تمرين 5: المصانع التي استلمت جميع القطع (÷)',
    titleFr: 'Exercice 5 : Usines recevant tous les produits (÷)',
    promptFr: 'Donner les numéros des usines (NU) qui ont reçu tous les produits.',
    promptAr: 'استعمل عملية القسمة (÷) لإيجاد أرقام المصانع (NU) التي استلمت كل القطع الموجودة في P.',
    hintAr: 'اقسم أزواج π_{NU,NP}(PUF) على π_{NP}(P).',
    hintFr: 'Divisez π_{NU,NP}(PUF) par π_{NP}(P).',
    acceptedAnswers: [
      "π_{NU,NP}(PUF) ÷ π_{NP}(P)",
      "\\pi_{NU,NP}(PUF) \\div \\pi_{NP}(P)",
    ],
    solutionLatex: String.raw`\boxed{\pi_{NU,NP}(PUF) \div \pi_{NP}(P)}`,
    sqlEquivalent: `SELECT U.NU FROM U
WHERE NOT EXISTS (
  SELECT P.NP FROM P
  WHERE NOT EXISTS (
    SELECT 1 FROM PUF WHERE PUF.NU = U.NU AND PUF.NP = P.NP
  )
);`,
    steps: [
      {
        phase: 'joins',
        titleAr: 'الأزواج',
        titleFr: 'Couples (NU, NP)',
        explanationAr: 'نحتفظ بأزواج (المصنع، القطعة) من PUF.',
        explanationFr: 'On prend les couples (NU, NP) depuis PUF.',
        latex: String.raw`\pi_{NU,NP}(PUF)`,
      },
      {
        phase: 'pi',
        titleAr: 'القسمة على جميع القطع',
        titleFr: 'Division par tous les produits',
        explanationAr: 'نقسم على π_{NP}(P) للحصول على NU المرتبط بكل القطع.',
        explanationFr: 'On divise par π_{NP}(P).',
        latex: String.raw`\boxed{\pi_{NU,NP}(PUF) \div \pi_{NP}(P)}`,
      },
    ],
  },
];

export const RA_BUILDER_TOKENS = [
  { label: 'π', insert: 'π_{NomF}(', group: 'op', titleAr: 'إسقاط (Projection)' },
  { label: 'σ', insert: 'σ_{...}(', group: 'op', titleAr: 'اختيار (Sélection)' },
  { label: '⋈', insert: ' ⋈_{F.NF=PUF.NF} ', group: 'op', titleAr: 'ربط (Jointure)' },
  { label: '∨', insert: ' ∨ ', group: 'logic', titleAr: 'أو (OR)' },
  { label: '∧', insert: ' ∧ ', group: 'logic', titleAr: 'و (AND)' },
  { label: '=', insert: '=', group: 'logic', titleAr: 'يساوي' },
  { label: '≠', insert: '≠', group: 'logic', titleAr: 'لا يساوي' },
  { label: '−', insert: ' - ', group: 'set', titleAr: 'فرق (Différence)' },
  { label: '∪', insert: ' ∪ ', group: 'set', titleAr: 'اتحاد (Union)' },
  { label: '∩', insert: ' ∩ ', group: 'set', titleAr: 'تقاطع (Intersection)' },
  { label: '÷', insert: ' ÷ ', group: 'set', titleAr: 'قسمة (Division)' },
  { label: '×', insert: ' × ', group: 'set', titleAr: 'جداء ديكارتي' },
  { label: 'ρ', insert: 'ρ_{F2}(F)', group: 'set', titleAr: 'إعادة تسمية (Renommage)' },
  { label: '(', insert: '(', group: 'paren', titleAr: 'قوس فتح' },
  { label: ')', insert: ')', group: 'paren', titleAr: 'قوس إغلاق' },
];

const RA_KEYWORDS_REGEX =
  /(alg[èe]bre\s+relationnelle|جبر\s*علائق|الجبر\s*العلائق|\\boxed\s*\{|\\pi(?![a-zA-Z])|π|\\sigma(?![a-zA-Z])|σ|\\bowtie|\\lor(?![a-zA-Z])|\\land(?![a-zA-Z])|⋈)/i;

export function isRelationalAlgebraText(text: string): boolean {
  if (!text) return false;
  return RA_KEYWORDS_REGEX.test(text);
}

/**
 * Checks whether a single text string looks like a pure LaTeX / relational algebra formula
 * rather than normal French/Arabic prose.
 */
export function looksLikeFormulaBlock(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/^\\\[[\s\S]*\\\]$/.test(trimmed)) return true;
  if (/^\$\$[\s\S]*\$\$$/.test(trimmed)) return true;
  if (/^\\boxed\s*\{[\s\S]*\}$/.test(trimmed)) return true;
  if (/(?:\\pi|\\sigma|\\bowtie|π_|σ_|⋈_)/.test(trimmed)) return true;
  if (/[πσ⋈∪∩÷]/.test(trimmed) && /[()_]/.test(trimmed)) return true;
  return false;
}

/**
 * Converts friendly student input (Unicode symbols or shortcuts like pi, sigma, join, and, or)
 * into clean KaTeX-ready LaTeX. Optionally wraps with \boxed{...}.
 */
export function normalizeAlgebraToLatex(raw: string, wrapInBox = false): string {
  if (!raw) return '';
  let expr = raw.trim();

  // Strip surrounding display math delimiters if pasted directly
  if (expr.startsWith('\\[') && expr.endsWith('\\]')) {
    expr = expr.slice(2, -2).trim();
  } else if (expr.startsWith('$$') && expr.endsWith('$$')) {
    expr = expr.slice(2, -2).trim();
  }

  const alreadyBoxed = /^\\boxed\s*\{[\s\S]*\}$/.test(expr);
  if (alreadyBoxed && !wrapInBox) {
    return expr;
  }

  // Convert Unicode operators to LaTeX commands
  expr = expr
    .replace(/π/g, '\\pi ')
    .replace(/σ/g, '\\sigma ')
    .replace(/⋈/g, '\\bowtie ')
    .replace(/∨/g, ' \\lor ')
    .replace(/∧/g, ' \\land ')
    .replace(/≠/g, ' \\neq ')
    .replace(/≤/g, ' \\leq ')
    .replace(/≥/g, ' \\geq ')
    .replace(/∪/g, ' \\cup ')
    .replace(/∩/g, ' \\cap ')
    .replace(/÷/g, ' \\div ')
    .replace(/×/g, ' \\times ')
    .replace(/ρ/g, '\\rho ')
    .replace(/−/g, ' - ');

  // Convert simple ASCII word shortcuts (when not already preceded by backslash)
  expr = expr
    .replace(/(?<!\\)\bpi(?=\s*[_({])/gi, '\\pi')
    .replace(/(?<!\\)\bsigma(?=\s*[_({])/gi, '\\sigma')
    .replace(/(?<!\\)\bjoin(?=\s*[_({]|\b)/gi, '\\bowtie')
    .replace(/(?<!\\)\brho(?=\s*[_({])/gi, '\\rho')
    .replace(/(?<!\\)\band\b/gi, '\\land')
    .replace(/(?<!\\)\bor\b/gi, '\\lor')
    .replace(/!=/g, '\\neq')
    .replace(/<=/g, '\\leq')
    .replace(/>=/g, '\\geq');

  // Clean accidental double spaces right after command names before subscript
  expr = expr.replace(/(\\(?:pi|sigma|bowtie|rho))\s+_/g, '$1_');

  // Clean repeated whitespace
  expr = expr.replace(/\s+/g, ' ').trim();

  if (wrapInBox && !alreadyBoxed && expr.length > 0) {
    return `\\boxed{${expr}}`;
  }
  return expr;
}

/**
 * Normalizes a relational algebra expression into a canonical string for forgiving grading:
 * - treats Unicode and LaTeX symbols identically
 * - ignores whitespace, \left, \right, \boxed, quotes style, and case
 */
export function normalizeAlgebraForCompare(raw: string): string {
  if (!raw) return '';
  let s = raw.trim();

  // Strip display delimiters
  s = s.replace(/^\\\[|\\\]$/g, '').replace(/^\$\$|\$\$$/g, '').trim();

  // Strip outer \boxed{...} safely
  const boxedMatch = s.match(/^\\boxed\s*\{([\s\S]*)\}$/);
  if (boxedMatch) {
    s = boxedMatch[1].trim();
  }

  s = s
    .replace(/\\left(?![a-zA-Z])/g, '')
    .replace(/\\right(?![a-zA-Z])/g, '')
    .replace(/\\,/g, '')
    .replace(/\\;/g, '')
    .replace(/\\text\s*\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\s*\{([^}]*)\}/g, '$1')
    .replace(/\\pi(?![a-zA-Z])/g, 'π')
    .replace(/\\sigma(?![a-zA-Z])/g, 'σ')
    .replace(/\\bowtie(?![a-zA-Z])/g, '⋈')
    .replace(/\\lor(?![a-zA-Z])/g, '∨')
    .replace(/\\land(?![a-zA-Z])/g, '∧')
    .replace(/\\neq(?![a-zA-Z])/g, '≠')
    .replace(/\\leq(?![a-zA-Z])/g, '≤')
    .replace(/\\geq(?![a-zA-Z])/g, '≥')
    .replace(/\\cup(?![a-zA-Z])/g, '∪')
    .replace(/\\cap(?![a-zA-Z])/g, '∩')
    .replace(/\\setminus(?![a-zA-Z])/g, '-')
    .replace(/\\div(?![a-zA-Z])/g, '÷')
    .replace(/\\times(?![a-zA-Z])/g, '×')
    .replace(/\\rho(?![a-zA-Z])/g, 'ρ')
    .replace(/−/g, '-')
    .replace(/["'’‘]/g, "'")
    .replace(/!=/g, '≠')
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/(?<![a-zA-Z])pi(?=[_(])/gi, 'π')
    .replace(/(?<![a-zA-Z])sigma(?=[_(])/gi, 'σ')
    .replace(/(?<![a-zA-Z])join(?=[_(\s]|$)/gi, '⋈')
    .replace(/(?<![a-zA-Z])and(?![a-zA-Z])/gi, '∧')
    .replace(/(?<![a-zA-Z])or(?![a-zA-Z])/gi, '∨')
    .replace(/\s+/g, '')
    .toLowerCase();

  return s;
}

export function isAlgebraAnswerCorrect(userInput: string, acceptedAnswers: string[]): boolean {
  const normalizedUser = normalizeAlgebraForCompare(userInput);
  if (!normalizedUser) return false;
  return acceptedAnswers.some((ans) => normalizeAlgebraForCompare(ans) === normalizedUser);
}

/**
 * Strips \boxed{...} wrapper when we want to display an inline or nested sub-expression
 */
export function stripBoxedWrapper(latex: string): string {
  const t = latex.trim();
  const match = t.match(/^\\boxed\s*\{([\s\S]*)\}$/);
  return match ? match[1].trim() : t;
}
