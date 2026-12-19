export interface PythonLessonRichScript {
  /** Eloquent Modern Standard Arabic intro (15-20s reading pace) */
  introAr: string;
  introFr: string;
  /** Eloquent Arabic setup walk-through explaining initial data in memory */
  setupAr: string;
  setupFr: string;
  /** Eloquent Arabic output verification */
  outputAr: string;
  outputFr: string;
  /** Specific exam rule / common pitfall for this exact method or construct */
  examTipAr: string;
  examTipFr: string;
  /** Quick mental check question + answer */
  checkQuestionAr: string;
  checkAnswerAr: string;
  checkQuestionFr: string;
  checkAnswerFr: string;
}

export const PYTHON_LESSON_RICH_SCRIPTS: Record<string, PythonLessonRichScript> = {
  // ===== 1. LISTS (11) =====
  'list-append': {
    introAr:
      'مرحباً بكم في هذا الدرس. سنتعلّم اليوم الدالة append في بايثون، وهي من أكثر دوال القوائم استخداماً في البرمجة اليومية والامتحانات. وظيفتها ببساطة إضافة عنصر واحد جديد في نهاية القائمة مباشرةً دون إنشاء قائمة أخرى.',
    introFr:
      'Bienvenue dans cette leçon. Nous découvrons append(), l’une des méthodes les plus utilisées sur les listes Python pour ajouter un seul élément à la fin, directement en place.',
    setupAr:
      'نبدأ بإنشاء قائمة باسم x تحتوي على ثلاثة أسماء: Sara وAli وOmar. يحجز بايثون لها مواضع متتالية في الذاكرة تبدأ من الفهرس صفر ثم واحد ثم اثنين.',
    setupFr:
      'Nous initialisons la liste x avec trois prénoms stockés aux indices 0, 1 et 2.',
    outputAr:
      'عند طباعة القائمة x نلاحظ أن الاسم Mona قد استقر في الموضع الأخير تماماً، وأصبح طول القائمة أربعة عناصر بدلاً من ثلاثة.',
    outputFr:
      'Lors de l’affichage, "Mona" apparaît bien à la toute fin et la liste compte désormais quatre éléments.',
    examTipAr:
      'انتبه جيداً في الامتحان: الدالة append تعدّل القائمة الأصلية مباشرةً وتعيد القيمة None. لذلك من الخطأ أن تكتب x = x.append("Mona") لأن المتغير x سيصبح None وتفقد بياناتك بالكامل.',
    examTipFr:
      'Piège classique : append() modifie la liste sur place et retourne None. N’écrivez jamais x = x.append(...).',
    checkQuestionAr: 'ماذا يحدث إذا مرّرنا قائمة مثل [1, 2] للدالة append؟',
    checkAnswerAr: 'تُضاف كعنصر واحد متداخل داخل القائمة وليس كعنصرين منفصلين.',
    checkQuestionFr: 'Que se passe-t-il si on passe [1, 2] à append() ?',
    checkAnswerFr: 'La sous-liste est ajoutée comme un seul élément imbriqué.',
  },
  'list-clear': {
    introAr:
      'في هذا الدرس نتعرّف على الدالة clear الخاصة بالقوائم. وظيفتها حذف جميع العناصر الموجودة داخل القائمة دفعةً واحدة، فتترك لك القائمة نفسها موجودةً في الذاكرة ولكنها فارغة تماماً.',
    introFr:
      'Dans cette leçon, voyons clear() : elle supprime tous les éléments d’une liste d’un seul coup tout en conservant l’objet liste vide en mémoire.',
    setupAr:
      'لدينا في البداية القائمة x وتضم ثلاثة عناصر هي Sara وAli وOmar. تخيّل أنها سلة بيانات نريد إفراغها قبل إعادة استخدامها من جديد.',
    setupFr:
      'Au départ, x contient trois éléments que nous allons entièrement retirer.',
    outputAr:
      'بعد تنفيذ السطر x.clear() تظهر النتيجة على شكل قوسين مربعين فارغين []. المتغير x ما زال معرفاً ولم يُحذف، لكن محتواه صار صفراً.',
    outputFr:
      'Le résultat affiché est []. La variable x existe toujours, mais sa longueur vaut désormais 0.',
    examTipAr:
      'قاعدة مهمة للامتحان: هناك فرق بين x.clear() و x = []. الأولى تُفرّغ نفس القائمة في الذاكرة فتتأثر أي متغيرات أخرى تشير إليها، بينما الثانية تنشئ قائمةً جديدةً فارغة للمتغير x فقط.',
    examTipFr:
      'Différence clé : clear() vide la liste existante partagée, alors que x = [] réaffecte une nouvelle liste vide.',
    checkQuestionAr: 'ما هي القيمة التي تُعيدها الدالة x.clear() عند طباعتها مباشرةً؟',
    checkAnswerAr: 'تُعيد None، لأنها تعدّل القائمة في مكانها دون إرجاع قيمة جديدة.',
    checkQuestionFr: 'Quelle valeur retourne directement x.clear() ?',
    checkAnswerFr: 'Elle retourne None car elle agit sur place.',
  },
  'list-copy': {
    introAr:
      'نتعلّم في هذا الدرس الدالة copy، وهي أداة أساسية لحماية بياناتك. عند استدعائها تُنشئ بايثون قائمةً جديدةً مستقلةً تماماً تحتوي على نسخةٍ مطابقةٍ لعناصر القائمة الأصلية.',
    introFr:
      'Nous étudions copy(), indispensable pour dupliquer une liste dans un nouvel objet indépendant en mémoire.',
    setupAr:
      'نلاحظ في السطر الأول أن لدينا قائمةً أصلية x تحتوي على أربعة أسماء: Sara وAli وOmar ثم Ali مرةً ثانية.',
    setupFr:
      'La liste originale x contient quatre prénoms : Sara, Ali, Omar et Ali.',
    outputAr:
      'عند طباعة y نحصل على نفس العناصر بالضبط، ولكن في مساحةٍ منفصلةٍ من الذاكرة؛ فأي إضافة أو حذف في y لن يؤثر على القائمة x إطلاقاً.',
    outputFr:
      'L’affichage de y reproduit exactement les mêmes éléments dans un espace mémoire distinct de x.',
    examTipAr:
      'تنبيه شائع جداً في الامتحانات: إذا كتبت y = x بدون copy، فإن المتغيرين يشيران إلى نفس القائمة في الذاكرة، وأي تعديل في أحدهما يظهر فوراً في الآخر. استخدم x.copy() دائماً عند الحاجة لنسخة مستقلة.',
    examTipFr:
      'Attention : écrire y = x ne copie pas la liste, cela crée un alias vers le même objet.',
    checkQuestionAr: 'إذا أضفنا "Mona" إلى القائمة y بعد y = x.copy()، فهل تتغير x؟',
    checkAnswerAr: 'لا، تبقى x كما هي لأن y نسخة مستقلة عنها.',
    checkQuestionFr: 'Si on ajoute "Mona" à y après y = x.copy(), x change-t-elle ?',
    checkAnswerFr: 'Non, x reste totalement inchangée.',
  },
  'list-count': {
    introAr:
      'في هذا الدرس ندرس الدالة count. مهمتها فحص جميع عناصر القائمة واحداً تلو الآخر وإرجاع عدد المرات التي تتكرر فيها القيمة المحددة بدقة.',
    introFr:
      'La méthode count() parcourt la liste et renvoie le nombre exact d’occurrences d’une valeur donnée.',
    setupAr:
      'تأمل القائمة x: تحتوي على أربعة أسماء هي Sara ثم Ali ثم Omar ثم Ali مرةً أخرى. نريد حساب كم مرة ظهر الاسم Ali.',
    setupFr:
      'La liste x contient Sara, Ali, Omar puis Ali une seconde fois.',
    outputAr:
      'بعد فحص العناصر كلها، وجد بايثون الاسم Ali مرتين: في الفهرس واحد وفي الفهرس ثلاثة، لذلك يطبع الرقم 2.',
    outputFr:
      'Après parcours complet, "Ali" a été repéré deux fois : le résultat affiché est 2.',
    examTipAr:
      'تذكّر في الاختبار: الدالة count لا تعدّل القائمة إطلاقاً ولا تُسبّب أي خطأ إذا لم تكن القيمة موجودة، بل تُعيد ببساطة الرقم صفر. كما أنها حساسة لحالة الأحرف، فـ "ali" تختلف عن "Ali".',
    examTipFr:
      'À retenir : count() est sensible à la casse et renvoie 0 sans erreur si la valeur est absente.',
    checkQuestionAr: 'ماذا تعيد x.count("Zaid") إذا لم يكن الاسم موجوداً؟',
    checkAnswerAr: 'تعيد الرقم 0 دون إطلاق أي استثناء أو خطأ.',
    checkQuestionFr: 'Que renvoie x.count("Zaid") si la valeur est absente ?',
    checkAnswerFr: 'Elle renvoie 0 sans lever d’erreur.',
  },
  'list-extend': {
    introAr:
      'نتناول اليوم الدالة extend. وهي تُستخدم عندما نريد دمج عناصر قائمةٍ أخرى أو أي كائن قابل للتكرار مثل نص أو tuple إلى نهاية القائمة الأصلية كعناصر منفصلة.',
    introFr:
      'La méthode extend() ajoute chaque élément d’un autre itérable à la fin de la liste courante.',
    setupAr:
      'نبدأ بالقائمة x التي تضم أربعة أسماء. نريد توسيعها بإضافة عنصرين جديدين هما Mona وZaid معاً في خطوة واحدة.',
    setupFr:
      'Nous partons de x avec quatre prénoms et voulons y ajouter Mona et Zaid.',
    outputAr:
      'النتيجة قائمة واحدة مسطحة تضم ستة عناصر كاملة: العناصر الأربعة الأصلية متبوعةً بـ Mona ثم Zaid مباشرةً.',
    outputFr:
      'On obtient une liste unique de six éléments, sans imbrication.',
    examTipAr:
      'السؤال الأشهر في الامتحان هو الفرق بين append وextend: الدالة append تضيف القائمة كلها كعنصر واحد متداخل، بينما extend تفكك عناصرها وتضيفها واحداً تلو الآخر في نفس المستوى.',
    examTipFr:
      'Question fréquente : append() ajoute la liste entière comme un bloc, extend() décompose ses éléments.',
    checkQuestionAr: 'كم يصبح طول القائمة x بعد تنفيذ x.extend(["Mona", "Zaid"])؟',
    checkAnswerAr: 'يزداد الطول بمقدار 2، أي يصبح 6 عناصر.',
    checkQuestionFr: 'Quelle est la nouvelle longueur de x après extend(["Mona", "Zaid"]) ?',
    checkAnswerFr: 'La longueur augmente de 2 et passe à 6.',
  },
  'list-index': {
    introAr:
      'في هذا الدرس نتعرّف على الدالة index. وظيفتها البحث داخل القائمة من اليسار إلى اليمين وإخبارك بأول موقع أو فهرس تظهر فيه القيمة المطلوبة.',
    introFr:
      'La méthode index() recherche une valeur de gauche à droite et retourne l’indice de sa première apparition.',
    setupAr:
      'تذكّر القاعدة الذهبية في بايثون: الترقيم يبدأ دائماً من الصفر! لذلك Sara في الموقع 0، وAli في الموقع 1، وOmar في الموقع 2، وAli الأخير في الموقع 3.',
    setupFr:
      'Rappel fondamental : l’indexation débute toujours à 0 en Python.',
    outputAr:
      'يتوقف البحث فور العثور على الاسم Omar في الموضع رقم 2، ولذلك يطبع البرنامج الرقم 2 كإجابة نهائية.',
    outputFr:
      'La recherche s’arrête dès qu’Omar est trouvé à l’indice 2, qui est affiché.',
    examTipAr:
      'احذر في الامتحان: إذا بحثت عن قيمة غير موجودة في القائمة باستخدام index، فإن بايثون يُطلق خطأً صريحاً من نوع ValueError! لهذا السبب تحقّق دائماً باستخدام "in" قبل استدعاء index.',
    examTipFr:
      'Attention : index() lève une ValueError si la valeur n’existe pas dans la liste.',
    checkQuestionAr: 'إذا تكرر الاسم "Ali" في الموقعين 1 و3، ماذا تعيد x.index("Ali")؟',
    checkAnswerAr: 'تعيد 1 فقط، أي موقع أول تطابق تصادفه من اليسار.',
    checkQuestionFr: 'Si "Ali" est aux indices 1 et 3, que renvoie x.index("Ali") ?',
    checkAnswerFr: 'Elle renvoie uniquement 1 (la première occurrence).',
  },
  'list-insert': {
    introAr:
      'سنتعلّم اليوم الدالة insert. على عكس append التي تضيف في النهاية دائماً، تمنحك insert حرية اختيار الموضع الدقيق الذي تريد وضع العنصر الجديد فيه داخل القائمة.',
    introFr:
      'Contrairement à append(), insert() permet de placer un nouvel élément exactement à l’indice souhaité.',
    setupAr:
      'تضم قائمتنا ثلاثة أسماء في المواضع 0 و1 و2. هدفنا إدراج الاسم Lina داخل الفهرس رقم 1 بين Sara وAli.',
    setupFr:
      'Nous voulons insérer "Lina" à l’indice 1, juste entre Sara et Ali.',
    outputAr:
      'بعد إزاحة Ali وOmar خطوةً واحدة نحو اليمين لتوفير المكان، استقرت Lina في الموضع 1 وأصبح طول القائمة أربعة عناصر.',
    outputFr:
      'Ali et Omar sont décalés à droite ; "Lina" occupe bien l’indice 1.',
    examTipAr:
      'ملاحظة مهمة: تأخذ الدالة insert معاملين بالترتيب: أولاً رقم الفهرس، وثانياً القيمة المراد إدراجها. وإذا أعطيتها فهرساً أكبر من طول القائمة، فلن يحدث خطأ بل ستُضاف في النهاية.',
    examTipFr:
      'L’ordre des arguments est crucial : insert(indice, valeur).',
    checkQuestionAr: 'ماذا حدث لفهرس الاسم "Omar" بعد إدراج "Lina" في الموقع 1؟',
    checkAnswerAr: 'ازداد بمقدار واحد وأصبح الفهرس 3 بدلاً من 2.',
    checkQuestionFr: 'Quel devient l’indice d’"Omar" après insert(1, "Lina") ?',
    checkAnswerFr: 'Il passe de 2 à 3.',
  },
  'list-pop': {
    introAr:
      'في هذا الدرس ندرس الدالة pop. تتميّز عن غيرها من دوال الحذف بأنها تقوم بعملين معاً: تحذف العنصر من القائمة وتُعيد لك قيمته لتخزينها أو استخدامها لاحقاً.',
    introFr:
      'La méthode pop() effectue deux actions : elle retire un élément de la liste et renvoie sa valeur.',
    setupAr:
      'القائمة x تحتوي على Sara في الموضع 0، وAli في الموضع 1، وOmar في الموضع 2. نريد إخراج العنصر الموجود في الفهرس 1.',
    setupFr:
      'Nous ciblons l’indice 1 ("Ali") pour le retirer et le sauvegarder dans val.',
    outputAr:
      'نلاحظ أن المتغير val احتفظ بالاسم Ali، بينما تقلصت القائمة x لتضم عنصرين فقط هما Sara وOmar بعد إعادة ترقيم الفهارس تلقائياً.',
    outputFr:
      'val contient "Ali" et x est réduite à ["Sara", "Omar"].',
    examTipAr:
      'معلومة مهمة في الاختبارات: إذا استدعيت x.pop() بدون أي رقم بين القوسين، فإنها تحذف العنصر الأخير تلقائياً. وإذا كانت القائمة فارغة فإنها تطلق خطأ IndexError.',
    examTipFr:
      'Sans argument, pop() retire le dernier élément ; sur une liste vide, elle lève IndexError.',
    checkQuestionAr: 'ما الفرق الأساسي بين pop وremove؟',
    checkAnswerAr: 'الدالة pop تحذف بالفهرس وتعيد القيمة، أما remove فتحذف بالقيمة وتعيد None.',
    checkQuestionFr: 'Quelle est la différence majeure entre pop() et remove() ?',
    checkAnswerFr: 'pop() retire par indice et retourne la valeur ; remove() retire par valeur et retourne None.',
  },
  'list-remove': {
    introAr:
      'نتعلّم اليوم الدالة remove. نستخدمها عندما نعرف القيمة التي نريد حذفها ولا نعرف موقعها أو فهرسها داخل القائمة.',
    introFr:
      'remove() supprime un élément en se basant sur sa valeur plutôt que sur son indice.',
    setupAr:
      'لاحظ أن الاسم Ali يتكرر مرتين داخل القائمة x: الأولى في الموضع الثاني والثانية في نهاية القائمة.',
    setupFr:
      'Remarquons que "Ali" apparaît deux fois dans la liste x.',
    outputAr:
      'عند طباعة القائمة نرى أن أول نسخة من Ali فقط هي التي اختفت، بينما بقيت النسخة الثانية في مكانها دون أي مساس.',
    outputFr:
      'Seule la première occurrence de "Ali" a disparu ; la seconde est conservée.',
    examTipAr:
      'انتبه بشدة لهذا الفخ الامتحاني: الدالة remove تحذف أول ظهور فقط! إذا أردت حذف جميع النسخ فعليك استخدام حلقة while أو بناء قائمة جديدة بـ list comprehension.',
    examTipFr:
      'Piège fréquent : remove() ne supprime que la première occurrence trouvée.',
    checkQuestionAr: 'ماذا يحدث إذا حاولت حذف قيمة غير موجودة عبر x.remove("Zaid")؟',
    checkAnswerAr: 'يُطلق بايثون خطأ ValueError.',
    checkQuestionFr: 'Que se passe-t-il si la valeur n’existe pas dans la liste ?',
    checkAnswerFr: 'Python lève une exception ValueError.',
  },
  'list-reverse': {
    introAr:
      'في هذا الدرس ندرس الدالة reverse. مهمتها قلب ترتيب جميع عناصر القائمة رأساً على عقب في نفس القائمة الأصلية، بحيث يصبح الأخير أولاً والأول أخيراً.',
    introFr:
      'reverse() inverse totalement l’ordre des éléments de la liste directement sur place.',
    setupAr:
      'ترتيب القائمة في البداية هو Sara ثم Ali ثم Omar ثم Mona.',
    setupFr:
      'L’ordre de départ est Sara, Ali, Omar, Mona.',
    outputAr:
      'بعد تنفيذ reverse يصبح الترتيب المعكوس هو Mona ثم Omar ثم Ali ثم Sara دون الحاجة لإنشاء قائمة ثانية.',
    outputFr:
      'La liste finale est inversée : ["Mona", "Omar", "Ali", "Sara"].',
    examTipAr:
      'قاعدة ذهبية: الدالة reverse لا تُرتب أبجدياً ولا رقمياً، بل تعكس الترتيب الحالي فقط! كما أنها تعدّل القائمة في مكانها وتعيد None.',
    examTipFr:
      'Attention : reverse() inverse l’ordre actuel sans trier, et retourne None.',
    checkQuestionAr: 'هل x.reverse() مطابقة لـ x.sort(reverse=True)؟',
    checkAnswerAr: 'لا! الأولى تعكس الترتيب الحالي فقط، أما الثانية فترتب تنازلياً.',
    checkQuestionFr: 'reverse() équivaut-elle à sort(reverse=True) ?',
    checkAnswerFr: 'Non : reverse() inverse simplement l’ordre existant.',
  },
  'list-sort': {
    introAr:
      'آخر دوال القوائم الأساسية هي الدالة sort. وظيفتها ترتيب عناصر القائمة تصاعدياً — أي أبجدياً للنصوص أو من الأصغر إلى الأكبر للأرقام — وذلك في نفس القائمة مباشرةً.',
    introFr:
      'sort() trie les éléments d’une liste par ordre croissant directement sur place.',
    setupAr:
      'لدينا أربعة أسماء غير مرتبة: Sara وAli وOmar وMona.',
    setupFr:
      'Quatre prénoms non triés sont présents dans x.',
    outputAr:
      'بعد الفرز الأبجدي نحصل على الترتيب الصحيح: Ali ثم Mona ثم Omar ثم Sara.',
    outputFr:
      'Après tri alphabétique : ["Ali", "Mona", "Omar", "Sara"].',
    examTipAr:
      'ملاحظة مهمة للامتحان: إذا أردت ترتيباً تنازلياً أضف المعامل reverse=True. وإذا أردت الاحتفاظ بالقائمة الأصلية دون تغيير، استخدم الدالة المدمجة sorted(x) بدلاً من x.sort().',
    examTipFr:
      'Pour garder l’originale intacte, utilisez sorted(x) plutôt que x.sort().',
    checkQuestionAr: 'هل يمكن ترتيب قائمة تحتوي على أرقام ونصوص معاً عبر sort()؟',
    checkAnswerAr: 'لا، في بايثون 3 يطلق ذلك خطأ TypeError لأن المقارنة غير ممكنة.',
    checkQuestionFr: 'Peut-on trier un mélange d’entiers et de chaînes avec sort() ?',
    checkAnswerFr: 'Non, Python 3 lève une TypeError.',
  },
};

