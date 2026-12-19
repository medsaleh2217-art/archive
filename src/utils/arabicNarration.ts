/**
 * Transforms mixed Arabic + Python code captions into smooth, natural
 * Modern Standard Arabic (العربية الفصحى) optimized for BOTH Gemini TTS
 * and browser Arabic Speech Synthesis — eliminating harsh/garbled reading
 * of English identifiers, code brackets, operators, and duplicate words.
 */

const EXACT_PHRASE_REPLACEMENTS: Array<[RegExp, string]> = [
  // Multi-word Python expressions
  [/\blist\s+comprehension\b/gi, 'بناء القوائم المختصر'],
  [/\btuple\s+unpacking\b/gi, 'تفكيك عناصر الصف الثابت'],
  [/\bbase\s+case\b/gi, 'حالة الأساس'],
  [/\binfinite\s+loop\b/gi, 'حلقة لا نهائية'],
  [/\bin-place\b/gi, 'في مكانها مباشرة'],
  [/\bfor\s+k,\s*v\s+in\s+d\.items\(\)\s*:?/gi, 'حلقة التكرار على المفتاح والقيمة معاً في أزواج القاموس'],
  [/\bfor\s+i\s+in\s+range\(3\)\s*:?/gi, 'حلقة التكرار من صفر حتى اثنين'],
  [/\bfor\s+x\s+in\s+\[1,\s*2,\s*3,\s*4\]\s*:?/gi, 'حلقة التكرار على الأعداد واحد واثنين وثلاثة وأربعة'],
  [/\bwhile\s+n\s*>\s*0\s*:?/gi, 'حلقة التكرار ما دام إن أكبر من صفر'],
  [/\bif\s*\/\s*elif\s*\/\s*else\b/gi, 'الشرط إِف وإِيليف وإِلس'],
  [/\bbreak\s*\/\s*continue\b/gi, 'أمر التوقف بريك وأمر التخطي كونتينيو'],
  [/\bdef\s*\/\s*return\b/gi, 'تعريف الدالة والإرجاع'],
  [/\brecursion\s+stack\b/gi, 'مكدس الاستدعاء العودي'],
  [/\[x\s*\*\s*2\s+for\s+x\s+in\s+nums\s+if\s+x\s*>\s*2\]/gi, 'ضرب كل عنصر أكبر من اثنين في اثنين'],
  [/\[x\s*\*\s*2\s+for\s+x\s+in\s+nums\]/gi, 'ضرب كل عنصر في اثنين'],
  [/\bdict_keys\b/gi, 'قائمة مفاتيح القاموس'],
  [/\bdict_values\b/gi, 'قائمة قيم القاموس'],
  [/\bdict_items\b/gi, 'قائمة أزواج القاموس'],
  [/\bmain\.py\b/gi, 'ملف الكود الرئيسي'],
  [/\bOutput\b/g, 'الناتج'],
  [/\bPython\s*3\b/gi, 'بايثون ثلاثة'],
  [/\bPython\b/gi, 'بايثون'],
  [/\bJava\b/gi, 'جافا'],
  [/\bCSV\b/gi, 'الجداول النصية'],
  [/\bDA2I\b/gi, 'دي إيه تو آي'],
  [/\bda2i\b/g, 'دي إيه تو آي'],
  [/\bNKC\b/g, 'نواكشوط'],
  [/\breverse\s*=\s*True\b/gi, 'خيار الترتيب التنازلي'],
  [/\bsorted\(x\)/gi, 'دالة الفرز سورتد'],
  [/\bsum\(notes\.values\(\)\)/gi, 'جمع جميع قيم القاموس'],
  // Dictionary methods (explicitly clear & natural!)
  [/\bd\.get\("ville",\s*"NKC"\)/gi, 'دالة القراءة الآمنة جِت للمدينة بقيمة افتراضية نواكشوط'],
  [/\bd\.pop\("age"\)/gi, 'دالة الإزالة بوب لمفتاح العمر'],
  [/\bd\.pop\("x",\s*None\)/gi, 'دالة الإزالة بوب مع قيمة افتراضية'],
  [/\bd\.update\(\{[^}]*\}\)/gi, 'دالة التحديث أبديت للقاموس'],
  [/\bd\.items\(\)/gi, 'دالة الأزواج آيتمز'],
  [/\bd\.keys\(\)/gi, 'دالة المفاتيح كيز'],
  [/\bd\.values\(\)/gi, 'دالة القيم فاليوز'],
  [/\bd\["ville"\]/gi, 'الوصول المباشر لمفتاح المدينة'],
  [/\bd\[key\]/gi, 'الوصول المباشر بالمفتاح'],
  // List methods
  [/\bx\.append\("Mona"\)/gi, 'إضافة منى بدالة أبند'],
  [/\bx\.extend\(\["Mona",\s*"Zaid"\]\)/gi, 'توسيع القائمة بمنى وزيد'],
  [/\bx\.insert\(1,\s*"Lina"\)/gi, 'إدراج لينا في الموضع واحد'],
  [/\bx\.remove\("Ali"\)/gi, 'حذف أول ظهور لعلي'],
  [/\bx\.remove\("Zaid"\)/gi, 'حذف الاسم زيد'],
  [/\bx\.count\("Ali"\)/gi, 'حساب تكرار علي'],
  [/\bx\.count\("Zaid"\)/gi, 'حساب تكرار زيد'],
  [/\bx\.index\("Ali"\)/gi, 'البحث عن موقع علي'],
  [/\bx\.index\("Omar"\)/gi, 'البحث عن موقع عمر'],
  [/\bx\.copy\(\)/gi, 'نسخ القائمة'],
  [/\bx\.clear\(\)/gi, 'تفريغ القائمة'],
  [/\bx\.reverse\(\)/gi, 'عكس ترتيب القائمة'],
  [/\bx\.sort\(reverse=True\)/gi, 'ترتيب القائمة تنازلياً'],
  [/\bx\.sort\(\)/gi, 'ترتيب القائمة تصاعدياً'],
  [/\bx\.pop\(1\)/gi, 'إخراج العنصر في الموضع واحد'],
  [/\bx\.pop\(\)/gi, 'إخراج العنصر الأخير دون تحديد موقع'],
  // String methods
  [/\bs\.upper\(\)/gi, 'تحويل النص إلى أحرف كبيرة'],
  [/\bs\.lower\(\)/gi, 'تحويل النص إلى أحرف صغيرة'],
  [/\bs\.strip\(\)/gi, 'إزالة المسافات الطرفية من النص'],
  [/\bs\.split\(\)/gi, 'تقطيع النص عند المسافات'],
  [/\bs\.replace\([^)]*\)/gi, 'استبدال الجزء النصي'],
  [/\bs\.find\([^)]*\)/gi, 'البحث داخل النص'],
  [/\bs\[start:end\]/gi, 'تقطيع النص من البداية حتى النهاية'],
  [/\bs\[1:4\]/gi, 'تقطيع النص من الموضع واحد حتى أربعة'],
  [/\bs\[2:6\]/gi, 'تقطيع النص من الموضع اثنين حتى ستة'],
  [/\bs\[0\]/gi, 'العنصر الأول'],
  [/\bpoint\[0\]\s*=\s*20/gi, 'تعديل أول عنصر في الصف الثابت'],
  // Sets & tuples
  [/\ba\.union\(b\)/gi, 'اتحاد المجموعتين'],
  [/\ba\.intersection\(b\)/gi, 'تقاطع المجموعتين'],
  [/\ba\s*∪\s*b/gi, 'المجموعة الأولى اتحاد الثانية'],
  [/\ba\s*∩\s*b/gi, 'المجموعة الأولى تقاطع الثانية'],
  [/\ba\s*\|\s*b/gi, 'المجموعة الأولى اتحاد الثانية'],
  [/\ba\s*&\s*b/gi, 'المجموعة الأولى تقاطع الثانية'],
  [/\brange\(1,\s*4\)/gi, 'المجال من واحد إلى أربعة'],
  [/\brange\(3\)/gi, 'المجال حتى ثلاثة'],
  [/\brange\(n\)/gi, 'المجال حتى إن'],
  // Functions & control flow
  [/\bfact\(3\)/gi, 'عاملي الثلاثة'],
  [/\bfact\(2\)/gi, 'عاملي الاثنين'],
  [/\bfact\(1\)/gi, 'عاملي الواحد'],
  [/\bfact\(0\)/gi, 'عاملي الصفر'],
  [/\bdouble\(7\)/gi, 'دالة المضاعفة للعدد سبعة'],
  [/\bdouble\(n\)/gi, 'دالة المضاعفة'],
  [/\by\s*=\s*x\.copy\(\)/gi, 'إنشاء نسخة مستقلة في واي'],
  [/\by\s*=\s*x\b/gi, 'إسناد إكس إلى واي'],
  [/\bx\s*=\s*x\.append\("Mona"\)/gi, 'إسناد ناتج الإضافة إلى إكس'],
  [/\bx\s*=\s*\[\]/gi, 'إسناد قائمة فارغة إلى إكس'],
  [/\ba,\s*b\s*=\s*t/gi, 'تفكيك العناصر إلى متغيرين'],
  [/\bpoint\s*=\s*\(18,\s*12\)/gi, 'النقطة ثمانية عشر واثنا عشر'],
  [/\bnums\s*=\s*\[1,\s*2,\s*3,\s*4\]/gi, 'الأعداد واحد واثنين وثلاثة وأربعة'],
  [/\bnotes\s*=\s*\(10,\s*15,\s*10,\s*18\)/gi, 'العلامات عشرة وخمسة عشر وعشرة وثمانية عشر'],
  [/\bt\s*=\s*\(5\)/gi, 'المتغير تي بالقيمة خمسة'],
  [/\bnames\.join\("-"\)/gi, 'استدعاء جوين على القائمة'],
  [/"-"\.join\(names\)/gi, 'دمج الأسماء بالشرطة'],
  [/"-"\.join\(\[1,\s*2,\s*3\]\)/gi, 'دمج الأرقام بالشرطة'],
  [/"  a b  "\.strip\(\)/gi, 'إزالة المسافات حول الحرفين'],
  [/"Ali"\.lower\(\)\s*==\s*"ali"/gi, 'مقارنة علي بأحرف صغيرة مع علي'],
  [/"hello"\.find\("xyz"\)/gi, 'البحث عن نص غير موجود'],
  [/\breplace\(" ",\s*""\)/gi, 'دالة الاستبدال لإزالة المسافات'],
  [/\bnote\s*=\s*14/gi, 'العلامة أربعة عشر'],
  [/\bres\s*=\s*"Bien"/gi, 'النتيجة جيد'],
  [/\bBien\b/g, 'جيد'],
  [/\bPass\b/g, 'مقبول'],
  [/\bTB\b/g, 'ممتاز'],
  [/\btotal\s*=\s*0/gi, 'المجموع يبدأ بالصفر'],
  [/\btotal\s*=\s*3/gi, 'المجموع يساوي ثلاثة'],
  [/\bset\(\)/gi, 'مجموعة فارغة'],
  [/\b\{\}/g, 'الأقواس المعقوفة الفارغة'],
  [/\b\[\]/g, 'قائمة فارغة'],
];

