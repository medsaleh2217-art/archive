import type {
  AcademicModule,
  CodeChallenge,
  CohortMaterial,
  FlashcardItem,
  MindMapData,
} from '../types';

export const ACADEMIC_MODULES: AcademicModule[] = [
  // Module : C14L231
  {
    id: 'arch',
    moduleGroup: 'C14L231',
    moduleGroupTitleFr: 'Architecture & Systèmes',
    credits: '3,0',
    code: 'C14L231',
    titleFr: 'Composantes logiques et Architecture des ordinateurs',
    semesterFr: 'Module C14L231 · DA2I',
    programmingLang: 'logic',
    descriptionFr:
      'Algèbre de Boole, portes logiques, circuits combinatoires/séquentiels, architecture de Von Neumann et jeu d’instructions.',
    topicsFr: ['Algèbre de Boole', 'Portes & Bascules', 'UAL & Registres', 'Assembleur'],
  },
  {
    id: 'os',
    moduleGroup: 'C14L231',
    moduleGroupTitleFr: 'Architecture & Systèmes',
    credits: '3,0',
    code: 'C14L231',
    titleFr: "Système d'exploitation",
    semesterFr: 'Module C14L231 · DA2I',
    programmingLang: 'c',
    descriptionFr:
      'Gestion des processus (fork, exec, wait), ordonnancement CPU, synchronisation par sémaphores et pagination mémoire.',
    topicsFr: ['Processus & Threads', 'Ordonnancement', 'Sémaphores', 'Mémoire Virtuelle'],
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
    descriptionFr:
      'Commandes avancées POSIX, pipelines et redirections, droits chmod, scripts Shell Bash et automatisation par Makefile.',
    topicsFr: ['Pipelines & Filtres', 'Permissions Unix', 'Scripts Bash', 'grep / awk / sed'],
  },

  // Module : C14L232
  {
    id: 'java',
    moduleGroup: 'C14L232',
    moduleGroupTitleFr: 'Développement & Programmation',
    credits: '3,0',
    code: 'C14L232',
    titleFr: 'Programmation JavaSE',
    semesterFr: 'Module C14L232 · DA2I',
    programmingLang: 'java',
    descriptionFr:
      'Classes, encapsulation, héritage, polymorphisme, interfaces, collections Java SE et gestion des exceptions.',
    topicsFr: ['Encapsulation', 'Héritage & super', 'ArrayList & HashMap', 'Exceptions'],
  },
  {
    id: 'web',
    moduleGroup: 'C14L232',
    moduleGroupTitleFr: 'Développement & Programmation',
    credits: '3,0',
    code: 'C14L232',
    titleFr: 'Programmation Internet',
    semesterFr: 'Module C14L232 · DA2I',
    programmingLang: 'javascript',
    descriptionFr:
      'HTML5 sémantique, CSS Flexbox/Grid, manipulation sécurisée du DOM, événements et requêtes asynchrones Fetch API.',
    topicsFr: ['HTML5 & CSS Grid', 'DOM & Événements', 'Fetch & Async/Await', 'Sécurité XSS'],
  },
  {
    id: 'python',
    moduleGroup: 'C14L232',
    moduleGroupTitleFr: 'Développement & Programmation',
    credits: '3,0',
    code: 'C14L232',
    titleFr: 'Programmation Python',
    semesterFr: 'Module C14L232 · DA2I',
    programmingLang: 'python',
    descriptionFr:
      'Structures de données Python 3 (listes, dictionnaires), récursivité, recherche dichotomique et traitement de fichiers CSV.',
    topicsFr: ['Listes & Dictionnaires', 'Récursivité', 'Dichotomie', 'Fichiers CSV'],
  },

  // Module : C14L233
  {
    id: 'sql',
    moduleGroup: 'C14L233',
    moduleGroupTitleFr: 'Données & Théorie des Langages',
    credits: '3,0',
    code: 'C14L233',
    titleFr: "Base de données et Systèmes d'information",
    semesterFr: 'Module C14L233 · DA2I',
    programmingLang: 'sql',
    descriptionFr:
      'Modèle Entité-Association (MCD/MLD), formes normales (1FN-3FN) et requêtes SQL avancées avec jointures et agrégats.',
    topicsFr: ['MCD / MLD', 'Normalisation 1FN-3FN', 'LEFT & INNER JOIN', 'GROUP BY & HAVING'],
  },
  {
    id: 'automates',
    moduleGroup: 'C14L233',
    moduleGroupTitleFr: 'Données & Théorie des Langages',
    credits: '3,0',
    code: 'C14L233',
    titleFr: 'Automates et Langages',
    semesterFr: 'Module C14L233 · DA2I',
    programmingLang: 'text',
    descriptionFr:
      'Langages rationnels, expressions régulières, automates finis déterministes (AFD) et non déterministes (AFND), grammaires.',
    topicsFr: ['Expressions Régulières', 'AFD & AFND', 'Déterminisation', 'Grammaires Hors-Contexte'],
  },

  // Module : C14L234
  {
    id: 'anglais',
    moduleGroup: 'C14L234',
    moduleGroupTitleFr: 'Langues & Communication',
    credits: '3,0',
    code: 'C14L234',
    titleFr: 'Anglais III',
    semesterFr: 'Module C14L234 · DA2I',
    programmingLang: 'text',
    descriptionFr:
      'Technical English for Computer Science: API documentation, bug reporting, technical presentations and IT terminology.',
    topicsFr: ['Technical Docs', 'Bug Reports', 'System Architecture', 'Oral Presentation'],
  },
  {
    id: 'francais',
    moduleGroup: 'C14L234',
    moduleGroupTitleFr: 'Langues & Communication',
    credits: '3,0',
    code: 'C14L234',
    titleFr: 'Français I',
    semesterFr: 'Module C14L234 · DA2I',
    programmingLang: 'text',
    descriptionFr:
      'Méthodologie du compte rendu technique, synthèse de documents, connecteurs logiques et rédaction professionnelle.',
    topicsFr: ['Compte Rendu', 'Synthèse', 'Connecteurs Logiques', 'Rédaction Technique'],
  },
];