const DEFAULT_SCRIPT_FACTORY = (
  signature: string,
  titleAr: string,
  summaryAr: string,
  titleFr: string,
  summaryFr: string,
): PythonLessonRichScript => ({
  introAr: `مرحباً بكم في هذا الدرس التفاعلي حول ${signature} في لغة بايثون. سنتعلّم معاً مفهوم «${titleAr}» ولماذا يُعد من الركائز الأساسية في البرمجة والاختبارات الجامعية. ${summaryAr}`,
  introFr: `Bienvenue dans cette leçon consacrée à ${signature} en Python (${titleFr}). ${summaryFr}`,
  setupAr: `نبدأ بتهيئة المتغيرات اللازمة في الذاكرة كما يظهر في السطر الأول من ملف main.py. راقب كيف يوزع بايثون القيم بدقة قبل تنفيذ العملية الأساسية.`,
  setupFr: `Nous initialisons les variables en mémoire dès la première ligne de main.py avant d’exécuter l’opération clé.`,
  outputAr: `الآن نقرأ الناتج النهائي داخل صندوق Output ونتحقق من تطابقه التام مع ما نُفّذ خطوةً بخطوة داخل الذاكرة.`,
  outputFr: `Nous vérifions la sortie exacte dans la zone Output et sa cohérence avec l’état mémoire.`,
  examTipAr: `نصيحة ذهبية للامتحان: تحقّق دائماً من شيئين أساسيين في بايثون عند التعامل مع ${signature}: هل العملية تعدّل المتغير الأصلي مباشرةً أم تنشئ قيمةً جديدة؟ وما هي القيمة المرجَعة بالضبط؟`,
  examTipFr: `Astuce d’examen : vérifiez toujours si ${signature} agit sur place ou crée une nouvelle valeur, ainsi que le type exact retourné.`,
  checkQuestionAr: `ما الفكرة الأهم التي يجب تذكّرها حول ${signature}؟`,
  checkAnswerAr: `${titleAr}: ${summaryAr}`,
  checkQuestionFr: `Quel est le point essentiel à retenir pour ${signature} ?`,
  checkAnswerFr: `${titleFr} : ${summaryFr}`,
});

export function getRichScriptForLesson(
  id: string,
  signature: string,
  titleAr: string,
  summaryAr: string,
  titleFr: string,
  summaryFr: string,
): PythonLessonRichScript {
  const exact = PYTHON_LESSON_RICH_SCRIPTS[id];
  if (exact) return exact;
  return DEFAULT_SCRIPT_FACTORY(signature, titleAr, summaryAr, titleFr, summaryFr);
}