const SINGLE_TOKEN_MAP: Record<string, string> = {
  // List methods
  append: 'أبند',
  clear: 'كلير',
  copy: 'كوبي',
  count: 'كاونت',
  extend: 'إكستيند',
  index: 'إندكس',
  insert: 'إنسيرت',
  pop: 'بوب',
  remove: 'ريموف',
  reverse: 'ريفيرس',
  sort: 'سورت',
  // String methods
  upper: 'أبر',
  lower: 'لور',
  strip: 'ستريب',
  split: 'سبليت',
  join: 'جوين',
  replace: 'ريبليس',
  find: 'فايند',
  slice: 'التقطيع',
  slicing: 'التقطيع بالفهارس',
  // Dict methods (clean, natural Arabic phonetics!)
  keys: 'كيز',
  values: 'فاليوز',
  items: 'آيتمز',
  get: 'جِت',
  update: 'أبديت',
  // Set & tuple methods
  add: 'آد',
  union: 'يونيون',
  intersection: 'إنترسكشن',
  unpack: 'التفكيك',
  unpacking: 'تفكيك العناصر',
  // Keywords & types
  def: 'ديف',
  return: 'الإرجاع',
  for: 'فور',
  while: 'وايل',
  if: 'إِف',
  elif: 'إيليف',
  else: 'إلس',
  break: 'بريك',
  continue: 'كونتينيو',
  print: 'الطباعة',
  range: 'رينج',
  in: 'إن',
  list: 'قائمة',
  dict: 'قاموس',
  str: 'نص',
  int: 'عدد صحيح',
  set: 'مجموعة',
  tuple: 'توبل',
  tuples: 'توبل',
  iterable: 'كائن قابل للتكرار',
  immutable: 'غير قابل للتعديل',
  recursion: 'العودية',
  parameter: 'وسيط',
  parameters: 'مدخلات',
  none: 'القيمة الفارغة',
  true: 'صحيح',
  false: 'خطأ',
  // Errors
  valueerror: 'تجاوز القيمة',
  keyerror: 'عدم وجود المفتاح',
  indexerror: 'تجاوز حدود الفهرس',
  typeerror: 'عدم توافق النوع',
  recursionerror: 'امتلاء المكدس',
  // Values & variables
  sara: 'سارة',
  ali: 'علي',
  omar: 'عمر',
  mona: 'منى',
  zaid: 'زيد',
  lina: 'لينا',
  python: 'بايثون',
  java: 'جافا',
  hello: 'هيلو',
  nom: 'الاسم',
  age: 'العمر',
  ville: 'المدينة',
  note: 'العلامة',
  notes: 'العلامات',
  names: 'الأسماء',
  parts: 'الأجزاء',
  nums: 'الأرقام',
  point: 'النقطة',
  total: 'المجموع',
  stack: 'المكدس',
  val: 'القيمة',
  res: 'النتيجة',
  out: 'المخرج',
  sq: 'القائمة الجديدة',
  start: 'البداية',
  end: 'النهاية',
  fact: 'العاملي',
  double: 'المضاعفة',
  xyz: 'إكس واي زد',
  ll: 'إل إل',
  yth: 'واي تي إتش',
  x: 'إكس',
  y: 'واي',
  z: 'زد',
  d: 'دي',
  s: 'إس',
  u: 'يو',
  n: 'إن',
  i: 'آي',
  a: 'إيه',
  b: 'بي',
  t: 'تي',
  k: 'كي',
  v: 'في',
};