export const SEED_MATERIALS: CohortMaterial[] = [];

export const SEED_MINDMAPS: Record<string, MindMapData> = {
  arch: {
    moduleId: 'arch',
    rootLabel: 'Architecture des ordinateurs',
    rootNote: 'Logique combinatoire, représentation binaire et unité centrale (C14L231)',
    branches: [
      {
        id: 'arch-b1',
        label: 'Algèbre de Boole',
        note: 'Simplification des expressions logiques et lois de De Morgan.',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 'arch-s1', label: 'De Morgan', note: 'NOT(A AND B) = (NOT A) OR (NOT B)', example: 'NAND = OR des inverses' },
          { id: 'arch-s2', label: 'Karnaugh', note: 'Regrouper par puissances de 2 (1, 2, 4, 8).' },
        ],
      },
      {
        id: 'arch-b2',
        label: 'Codage & Arithmétique',
        note: 'Représentation des entiers signés et circuits additionneurs.',
        sourceRef: 'TD 01',
        subtopics: [
          { id: 'arch-s3', label: 'Complément à 2', note: 'Inverser tous les bits puis ajouter 1.', example: '-18 (8 bits) = 1110 1110' },
          { id: 'arch-s4', label: 'Full Adder', note: 'Somme S = A XOR B XOR Cin.' },
        ],
      },
    ],
  },
  os: {
    moduleId: 'os',
    rootLabel: "Système d'exploitation",
    rootNote: 'Gestion des processus, appels POSIX et ordonnancement CPU (C14L231)',
    branches: [
      {
        id: 'os-b1',
        label: 'Processus POSIX',
        note: 'Duplication via fork() et récupération du statut fils.',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 'os-s1', label: 'Retour de fork()', note: '0 dans le fils, PID du fils dans le père.', example: 'if (fork() == 0) { /* fils */ }' },
          { id: 'os-s2', label: 'wait(NULL)', note: 'Empêche la création de processus zombies.' },
        ],
      },
      {
        id: 'os-b2',
        label: 'Ordonnancement CPU',
        note: 'Partage du temps processeur entre tâches prêtes.',
        sourceRef: 'TD 02',
        subtopics: [
          { id: 'os-s3', label: 'SJF vs FIFO', note: 'SJF minimise le temps d’attente moyen.' },
          { id: 'os-s4', label: 'Round Robin', note: 'Préemption équitable par quantum q.' },
        ],
      },
    ],
  },
  unix: {
    moduleId: 'unix',
    rootLabel: 'Projets Unix',
    rootNote: 'Pipelines, permissions et scripts Shell automatisés (C14L231)',
    branches: [
      {
        id: 'unix-b1',
        label: 'Flux & Pipelines',
        note: 'Chaîner des commandes et rediriger les sorties.',
        sourceRef: 'Devoir 01',
        subtopics: [
          { id: 'unix-s1', label: 'Pipe |', note: 'Connecte stdout d’une commande à stdin de la suivante.', example: 'grep ERROR app.log | wc -l' },
          { id: 'unix-s2', label: 'Redirection 2>&1', note: 'Fusionne stderr et stdout dans un fichier.' },
        ],
      },
      {
        id: 'unix-b2',
        label: 'Droits & Scripts',
        note: 'Sécuriser l’exécution avec chmod et tester les arguments.',
        sourceRef: 'TD 01',
        subtopics: [
          { id: 'unix-s3', label: 'chmod octal', note: '4=r, 2=w, 1=x -> 750 donne rwxr-x---.' },
          { id: 'unix-s4', label: 'Variables $# / $?', note: '$# compte les arguments ; $? donne le code retour.' },
        ],
      },
    ],
  },
  java: {
    moduleId: 'java',
    rootLabel: 'Programmation JavaSE',
    rootNote: 'Encapsulation, héritage et collections Java SE (C14L232)',
    branches: [
      {
        id: 'java-b1',
        label: 'Encapsulation',
        note: 'Protéger les attributs en private et valider les accesseurs.',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 'java-b1-s1', label: 'Attributs private', note: 'Inaccessibles directement hors de la classe.' },
          { id: 'java-b1-s2', label: 'Mot-clé this', note: 'Désigne l’instance courante dans les constructeurs.' },
        ],
      },
      {
        id: 'java-b2',
        label: 'Héritage & equals()',
        note: 'Spécialiser une classe mère et comparer le contenu.',
        sourceRef: 'TD 02',
        subtopics: [
          { id: 'java-b2-s1', label: 'super(...)', note: 'Première ligne obligatoire du constructeur fils.' },
          { id: 'java-b2-s2', label: '.equals() vs ==', note: '.equals() compare le contenu, == compare les adresses.' },
        ],
      },
      {
        id: 'java-b3',
        label: 'Collections & Exceptions',
        note: 'HashMap et validation d’invariants métier.',
        sourceRef: 'Devoir 03',
        subtopics: [
          { id: 'java-b3-s1', label: 'getOrDefault', note: 'Évite NullPointerException lors d’un comptage.' },
          { id: 'java-b3-s2', label: 'throw new Exception', note: 'Signale les arguments invalides dès l’entrée.' },
        ],
      },
    ],
  },
  web: {
    moduleId: 'web',
    rootLabel: 'Programmation Internet',
    rootNote: 'DOM sécurisé, événements et Fetch API asynchrone (C14L232)',
    branches: [
      {
        id: 'web-b1',
        label: 'DOM & Formulaires',
        note: 'Interagir sans rechargement ni faille XSS.',
        sourceRef: 'TD 04',
        subtopics: [
          { id: 'web-b1-s1', label: 'preventDefault()', note: 'Bloque le rechargement sur submit.' },
          { id: 'web-b1-s2', label: 'textContent', note: 'Échappe automatiquement les balises HTML.' },
        ],
      },
      {
        id: 'web-b2',
        label: 'Fetch & Async/Await',
        note: 'Gérer les promesses réseau proprement.',
        sourceRef: 'Cours 02',
        subtopics: [
          { id: 'web-b2-s1', label: 'if (!res.ok)', note: 'Vérifie les codes HTTP 404/500.' },
          { id: 'web-b2-s2', label: 'await res.json()', note: 'Attend la désérialisation JSON.' },
        ],
      },
    ],
  },
  python: {
    moduleId: 'python',
    rootLabel: 'Programmation Python',
    rootNote: 'Synthèse structurée des Cours 01 et TD 03 (C14L232)',
    branches: [
      {
        id: 'py-b1',
        label: 'Structures & E/S',
        note: 'Entrées clavier, listes et dictionnaires en O(1).',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 'py-b1-s1', label: 'input() & print()', note: 'Lecture utilisateur et affichage console.', example: 'maison = input("Maison ? ")' },
          { id: 'py-b1-s2', label: 'dict.get(k, 0)', note: 'Évite KeyError lors du comptage.', example: 'compte[n] = compte.get(n, 0) + 1' },
        ],
      },
      {
        id: 'py-b2',
        label: 'Récursivité',
        note: 'Toujours tester le cas de base en premier.',
        sourceRef: 'TD 03',
        subtopics: [
          { id: 'py-b2-s1', label: 'Cas de base', note: 'Sans condition d’arrêt, Python lève RecursionError.' },
          { id: 'py-b2-s2', label: 'Convergence', note: 'Réduire la taille de l’entrée à chaque appel.' },
        ],
      },
      {
        id: 'py-b3',
        label: 'Recherche Dichotomique',
        note: 'Complexité O(log n) sur tableau trié.',
        sourceRef: 'TD 03',
        subtopics: [
          { id: 'py-b3-s1', label: 'gauche <= droite', note: 'Boucle tant que l’intervalle est valide.' },
          { id: 'py-b3-s2', label: 'milieu ± 1', note: 'Évite la boucle infinie à 2 éléments.' },
        ],
      },
    ],
  },
  sql: {
    moduleId: 'sql',
    rootLabel: 'Bases de Données & SI',
    rootNote: 'Normalisation 1FN-3FN et requêtes SQL d’agrégation (C14L233)',
    branches: [
      {
        id: 'sql-b1',
        label: 'Normalisation',
        note: 'Éliminer les redondances et anomalies.',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 'sql-b1-s1', label: '1FN & 2FN', note: 'Atomicité puis dépendance totale à la clé.' },
          { id: 'sql-b1-s2', label: '3FN', note: 'Zéro dépendance transitive entre non-clés.' },
        ],
      },
      {
        id: 'sql-b2',
        label: 'Jointures & Agrégats',
        note: 'Combiner les tables et filtrer les groupes.',
        sourceRef: 'TD 02',
        subtopics: [
          { id: 'sql-b2-s1', label: 'LEFT JOIN', note: 'Conserve les lignes de gauche sans correspondance.' },
          { id: 'sql-b2-s2', label: 'WHERE vs HAVING', note: 'WHERE avant GROUP BY, HAVING après.' },
        ],
      },
    ],
  },
  automates: {
    moduleId: 'automates',
    rootLabel: 'Automates et Langages',
    rootNote: 'Expressions rationnelles, AFD/AFND et Lemme d’Arden (C14L233)',
    branches: [
      {
        id: 'auto-b1',
        label: 'Expressions Rationnelles',
        note: 'Décrire des langages réguliers par motifs.',
        sourceRef: 'Cours 01',
        subtopics: [
          { id: 'auto-s1', label: 'Étoile a* vs a+', note: 'a* inclut le mot vide ε, a+ exige ≥ 1 symbole.' },
          { id: 'auto-s2', label: 'AFD', note: 'Une seule transition sortante par couple (état, lettre).' },
        ],
      },
      {
        id: 'auto-b2',
        label: 'Lemme d’Arden',
        note: 'Extraire l’expression rationnelle depuis un automate.',
        sourceRef: 'TD 02',
        subtopics: [
          { id: 'auto-s3', label: 'X = A·X + B', note: 'Solution unique X = A*·B si ε ∉ A.' },
        ],
      },
    ],
  },
  anglais: {
    moduleId: 'anglais',
    rootLabel: 'Anglais III',
    rootNote: 'Technical CS vocabulary and documentation precision (C14L234)',
    branches: [
      {
        id: 'en-b1',
        label: 'System Metrics',
        note: 'Describing backend performance accurately.',
        sourceRef: 'TD 01',
        subtopics: [
          { id: 'en-s1', label: 'Latency vs Throughput', note: 'Delay per request vs volume per second.' },
          { id: 'en-s2', label: 'Scalability', note: 'Handling load growth smoothly.' },
        ],
      },
    ],
  },
  francais: {
    moduleId: 'francais',
    rootLabel: 'Français I',
    rootNote: 'Rédaction technique et articulation logique du discours (C14L234)',
    branches: [
      {
        id: 'fr-b1',
        label: 'Connecteurs Logiques',
        note: 'Enchaîner arguments et conclusions avec précision.',
        sourceRef: 'TD 01',
        subtopics: [
          { id: 'fr-s1', label: 'Opposition', note: 'Cependant, toutefois, néanmoins.' },
          { id: 'fr-s2', label: 'Conséquence', note: 'Par conséquent, ainsi, dès lors.' },
        ],
      },
    ],
  },
};

