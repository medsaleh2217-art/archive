import type { PythonLessonRichScript } from './pythonCourseScripts';

export const PYTHON_LESSON_EXTRA_SCRIPTS: Record<string, PythonLessonRichScript> = {
  // ===== 2. STRINGS (8) =====
  'str-upper': {
    introAr:
      'مرحباً بكم في درس النصوص الأول. سنتعلّم الدالة upper التي تحوّل جميع الحروف الإنجليزية الصغيرة داخل النص إلى أحرف كبيرة، مع الحفاظ على النص الأصلي سليماً دون أي تغيير.',
    introFr:
      'Première leçon sur les chaînes : upper() convertit toutes les lettres minuscules en majuscules sans modifier la chaîne d’origine.',
    setupAr:
      'نعرّف النص s بقيمة "da2i". لاحظ أن الأرقام والرموز مثل الرقم 2 تبقى كما هي ولا تتأثر بتحويل حالة الأحرف.',
    setupFr:
      'La chaîne s vaut "da2i" ; le chiffre 2 n’est pas affecté par la conversion.',
    outputAr:
      'يطبع البرنامج "DA2I". تذكّر أن المتغير s ما زال يحمل القيمة القديمة "da2i" لأن النصوص في بايثون غير قابلة للتعديل.',
    outputFr:
      'Le résultat affiché est "DA2I", tandis que s conserve toujours "da2i".',
    examTipAr:
      'قاعدة ذهبية في الامتحان: النصوص (str) في بايثون immutable أي غير قابلة للتعديل المباشر. لذلك يجب دائماً حفظ الناتج في متغير جديد مثل u = s.upper().',
    examTipFr:
      'Les chaînes sont immuables : il faut toujours récupérer le résultat dans une nouvelle variable.',
    checkQuestionAr: 'إذا نفّذنا s.upper() ثم print(s) بدون إسناد، ماذا يُطبع؟',
    checkAnswerAr: 'يُطبع النص الأصلي "da2i" دون أي تغيير.',
    checkQuestionFr: 'Si on exécute s.upper() sans réaffectation, qu’affiche print(s) ?',
    checkAnswerFr: 'La chaîne initiale "da2i" reste affichée.',
  },
  'str-lower': {
    introAr:
      'في هذا الدرس نتعرّف على الدالة lower، وهي عكس upper تماماً. تحوّل جميع الحروف الكبيرة إلى حروف صغيرة، وتُعد أداةً ممتازة لتوحيد مدخلات المستخدمين قبل المقارنة.',
    introFr:
      'lower() est l’inverse d’upper() : idéale pour normaliser des saisies avant une comparaison.',
    setupAr:
      'لدينا النص s بقيمة "PYTHON" مكتوباً بالكامل بأحرف كبيرة.',
    setupFr:
      's contient "PYTHON" entièrement en majuscules.',
    outputAr:
      'يعود الناتج "python" بالكامل بأحرف صغيرة دون التأثير على النص الأصلي المخزن في s.',
    outputFr:
      'La sortie vaut "python" en minuscules.',
    examTipAr:
      'نصيحة عملية للامتحان: عند مقارنة بريد إلكتروني أو اسم طالب أدخله المستخدم، حوّل الطرفين عبر .lower() حتى لا يفشل الشرط بسبب حرف كبير واحد.',
    examTipFr:
      'Utilisez .lower() des deux côtés lors de comparaisons insensibles à la casse.',
    checkQuestionAr: 'هل تساوي "Ali".lower() == "ali"؟',
    checkAnswerAr: 'نعم، النتيجة True لأن كلا الطرفين يصبح "ali".',
    checkQuestionFr: 'Est-ce que "Ali".lower() == "ali" ?',
    checkAnswerFr: 'Oui, l’expression vaut True.',
  },
  'str-strip': {
    introAr:
      'نتعلّم اليوم الدالة strip لتنظيف النصوص. تحذف هذه الدالة المسافات البيضاء والأسطر الجديدة الزائدة من بداية النص ونهايته فقط.',
    introFr:
      'strip() nettoie les espaces et sauts de ligne situés uniquement au début et à la fin d’une chaîne.',
    setupAr:
      'النص s يحتوي على مسافتين في البداية ومسافتين في النهاية حول الكلمة "Ali".',
    setupFr:
      'La chaîne s possède des espaces inutiles avant et après "Ali".',
    outputAr:
      'بعد التنفيذ نحصل على الكلمة النظيفة "Ali" بلا مسافات طرفية.',
    outputFr:
      'Le résultat final est "Ali", propre et sans espaces externes.',
    examTipAr:
      'تنبيه امتحاني: الدالة strip لا تحذف المسافات الموجودة في منتصف النص بين الكلمات! إذا أردت حذف المسافات الداخلية فاستخدم replace(" ", "").',
    examTipFr:
      'strip() ne retire jamais les espaces situés au milieu de la chaîne.',
    checkQuestionAr: 'ماذا تعيد "  a b  ".strip()؟',
    checkAnswerAr: 'تعيد "a b" مع بقاء المسافة الوسطى بين الحرفين.',
    checkQuestionFr: 'Que retourne "  a b  ".strip() ?',
    checkAnswerFr: '"a b" : l’espace central est conservé.',
  },
  'str-split': {
    introAr:
      'الدالة split من أقوى دوال معالجة الملفات النصية وCSV في بايثون. مهمتها تقطيع نص واحد طويل إلى قائمة من العناصر عند كل ظهور للفاصل المحدد.',
    introFr:
      'split() découpe une chaîne selon un séparateur et retourne une liste, très utile pour lire des fichiers CSV.',
    setupAr:
      'لدينا نص واحد هو "Sara,Ali,Omar" تفصل بين أسمائه الفاصلة.',
    setupFr:
      'Nous disposons de la chaîne "Sara,Ali,Omar" séparée par des virgules.',
    outputAr:
      'ينتج عن التقطيع قائمة من ثلاثة عناصر مستقلة: ["Sara", "Ali", "Omar"].',
    outputFr:
      'On obtient une liste de trois éléments : ["Sara", "Ali", "Omar"].',
    examTipAr:
      'تذكّر في الامتحان: إذا استدعيت split() دون تحديد فاصل، فإن بايثون يقطّع النص عند كل مسافة بيضاء ويتجاهل المسافات المتكررة تلقائياً.',
    examTipFr:
      'Sans argument, split() découpe sur les espaces et ignore les espaces multiples.',
    checkQuestionAr: 'ما نوع البيانات الذي تعيده الدالة split دائماً؟',
    checkAnswerAr: 'تعيد دائماً قائمة (list) من النصوص.',
    checkQuestionFr: 'Quel type retourne toujours split() ?',
    checkAnswerFr: 'Toujours une liste (list) de chaînes.',
  },
  'str-join': {
    introAr:
      'نتعلّم اليوم الدالة join، وهي العملية العكسية لـ split تماماً. نستخدمها لدمج جميع عناصر قائمة نصية داخل نص واحد مترابط يفصل بينه رمز نختاره نحن.',
    introFr:
      'join() est l’inverse de split() : elle assemble une liste de chaînes avec un séparateur choisi.',
    setupAr:
      'لدينا قائمة names تحتوي على ثلاثة أسماء منفصلة: Sara وAli وOmar.',
    setupFr:
      'La liste names regroupe trois prénoms distincts.',
    outputAr:
      'النتيجة نص واحد متكامل هو "Sara-Ali-Omar" مفصول بالشرطة.',
    outputFr:
      'Le résultat est la chaîne unique "Sara-Ali-Omar".',
    examTipAr:
      'فخ امتحاني شائع: تُستدعى الدالة join على الفاصل وليس على القائمة! نكتب "-".join(names) وليس names.join("-"). كما يجب أن تكون كل العناصر نصوصاً.',
    examTipFr:
      'Piège classique : on appelle "-".join(names) sur le séparateur, pas sur la liste.',
    checkQuestionAr: 'ماذا يحدث عند تنفيذ "-".join([1, 2, 3])؟',
    checkAnswerAr: 'يحدث خطأ TypeError لأن العناصر أرقام وليست نصوصاً.',
    checkQuestionFr: 'Que provoque "-".join([1, 2, 3]) ?',
    checkAnswerFr: 'Une erreur TypeError car les éléments ne sont pas des chaînes.',
  },
  'str-replace': {
    introAr:
      'في هذا الدرس ندرس الدالة replace. تسمح لنا باستبدال كل ظهور لكلمة أو جزء نصي قديم بجزء نصي جديد، وهي أساسية في تنظيف النصوص وتحويل البيانات.',
    introFr:
      'replace() substitue toutes les occurrences d’un sous-texte par un autre dans une nouvelle chaîne.',
    setupAr:
      'لدينا الجملة "I like Java" ونريد استبدال الكلمة "Java" بالكلمة "Python".',
    setupFr:
      'Nous remplaçons "Java" par "Python" dans "I like Java".',
    outputAr:
      'تُعيد الدالة نصاً جديداً هو "I like Python" مع بقاء النص الأصلي دون تغيير.',
    outputFr:
      'La nouvelle chaîne affichée est "I like Python".',
    examTipAr:
      'معلومة مفيدة للامتحان: يمكنك تمرير عدد ثالث اختياري يحدد أقصى عدد من الاستبدالات، مثل s.replace("a", "o", 1) لاستبدال أول تطابق فقط.',
    examTipFr:
      'Un troisième argument optionnel limite le nombre de remplacements effectués.',
    checkQuestionAr: 'هل تغيّر s.replace() قيمة المتغير s مباشرةً؟',
    checkAnswerAr: 'لا، لأن النصوص غير قابلة للتعديل؛ بل تُعيد نصاً جديداً.',
    checkQuestionFr: 'replace() modifie-t-elle s directement ?',
    checkAnswerFr: 'Non, elle retourne une nouvelle chaîne.',
  },
  'str-find': {
    introAr:
      'تبحث الدالة find عن موقع أو فهرس أول ظهور لنص فرعي داخل نص أطول. ميزتها الكبيرة أنها آمنة تماماً ولا تُوقف البرنامج عند عدم العثور على النتيجة.',
    introFr:
      'find() localise la première occurrence d’une sous-chaîne sans jamais provoquer d’erreur si elle est absente.',
    setupAr:
      'لدينا الكلمة "hello" مرقّمة من الصفر: h=0، e=1، l=2، l=3، o=4. نبحث عن المقطع "ll".',
    setupFr:
      'Dans "hello" (indices 0 à 4), nous recherchons "ll".',
    outputAr:
      'يبدأ المقطع "ll" عند الفهرس 2، ولذلك يطبع البرنامج الرقم 2.',
    outputFr:
      'La sous-chaîne "ll" débute à l’indice 2.',
    examTipAr:
      'قارن بين find وindex في الامتحان: كلاهما يعيد موقع أول تطابق، لكن إذا لم يوجد النص فالدالة find تعيد -1 بينما index تُطلق خطأ ValueError.',
    examTipFr:
      'Différence clé : find() renvoie -1 si absent, index() lève ValueError.',
    checkQuestionAr: 'ماذا تعيد "hello".find("xyz")؟',
    checkAnswerAr: 'تعيد -1 دلالةً على عدم وجود النص الفرعي.',
    checkQuestionFr: 'Que renvoie "hello".find("xyz") ?',
    checkAnswerFr: 'Elle renvoie -1.',
  },
  'str-slice': {
    introAr:
      'التقطيع بالفهارس أو Slicing من أجمل ميزات بايثون. يتيح لك استخراج أي جزء متواصل من نص أو قائمة بكتابة [البداية:النهاية].',
    introFr:
      'Le slicing [début:fin] permet d’extraire facilement une portion d’une chaîne ou d’une liste.',
    setupAr:
      'الكلمة "PYTHON" لها 6 أحرف من الفهرس 0 حتى 5. نريد المقطع s[1:4].',
    setupFr:
      'Dans "PYTHON", nous extrayons s[1:4].',
    outputAr:
      'النتيجة هي "YTH"، أي الحروف عند الفهارس 1 و2 و3 فقط.',
    outputFr:
      'Le résultat est "YTH" (indices 1, 2 et 3).',
    examTipAr:
      'احفظ هذه القاعدة عن ظهر قلب للامتحان: في التقطيع s[start:end] يكون الفهرس start شاملاً دائماً، أما الفهرس end فهو غير شامل أبداً! وطول الناتج يساوي end - start.',
    examTipFr:
      'Règle absolue : start est inclus, end est exclu.',
    checkQuestionAr: 'كم حرفاً ينتج عن التقطيع s[1:4]؟',
    checkAnswerAr: 'ينتج 4 - 1 = 3 أحرف فقط.',
    checkQuestionFr: 'Combien de caractères extrait s[1:4] ?',
    checkAnswerFr: '4 - 1 = 3 caractères.',
  },

  // ===== 3. DICTIONARIES (6) =====
  'dict-keys': {
    introAr:
      'ننتقل الآن إلى القواميس (dict)، وهي بنية بيانات تخزّن المعلومات على شكل أزواج مفتاح وقيمة. الدالة keys تستخرج جميع المفاتيح الموجودة في القاموس فقط.',
    introFr:
      'Les dictionnaires stockent des paires clé : valeur. keys() récupère l’ensemble des clés.',
    setupAr:
      'لدينا قاموس d يمثل طالباً بمفتاحين: "nom" وقيمته "Ali"، و"age" وقيمته 20.',
    setupFr:
      'Le dictionnaire d contient les clés "nom" et "age".',
    outputAr:
      'بعد تحويل النتيجة إلى قائمة، نحصل على ["nom", "age"].',
    outputFr:
      'Convertie en liste, la sortie est ["nom", "age"].',
    examTipAr:
      'معلومة مهمة: مفاتيح القاموس يجب أن تكون فريدة وغير قابلة للتعديل (مثل النصوص والأرقام والـ tuples) ولا يمكن أن تكون قائمة.',
    examTipFr:
      'Les clés d’un dictionnaire doivent être uniques et immuables (jamais une liste).',
    checkQuestionAr: 'هل يمكن تكرار نفس المفتاح مرتين في القاموس؟',
    checkAnswerAr: 'لا، المفتاح الأخير يستبدل القيمة القديمة للمفتاح نفسه.',
    checkQuestionFr: 'Peut-on avoir deux clés identiques dans un dict ?',
    checkAnswerFr: 'Non, la seconde valeur écrase la première.',
  },
  'dict-values': {
    introAr:
      'تستخرج الدالة values جميع القيم المخزنة داخل القاموس دون إظهار أسماء المفاتيح، وتُعد مفيدة جداً عند حساب المجموع أو المعدل لقيم رقمية.',
    introFr:
      'values() retourne toutes les valeurs d’un dictionnaire sans leurs clés.',
    setupAr:
      'القاموس d يحتوي على القيمتين "Ali" و20 مرتبطتين بالمفتاحين nom وage.',
    setupFr:
      'd associe "Ali" et 20 aux clés nom et age.',
    outputAr:
      'تظهر القيم وحدها في القائمة ["Ali", 20].',
    outputFr:
      'Les valeurs extraites sont ["Ali", 20].',
    examTipAr:
      'تذكّر: بينما لا يجوز تكرار المفاتيح داخل القاموس، يمكن للقيم أن تتكرر بحرية تامة وبأي نوع بيانات.',
    examTipFr:
      'Contrairement aux clés, les valeurs peuvent se répéter librement.',
    checkQuestionAr: 'كيف نجمع قيم قاموس يحتوي على علامات طالب؟',
    checkAnswerAr: 'باستخدام sum(notes.values()).',
    checkQuestionFr: 'Comment sommer les valeurs d’un dictionnaire de notes ?',
    checkAnswerFr: 'Avec sum(notes.values()).',
  },
  'dict-items': {
    introAr:
      'دالة الأزواج items في القواميس تُعيد كل مفتاح مع قيمته معاً على شكل زوج مرتّب، وهي الطريقة الأوضح للمرور على القاموس كاملاً داخل حلقة تكرار.',
    introFr:
      'items() fournit chaque paire (clé, valeur) sous forme de tuple pour faciliter les boucles for.',
    setupAr:
      'لدينا في القاموس زوجان هما الاسم مع علي، والعمر مع عشرين.',
    setupFr:
      'Nous partons des deux paires nom/age de d.',
    outputAr:
      'نحصل على قائمة تضم الزوجين المرتّبين: الاسم مع علي، ثم العمر مع عشرين.',
    outputFr:
      'Sortie : [("nom", "Ali"), ("age", 20)].',
    examTipAr:
      'في الامتحان احرص على استخدام حلقة التكرار مع دالة الأزواج للحصول على المفتاح والقيمة معاً في سطر واحد واضح.',
    examTipFr:
      'Privilégiez la syntaxe for k, v in d.items(): pour parcourir tout un dictionnaire.',
    checkQuestionAr: 'ماذا يرجع كل عنصر من دالة الأزواج items؟',
    checkAnswerAr: 'يرجع زوجاً مرتّباً مكوّناً من المفتاح أولاً ثم القيمة.',
    checkQuestionFr: 'Que contient chaque élément de d.items() ?',
    checkAnswerFr: 'Un tuple (clé, valeur).',
  },
  'dict-get': {
    introAr:
      'الدالة get تحمي برنامجك من التوقف المفاجئ! بدلاً من الوصول المباشر عبر d[key] الذي ينهار بخطأ إذا لم يوجد المفتاح، تُعيد لك get قيمةً افتراضيةً آمنة.',
    introFr:
      'get() évite le plantage KeyError en renvoyant une valeur par défaut si la clé est absente.',
    setupAr:
      'القاموس d يحتوي على "nom" فقط ولا يحتوي على المفتاح "ville".',
    setupFr:
      'La clé "ville" n’est pas présente dans d.',
    outputAr:
      'بما أن "ville" غير موجودة، تُعيد الدالة القيمة الافتراضية "NKC" بكل سلاسة.',
    outputFr:
      'La valeur par défaut "NKC" est renvoyée sans erreur.',
    examTipAr:
      'انتبه في الاختبار: الدالة get لا تسبّب خطأ إذا لم يوجد المفتاح، بل تُعيد None عند عدم تمرير قيمة افتراضية.',
    examTipFr:
      'Sans valeur par défaut fournie, get() renvoie simplement None.',
    checkQuestionAr: 'ماذا يحدث إذا حاولنا قراءة مفتاح غير موجود مباشرةً عبر القوسين؟',
    checkAnswerAr: 'يتوقف البرنامج بخطأ عدم وجود المفتاح (KeyError).',
    checkQuestionFr: 'Que se passe-t-il avec d["ville"] si la clé manque ?',
    checkAnswerFr: 'Une erreur KeyError est levée.',
  },
  'dict-update': {
    introAr:
      'دالة التحديث update في القواميس تدمج قاموساً جديداً داخل القاموس الحالي: إذا كان المفتاح موجوداً تحدّث قيمته، وإذا كان جديداً تضيفه مباشرةً.',
    introFr:
      'update() met à jour les clés existantes et insère automatiquement les nouvelles.',
    setupAr:
      'في البداية يحتوي القاموس على الاسم «علي» والعمر 20 فقط، ولا يوجد مفتاح للعلامة.',
    setupFr:
      'Initialement d contient nom et age=20.',
    outputAr:
      'تتغيّر قيمة العمر لتصبح 21، ويُضاف مفتاح العلامة بقيمة 16 داخل نفس القاموس.',
    outputFr:
      'age devient 21 et note=16 est ajouté.',
    examTipAr:
      'انتبه: دالة التحديث update تعدّل القاموس الأصلي في مكانه مباشرةً وتُعيد القيمة الفارغة None.',
    examTipFr:
      'update() modifie le dictionnaire sur place et retourne None.',
    checkQuestionAr: 'هل تبقى قيمة الاسم كما هي بعد تنفيذ التحديث؟',
    checkAnswerAr: 'نعم، لأنها لم تُذكر ضمن المفاتيح المرسَلة للتحديث.',
    checkQuestionFr: 'La clé "nom" reste-t-elle inchangée ?',
    checkAnswerFr: 'Oui, elle n’est pas écrasée.',
  },
  'dict-pop': {
    introAr:
      'في القواميس تقوم دالة الإزالة pop بحذف زوج المفتاح والقيمة معاً، وتُعيد القيمة المحذوفة حتى يمكنك حفظها أو طباعتها.',
    introFr:
      'Sur un dictionnaire, pop(clé) supprime l’entrée et retourne sa valeur.',
    setupAr:
      'نريد إزالة مفتاح العمر من القاموس، مع الاحتفاظ بقيمته البالغة 20 داخل المتغير a.',
    setupFr:
      'Nous retirons la clé "age" pour sauvegarder 20 dans a.',
    outputAr:
      'يحتفظ المتغير a بالقيمة 20، ويبقى داخل القاموس مفتاح الاسم «علي» فقط.',
    outputFr:
      'a vaut 20 et d ne contient plus que {"nom": "Ali"}.',
    examTipAr:
      'يمكنك تمرير قيمة افتراضية كمعامل ثانٍ عند استدعاء دالة pop حتى لا يظهر خطأ عدم وجود المفتاح.',
    examTipFr:
      'Passez une valeur par défaut en second argument pour éviter KeyError.',
    checkQuestionAr: 'ما الذي تفعله دالة pop عند تمرير مفتاح العمر إليها؟',
    checkAnswerAr: 'تحذف المفتاح مع قيمته من القاموس وتُعيد القيمة 20.',
    checkQuestionFr: 'Que supprime d.pop("age") ?',
    checkAnswerFr: 'La paire complète, en retournant la valeur 20.',
  },

  // ===== 4. SETS & TUPLES (5) =====
  'set-add': {
    introAr:
      'المجموعة أو set في بايثون تشبه المجموعات في الرياضيات: لا تقبل تكرار أي عنصر ولا تعتمد على ترتيب ثابت. الدالة add تضيف عنصراً فقط إن لم يكن موجوداً مسبقاً.',
    introFr:
      'Un set modélise un ensemble mathématique sans doublons. add() n’ajoute une valeur que si elle est absente.',
    setupAr:
      'تبدأ المجموعة s بالعنصرين 1 و2.',
    setupFr:
      's contient initialement 1 et 2.',
    outputAr:
      'أُضيف العدد 3 بنجاح، أما محاولة إضافة 2 مرة ثانية فتُتجاهل تلقائياً ليبقى الناتج {1, 2, 3}.',
    outputFr:
      '3 est ajouté mais le doublon 2 est ignoré : {1, 2, 3}.',
    examTipAr:
      'ملاحظة مهمة للامتحان: لإنشاء مجموعة فارغة اكتب set() وليس {}، لأن الأقواس {} الفارغة تنشئ قاموساً فارغاً.',
    examTipFr:
      'Un set vide s’écrit set(), car {} crée un dictionnaire vide.',
    checkQuestionAr: 'هل يمكنك الوصول لعناصر set بالفهرس مثل s[0]؟',
    checkAnswerAr: 'لا، لأن المجموعات غير مرتبة ولا تدعم الفهارس.',
    checkQuestionFr: 'Peut-on écrire s[0] sur un set ?',
    checkAnswerFr: 'Non, un set n’est pas indexable.',
  },
  'set-union': {
    introAr:
      'الدالة union تحسب اتحاد مجموعتين تماماً كما في الرياضيات (A ∪ B)، أي كل العناصر الموجودة في المجموعة الأولى أو الثانية دون أي تكرار.',
    introFr:
      'union() calcule la réunion mathématique de deux ensembles sans doublons.',
    setupAr:
      'لدينا a = {1, 2} و b = {2, 3}، والعدد 2 مشترك بينهما.',
    setupFr:
      'a={1, 2} et b={2, 3} partagent l’élément 2.',
    outputAr:
      'الاتحاد يضم العناصر الفريدة كلها: {1, 2, 3}.',
    outputFr:
      'L’union vaut {1, 2, 3}.',
    examTipAr:
      'يمكن كتابة الاتحاد أيضاً بالرمز المختصر a | b وهو يعطي نفس النتيجة تماماً.',
    examTipFr:
      'L’opérateur | est un raccourci équivalent à union().',
    checkQuestionAr: 'هل تتغير المجموعة a بعد استدعاء a.union(b)؟',
    checkAnswerAr: 'لا، بل تُعاد مجموعة جديدة تحتوي الاتحاد.',
    checkQuestionFr: 'a est-elle modifiée par a.union(b) ?',
    checkAnswerFr: 'Non, une nouvelle collection est retournée.',
  },
  'set-intersection': {
    introAr:
      'الدالة intersection تحسب التقاطع الرياضي (A ∩ B)، أي تُبقي فقط العناصر المشتركة الموجودة في كلتا المجموعتين معاً.',
    introFr:
      'intersection() conserve uniquement les éléments communs aux deux sets.',
    setupAr:
      'المجموعة a هي {1, 2, 3} والمجموعة b هي {2, 3, 4}.',
    setupFr:
      'a={1, 2, 3} et b={2, 3, 4}.',
    outputAr:
      'العنصران المشتركان الوحيدان هما 2 و3، لذا الناتج هو {2, 3}.',
    outputFr:
      'Seuls 2 et 3 sont communs : résultat {2, 3}.',
    examTipAr:
      'يمكنك استخدام العامل & بدلاً من intersection؛ فـ a & b تكتب أسرع وتُستخدم كثيراً في تمارين بايثون.',
    examTipFr:
      'L’opérateur & équivaut à intersection().',
    checkQuestionAr: 'ماذا تعيد intersection إذا لم يوجد أي عنصر مشترك؟',
    checkAnswerAr: 'تعيد مجموعة فارغة set().',
    checkQuestionFr: 'Que renvoie intersection() sans élément commun ?',
    checkAnswerFr: 'L’ensemble vide set().',
  },
  'tuple-unpack': {
    introAr:
      'الـ Tuple يشبه القائمة لكنه ثابت غير قابل للتعديل بعد إنشائه. وتُعد ميزة التفكيك (Unpacking) طريقةً أنيقة لتوزيع قيمه مباشرةً على عدة متغيرات في سطر واحد.',
    introFr:
      'Le dépaquetage affecte les valeurs d’un tuple à plusieurs variables en une seule ligne.',
    setupAr:
      'لدينا نقطة بإحداثيين داخل tuple واحد: point = (18, 12).',
    setupFr:
      'point est le tuple (18, 12).',
    outputAr:
      'يأخذ المتغير x القيمة 18 والمتغير y القيمة 12 تلقائياً.',
    outputFr:
      'x reçoit 18 et y reçoit 12.',
    examTipAr:
      'قاعدة مهمة: يجب أن يتساوى عدد المتغيرات على اليسار مع عدد عناصر الـ tuple على اليمين، وإلا يقع خطأ ValueError.',
    examTipFr:
      'Le nombre de variables doit correspondre exactement au nombre d’éléments.',
    checkQuestionAr: 'هل يمكن تغيير قيمة point[0] = 20 في tuple؟',
    checkAnswerAr: 'لا، لأن الـ tuple غير قابل للتعديل (immutable).',
    checkQuestionFr: 'Peut-on modifier point[0] = 20 ?',
    checkAnswerFr: 'Non, un tuple est immuable.',
  },
  'tuple-count': {
    introAr:
      'بما أن الـ tuple لا يقبل الإضافة أو الحذف أو التعديل، فالدوال المتاحة عليه بسيطة جداً، أهمها count لعدّ تكرار قيمة معينة بداخله.',
    introFr:
      'Comme un tuple est immuable, ses méthodes principales sont count() et index().',
    setupAr:
      'لدينا tuple يحتوي على أربع علامات: (10, 15, 10, 18).',
    setupFr:
      'notes contient (10, 15, 10, 18).',
    outputAr:
      'العلامة 10 تظهر مرتين، فيطبع البرنامج الرقم 2.',
    outputFr:
      'La note 10 apparaît 2 fois.',
    examTipAr:
      'لإنشاء tuple من عنصر واحد فقط يجب وضع فاصلة بعده مثل (10,)؛ بدون الفاصلة سيعتبره بايثون مجرد عدد صحيح.',
    examTipFr:
      'Un tuple d’un seul élément exige une virgule : (10,).',
    checkQuestionAr: 'ما نوع المتغير t = (5) بدون فاصلة؟',
    checkAnswerAr: 'نوعه int (عدد صحيح) وليس tuple.',
    checkQuestionFr: 'Quel est le type de t = (5) ?',
    checkAnswerFr: 'int, et non tuple.',
  },

  // ===== 5. CONTROL FLOW (4) =====
  'cf-for': {
    introAr:
      'تُستخدم حلقة for عندما نعرف عدد مرات التكرار مسبقاً. مع الدالة range(3) يتغيّر العداد i تلقائياً ليأخذ القيم 0 ثم 1 ثم 2.',
    introFr:
      'La boucle for parcourt une séquence connue ; range(3) produit 0, 1 puis 2.',
    setupAr:
      'نُهيّئ المجموع التراكمي total بقيمة الصفر قبل بدء الحلقة.',
    setupFr:
      'total démarre à 0 avant la première itération.',
    outputAr:
      'بعد جمع 0 + 1 + 2 نحصل على المجموع النهائي total = 3.',
    outputFr:
      'La somme finale 0 + 1 + 2 vaut 3.',
    examTipAr:
      'فخ امتحاني شهير: range(n) تبدأ من 0 وتتوقف عند n-1 ولا تصل أبداً إلى n نفسها!',
    examTipFr:
      'range(n) s’arrête toujours à n-1.',
    checkQuestionAr: 'ما هي القيم التي يولّدها range(1, 4)؟',
    checkAnswerAr: 'يولّد 1 و2 و3 فقط (4 غير شاملة).',
    checkQuestionFr: 'Quelles valeurs génère range(1, 4) ?',
    checkAnswerFr: '1, 2 et 3 uniquement.',
  },
  'cf-while': {
    introAr:
      'حلقة while تكرر تنفيذ الكتلة البرمجية طالما الشرط صحيح (True). وتكون مثالية عندما لا نعرف مسبقاً عدد الدورات المطلوب.',
    introFr:
      'while répète le bloc tant que la condition reste vraie.',
    setupAr:
      'نبدأ بالقيمة n = 3 ونفحص الشرط n > 0 قبل كل دورة.',
    setupFr:
      'n commence à 3 et décroît de 1 à chaque tour.',
    outputAr:
      'يطبع البرنامج 3 ثم 2 ثم 1، وحين تصبح n = 0 يصبح الشرط خطأً فتتوقف الحلقة.',
    outputFr:
      'Affiche 3, 2, 1 puis s’arrête quand n atteint 0.',
    examTipAr:
      'انتبه دائماً في الامتحان: إذا نسيت تعديل المتغير داخل while (مثل n -= 1)، فستدخل في حلقة لا نهائية (Infinite Loop).',
    examTipFr:
      'N’oubliez jamais de faire évoluer la variable de condition pour éviter une boucle infinie.',
    checkQuestionAr: 'كم مرة ستدور الحلقة إذا بدأنا بـ n = 0؟',
    checkAnswerAr: 'صفر مرة، لأن الشرط n > 0 خطأ منذ البداية.',
    checkQuestionFr: 'Combien d’itérations si n = 0 dès le début ?',
    checkAnswerFr: 'Zéro itération.',
  },
  'cf-if': {
    introAr:
      'البنية الشرطية if / elif / else تسمح لبرنامجك باتخاذ قرارات ذكية واختيار مسار واحد فقط من بين عدة مسارات ممكنة.',
    introFr:
      'if / elif / else dirige l’exécution vers une seule branche vraie.',
    setupAr:
      'الطالب حصل على العلامة note = 14، وسنختبر الشروط من الأعلى إلى الأسفل بالترتيب.',
    setupFr:
      'La note vaut 14 ; les conditions sont testées dans l’ordre.',
    outputAr:
      'الشرط الأول 14 >= 16 خطأ، فينتقل لـ elif: 14 >= 12 صحيح، فيخزّن "Bien" ويتجاهل else.',
    outputFr:
      'Seule la branche elif (14 >= 12) s’exécute : res = "Bien".',
    examTipAr:
      'ترتيب الشروط حاسم جداً! ضع دائماً الشرط الأكثر تشدداً أو الأكبر أولاً حتى لا يبتلع شرط عام الحالات الخاصة.',
    examTipFr:
      'Placez toujours les conditions les plus strictes en premier.',
    checkQuestionAr: 'هل يُفحص الشرط else إذا تحقق elif؟',
    checkAnswerAr: 'لا، يتوقف الفحص فوراً عند أول شرط يتحقق.',
    checkQuestionFr: 'else s’exécute-t-il si elif est vrai ?',
    checkAnswerFr: 'Non, une seule branche est exécutée.',
  },
  'cf-break': {
    introAr:
      'نستخدم break للخروج الفوري من الحلقة قبل انتهائها، بينما نستخدم continue لتخطي الدورة الحالية فقط والمتابعة للدورة التالية.',
    introFr:
      'break arrête immédiatement la boucle ; continue saute uniquement le tour courant.',
    setupAr:
      'نمرّ على العناصر [1, 2, 3, 4] مع شرط إيقاف فوري عند x == 3.',
    setupFr:
      'La boucle parcourt [1, 2, 3, 4] avec break si x == 3.',
    outputAr:
      'يطبع البرنامج 1 و2 فقط، ويتوقف كلياً عند 3 فلا يُطبع 3 ولا 4.',
    outputFr:
      'Seuls 1 et 2 s’affichent avant l’arrêt provoqué par break.',
    examTipAr:
      'انتبه للفرق في أسئلة تتبع الكود: استبدال break بـ continue كان سيطبع 1 و2 و4 (بتخطي 3 فقط).',
    examTipFr:
      'Avec continue au lieu de break, la sortie deviendrait 1, 2, 4.',
    checkQuestionAr: 'ما الكلمة التي تنهي الحلقة الحالية تماماً؟',
    checkAnswerAr: 'الكلمة المحجوزة break.',
    checkQuestionFr: 'Quel mot-clé stoppe définitivement la boucle ?',
    checkAnswerFr: 'break.',
  },

  // ===== 6. FUNCTIONS & RECURSION (3) =====
  'fn-call': {
    introAr:
      'تُعد الدوال (def) حجر الأساس لتنظيم الكود وإعادة استخدامه. تستقبل الدالة مدخلات (parameters)، تنفذ عملية، وتُرجع نتيجةً باستخدام return.',
    introFr:
      'Les fonctions (def) structurent le code et retournent un résultat grâce à return.',
    setupAr:
      'نعرّف الدالة double(n) التي تضرب أي عدد يُمرّر لها في 2، ثم نستدعيها بالقيمة 7.',
    setupFr:
      'double(n) multiplie son argument par 2 ; nous l’appelons avec 7.',
    outputAr:
      'تحسب الدالة 7 × 2 وتُرجع القيمة 14 ليُخزّنها المتغير res.',
    outputFr:
      'double(7) retourne 14 dans res.',
    examTipAr:
      'فرق حاسم في الامتحان: print تعرض القيمة على الشاشة فقط، أما return فتُعيد القيمة للبرنامج لإكمال الحسابات بها. الدالة بدون return تُعيد None.',
    examTipFr:
      'print affiche seulement ; return renvoie la valeur réutilisable.',
    checkQuestionAr: 'ماذا تُعيد الدالة إذا لم تحتوِ على سطر return؟',
    checkAnswerAr: 'تُعيد القيمة الخاصة None تلقائياً.',
    checkQuestionFr: 'Que renvoie une fonction sans return ?',
    checkAnswerFr: 'Elle renvoie None.',
  },
  'fn-fact': {
    introAr:
      'العودية أو Recursion هي استدعاء الدالة لنفسها لحل مشكلة أصغر فأصغر حتى تصل إلى حالة الأساس (Base Case). يوضح هذا المثال مكدس الاستدعاءات لحساب العاملي fact(3).',
    introFr:
      'La récursivité décompose un problème jusqu’au cas de base en utilisant la pile d’appels.',
    setupAr:
      'لحساب fact(3) يعلّق بايثون النتيجة حتى يحسب fact(2)، والذي ينتظر بدوره fact(1).',
    setupFr:
      'fact(3) attend fact(2), qui attend le cas de base fact(1).',
    outputAr:
      'عند n = 1 يُرجع حالة الأساس 1، ثم تتضاعف النتائج أثناء العودة: 2×1=2، ثم 3×2=6.',
    outputFr:
      'Les retours remontent la pile : 1 → 2 → 6.',
    examTipAr:
      'كل دالة عودية صحيحة في الامتحان يجب أن تملك شرط توقف (Base Case) واضحاً، وإلا ستسقط في خطأ RecursionError بسبب امتلاء المكدس.',
    examTipFr:
      'Sans cas de base atteignable, la récursion provoque RecursionError.',
    checkQuestionAr: 'ماذا يساوي fact(0) حسب الكود؟',
    checkAnswerAr: 'يساوي 1 لأن الشرط n <= 1 يتحقق فوراً.',
    checkQuestionFr: 'Que vaut fact(0) selon ce code ?',
    checkAnswerFr: '1, car n <= 1 est vrai.',
  },
  'fn-comprehension': {
    introAr:
      'فهم القوائم أو List Comprehension هو أسلوب بايثون الشهير لبناء قائمة جديدة انطلاقاً من قائمة موجودة في سطر واحد قصير وسريع القراءة.',
    introFr:
      'La compréhension de liste construit une nouvelle liste de façon concise en une seule ligne.',
    setupAr:
      'لدينا القائمة المصدر nums = [1, 2, 3, 4] ونريد مضاعفة كل عنصر داخلها.',
    setupFr:
      'nums contient [1, 2, 3, 4].',
    outputAr:
      'يمرّ التعبير [x * 2 for x in nums] على كل عدد ويُنتج القائمة الجديدة [2, 4, 6, 8].',
    outputFr:
      'La nouvelle liste sq vaut [2, 4, 6, 8].',
    examTipAr:
      'يمكنك أيضاً إضافة شرط تصفية في النهاية، مثل [x * 2 for x in nums if x > 2] لتحصل على [6, 8] فقط.',
    examTipFr:
      'Une condition if optionnelle peut filtrer les éléments à la fin.',
    checkQuestionAr: 'هل تغيّر القائمة nums عند تنفيذ List Comprehension؟',
    checkAnswerAr: 'لا، فهي تبني قائمةً جديدةً كلياً دون المساس بالمصدر.',
    checkQuestionFr: 'La liste nums d’origine est-elle modifiée ?',
    checkAnswerFr: 'Non, une toute nouvelle liste est créée.',
  },
};