export function prepareArabicTextForSpeech(rawText: string): string {
  if (!rawText) return '';

  let text = rawText;

  // 1. Replace multi-word code/expression patterns cleanly
  for (const [pattern, replacement] of EXACT_PHRASE_REPLACEMENTS) {
    text = text.replace(pattern, ` ${replacement} `);
  }

  // 2. Replace comparison/math operators before stripping punctuation
  text = text
    .replace(/>=/g, ' أكبر من أو يساوي ')
    .replace(/<=/g, ' أقل من أو يساوي ')
    .replace(/==/g, ' يساوي ')
    .replace(/!=/g, ' لا يساوي ')
    .replace(/\+=/g, ' يزداد بمقدار ')
    .replace(/-=/g, ' ينقص بمقدار ')
    .replace(/[→➔]/g, '، فيصبح ')
    .replace(/←/g, '، فننتقل إلى ')
    .replace(/∪/g, ' اتحاد ')
    .replace(/∩/g, ' تقاطع ')
    .replace(/×/g, ' ضرب ')
    .replace(/>/g, ' أكبر من ')
    .replace(/</g, ' أقل من ')
    .replace(/=/g, ' يساوي ')
    .replace(/\+/g, ' زائد ')
    .replace(/\*/g, ' ضرب ')
    .replace(/\|/g, ' أو ')
    .replace(/&/g, ' مع ')
    .replace(/\[\s*\]/g, ' قائمة فارغة ')
    .replace(/\{\s*\}/g, ' أقواس فارغة ')
    .replace(/-\s*1\b/g, ' سالب واحد ');

  // 3. Replace remaining ASCII word tokens with smooth Arabic phonetics
  text = text.replace(/[A-Za-z][A-Za-z0-9_]*/g, (word) => {
    const key = word.toLowerCase();
    if (SINGLE_TOKEN_MAP[key]) return SINGLE_TOKEN_MAP[key];
    return '';
  });

  // 4. Strip noisy code punctuation and convert English commas to Arabic comma
  text = text
    .replace(/["'`«»()[\]{}_~^\\/#@]/g, ' ')
    .replace(/,/g, '، ')
    .replace(/\s*:\s*/g, '، ')
    .replace(/\s*؛\s*/g, '، ')
    .replace(/\s*—\s*/g, '، ')
    .replace(/\s*-\s*/g, ' ')
    // Smooth Arabic tatweel prefixes left over from code tokens (e.g. "بـ بايثون", "لـ جِت", "الـ توبل")
    .replace(/الـ\s+/g, 'ال')
    .replace(/بـ\s+/g, 'ب')
    .replace(/لـ\s+/g, 'ل');

  // 5. Collapse accidental duplicate Arabic words (avoid ASCII-only \b boundaries)
  text = text
    .replace(/الدالة\s+دالة/g, 'دالة')
    .replace(/قائمة\s+قائمة/g, 'قائمة')
    .replace(/مجموعة\s+مجموعة/g, 'مجموعة')
    .replace(/القيمة\s+القيمة\s+الفارغة/g, 'القيمة الفارغة')
    .replace(/القيمة\s+القيمة/g, 'القيمة')
    .replace(/دالة\s+دالة/g, 'دالة')
    .replace(/خطأ\s+خطأ/g, 'خطأ')
    .replace(/مفتاح\s+مفتاح/g, 'مفتاح')
    .replace(/تحقّق\s+من/g, 'تحقق من');

  // 6. Clean punctuation spacing
  text = text
    .replace(/([،.؟!])\s*\1+/g, '$1')
    .replace(/\s+([،.؟!])/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/^[،.\s]+/, '')
    .trim();

  return text;
}

/**
 * Selects the smoothest, most natural Modern Standard Arabic voice available
 * in the user's browser, avoiding harsh low-quality legacy voices.
 */
export function pickBestArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const arabicVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
  if (arabicVoices.length === 0) return null;

  const preferredPatterns = [
    /natural/i,
    /neural/i,
    /google/i,
    /online/i,
    /hamed|shakir|salma|zariyah|maged|tarik|laila|tala/i,
    /ar-sa/i,
    /ar-ae/i,
    /ar-eg/i,
    /ar-ma/i,
  ];

  const scored = arabicVoices
    .map((voice) => {
      let score = 0;
      const haystack = `${voice.name} ${voice.voiceURI} ${voice.lang}`;
      preferredPatterns.forEach((pattern, idx) => {
        if (pattern.test(haystack)) {
          score += (preferredPatterns.length - idx) * 10;
        }
      });
      if (!voice.localService) score += 15;
      return { voice, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]?.voice ?? arabicVoices[0];
}