export const SEED_FLASHCARDS: Record<string, FlashcardItem[]> = {
  arch: [
    {
      id: 'arch-fc-1',
      frontFr: 'Quelle est la règle des théorèmes de De Morgan pour NOT (A AND B) ?',
      backAr: 'نفي الضرب المنطقي يتحول إلى جمع منفي: NOT(A AND B) = (NOT A) OR (NOT B).',
      backFr: 'Le complément d’un produit logique est la somme des compléments : (NOT A) OR (NOT B).',
      codeSnippet: '!(A && B) === (!A || !B)',
      sourceRef: 'Cours 01 · Algèbre de Boole',
    },
    {
      id: 'arch-fc-2',
      frontFr: 'Comment coder un entier négatif en complément à 2 sur 8 bits ?',
      backAr: 'نكتب القيمة الموجبة بالثنائي، نعكس جميع البتات (0↔1)، ثم نضيف 1.',
      backFr: 'Écrire la valeur absolue en binaire, inverser tous les bits puis ajouter 1.',
      codeSnippet: '-18 => ~00010010 + 1 = 11101110',
      sourceRef: 'TD 01 · Exercice 1',
    },
  ],
  os: [
    {
      id: 'os-fc-1',
      frontFr: 'Que retourne l’appel système fork() dans le processus fils vs dans le père ?',
      backAr: 'يعيد 0 داخل العملية الابن، ويعيد معرّف الابن (PID > 0) داخل العملية الأب.',
      backFr: '0 dans le processus fils, et le PID du fils (> 0) dans le processus père.',
      codeSnippet: 'pid_t pid = fork(); // 0 = fils',
      sourceRef: 'Cours 01 · Processus',
    },
    {
      id: 'os-fc-2',
      frontFr: 'Comment éviter l’apparition d’un processus zombie après fork() ?',
      backAr: 'يجب أن تستدعي العملية الأب الدالة wait(NULL) أو waitpid() لجمع حالة انتهاء الابن.',
      backFr: 'Le père doit appeler wait(NULL) ou waitpid() pour récupérer le code de fin du fils.',
      sourceRef: 'TD 02 · Synchronisation',
    },
  ],
  unix: [
    {
      id: 'unix-fc-1',
      frontFr: 'Que signifient les permissions octales chmod 750 ?',
      backAr: 'المالك يملك كل الصلاحيات (rwx=7)، المجموعة تقرأ وتنفذ (r-x=5)، والبقية بدون صلاحيات (0).',
      backFr: 'Propriétaire rwx (7), groupe r-x (5), autres --- (0).',
      codeSnippet: 'chmod 750 script.sh',
      sourceRef: 'Devoir 01 · Droits Unix',
    },
    {
      id: 'unix-fc-2',
      frontFr: 'Quelle est la différence entre $# et $? dans un script Bash ?',
      backAr: '$# يعطي عدد المعاملات الممررة للسكربت، بينما $? يعيد رمز الخروج لآخر أمر نُفّذ.',
      backFr: '$# donne le nombre d’arguments, $? donne le code de retour de la dernière commande.',
      sourceRef: 'TD 01 · Bash',
    },
  ],
  java: [
    {
      id: 'java-fc-1',
      frontFr: 'Quelle est la différence entre == et .equals() pour deux objets String ?',
      backAr: 'المعامل == يقارن عناوين الذاكرة، أما .equals() فتقارن المحتوى النصي الفعلي.',
      backFr: '== compare les références mémoire ; .equals() compare le contenu logique.',
      codeSnippet: 'num1.equals(num2)',
      sourceRef: 'TD 02 · Exercice 2',
    },
    {
      id: 'java-fc-2',
      frontFr: 'Où doit se placer super(...) dans le constructeur d’une sous-classe Java ?',
      backAr: 'في السطر الأول تماماً داخل مُنشئ الصنف الابن، وإلا يفشل التصريف.',
      backFr: 'En toute première instruction du constructeur de la classe fille.',
      sourceRef: 'TD 02 · Exercice 1',
    },
  ],
  web: [
    {
      id: 'web-fc-1',
      frontFr: 'Pourquoi préférer element.textContent à innerHTML pour du texte saisi ?',
      backAr: 'لأن textContent يعرض النص خاماً دون تنفيذ وسوم HTML أو سكريبتات XSS.',
      backFr: 'textContent échappe automatiquement les balises et bloque les injections XSS.',
      codeSnippet: 'badge.textContent = userInput;',
      sourceRef: 'TD 04 · Sécurité DOM',
    },
    {
      id: 'web-fc-2',
      frontFr: 'Que vérifier après await fetch(url) avant response.json() ?',
      backAr: 'التحقق من response.ok لأن fetch لا يطلق خطأ تلقائياً عند رمز 404 أو 500.',
      backFr: 'Tester if (!response.ok) car fetch() ne rejette pas sur HTTP 404/500.',
      sourceRef: 'Cours 02 · Fetch API',
    },
  ],
  python: [
    {
      id: 'py-fc-1',
      frontFr: 'Pourquoi utiliser dict.get(cle, 0) au lieu de dict[cle] dans un compteur ?',
      backAr: 'لتجنب خطأ KeyError عند غياب المفتاح، حيث تعيد القيمة الافتراضية 0.',
      backFr: 'Pour éviter KeyError si la clé est absente ; get() renvoie la valeur par défaut 0.',
      codeSnippet: 'compte[n] = compte.get(n, 0) + 1',
      sourceRef: 'TD 03 · Exercice 2',
    },
    {
      id: 'py-fc-2',
      frontFr: 'Quelle est la complexité moyenne de (x in structure) pour list vs dict ?',
      backAr: 'في list التعقيد O(n) بحث تسلسلي، وفي dict التعقيد O(1) بفضل التجزئة.',
      backFr: 'O(n) sur une liste, contre O(1) en moyenne sur un dictionnaire.',
      sourceRef: 'Examen Janvier 2025',
    },
    {
      id: 'py-fc-3',
      frontFr: 'Dans la recherche dichotomique, pourquoi écrire gauche = milieu + 1 ?',
      backAr: 'لأن milieu فُحص بالفعل وعدم تجاوزه يسبب حلقة لا نهائية.',
      backFr: 'Parce que milieu a déjà été testé ; sans ±1 la boucle peut ne jamais terminer.',
      sourceRef: 'TD 03 · Exercice 3',
    },
  ],
  sql: [
    {
      id: 'sql-fc-1',
      frontFr: 'Quelle différence entre WHERE et HAVING en SQL ?',
      backAr: 'WHERE يصفّي الصفوف قبل GROUP BY، بينما HAVING يصفّي المجموعات بعد دوال التجميع.',
      backFr: 'WHERE filtre les lignes avant GROUP BY ; HAVING filtre les groupes après agrégation.',
      codeSnippet: 'GROUP BY module_id HAVING AVG(note) >= 12',
      sourceRef: 'TD 02 · Règle clé',
    },
    {
      id: 'sql-fc-2',
      frontFr: 'Quand choisir LEFT JOIN au lieu de INNER JOIN ?',
      backAr: 'للاحتفاظ بجميع صفوف الجدول الأيسر حتى لو لم يكن لها تطابق في الجدول الأيمن.',
      backFr: 'Pour conserver toutes les lignes de gauche même sans correspondance à droite.',
      sourceRef: 'TD 02 · Jointures',
    },
  ],
  automates: [
    {
      id: 'auto-fc-1',
      frontFr: 'Quelle différence entre a* et a+ dans une expression rationnelle ?',
      backAr: 'النجمة a* تقبل الكلمة الفارغة ε (صفر أو أكثر)، بينما a+ تتطلب حرف a واحد على الأقل.',
      backFr: 'a* accepte le mot vide ε (0 ou plus), tandis que a+ exige au moins un a.',
      codeSnippet: 'a+ = a · a*',
      sourceRef: 'Cours 01 · Rationnels',
    },
    {
      id: 'auto-fc-2',
      frontFr: 'Que dit le Lemme d’Arden pour X = A·X ∪ B (avec ε ∉ A) ?',
      backAr: 'الحل الوحيد للمعادلة هو X = A* · B بشرط ألا تنتمي الكلمة الفارغة إلى A.',
      backFr: 'La solution unique est X = A* · B sous la condition ε ∉ A.',
      sourceRef: 'TD 02 · Lemme d’Arden',
    },
  ],
  anglais: [
    {
      id: 'en-fc-1',
      frontFr: 'What does "deprecated" mean in software API documentation?',
      backAr: 'ميزة ما زالت تعمل مؤقتاً لكن يُنصح بعدم استخدامها لأنها ستُزال في إصدار قادم.',
      backFr: 'Fonctionnalité encore active mais déconseillée car vouée à disparaître.',
      sourceRef: 'TD 01 · Terminology',
    },
  ],
  francais: [
    {
      id: 'fr-fc-1',
      frontFr: 'Quels connecteurs expriment une conséquence logique dans un compte rendu ?',
      backAr: 'الروابط الدالة على النتيجة هي: par conséquent، ainsi، dès lors.',
      backFr: 'Par conséquent, ainsi, dès lors, c’est pourquoi.',
      sourceRef: 'TD 01 · Connecteurs',
    },
  ],
};

export const SEED_CHALLENGES: CodeChallenge[] = [
  // PYTHON (matches Image 2 style!)
  {
    id: 'py-fill-1',
    kind: 'fill_blanks',
    moduleId: 'python',
    sourceTdTitle: 'Cours 01 : Entrées/Sorties Python',
    languageLabel: 'python',
    promptAr: 'اسأل الطالب عن شعبته الجامعية في تخصص DA2I باستعمال الدالة المناسبة:',
    promptFr: 'Demandez à l’étudiant sa spécialité DA2I via l’instruction d’entrée clavier :',
    codeTemplate: `___1___("Votre spécialité DA2I ? ")`,
    correctTokens: ['input'],
    wordBank: ['ask', 'print', 'input'],
    explanationAr: 'في Python نستخدم الدالة input("...") لقراءة ما يكتبه المستخدم من لوحة المفاتيح، بينما print() للطباعة فقط.',
    explanationFr: 'En Python, input("...") lit une saisie clavier utilisateur, alors que print() affiche uniquement.',
  },
  {
    id: 'py-fill-2',
    kind: 'fill_blanks',
    moduleId: 'python',
    sourceTdTitle: 'TD 03 : Recherche dichotomique — Exercice 3',
    languageLabel: 'python',
    promptAr: 'أكمل خوارزمية البحث الثنائي المستنتجة من التمرين 3 في TD 03:',
    promptFr: 'Complétez les emplacements de la recherche dichotomique (TD 03) :',
    codeTemplate: `def recherche_dicho(tab, x):
    gauche, droite = 0, len(tab) - 1
    while gauche ___1___ droite:
        milieu = (gauche + droite) ___2___ 2
        if tab[milieu] == x:
            return milieu
        elif tab[milieu] < x:
            gauche = ___3___
        else:
            droite = milieu - 1
    return -1`,
    correctTokens: ['<=', '//', 'milieu + 1'],
    wordBank: ['<=', '<', '//', '/', 'milieu + 1', 'milieu'],
    explanationAr: 'نستعمل <= لفحص آخر عنصر، والقسمة الصحيحة // للحصول على فهرس صحيح، ثم milieu + 1 لتقليص المجال دون حلقة لا نهائية.',
    explanationFr: '<= teste le cas gauche == droite, // calcule un indice entier, et milieu + 1 exclut l’élément déjà vérifié.',
  },
  {
    id: 'py-fix-1',
    kind: 'bug_fix',
    moduleId: 'python',
    sourceTdTitle: 'TD 03 : Comptage de notes — Exercice 2',
    languageLabel: 'python',
    promptAr: 'الكود الأصلي يرفع KeyError عند أول علامة. استبدل الجزء المعطوب بالقطعة الصحيحة:',
    promptFr: 'Le script lève KeyError à la première note. Remplacez les emplacements pour corriger le bug :',
    buggyCode: `def compter_notes(notes):
    compte = {}
    for n in notes:
        compte[n] = compte[n] + 1
    return compte`,
    codeTemplate: `def compter_notes(notes):
    compte = {}
    for n in notes:
        compte[n] = ___1___(n, ___2___) + 1
    return compte`,
    correctTokens: ['compte.get', '0'],
    wordBank: ['compte.get', 'compte.pop', '0', '1'],
    explanationAr: 'الدالة compte.get(n, 0) ترجع 0 إذا لم يكن المفتاح n موجوداً بعد، مما يمنع استثناء KeyError.',
    explanationFr: 'compte.get(n, 0) renvoie 0 lorsque la clé n est absente, évitant ainsi KeyError.',
  },

  // JAVA SE
  {
    id: 'java-fill-1',
    kind: 'fill_blanks',
    moduleId: 'java',
    sourceTdTitle: 'TD 02 : Héritage — CompteCourant',
    languageLabel: 'java',
    promptAr: 'أكمل مُنشئ الصنف CompteCourant الذي يرث من CompteBancaire (TD 02):',
    promptFr: 'Complétez le constructeur de CompteCourant héritant de CompteBancaire :',
    codeTemplate: `public class CompteCourant ___1___ CompteBancaire {
    private double decouvertMax;

    public CompteCourant(String titulaire, double solde, double decouvertMax) {
        ___2___(titulaire, solde);
        ___3___.decouvertMax = decouvertMax;
    }
}`,
    correctTokens: ['extends', 'super', 'this'],
    wordBank: ['extends', 'implements', 'super', 'this', 'new'],
    explanationAr: 'extends للوراثة، و super(...) لاستدعاء مُنشئ الصنف الأب في السطر الأول، و this للإشارة إلى خاصية الكائن.',
    explanationFr: 'extends déclare l’héritage, super(...) appelle le parent en 1ère ligne, et this désigne l’attribut.',
  },
  {
    id: 'java-fix-1',
    kind: 'bug_fix',
    moduleId: 'java',
    sourceTdTitle: 'TD 02 : Comparaison de String en JavaSE',
    languageLabel: 'java',
    promptAr: 'المقارنة بـ == تفشل مع النصوص في Java! صحّح الشرط باستعمال القطع الصحيحة:',
    promptFr: 'La comparaison == compare les adresses mémoire ! Corrigez la méthode :',
    buggyCode: `public boolean memeNumero(String num1, String num2) {
    return num1 == num2;
}`,
    codeTemplate: `public boolean memeNumero(String num1, String num2) {
    return num1 != ___1___ && num1.___2___(num2);
}`,
    correctTokens: ['null', 'equals'],
    wordBank: ['null', 'void', 'equals', 'compare'],
    explanationAr: 'نتحقق من عدم كون num1 فارغاً (null) ثم نستدعي .equals(num2) لمقارنة محتوى النصين.',
    explanationFr: 'On vérifie num1 != null puis on compare le contenu avec .equals(num2).',
  },

  // WEB (Programmation Internet)
  {
    id: 'web-fill-1',
    kind: 'fill_blanks',
    moduleId: 'web',
    sourceTdTitle: 'TD 04 : Formulaire & Sécurité XSS',
    languageLabel: 'javascript',
    promptAr: 'أكمل معالج الإرسال لمنع إعادة تحميل الصفحة وحماية العنصر من حقن HTML:',
    promptFr: 'Complétez l’écouteur pour bloquer le rechargement et sécuriser l’affichage :',
    codeTemplate: `form.addEventListener('submit', (event) => {
  event.___1___();
  const nom = document.querySelector('#nom').value;
  badge.___2___ = nom;
});`,
    correctTokens: ['preventDefault', 'textContent'],
    wordBank: ['preventDefault', 'stopPropagation', 'textContent', 'innerHTML'],
    explanationAr: 'preventDefault() تمنع إعادة التحميل، و textContent تمنع تنفيذ وسوم HTML الضارة.',
    explanationFr: 'preventDefault() stoppe le rechargement et textContent protège contre XSS.',
  },
  {
    id: 'web-fix-1',
    kind: 'bug_fix',
    moduleId: 'web',
    sourceTdTitle: 'TD 04 : Fetch API Asynchrone',
    languageLabel: 'javascript',
    promptAr: 'الدالة تطبع Promise {<pending>} بدل البيانات! أضف الكلمات الناقصة لإصلاحها:',
    promptFr: 'La fonction affiche Promise {<pending>} ! Corrigez le traitement asynchrone :',
    buggyCode: `async function chargerEtudiants() {
  const res = await fetch('/api/etudiants');
  const data = res.json();
  return data;
}`,
    codeTemplate: `async function chargerEtudiants() {
  const res = await fetch('/api/etudiants');
  if (!res.___1___) throw new Error('HTTP');
  const data = ___2___ res.json();
  return data;
}`,
    correctTokens: ['ok', 'await'],
    wordBank: ['ok', 'status', 'await', 'async'],
    explanationAr: 'يجب فحص res.ok ثم انتظار res.json() باستخدام await للحصول على البيانات.',
    explanationFr: 'Il faut vérifier res.ok puis attendre la résolution de res.json() avec await.',
  },

  // SQL
  {
    id: 'sql-fill-1',
    kind: 'fill_blanks',
    moduleId: 'sql',
    sourceTdTitle: 'TD 02 : Jointures & Agrégats',
    languageLabel: 'sql',
    promptAr: 'أكمل الاستعلام لعرض جميع الطلبة حتى بدون علامات وحساب معدلهم:',
    promptFr: 'Complétez la requête pour inclure tous les étudiants et calculer leur moyenne :',
    codeTemplate: `SELECT e.nom, AVG(n.valeur) AS moyenne
FROM Etudiant e
___1___ JOIN Note n ON e.id = n.etudiant_id
___2___ BY e.id, e.nom;`,
    correctTokens: ['LEFT', 'GROUP'],
    wordBank: ['LEFT', 'INNER', 'GROUP', 'ORDER'],
    explanationAr: 'LEFT JOIN يحافظ على كل الطلبة من الجدول الأيسر، و GROUP BY يجمع العلامات لكل طالب.',
    explanationFr: 'LEFT JOIN conserve chaque étudiant sans note et GROUP BY agrège par étudiant.',
  },
  {
    id: 'sql-fix-1',
    kind: 'bug_fix',
    moduleId: 'sql',
    sourceTdTitle: 'TD 02 : Filtrage des groupes (HAVING)',
    languageLabel: 'sql',
    promptAr: 'وضع AVG(note) داخل WHERE خطأ SQL! أصلح ترتيب جملة التصفية:',
    promptFr: 'AVG(note) est interdit dans WHERE ! Corrigez la clause de filtrage :',
    buggyCode: `SELECT module_id, AVG(note) AS moy
FROM Notes
WHERE AVG(note) >= 12
GROUP BY module_id;`,
    codeTemplate: `SELECT module_id, AVG(note) AS moy
FROM Notes
___1___ BY module_id
___2___ AVG(note) >= 12;`,
    correctTokens: ['GROUP', 'HAVING'],
    wordBank: ['GROUP', 'ORDER', 'HAVING', 'WHERE'],
    explanationAr: 'التصفية على دوال التجميع مثل AVG تتم بعد GROUP BY باستخدام HAVING وليس WHERE.',
    explanationFr: 'On filtre un agrégat (AVG) après GROUP BY grâce à HAVING et non WHERE.',
  },

  // OS (Système d'exploitation)
  {
    id: 'os-fill-1',
    kind: 'fill_blanks',
    moduleId: 'os',
    sourceTdTitle: 'Cours 01 & TD 02 : fork() & wait()',
    languageLabel: 'c',
    promptAr: 'أكمل برنامج C لإنشاء عملية ابن وتجنب تحولها إلى عملية zombie:',
    promptFr: 'Complétez ce programme C pour créer un fils et éviter un processus zombie :',
    codeTemplate: `pid_t pid = ___1___();
if (pid == 0) {
    printf("Processus fils\\n");
} else if (pid > 0) {
    ___2___(NULL);
}`,
    correctTokens: ['fork', 'wait'],
    wordBank: ['fork', 'exec', 'wait', 'sleep'],
    explanationAr: 'fork() ينشئ العملية الابن (ويعيد 0 داخلها)، بينما wait(NULL) ينتظر انتهاءها في الأب.',
    explanationFr: 'fork() crée le processus fils (retourne 0 chez le fils) et wait(NULL) évite l’état zombie.',
  },
  {
    id: 'os-fix-1',
    kind: 'bug_fix',
    moduleId: 'os',
    sourceTdTitle: 'TD 02 : Condition père / fils',
    languageLabel: 'c',
    promptAr: 'المبرمج عكس شرط الأب والابن! صحّح الشرط لكي ينتظر الأب انتهاء الابن:',
    promptFr: 'Le test père/fils est inversé ! Corrigez la condition :',
    buggyCode: `pid_t pid = fork();
if (pid > 0) { printf("Fils"); }`,
    codeTemplate: `pid_t pid = fork();
if (pid ___1___ 0) {
    printf("Fils\\n");
} else {
    ___2___(NULL);
}`,
    correctTokens: ['==', 'wait'],
    wordBank: ['==', '>', 'wait', 'exit'],
    explanationAr: 'داخل العملية الابن تكون قيمة pid مساوية لـ 0 تماماً (pid == 0)، وفي الأب نستدعي wait(NULL).',
    explanationFr: 'Dans le fils, fork() renvoie == 0 ; dans le père, on appelle wait(NULL).',
  },

  // Projets Unix
  {
    id: 'unix-fill-1',
    kind: 'fill_blanks',
    moduleId: 'unix',
    sourceTdTitle: 'Devoir 01 : Pipeline & Comptage de lignes',
    languageLabel: 'bash',
    promptAr: 'أكمل أمر Unix للبحث عن كلمة ERROR وحساب عدد الأسطر المطابقة:',
    promptFr: 'Complétez la commande Unix pour filtrer ERROR et compter les lignes :',
    codeTemplate: `___1___ "ERROR" app.log ___2___ wc -l`,
    correctTokens: ['grep', '|'],
    wordBank: ['grep', 'find', '|', '>'],
    explanationAr: 'grep تبحث عن الكلمة، والأنبوب | يمرر النتيجة إلى wc -l لحساب عدد الأسطر.',
    explanationFr: 'grep filtre les lignes contenant ERROR et le pipe | les transmet à wc -l.',
  },
  {
    id: 'unix-fix-1',
    kind: 'bug_fix',
    moduleId: 'unix',
    sourceTdTitle: 'TD 01 : Redirection stdout + stderr',
    languageLabel: 'bash',
    promptAr: 'نريد إعطاء المالك rwx والمجموعة r-x والبقية بدون صلاحيات. صحّح الأمر:',
    promptFr: 'Corrigez les permissions octales pour rwx (propriétaire), r-x (groupe), --- (autres) :',
    buggyCode: `chmod 777 deploy.sh`,
    codeTemplate: `___1___ ___2___ deploy.sh`,
    correctTokens: ['chmod', '750'],
    wordBank: ['chmod', 'chown', '750', '644'],
    explanationAr: 'الأمر chmod يغير الصلاحيات، والقيمة 750 تعني rwx (7) للمالك و r-x (5) للمجموعة و 0 للبقية.',
    explanationFr: 'chmod modifie les droits ; 750 correspond à rwx (7), r-x (5), --- (0).',
  },

  // Architecture des ordinateurs
  {
    id: 'arch-fill-1',
    kind: 'fill_blanks',
    moduleId: 'arch',
    sourceTdTitle: 'Cours 01 : Additionneur Complet (Full Adder)',
    languageLabel: 'logic',
    promptAr: 'أكمل معادلة الجمع المنطقي للبتات في الدارة الجمعية (Full Adder):',
    promptFr: 'Complétez l’équation booléenne de la somme d’un additionneur complet :',
    codeTemplate: `S = (A ___1___ B) XOR Cin
Cout = (A ___2___ B) OR (Cin AND (A XOR B))`,
    correctTokens: ['XOR', 'AND'],
    wordBank: ['XOR', 'AND', 'OR', 'NAND'],
    explanationAr: 'الجمع الثنائي يستخدم البوابة الحصرية XOR، وتظهر الباقي (Carry) عندما يكون A و B معاً 1 عبر AND.',
    explanationFr: 'La somme utilise XOR et la retenue directe utilise AND entre A et B.',
  },
  {
    id: 'arch-fix-1',
    kind: 'bug_fix',
    moduleId: 'arch',
    sourceTdTitle: 'Cours 01 : Théorème de De Morgan',
    languageLabel: 'logic',
    promptAr: 'قانون دي مورغان لنفي (A AND B) به خطأ في المعامل المنطقي! صحّحه:',
    promptFr: 'La loi de De Morgan ci-dessous est incorrecte ! Corrigez l’opérateur :',
    buggyCode: `NOT(A AND B) = (NOT A) AND (NOT B)`,
    codeTemplate: `NOT(A AND B) = (NOT A) ___1___ (NOT B)`,
    correctTokens: ['OR'],
    wordBank: ['OR', 'AND', 'XOR'],
    explanationAr: 'حسب قانون دي مورغان، نفي الضرب المنطقي AND يتحول إلى جمع منطقي OR بين النفيين.',
    explanationFr: 'D’après De Morgan, la négation d’un AND devient un OR entre les compléments.',
  },

  // Automates et Langages
  {
    id: 'auto-fill-1',
    kind: 'fill_blanks',
    moduleId: 'automates',
    sourceTdTitle: 'TD 02 : Lemme d’Arden',
    languageLabel: 'automates',
    promptAr: 'أكمل حل معادلة اللغات وفق مبرهنة Arden (حيث ε ∉ A):',
    promptFr: 'Complétez la solution de l’équation X = A·X ∪ B par le lemme d’Arden :',
    codeTemplate: `Si ε ∉ A et X = A·X ∪ B :
X = ___1___ · ___2___`,
    correctTokens: ['A*', 'B'],
    wordBank: ['A*', 'A+', 'B', 'ε'],
    explanationAr: 'مبرهنة Arden تنص على أن حل المعادلة X = A·X ∪ B هو A* · B باستخدام نجمة كليني.',
    explanationFr: 'Le lemme d’Arden donne X = A* · B (avec l’étoile de Kleene A*).',
  },
  {
    id: 'auto-fix-1',
    kind: 'bug_fix',
    moduleId: 'automates',
    sourceTdTitle: 'Cours 01 : Expressions rationnelles',
    languageLabel: 'automates',
    promptAr: 'المطلوب كلمات تنتهي بـ b وتبدأ بصفر أو أكثر من a، لكن a+ ترفض الكلمة "b"! صحّحها:',
    promptFr: 'a+ refuse le mot "b" seul ! Remplacez par l’opérateur acceptant 0 ou plusieurs a :',
    buggyCode: `L = a+ · b`,
    codeTemplate: `L = ___1___ · b`,
    correctTokens: ['a*'],
    wordBank: ['a*', 'a+', 'ε'],
    explanationAr: 'المعامل a* يسمح بعدد 0 أو أكثر من a، لذا يقبل الكلمة "b" وحدها إضافة إلى "ab" و"aab".',
    explanationFr: 'a* autorise zéro ou plusieurs a, acceptant ainsi le mot "b" seul.',
  },

  // Anglais III
  {
    id: 'en-fill-1',
    kind: 'fill_blanks',
    moduleId: 'anglais',
    sourceTdTitle: 'TD 01 : Technical Documentation',
    languageLabel: 'english',
    promptAr: 'أكمل الجملة التقنية بالمصطلح الإنجليزي الصحيح لوصف زمن الاستجابة وقابلية التوسع:',
    promptFr: 'Complétez la phrase technique avec les termes anglais appropriés :',
    codeTemplate: `To keep API ___1___ low under heavy traffic, we improved system ___2___.`,
    correctTokens: ['latency', 'scalability'],
    wordBank: ['latency', 'scalability', 'deprecated', 'syntax'],
    explanationAr: 'latency تعني زمن الاستجابة (التأخير)، و scalability تعني قابلية النظام للتوسع مع الضغط.',
    explanationFr: 'latency désigne le délai de réponse et scalability la capacité à monter en charge.',
  },
  {
    id: 'en-fix-1',
    kind: 'bug_fix',
    moduleId: 'anglais',
    sourceTdTitle: 'TD 01 : API Documentation',
    languageLabel: 'english',
    promptAr: 'الجملة تستخدم كلمة خاطئة لوصف دالة قديمة سيُوقف دعمها. استبدلها بالمصطلح الصحيح:',
    promptFr: 'Remplacez le terme impropre par le mot officiel pour une méthode obsolète :',
    buggyCode: `// This endpoint is deleted and will be removed in v3.`,
    codeTemplate: `// This endpoint is ___1___ and will be removed in v3.`,
    correctTokens: ['deprecated'],
    wordBank: ['deprecated', 'scalable', 'compiled'],
    explanationAr: 'في التوثيق البرمجي نستخدم deprecated للإشارة إلى ميزة قديمة ما زالت تعمل مؤقتاً وستُحذف لاحقاً.',
    explanationFr: 'En documentation technique, deprecated indique une API encore présente mais vouée à être supprimée.',
  },

  // Français I
  {
    id: 'fr-fill-1',
    kind: 'fill_blanks',
    moduleId: 'francais',
    sourceTdTitle: 'TD 01 : Connecteurs Logiques',
    languageLabel: 'français',
    promptAr: 'أكمل الجملة التقنية بالرابط المنطقي المناسب للتعارض ثم النتيجة:',
    promptFr: 'Complétez la phrase avec le connecteur d’opposition puis celui de conséquence :',
    codeTemplate: `Le serveur a répondu ; ___1___, les tests ont échoué. ___2___, il faut corriger le script.`,
    correctTokens: ['cependant', 'Par conséquent'],
    wordBank: ['cependant', 'Par conséquent', 'De plus', 'Car'],
    explanationAr: 'cependant تعبر عن الاستدراك/التعارض (لكن)، و Par conséquent تعبر عن النتيجة المنطقية.',
    explanationFr: 'cependant marque l’opposition et Par conséquent introduit la conclusion logique.',
  },
  {
    id: 'fr-fix-1',
    kind: 'bug_fix',
    moduleId: 'francais',
    sourceTdTitle: 'TD 01 : Expression Écrite',
    languageLabel: 'français',
    promptAr: 'الرابط المستعمل يعبر عن السبب بينما الجملة تعبر عن إضافة فكرة. صحّح الرابط:',
    promptFr: 'Corrigez le connecteur pour exprimer l’addition d’un argument supplémentaire :',
    buggyCode: `L'algorithme est rapide ; car, il consomme peu de mémoire.`,
    codeTemplate: `L'algorithme est rapide ; ___1___, il consomme peu de mémoire.`,
    correctTokens: ['en outre'],
    wordBank: ['en outre', 'néanmoins', 'pourtant'],
    explanationAr: 'en outre تعني "علاوة على ذلك" (لإضافة ميزة جديدة)، بينما néanmoins للتعارض.',
    explanationFr: 'en outre ajoute un argument positif supplémentaire, contrairement aux marqueurs d’opposition.',
  },
];
