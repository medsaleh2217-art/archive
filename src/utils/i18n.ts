import type { MaterialCategory, UiLang } from '../types';

export interface UiDictionary {
  brandName: string;
  brandSubtitle: string;
  navHome: string;
  navMindMap: string;
  navFlashcards: string;
  navTestMe: string;
  addDocument: string;
  heroTitlePrefix: string;
  homeTitle: string;
  homeSubtitle: string;
  modulesDirectoryTitle: string;
  moduleGroupLabel: string;
  creditLabel: string;
  openSubjectLabel: string;
  backToHome: string;
  backToSubjectFiles: string;
  studyToolsTrigger: string;
  studyToolsHint: string;
  subjectAiHint: string;
  fabMenuHeader: string;
  toolMindmapSub: string;
  toolFlashcardsSub: string;
  toolTestMeSub: string;
  footerDesc: string;
  cohortFilterLabel: string;
  allCohorts: string;
  searchPlaceholder: string;
  searchSubjectsPlaceholder: string;
  catAll: string;
  catCours: string;
  catTd: string;
  catDevoir: string;
  catExamen: string;
  readInApp: string;
  downloadFile: string;
  moreActionsAria: string;
  editFile: string;
  editModalTitle: string;
  editSubmit: string;
  editFilePickerLabel: string;
  deleteFile: string;
  deleteFileAriaPrefix: string;
  deleteConfirmTitle: string;
  deleteConfirmDesc: string;
  deleteConfirmAction: string;
  deleteDeleting: string;
  deleteError: string;
  deleteAdminOnlyError: string;
  noMaterialsTitle: string;
  noMaterialsDesc: string;
  resetFilters: string;
  closeReader: string;
  mindMapTitle: string;
  mindMapGenerateAi: string;
  mindMapGenerating: string;
  mindMapHint: string;
  mindMapExpandAll: string;
  mindMapCollapseAll: string;
  flashcardsTitle: string;
  flashcardsGenerateAi: string;
  flashcardsGenerating: string;
  flashcardsFlipHint: string;
  flashcardsMarkMastered: string;
  flashcardsReviewAgain: string;
  flashcardsMasteredBadge: string;
  flashcardsPrev: string;
  flashcardsNext: string;
  testMeTitle: string;
  testMeModeBlanks: string;
  testMeModeBugFix: string;
  testMeGenerateAi: string;
  testMeGenerating: string;
  testMeCheckAnswer: string;
  testMeNextChallenge: string;
  testMeResetBlank: string;
  testMeWordBankTitle: string;
  testMeBuggyReferenceTitle: string;
  testMeCorrectTitle: string;
  testMeWrongTitle: string;
  testMeSourceLabel: string;
  testMeSolvedStatus: string;
  testMeTranslateToAr: string;
  testMeShowFrench: string;
  uploadModalTitle: string;
  uploadModuleLabel: string;
  uploadTitleLabel: string;
  uploadTitlePlaceholder: string;
  uploadCategoryLabel: string;
  uploadCohortLabel: string;
  uploadFilePickerLabel: string;
  uploadContentLabel: string;
  uploadContentPlaceholder: string;
  uploadSummaryLabel: string;
  uploadSummaryPlaceholder: string;
  uploadSubmit: string;
  uploadSubmitBatchPrefix: string;
  uploadAddMoreFiles: string;
  uploadBatchReadyHint: string;
  uploadBatchValidationError: string;
  uploadBatchRemoveItem: string;
  uploadCancel: string;
  uploadValidationError: string;
  uploadPdfProcessing: string;
  uploadPdfReady: string;
  uploadPdfSizeError: string;
  uploadPdfTypeError: string;
  uploadPdfValidationError: string;
  uploadImageProcessing: string;
  uploadImageReady: string;
  uploadImageSizeError: string;
  uploadImageTypeError: string;
  readerPdfUnavailable: string;
  readerImageUnavailable: string;
  readerCorruptedImageTitle: string;
  readerCorruptedImageDesc: string;
  readerReuploadImageBtn: string;
  readerImageZoomIn: string;
  readerImageZoomOut: string;
  readerImageRotate: string;
  readerImageReset: string;
  archiveStatusLabel: string;
  frenchCurriculumNotice: string;
  aiErrorPrefix: string;
  mindMapEmptyTitle: string;
  mindMapEmptyDesc: string;
  mindMapSourceCoursBadge: string;
  mindMapSourceTdFallbackBadge: string;
  mindMapReadyPromptTitle: string;
  mindMapReadyPromptDesc: string;
  mindMapDownload: string;
  mindMapZoomIn: string;
  mindMapZoomOut: string;
  mindMapResetView: string;
  testMeEmptyTitle: string;
  testMeEmptyDesc: string;
  testMeAddTdCta: string;
  testMeReadyTitle: string;
  testMeReadyDesc: string;
  flashcardsEmptyTitle: string;
  flashcardsEmptyDesc: string;
  flashcardsReadyTitle: string;
  flashcardsReadyDesc: string;
  postReadPromptTitle: string;
  postReadPromptDesc: string;
  postReadIdeasLabel: string;
  postReadIdeasPlaceholder: string;
  postReadExtractBtn: string;
  postReadExtracting: string;
  postReadAddTaskBtn: string;
  postReadDismissBtn: string;
  postReadSavedTitle: string;
  studyNotesSectionTitle: string;
  studyNotesEmpty: string;
  studyNotesDelete: string;
  navPlanner: string;
  plannerTitle: string;
  plannerSubtitle: string;
  plannerAddTaskTitle: string;
  plannerTaskTitlePlaceholder: string;
  plannerTaskDateLabel: string;
  plannerTaskTimeLabel: string;
  plannerTaskPriorityLabel: string;
  plannerTaskKindLabel: string;
  plannerPriorityHigh: string;
  plannerPriorityMedium: string;
  plannerPriorityNormal: string;
  plannerAddBtn: string;
  plannerAiSuggestBtn: string;
  plannerAiSuggesting: string;
  plannerFilterAll: string;
  plannerFilterToday: string;
  plannerFilterPending: string;
  plannerFilterCompleted: string;
  plannerEmptyTitle: string;
  plannerEmptyDesc: string;
  plannerDurationLabel: string;
  plannerTodayBadge: string;
  plannerFlexibleTime: string;
  pomodoroLabel: string;
  pomodoroStart: string;
  pomodoroPause: string;
  pomodoroReset: string;
  navPodcast: string;
  toolPodcastSub: string;
  podcastTitle: string;
  podcastSubtitle: string;
  podcastEngineLabel: string;
  podcastEngineMistral: string;
  podcastEngineGemini: string;
  podcastConnectedBadge: string;
  podcastKeyNeededBadge: string;
  podcastFocusLabel: string;
  podcastFocusPlaceholder: string;
  podcastGenerateBtn: string;
  podcastGenerating: string;
  podcastAudioGenerating: string;
  podcastGenerateAudioBtn: string;
  podcastBrowserReadBtn: string;
  podcastStopBrowserReadBtn: string;
  podcastEmptyTitle: string;
  podcastEmptyDesc: string;
  podcastAddFileCta: string;
  podcastReadyTitle: string;
  podcastReadyDesc: string;
  podcastTakeawaysTitle: string;
  podcastTranscriptTitle: string;
  podcastDownloadAudio: string;
  podcastTryGeminiFallback: string;
  podcastLangLabel: string;
  podcastLangAr: string;
  podcastLangFr: string;
  podcastGenerateAudioArBtn: string;
  podcastGenerateAudioFrBtn: string;
  podcastSpeakerProf: string;
  podcastSpeakerStudent: string;
  authSignInBtn: string;
  authSignOutBtn: string;
  authModalTitleSignIn: string;
  authModalTitleSignUp: string;
  authModalSubtitle: string;
  authTabSignIn: string;
  authTabSignUp: string;
  authGoogleBtn: string;
  authDividerOr: string;
  authNameLabel: string;
  authNamePlaceholder: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordPlaceholder: string;
  authForgotPassword: string;
  authResetSent: string;
  authSubmitSignIn: string;
  authSubmitSignUp: string;
  authErrorEmailDisabled: string;
  authErrorInvalidCreds: string;
  authErrorEmailInUse: string;
  authErrorWeakPassword: string;
  authErrorPopupClosed: string;
  profileMenuAria: string;
  profileLanguageLabel: string;
  profileResultsTitle: string;
  profileResultsSubtitle: string;
  adminBadge: string;
  adminPanelBtn: string;
  adminPanelTitle: string;
  adminPanelSubtitle: string;
  adminTabPending: string;
  adminTabAll: string;
  adminTabLogos: string;
  adminApproveBtn: string;
  adminRejectBtn: string;
  adminNoPendingTitle: string;
  adminNoPendingDesc: string;
  adminSyncLogosBtn: string;
  adminSyncingLogos: string;
  adminSyncLogosDone: string;
  adminChangeLogoBtn: string;
  adminMissingBinaryBadge: string;
  adminRecoverablePdfBadge: string;
  adminRecoverablePdfHint: string;
  adminRecoverBrowserBtn: string;
  adminSyncSingleBtn: string;
  adminFirebaseStoredBadge: string;
  adminLocalOnlyBadge: string;
  adminReuploadPdfHint: string;
  statusApproved: string;
  statusPending: string;
  statusRejected: string;
  uploadPendingNotice: string;
  uploadSubmittedPendingToast: string;
  uploadSubmittedApprovedToast: string;
  sourceSelectAll: string;
  sourceClearAll: string;
  sourceSelectedLabel: string;
  testMeSelectPromptTitle: string;
  testMeSelectPromptDesc: string;
  testMeStartSelectedBtn: string;
  testMeStartAllFallbackBtn: string;
  testMeChangeTdBtn: string;
  testMeSelectedTdsLabel: string;
  testMeViewSavedMatchingBtn: string;
  flashcardsSelectPromptTitle: string;
  flashcardsSelectPromptDesc: string;
  flashcardsGenerateSelectedBtn: string;
  flashcardsGenerateAllFallbackBtn: string;
  flashcardsChangeFilesBtn: string;
  flashcardsSelectedFilesLabel: string;
  flashcardsViewSavedBtn: string;
  questionCountLabel: string;
  flashcardCountLabel: string;
  customCountPlaceholder: string;
  questionsUnit: string;
  cardsUnit: string;
  prevChallengeAria: string;
  nextChallengeAria: string;
  mindMapSourcePickerLabel: string;
  mindMapChangeFilesBtn: string;
  podcastSourcePickerLabel: string;
  podcastChangeFilesBtn: string;
  podcastAskTitle: string;
  podcastAskPlaceholder: string;
  podcastAskBtn: string;
  podcastAsking: string;
  podcastAskEmptyHint: string;
  podcastAskReadReply: string;
  flashcardsRateHard: string;
  flashcardsRateMedium: string;
  flashcardsRateEasy: string;
  flashcardsHardHint: string;
  flashcardsMediumHint: string;
  flashcardsEasyHint: string;
  flashcardsFilterDue: string;
  flashcardsFilterAll: string;
  flashcardsDueCountLabel: string;
  flashcardsAllCaughtUp: string;
  sandboxTitle: string;
  sandboxOpenBtn: string;
  sandboxRunCodeBtn: string;
  sandboxRunning: string;
  sandboxResetBtn: string;
  sandboxRunInSandboxBtn: string;
  sandboxOutputLabel: string;
  sandboxSqlSeedNote: string;
  sandboxNoOutput: string;
  readinessSectionTitle: string;
  readinessScoreLabel: string;
  readinessUntestedLabel: string;
  readinessDueCardsLabel: string;
  readinessWeakTopicsLabel: string;
  readinessPracticeTdBtn: string;
  readinessReviewCardsBtn: string;
  readinessAllReadyBadge: string;
  cheatSheetBtn: string;
  cheatSheetModalTitle: string;
  cheatSheetSubtitle: string;
  cheatSheetPrintPdfBtn: string;
  cheatSheetDownloadMdBtn: string;
  cheatSheetNotesHeading: string;
  cheatSheetCardsHeading: string;
  cheatSheetChallengesHeading: string;
  cheatSheetMindMapHeading: string;
  cheatSheetEmptyHint: string;
  pwaInstallBtn: string;
  pwaInstalledBadge: string;
  pwaIosTitle: string;
  pwaIosSubtitle: string;
  pwaIosStep1: string;
  pwaIosStep2: string;
  pwaIosGotIt: string;
  pwaOfflineBanner: string;
  pomodoroPresetCustomLabel: string;
  pomodoroMinutesUnit: string;
  pomodoroHourUnit: string;
  pomodoroTestSoundBtn: string;
  pomodoroSoundOnLabel: string;
  pomodoroSoundMutedLabel: string;
  pomodoroTimeUpTitle: string;
  pomodoroTimeUpDesc: string;
  pomodoroDismissAlarmBtn: string;
  plannerTargetTypeLabel: string;
  plannerTargetGeneral: string;
  plannerTargetMaterial: string;
  plannerTargetTd: string;
  plannerTargetFlashcards: string;
  plannerTargetFileLabel: string;
  plannerTargetNoFiles: string;
  plannerNotifyToggleLabel: string;
  plannerNotifyBannerTitle: string;
  plannerNotifyEnableBtn: string;
  plannerNotifyTestBtn: string;
  plannerNotifyGrantedBadge: string;
  plannerNotifyDeniedHint: string;
  plannerNotifyUnsupportedHint: string;
  plannerOpenLinkedTargetBtn: string;
  plannerDismissReminderBtn: string;
  testMeModeMcq: string;
  testMeMcqChooseFormulaHint: string;
  testMeMcqChooseMeaningHint: string;
  raStudioBtn: string;
  raStudioSub: string;
  raStudioTitle: string;
  raStudioSubtitle: string;
  raExclusiveBadge: string;
  raTabLearn: string;
  raTabExamples: string;
  raTabPractice: string;
  raOpenStudioFromQuizBtn: string;
  pythonCourseBtn: string;
  pythonCourseSub: string;
  pythonTd2Btn: string;
  pythonTd2Sub: string;
  pythonCourseTitle: string;
  pythonCourseSubtitle: string;
  pythonCoursePlay: string;
  pythonCoursePause: string;
  pythonCourseReplay: string;
  pythonCourseAutoAdvance: string;
  pythonCourseSpeed: string;
  pythonCourseTrySandboxBtn: string;
  pythonCourseOpenFromQuizBtn: string;
}

const AR_DICT: UiDictionary = {
  brandName: 'DA2I Archive',
  brandSubtitle: 'المنصة الأكاديمية الذكية',
  navHome: 'المواد الدراسية',
  navMindMap: 'الخارطة الذهنية',
  navFlashcards: 'بطاقات المراجعة',
  navTestMe: 'اختبرني',
  addDocument: 'إضافة ملف',
  heroTitlePrefix: 'مقررات تخصص',
  homeTitle: 'مقررات تخصص DA2I',
  homeSubtitle: 'تصفح جميع مواد الدفعة مرتبة حسب الوحدات الجامعية. اختر أي مادة للوصول إلى ملفاتها ثم أدوات المراجعة والاختبار الذكية.',
  modulesDirectoryTitle: 'الوحدات والمواد (بالفرنسية)',
  moduleGroupLabel: 'الوحدة',
  creditLabel: 'الرصيد',
  openSubjectLabel: 'عرض الملفات',
  backToHome: 'العودة إلى قائمة المواد',
  backToSubjectFiles: 'العودة لملفات المادة',
  studyToolsTrigger: 'اختبرني وأدوات المراجعة',
  studyToolsHint: 'افتح أدوات الفهم والتدريب المستخرجة من ملفات هذه المادة',
  subjectAiHint: 'أدوات المراجعة الذكية متاحة أسفل الشاشة',
  fabMenuHeader: 'أدوات المادة الذكية',
  toolMindmapSub: 'مخطط مفاهيم المادة',
  toolFlashcardsSub: 'حفظ سريع وتفاعلي',
  toolTestMeSub: 'تحديات كود مستنتجة من الـ TD',
  footerDesc: 'منصة أرشفة ومراجعة مقررات تخصص DA2I',
  cohortFilterLabel: 'الدفعة / السنة',
  allCohorts: 'كل الدفعات',
  searchPlaceholder: 'ابحث في المحاضرات، التمارين (TD) أو الكود...',
  searchSubjectsPlaceholder: 'ابحث عن مادة (Python, Unix...)',
  catAll: 'الكل',
  catCours: 'Cours',
  catTd: 'TD',
  catDevoir: 'Devoir',
  catExamen: 'Examens',
  readInApp: 'قراءة هنا',
  downloadFile: 'تنزيل',
  moreActionsAria: 'خيارات الملف',
  editFile: 'تعديل',
  editModalTitle: 'تعديل بيانات الملف',
  editSubmit: 'حفظ التعديلات',
  editFilePickerLabel: 'تغيير الملف (اختياري) — PDF أو صورة (JPEG/PNG) أو نص أو كود',
  deleteFile: 'حذف',
  deleteFileAriaPrefix: 'حذف الملف',
  deleteConfirmTitle: 'تأكيد حذف الملف',
  deleteConfirmDesc: 'سيتم حذف هذا الملف نهائياً من الأرشيف ولن يمكن استرجاعه بعد الحذف.',
  deleteConfirmAction: 'حذف الملف',
  deleteDeleting: 'جاري الحذف...',
  deleteError: 'تعذر حذف الملف، يرجى المحاولة مرة أخرى.',
  deleteAdminOnlyError: 'فقط مدير الموقع يمكنه حذف الملفات.',
  noMaterialsTitle: 'لا توجد ملفات مطابقة لهذا البحث',
  noMaterialsDesc: 'جرّب تغيير التصنيف أو سنة الدفعة، أو أضف ملفاً جديداً لهذه المادة.',
  resetFilters: 'إعادة ضبط الفلاتر',
  closeReader: 'إغلاق القارئ',
  mindMapTitle: 'الخارطة الذهنية التفاعلية',
  mindMapGenerateAi: 'توليد خارطة بالذكاء الاصطناعي',
  mindMapGenerating: 'جاري بناء الخارطة الذهنية...',
  mindMapHint: 'اضغط على أي عقدة أو فرع لاستعراض التفاصيل والمصدر، أو لتوسيع الفروع بحركة تفاعلية.',
  mindMapExpandAll: 'توسيع الكل',
  mindMapCollapseAll: 'طي الكل',
  flashcardsTitle: 'بطاقات المراجعة',
  flashcardsGenerateAi: 'توليد بطاقات جديدة من الملفات',
  flashcardsGenerating: 'جاري إعداد البطاقات...',
  flashcardsFlipHint: 'اضغط لقلب البطاقة',
  flashcardsMarkMastered: 'أعرفها جيداً',
  flashcardsReviewAgain: 'مراجعة لاحقاً',
  flashcardsMasteredBadge: 'مُتقَن',
  flashcardsPrev: 'السابق',
  flashcardsNext: 'التالي',
  testMeTitle: 'أكمل البرنامج وصحّح الكود',
  testMeModeBlanks: 'أكمل البرنامج',
  testMeModeBugFix: 'صحّح الخطأ',
  testMeGenerateAi: 'تحدٍ جديد من الـ TD',
  testMeGenerating: 'جاري استنتاج التمرين...',
  testMeCheckAnswer: 'تحقق',
  testMeNextChallenge: 'التمرين التالي',
  testMeResetBlank: 'إعادة',
  testMeWordBankTitle: 'اختر القطع البرمجية لإكمال الفراغات:',
  testMeBuggyReferenceTitle: 'الكود الذي يحتوي على الخطأ (للتحليل):',
  testMeCorrectTitle: 'أحسنت! إجابة صحيحة',
  testMeWrongTitle: 'تحتاج مراجعة — إليك التفسير:',
  testMeSourceLabel: 'مستنتج من:',
  testMeSolvedStatus: 'مكتمل',
  testMeTranslateToAr: 'ترجمة للعربية',
  testMeShowFrench: 'الفرنسية (الأصل)',
  uploadModalTitle: 'إضافة ملف أو تمرين جديد للأرشيف',
  uploadModuleLabel: 'المادة',
  uploadTitleLabel: 'عنوان الملف (بالفرنسية)',
  uploadTitlePlaceholder: 'مثال: TD 04 : Piles et Files en Python',
  uploadCategoryLabel: 'التصنيف',
  uploadCohortLabel: 'الدفعة',
  uploadFilePickerLabel: 'اختيار ملف أو عدة ملفات (.pdf, .jpg, .jpeg, .png, .md, .txt, .py, .java, .sql)',
  uploadContentLabel: 'محتوى الدرس أو التمرين',
  uploadContentPlaceholder: 'الصق نص المحاضرة أو تمرين الـ TD أو الكود هنا...',
  uploadSummaryLabel: 'ملخص قصير للأفكار الأساسية',
  uploadSummaryPlaceholder: 'مثال: Exercices sur la récursivité et les piles.',
  uploadSubmit: 'حفظ في الأرشيف',
  uploadSubmitBatchPrefix: 'حفظ الملفات',
  uploadAddMoreFiles: 'إضافة ملفات أخرى',
  uploadBatchReadyHint: 'ملفات في قائمة الرفع',
  uploadBatchValidationError: 'يرجى التأكد من إدخال عنوان صالح وجاهزية جميع الملفات قبل الحفظ.',
  uploadBatchRemoveItem: 'إزالة من القائمة',
  uploadCancel: 'إلغاء',
  uploadValidationError: 'يرجى إدخال العنوان والمحتوى والملخص قبل الحفظ.',
  uploadPdfProcessing: 'جاري رفع ملف PDF...',
  uploadPdfReady: 'ملف PDF جاهز',
  uploadPdfSizeError: 'حجم ملف PDF يتجاوز الحد المسموح (15 ميغابايت).',
  uploadPdfTypeError: 'يرجى اختيار ملف بصيغة PDF صالحة.',
  uploadPdfValidationError: 'يرجى إدخال العنوان وإرفاق ملف PDF أو صورة أو كتابة المحتوى.',
  uploadImageProcessing: 'جاري تجهيز الصورة وحفظها...',
  uploadImageReady: 'الصورة جاهزة بدقتها الكاملة',
  uploadImageSizeError: 'حجم الصورة يتجاوز الحد المسموح (15 ميغابايت).',
  uploadImageTypeError: 'يرجى اختيار صورة صالحة بصيغة JPEG أو PNG أو WebP.',
  readerPdfUnavailable: 'تعذر عرض ملف PDF هنا، يمكنك تنزيله لقراءته.',
  readerImageUnavailable: 'تعذر عرض الصورة هنا لأن بياناتها غير متوفرة في هذا المتصفح أو الخادم.',
  readerCorruptedImageTitle: 'هذه الصورة محفوظة بصيغة نصية تالفة من رفع سابق',
  readerCorruptedImageDesc: 'تم رفع هذا الملف قبل تفعيل دعم الصور في المنصة، مما أدى لحفظ بيانات الصورة كرموز نصية غير مقروءة. لعرض الصورة بوضوح وقراءتها بالذكاء الاصطناعي، يرجى تعديل الملف وإعادة رفع الصورة الأصلية.',
  readerReuploadImageBtn: 'إعادة رفع الصورة الآن',
  readerImageZoomIn: 'تكبير',
  readerImageZoomOut: 'تصغير',
  readerImageRotate: 'تدوير 90°',
  readerImageReset: 'إعادة الضبط',
  archiveStatusLabel: 'أرشيف دفعة DA2I · وصول مباشر بدون تسجيل دخول',
  frenchCurriculumNotice: 'تخصص DA2I — واجهة الموقع بالعربية، بينما أسماء المواد والملفات بالفرنسية وفق نظام الجامعة.',
  aiErrorPrefix: 'تعذر الاتصال بخدمة الذكاء الاصطناعي:',
  mindMapEmptyTitle: 'لا يمكن استخلاص الخارطة الذهنية بدون ملفات',
  mindMapEmptyDesc: 'الخارطة الذهنية تُستخلص حصراً من ملفات الدرس (Cours) المرفوعة في هذه المادة، أو من ملفات الـ TD عند عدم توفر Cours. أضف ملف Cours أو TD أولاً.',
  mindMapSourceCoursBadge: 'مستخلصة من Cours المادة',
  mindMapSourceTdFallbackBadge: 'مستخلصة من TD المادة (لعدم توفر Cours)',
  mindMapReadyPromptTitle: 'جاهز لاستخلاص الخارطة الذهنية بالفرنسية',
  mindMapReadyPromptDesc: 'اضغط لاستخلاص مفاهيم هذه المادة مباشرة من الملفات المرفوعة بصيغة تفاعلية تبدأ بعنوان المادة.',
  mindMapDownload: 'تنزيل الخارطة',
  mindMapZoomIn: 'تكبير',
  mindMapZoomOut: 'تصغير',
  mindMapResetView: 'توسيط العرض',
  testMeEmptyTitle: 'لا توجد ملفات TD مضافة لهذه المادة بعد',
  testMeEmptyDesc: 'اختبارات «اختبرني» تُبنى حصراً من ملفات الـ TD المرفوعة لتكون مطابقة تماماً لطرق الحل والأفكار في الـ TD.',
  testMeAddTdCta: 'إضافة ملف TD',
  testMeReadyTitle: 'استخلاص تمرين تفاعلي من الـ TD',
  testMeReadyDesc: 'سيقوم النظام بتحليل ملفات الـ TD المرفوعة واستنتاج تمرين يطابق نفس طريقة الحل والأكواد الموجودة فيها.',
  flashcardsEmptyTitle: 'لا توجد ملفات مضافة لهذه المادة بعد',
  flashcardsEmptyDesc: 'بطاقات المراجعة تُستخلص فقط من الملفات التي ترفعها داخل المادة. أضف ملفاً أولاً.',
  flashcardsReadyTitle: 'توليد بطاقات المراجعة من ملفات المادة',
  flashcardsReadyDesc: 'اضغط لتحويل الأفكار الأساسية في الملفات المرفوعة إلى بطاقات حفظ سريعة.',
  postReadPromptTitle: 'هل خرجت بأفكار تريد استخلاصها وتنظيمها؟',
  postReadPromptDesc: 'يمكنك كتابة ملاحظاتك السريعة أو طلب استخلاص أهم أفكار هذا الملف بالذكاء الاصطناعي وحفظها للمراجعة.',
  postReadIdeasLabel: 'أفكارك أو أسئلتك حول الملف (اختياري)',
  postReadIdeasPlaceholder: 'اكتب أي فكرة، قاعدة، أو نقطة تريد من الذكاء الاصطناعي ترتيبها وشرحها لك...',
  postReadExtractBtn: 'استخلاص وتنظيم الأفكار بالـ AI',
  postReadExtracting: 'جاري استخلاص الأفكار...',
  postReadAddTaskBtn: 'إضافة مهمة في الجدول',
  postReadDismissBtn: 'لاحقاً',
  postReadSavedTitle: 'تم استخلاص الأفكار وحفظها في ملخصات المادة',
  studyNotesSectionTitle: 'أفكاري وملخصاتي المستخلصة',
  studyNotesEmpty: 'لم تحفظ أي ملخصات مستخلصة لهذه المادة بعد.',
  studyNotesDelete: 'حذف الملاحظة',
  navPlanner: 'جدول المهام',
  plannerTitle: 'جدول مهام المراجعة',
  plannerSubtitle: 'رتّب خطة مراجعتك اليومية للمواد والتمارين مع مؤقت تركيز مدمج.',
  plannerAddTaskTitle: 'إضافة مهمة مراجعة جديدة',
  plannerTaskTitlePlaceholder: 'مثال: مراجعة Cours 01 وحل تمرين TD 02',
  plannerTaskDateLabel: 'التاريخ',
  plannerTaskTimeLabel: 'الوقت (اختياري)',
  plannerTaskPriorityLabel: 'الأولوية',
  plannerTaskKindLabel: 'نوع المراجعة',
  plannerPriorityHigh: 'عالية',
  plannerPriorityMedium: 'متوسطة',
  plannerPriorityNormal: 'عادية',
  plannerAddBtn: 'إضافة للجدول',
  plannerAiSuggestBtn: 'اقتراح خطة مراجعة من ملفاتك',
  plannerAiSuggesting: 'جاري إعداد الخطة...',
  plannerFilterAll: 'الكل',
  plannerFilterToday: 'اليوم',
  plannerFilterPending: 'قيد الانتظار',
  plannerFilterCompleted: 'المكتملة',
  plannerEmptyTitle: 'لا توجد مهام مراجعة في هذا القسم',
  plannerEmptyDesc: 'أضف مهمة مراجعة جديدة أعلاه لتنظيم وقتك بين المواد.',
  plannerDurationLabel: 'المدة',
  plannerTodayBadge: 'اليوم',
  plannerFlexibleTime: 'وقت مرن',
  pomodoroLabel: 'مؤقت التركيز',
  pomodoroStart: 'ابدأ',
  pomodoroPause: 'إيقاف مؤقت',
  pomodoroReset: 'إعادة',
  navPodcast: 'بودكاست المادة',
  toolPodcastSub: 'شرح صوتي ومرئي معمّق عبر Mistral AI',
  podcastTitle: 'استوديو بودكاست الشرح المعمّق',
  podcastSubtitle: 'حوار صوتي وشرائح شرح معمّقة مستخلصة من ملفات المادة عبر Mistral AI.',
  podcastEngineLabel: 'محرك التوليد:',
  podcastEngineMistral: 'Mistral AI',
  podcastEngineGemini: 'المحرك المدمج (Gemini)',
  podcastConnectedBadge: 'متصل',
  podcastKeyNeededBadge: 'يتطلب MISTRAL_API_KEY في الأسرار',
  podcastFocusLabel: 'محور أو نقطة تريد التعمّق فيها (اختياري)',
  podcastFocusPlaceholder: 'مثال: اشرح بالتفصيل الفروقات بين العمليات والخيوط أو تمارين الـ TD...',
  podcastGenerateBtn: 'توليد البودكاست والشرح المعمّق',
  podcastGenerating: 'جاري إعداد البودكاست والشرح...',
  podcastAudioGenerating: 'جاري تركيب الصوت المزدوج...',
  podcastGenerateAudioBtn: 'توليد الصوت المزدوج (WAV)',
  podcastBrowserReadBtn: 'تشغيل صوتي فوري',
  podcastStopBrowserReadBtn: 'إيقاف الصوت',
  podcastEmptyTitle: 'أضف ملفات للمادة لتوليد البودكاست',
  podcastEmptyDesc: 'البودكاست والشرح المعمّق يُنشآن حصراً من ملفات الدروس والتمارين المرفوعة داخل هذه المادة.',
  podcastAddFileCta: 'إضافة ملف للمادة',
  podcastReadyTitle: 'استعد لحلقة شرح معمّقة للمادة',
  podcastReadyDesc: 'اختر محرك الذكاء الاصطناعي واضغط لتوليد حوار صوتي بين أستاذ وطالب مع شرائح عرض متزامنة.',
  podcastTakeawaysTitle: 'أهم خلاصات ونقاط الامتحان',
  podcastTranscriptTitle: 'مسار الحلقة والشرائح التفاعلية',
  podcastDownloadAudio: 'تنزيل الصوت (WAV)',
  podcastTryGeminiFallback: 'التجربة الآن بالمحرك المدمج (Gemini)',
  podcastLangLabel: 'لغة البودكاست:',
  podcastLangAr: 'العربية',
  podcastLangFr: 'Français (الفرنسية)',
  podcastGenerateAudioArBtn: 'توليد الصوت بالعربية (WAV)',
  podcastGenerateAudioFrBtn: 'توليد الصوت بالفرنسية (WAV)',
  podcastSpeakerProf: 'الأستاذ',
  podcastSpeakerStudent: 'الطالب',
  authSignInBtn: 'تسجيل الدخول',
  authSignOutBtn: 'خروج',
  authModalTitleSignIn: 'تسجيل الدخول لإضافة الملفات',
  authModalTitleSignUp: 'إنشاء حساب جديد',
  authModalSubtitle: 'تصفح الملفات متاح للجميع، لكن إضافة ملفات جديدة تتطلب تسجيل الدخول ليتمكن المدير من مراجعتها.',
  authTabSignIn: 'تسجيل الدخول',
  authTabSignUp: 'إنشاء حساب',
  authGoogleBtn: 'المتابعة بحساب جوجل (Google)',
  authDividerOr: 'أو عبر البريد الإلكتروني',
  authNameLabel: 'الاسم الكامل',
  authNamePlaceholder: 'مثال: محمد صالح',
  authEmailLabel: 'البريد الإلكتروني',
  authEmailPlaceholder: 'student@example.com',
  authPasswordLabel: 'كلمة المرور',
  authPasswordPlaceholder: '6 أحرف على الأقل',
  authForgotPassword: 'نسيت كلمة المرور؟',
  authResetSent: 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.',
  authSubmitSignIn: 'دخول بالبريد الإلكتروني',
  authSubmitSignUp: 'إنشاء الحساب',
  authErrorEmailDisabled: 'تسجيل الدخول بالبريد الإلكتروني وكلمة المرور غير مفعّل بعد في Firebase Authentication — فعّله من لوحة Firebase أو استخدم جوجل الآن.',
  authErrorInvalidCreds: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  authErrorEmailInUse: 'هذا البريد الإلكتروني مسجل مسبقاً. جرّب تسجيل الدخول.',
  authErrorWeakPassword: 'كلمة المرور ضعيفة جداً (يجب أن تكون 6 أحرف على الأقل).',
  authErrorPopupClosed: 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.',
  profileMenuAria: 'الملف الشخصي والإعدادات',
  profileLanguageLabel: 'اللغة',
  profileResultsTitle: 'رابط النتائج وأماكن الامتحانات',
  profileResultsSubtitle: 'معرفة نتائج الكلية وقاعة الاختبار',
  adminBadge: 'مدير الموقع',
  adminPanelBtn: 'لوحة الإدارة',
  adminPanelTitle: 'لوحة إدارة المنصة واعتماد الملفات',
  adminPanelSubtitle: 'مراجعة طلبات رفع الملفات الجديدة، إدارة الأرشيف، وحفظ الملفات والشعارات في Firebase.',
  adminTabPending: 'بانتظار الموافقة',
  adminTabAll: 'كل الملفات',
  adminTabLogos: 'شعارات المواد و Firebase',
  adminApproveBtn: 'موافقة ونشر',
  adminRejectBtn: 'رفض / إلغاء',
  adminNoPendingTitle: 'لا توجد ملفات بانتظار المراجعة حالياً',
  adminNoPendingDesc: 'كل الملفات المرفوعة من الطلبة تمت مراجعتها. ستظهر هنا أي مشاركة جديدة تلقائياً.',
  adminSyncLogosBtn: 'حفظ كل الشعارات والملفات المتاحة في Firebase',
  adminSyncingLogos: 'جاري المزامنة مع Firebase...',
  adminSyncLogosDone: 'تم حفظ الشعارات والملفات المتاحة في Firebase Firestore بنجاح.',
  adminChangeLogoBtn: 'تغيير الشعار',
  adminMissingBinaryBadge: 'نسخة PDF مفقودة من الخادم والمتصفح — أعد رفعها لحفظها في Firebase',
  adminRecoverablePdfBadge: 'موجود في ذاكرة هذا المتصفح — جاهز للرفع التلقائي إلى Firebase',
  adminRecoverablePdfHint: 'تم العثور على ملفات PDF محفوظة داخل ذاكرة هذا المتصفح (IndexedDB)! اضغط على الزر لاستردادها ورفعها إلى Firebase تلقائياً دون البحث عنها في جهازك.',
  adminRecoverBrowserBtn: 'استرداد وحفظ في Firebase الآن',
  adminSyncSingleBtn: 'رفع إلى Firebase',
  adminFirebaseStoredBadge: 'مخزّن في Firebase',
  adminLocalOnlyBadge: 'محلي فقط (غير مزامن)',
  adminReuploadPdfHint: 'ملاحظة: ملفات PDF القديمة التي لم تعد على الخادم المؤقت ولا في ذاكرة هذا المتصفح تحتاج لإعادة رفعها (أو فتح الموقع من المتصفح الذي رُفعت منه أول مرة والضغط على زر المزامنة).',
  statusApproved: 'منشور',
  statusPending: 'بانتظار موافقة المدير',
  statusRejected: 'مرفوض',
  uploadPendingNotice: 'سيُرسل هذا الملف إلى مدير الموقع للمراجعة والموافقة قبل نشره لجميع الطلبة.',
  uploadSubmittedPendingToast: 'تم رفع الملف بنجاح وإرساله لمراجعة مدير الموقع قبل النشر.',
  uploadSubmittedApprovedToast: 'تم رفع الملف ونشره مباشرة في الأرشيف وحفظه في Firebase.',
  sourceSelectAll: 'تحديد الكل',
  sourceClearAll: 'مسح التحديد',
  sourceSelectedLabel: 'محدد',
  testMeSelectPromptTitle: 'في أي ملف TD تريد أن تُختبر؟',
  testMeSelectPromptDesc: 'اختر ملف TD واحداً أو اثنين أو حددها جميعاً، أو ابدأ مباشرة لاختبارك في كل ملفات الـ TD.',
  testMeStartSelectedBtn: 'ابدأ الاختبار من المحدد',
  testMeStartAllFallbackBtn: 'اختبار من جميع ملفات الـ TD',
  testMeChangeTdBtn: 'تغيير ملفات الـ TD',
  testMeSelectedTdsLabel: 'الاختبار من:',
  testMeViewSavedMatchingBtn: 'عرض التمارين المحفوظة لهذا الاختيار',
  flashcardsSelectPromptTitle: 'من أي ملفات تريد توليد بطاقات المراجعة؟',
  flashcardsSelectPromptDesc: 'اختر ملفاً واحداً أو ملفين أو حدد الكل لاستخراج البطاقات منها، أو أنشئها من جميع ملفات المادة.',
  flashcardsGenerateSelectedBtn: 'توليد البطاقات من المحدد',
  flashcardsGenerateAllFallbackBtn: 'توليد من جميع الملفات',
  flashcardsChangeFilesBtn: 'تغيير الملفات المختارة',
  flashcardsSelectedFilesLabel: 'البطاقات من:',
  flashcardsViewSavedBtn: 'عرض البطاقات المحفوظة',
  questionCountLabel: 'كم عدد الأسئلة التي تريد توليدها؟',
  flashcardCountLabel: 'كم عدد البطاقات التي تريد توليدها؟',
  customCountPlaceholder: 'أو عدد آخر',
  questionsUnit: 'أسئلة',
  cardsUnit: 'بطاقات',
  prevChallengeAria: 'السؤال السابق',
  nextChallengeAria: 'السؤال التالي',
  mindMapSourcePickerLabel: 'اختر ملفات Cours أو TD لبناء الخارطة الذهنية:',
  mindMapChangeFilesBtn: 'تغيير الملفات',
  podcastSourcePickerLabel: 'اختر الملفات التي يرتكز عليها البودكاست:',
  podcastChangeFilesBtn: 'تغيير الملفات',
  podcastAskTitle: 'اسأل سؤالاً سريعاً داخل البودكاست',
  podcastAskPlaceholder: 'اسأل عن فكرة ذُكرت في الحلقة أو اطلب مثالاً مبسطاً...',
  podcastAskBtn: 'إرسال السؤال',
  podcastAsking: 'جاري الإجابة...',
  podcastAskEmptyHint: 'اطرح أي سؤال حول ما سمعته وسيشرحه لك الأستاذ الفوري من نفس الملفات.',
  podcastAskReadReply: 'استمع للرد',
  flashcardsRateHard: 'صعب',
  flashcardsRateMedium: 'متوسط',
  flashcardsRateEasy: 'سهل',
  flashcardsHardHint: 'إعادة قريباً',
  flashcardsMediumHint: '١–٣ أيام',
  flashcardsEasyHint: 'مُتقَن (+٤ أيام)',
  flashcardsFilterDue: 'المستحقة الآن',
  flashcardsFilterAll: 'كل البطاقات',
  flashcardsDueCountLabel: 'مستحقة للمراجعة',
  flashcardsAllCaughtUp: 'ممتاز! أكملت جميع البطاقات المستحقة الآن.',
  sandboxTitle: 'مختبر تشغيل الكود الفوري (Python / SQL)',
  sandboxOpenBtn: 'مختبر الكود',
  sandboxRunCodeBtn: 'تشغيل الكود',
  sandboxRunning: 'جاري التنفيذ...',
  sandboxResetBtn: 'استعادة النموذج',
  sandboxRunInSandboxBtn: 'تشغيل في المختبر',
  sandboxOutputLabel: 'نتيجة التنفيذ',
  sandboxSqlSeedNote: 'جداول تجريبية جاهزة: etudiants, modules, notes (أو أنشئ جداولك بـ CREATE TABLE)',
  sandboxNoOutput: 'تم التنفيذ بنجاح بدون مخرجات نصية.',
  readinessSectionTitle: 'مؤشر الجاهزية للامتحان',
  readinessScoreLabel: 'الجاهزية',
  readinessUntestedLabel: 'ملفات لم تُختبر بعد',
  readinessDueCardsLabel: 'بطاقات مستحقة',
  readinessWeakTopicsLabel: 'نقاط تحتاج تركيزاً:',
  readinessPracticeTdBtn: 'تدرّب الآن',
  readinessReviewCardsBtn: 'راجع البطاقات',
  readinessAllReadyBadge: 'جاهزية ممتازة',
  cheatSheetBtn: 'ورقة المراجعة (PDF)',
  cheatSheetModalTitle: 'ورقة المراجعة المركّزة للطباعة (Cheat Sheet)',
  cheatSheetSubtitle: 'تجمع أهم ملخصاتك والبطاقات الصعبة وأفكار التمارين في صفحة واحدة جاهزة للطباعة أو الحفظ كـ PDF.',
  cheatSheetPrintPdfBtn: 'طباعة / حفظ كـ PDF',
  cheatSheetDownloadMdBtn: 'تنزيل Markdown',
  cheatSheetNotesHeading: 'أفكاري وملخصاتي',
  cheatSheetCardsHeading: 'بطاقات تحتاج تثبيتاً',
  cheatSheetChallengesHeading: 'أنماط الكود والأخطاء الشائعة',
  cheatSheetMindMapHeading: 'هيكل مفاهيم المادة',
  cheatSheetEmptyHint: 'أضف ملخصات أو بطاقات أو اختبر نفسك في هذه المادة لتتجمع تلقائياً هنا.',
  pwaInstallBtn: 'تثبيت التطبيق',
  pwaInstalledBadge: 'مثبّت كتطبيق',
  pwaIosTitle: 'تثبيت تطبيق DA2I Archive',
  pwaIosSubtitle: 'ثبّت المنصة على شاشة هاتفك الرئيسية للوصول السريع مثل التطبيقات.',
  pwaIosStep1: 'اضغط على أيقونة المشاركة (Share) في شريط المتصفح السفلي.',
  pwaIosStep2: 'اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen) ثم اضغط إضافة.',
  pwaIosGotIt: 'فهمت',
  pwaOfflineBanner: 'أنت تتصفح الآن بدون اتصال بالإنترنت — البيانات المحفوظة محلياً متاحة.',
  pomodoroPresetCustomLabel: 'مخصص',
  pomodoroMinutesUnit: 'د',
  pomodoroHourUnit: 'ساعة',
  pomodoroTestSoundBtn: 'تجربة الرنين',
  pomodoroSoundOnLabel: 'الصوت مفعّل',
  pomodoroSoundMutedLabel: 'مكتوم',
  pomodoroTimeUpTitle: 'انتهى وقت جلسة التركيز!',
  pomodoroTimeUpDesc: 'أحسنت! يمكنك أخذ استراحة قصيرة أو بدء جلسة مراجعة جديدة.',
  pomodoroDismissAlarmBtn: 'إيقاف الرنين',
  plannerTargetTypeLabel: 'ما الذي تريد مراجعته؟',
  plannerTargetGeneral: 'مهمة عامة',
  plannerTargetMaterial: 'ملف محدد',
  plannerTargetTd: 'تمرين TD محدد',
  plannerTargetFlashcards: 'بطاقات المراجعة',
  plannerTargetFileLabel: 'اختر الملف أو الـ TD المستهدف',
  plannerTargetNoFiles: 'لا توجد ملفات مطابقة في هذه المادة بعد',
  plannerNotifyToggleLabel: 'إرسال إشعار على شاشة الجهاز عند حلول الوقت',
  plannerNotifyBannerTitle: 'إشعارات المراجعة على شاشة الجهاز',
  plannerNotifyEnableBtn: 'تفعيل إشعارات الجهاز',
  plannerNotifyTestBtn: 'تجربة إشعار الآن',
  plannerNotifyGrantedBadge: 'الإشعارات مفعّلة على هذا الجهاز',
  plannerNotifyDeniedHint: 'الإشعارات محظورة من إعدادات المتصفح لهذه الصفحة — فعّلها من أيقونة القفل بجانب الرابط، وستظل التنبيهات الصوتية تعمل داخل الموقع.',
  plannerNotifyUnsupportedHint: 'هذا المتصفح لا يدعم إشعارات النظام؛ ستظهر التنبيهات الصوتية والمرئية داخل المنصة.',
  plannerOpenLinkedTargetBtn: 'افتح للمراجعة الآن',
  plannerDismissReminderBtn: 'تم',
  testMeModeMcq: 'اختيار من متعدد (QCM)',
  testMeMcqChooseFormulaHint: 'اختر عبارة الجبر العلائقي أو الصيغة الصحيحة المطابقة للسؤال:',
  testMeMcqChooseMeaningHint: 'أي سؤال أو معنى تمثّله العبارة المعروضة؟',
  raStudioBtn: 'الجبر العلائقي',
  raStudioSub: 'ميزة خاصة بـ Bases de données لتعلّم الكتابة خطوة بخطوة',
  raStudioTitle: 'مختبر تعلّم الجبر العلائقي',
  raStudioSubtitle: 'تعلّم كتابة عبارات الجبر العلائقي من الداخل إلى الخارج بخطوات بسيطة، مع أمثلة محلولة ومحرر تفاعلي يعرض الصيغة رياضياً فوراً.',
  raExclusiveBadge: 'خاص بمادة Base de données فقط',
  raTabLearn: 'طريقة الكتابة بسهولة',
  raTabExamples: 'أمثلة محلولة',
  raTabPractice: 'طبّق بنفسك',
  raOpenStudioFromQuizBtn: 'تعلّم طريقة الكتابة خطوة بخطوة',
  pythonCourseBtn: 'كورس بايثون التفاعلي',
  pythonCourseSub: 'ميزة خاصة بـ Python لتعلّم جميع الأساسيات بالرسوم المتحركة',
  pythonTd2Btn: 'حلول TD 2 بالصوت',
  pythonTd2Sub: 'شرح TD 2 بالصوت والصورة: حل الأستاذ أولاً ثم طريقة بديلة',
  pythonCourseTitle: 'كورس بايثون التفاعلي بالرسوم المتحركة',
  pythonCourseSubtitle: 'شاهد كيف تتحرك القوائم والنصوص والقواميس والحلقات والدوال داخل الذاكرة خطوةً بخطوة لتسريع الفهم والمراجعة قبل الامتحان.',
  pythonCoursePlay: 'تشغيل',
  pythonCoursePause: 'إيقاف',
  pythonCourseReplay: 'إعادة',
  pythonCourseAutoAdvance: 'انتقال تلقائي',
  pythonCourseSpeed: 'السرعة',
  pythonCourseTrySandboxBtn: 'جرّب الكود مباشرة',
  pythonCourseOpenFromQuizBtn: 'افتح كورس بايثون التفاعلي',
};

const FR_DICT: UiDictionary = {
  brandName: 'DA2I Archive',
  brandSubtitle: 'Espace Académique Intelligent',
  navHome: 'Matières',
  navMindMap: 'Carte mentale',
  navFlashcards: 'Flashcards',
  navTestMe: 'Testez-moi',
  addDocument: 'Ajouter un fichier',
  heroTitlePrefix: 'Matières de la filière',
  homeTitle: 'Programme DA2I',
  homeSubtitle: 'Retrouvez toutes les matières organisées par module universitaire. Ouvrez une matière pour consulter ses supports et lancer vos révisions.',
  modulesDirectoryTitle: 'Modules & Matières DA2I',
  moduleGroupLabel: 'Module',
  creditLabel: 'Crédits',
  openSubjectLabel: 'Voir les fichiers',
  backToHome: 'Retour aux matières',
  backToSubjectFiles: 'Retour aux fichiers',
  studyToolsTrigger: 'Testez-moi & Outils d’étude',
  studyToolsHint: 'Accédez à la carte mentale, aux flashcards et aux défis de code tirés des TD',
  subjectAiHint: 'Outils de révision IA disponibles en bas de l’écran',
  fabMenuHeader: 'Outils IA de la matière',
  toolMindmapSub: 'Schéma des concepts clés',
  toolFlashcardsSub: 'Révision active rapide',
  toolTestMeSub: 'Défis de code tirés des TD',
  footerDesc: 'Plateforme d’archivage et de révision de la filière DA2I',
  cohortFilterLabel: 'Promotion',
  allCohorts: 'Toutes les promos',
  searchPlaceholder: 'Rechercher un cours, TD, devoir ou notion...',
  searchSubjectsPlaceholder: 'Filtrer une matière (Python, Unix, JavaSE)...',
  catAll: 'Tout',
  catCours: 'Cours',
  catTd: 'TD',
  catDevoir: 'Devoir',
  catExamen: 'Examens',
  readInApp: 'Lire ici',
  downloadFile: 'Télécharger',
  moreActionsAria: 'Actions du fichier',
  editFile: 'Modifier',
  editModalTitle: 'Modifier le document',
  editSubmit: 'Enregistrer les modifications',
  editFilePickerLabel: 'Remplacer le fichier (optionnel) — PDF, image (JPEG/PNG), texte ou code',
  deleteFile: 'Supprimer',
  deleteFileAriaPrefix: 'Supprimer le fichier',
  deleteConfirmTitle: 'Confirmer la suppression',
  deleteConfirmDesc: 'Ce fichier sera définitivement supprimé de l’archive. Cette action est irréversible.',
  deleteConfirmAction: 'Supprimer le fichier',
  deleteDeleting: 'Suppression...',
  deleteError: 'Impossible de supprimer le fichier. Veuillez réessayer.',
  deleteAdminOnlyError: 'Seul l’administrateur peut supprimer un fichier.',
  noMaterialsTitle: 'Aucun document trouvé',
  noMaterialsDesc: 'Modifiez les filtres de catégorie ou de promotion, ou ajoutez un nouveau fichier.',
  resetFilters: 'Réinitialiser',
  closeReader: 'Fermer le lecteur',
  mindMapTitle: 'Carte mentale interactive',
  mindMapGenerateAi: 'Générer une carte par IA',
  mindMapGenerating: 'Génération de la carte mentale...',
  mindMapHint: 'Cliquez sur un nœud ou une branche pour explorer la fiche source et animer l’arborescence.',
  mindMapExpandAll: 'Tout déplier',
  mindMapCollapseAll: 'Tout replier',
  flashcardsTitle: 'Cartes de révision',
  flashcardsGenerateAi: 'Générer des cartes par IA',
  flashcardsGenerating: 'Création des flashcards...',
  flashcardsFlipHint: 'Cliquer pour retourner',
  flashcardsMarkMastered: 'Maîtrisée',
  flashcardsReviewAgain: 'À revoir',
  flashcardsMasteredBadge: 'Acquis',
  flashcardsPrev: 'Précédent',
  flashcardsNext: 'Suivant',
  testMeTitle: 'Compléter et corriger le code',
  testMeModeBlanks: 'Compléter le code',
  testMeModeBugFix: 'Corriger le bug',
  testMeGenerateAi: 'Nouveau défi depuis les TD',
  testMeGenerating: 'Analyse des TD en cours...',
  testMeCheckAnswer: 'Vérifier',
  testMeNextChallenge: 'Défi suivant',
  testMeResetBlank: 'Réinitialiser',
  testMeWordBankTitle: 'Touchez les blocs pour compléter le code :',
  testMeBuggyReferenceTitle: 'Code erroné initial (à analyser) :',
  testMeCorrectTitle: 'Bravo ! Réponse exacte',
  testMeWrongTitle: 'À corriger — Explication :',
  testMeSourceLabel: 'Déduit de :',
  testMeSolvedStatus: 'Validé',
  testMeTranslateToAr: 'ترجمة للعربية',
  testMeShowFrench: 'Français (original)',
  uploadModalTitle: 'Ajouter un document à l’archive',
  uploadModuleLabel: 'Matière',
  uploadTitleLabel: 'Titre du document',
  uploadTitlePlaceholder: 'Ex : TD 04 : Piles et Files en Python',
  uploadCategoryLabel: 'Catégorie',
  uploadCohortLabel: 'Promotion',
  uploadFilePickerLabel: 'Importer un ou plusieurs fichiers (.pdf, .jpg, .jpeg, .png, .md, .txt, .py, .java, .sql)',
  uploadContentLabel: 'Contenu du cours ou TD',
  uploadContentPlaceholder: 'Collez le texte du cours, l’énoncé de TD ou le code ici...',
  uploadSummaryLabel: 'Résumé des notions clés',
  uploadSummaryPlaceholder: 'Ex : Exercices sur la récursivité et les piles.',
  uploadSubmit: 'Enregistrer',
  uploadSubmitBatchPrefix: 'Enregistrer tout',
  uploadAddMoreFiles: 'Ajouter d’autres fichiers',
  uploadBatchReadyHint: 'fichiers sélectionnés',
  uploadBatchValidationError: 'Veuillez vérifier que chaque fichier possède un titre et est prêt.',
  uploadBatchRemoveItem: 'Retirer',
  uploadCancel: 'Annuler',
  uploadValidationError: 'Veuillez renseigner le titre, le contenu et le résumé.',
  uploadPdfProcessing: 'Envoi du fichier PDF...',
  uploadPdfReady: 'Fichier PDF prêt',
  uploadPdfSizeError: 'Le fichier PDF dépasse la limite autorisée (15 Mo).',
  uploadPdfTypeError: 'Veuillez sélectionner un fichier PDF valide.',
  uploadPdfValidationError: 'Veuillez renseigner le titre et joindre un PDF, une image ou saisir un contenu.',
  uploadImageProcessing: 'Préparation de l’image...',
  uploadImageReady: 'Image prête en haute qualité',
  uploadImageSizeError: 'L’image dépasse la limite autorisée (15 Mo).',
  uploadImageTypeError: 'Veuillez sélectionner une image valide (JPEG, PNG ou WebP).',
  readerPdfUnavailable: 'Impossible d’afficher ce PDF ici. Vous pouvez le télécharger.',
  readerImageUnavailable: 'Impossible d’afficher cette image car son fichier binaire est introuvable.',
  readerCorruptedImageTitle: 'Image enregistrée sous forme de texte corrompu lors d’un ancien envoi',
  readerCorruptedImageDesc: 'Ce fichier a été importé avant la prise en charge des images, ce qui a converti ses données binaires en caractères illisibles. Modifiez ce document pour réimporter l’image d’origine en haute qualité.',
  readerReuploadImageBtn: 'Réimporter l’image',
  readerImageZoomIn: 'Zoom +',
  readerImageZoomOut: 'Zoom -',
  readerImageRotate: 'Rotation 90°',
  readerImageReset: 'Réinitialiser',
  archiveStatusLabel: 'Archive promo DA2I · Accès direct sans connexion',
  frenchCurriculumNotice: 'Spécialité DA2I — Cours, TD, devoirs et examens classés par module et promotion.',
  aiErrorPrefix: 'Erreur du service IA :',
  mindMapEmptyTitle: 'Aucun Cours ou TD disponible pour extraire la carte',
  mindMapEmptyDesc: 'La carte mentale est extraite uniquement des fichiers Cours (ou TD si aucun Cours) ajoutés dans cette matière. Ajoutez d’abord un document.',
  mindMapSourceCoursBadge: 'Extraite des Cours du module',
  mindMapSourceTdFallbackBadge: 'Extraite des TD du module (aucun Cours)',
  mindMapReadyPromptTitle: 'Prêt pour extraire la carte mentale en français',
  mindMapReadyPromptDesc: 'Extrayez la carte hiérarchique directement depuis vos fichiers ajoutés.',
  mindMapDownload: 'Exporter',
  mindMapZoomIn: 'Zoom +',
  mindMapZoomOut: 'Zoom -',
  mindMapResetView: 'Recentrer',
  testMeEmptyTitle: 'Aucun fichier TD ajouté pour cette matière',
  testMeEmptyDesc: 'Les défis « Testez-moi » sont extraits exclusivement de vos fichiers TD afin de suivre exactement leurs méthodes et exercices.',
  testMeAddTdCta: 'Ajouter un TD',
  testMeReadyTitle: 'Extraire un défi depuis vos TD',
  testMeReadyDesc: 'L’IA analyse vos fichiers TD pour créer un exercice fidèle à leurs méthodes exactes.',
  flashcardsEmptyTitle: 'Aucun fichier ajouté pour cette matière',
  flashcardsEmptyDesc: 'Les flashcards sont générées uniquement à partir des documents ajoutés dans cette matière.',
  flashcardsReadyTitle: 'Générer des flashcards depuis vos fichiers',
  flashcardsReadyDesc: 'Transformez les notions clés de vos documents en cartes de révision.',
  postReadPromptTitle: 'Des idées à extraire de ce document ?',
  postReadPromptDesc: 'Notez vos idées ou demandez à l’IA de synthétiser les points essentiels pour vos révisions.',
  postReadIdeasLabel: 'Vos idées ou questions (optionnel)',
  postReadIdeasPlaceholder: 'Notez un concept, une méthode ou une question à structurer...',
  postReadExtractBtn: 'Extraire et organiser avec l’IA',
  postReadExtracting: 'Extraction en cours...',
  postReadAddTaskBtn: 'Planifier une révision',
  postReadDismissBtn: 'Plus tard',
  postReadSavedTitle: 'Idées extraites et enregistrées dans vos notes',
  studyNotesSectionTitle: 'Mes notes et idées extraites',
  studyNotesEmpty: 'Aucune note extraite enregistrée pour cette matière.',
  studyNotesDelete: 'Supprimer la note',
  navPlanner: 'Planning',
  plannerTitle: 'Planning de révision',
  plannerSubtitle: 'Organisez vos tâches de révision par matière et date avec minuteur focus.',
  plannerAddTaskTitle: 'Nouvelle tâche de révision',
  plannerTaskTitlePlaceholder: 'Ex : Revoir Cours 01 et refaire TD 02',
  plannerTaskDateLabel: 'Date',
  plannerTaskTimeLabel: 'Heure (optionnel)',
  plannerTaskPriorityLabel: 'Priorité',
  plannerTaskKindLabel: 'Type',
  plannerPriorityHigh: 'Haute',
  plannerPriorityMedium: 'Moyenne',
  plannerPriorityNormal: 'Normale',
  plannerAddBtn: 'Ajouter au planning',
  plannerAiSuggestBtn: 'Suggérer un planning via IA',
  plannerAiSuggesting: 'Préparation...',
  plannerFilterAll: 'Tout',
  plannerFilterToday: 'Aujourd’hui',
  plannerFilterPending: 'À faire',
  plannerFilterCompleted: 'Terminées',
  plannerEmptyTitle: 'Aucune tâche dans cette vue',
  plannerEmptyDesc: 'Ajoutez une tâche ci-dessus pour organiser vos révisions.',
  plannerDurationLabel: 'Durée',
  plannerTodayBadge: 'Aujourd’hui',
  plannerFlexibleTime: 'Horaire libre',
  pomodoroLabel: 'Minuteur Focus',
  pomodoroStart: 'Démarrer',
  pomodoroPause: 'Pause',
  pomodoroReset: 'Réinitialiser',
  navPodcast: 'Podcast du cours',
  toolPodcastSub: 'Explication approfondie via Mistral AI',
  podcastTitle: 'Studio Podcast & Vidéo Explicative',
  podcastSubtitle: 'Dialogue approfondi et diapositives synchronisées générés depuis vos supports via Mistral AI.',
  podcastEngineLabel: 'Moteur IA :',
  podcastEngineMistral: 'Mistral AI',
  podcastEngineGemini: 'Moteur intégré (Gemini)',
  podcastConnectedBadge: 'Connecté',
  podcastKeyNeededBadge: 'Requiert MISTRAL_API_KEY',
  podcastFocusLabel: 'Thème à approfondir (optionnel)',
  podcastFocusPlaceholder: 'Ex : Expliquer en profondeur les pointeurs, les jointures ou le TD 02...',
  podcastGenerateBtn: 'Générer le podcast approfondi',
  podcastGenerating: 'Rédaction du podcast en cours...',
  podcastAudioGenerating: 'Synthèse vocale multi-voix...',
  podcastGenerateAudioBtn: 'Générer l’audio (WAV)',
  podcastBrowserReadBtn: 'Lecture vocale directe',
  podcastStopBrowserReadBtn: 'Arrêter la lecture',
  podcastEmptyTitle: 'Ajoutez des fichiers pour générer un podcast',
  podcastEmptyDesc: 'Le podcast et les diapositives sont extraits uniquement des supports déposés dans cette matière.',
  podcastAddFileCta: 'Ajouter un document',
  podcastReadyTitle: 'Prêt pour une explication approfondie',
  podcastReadyDesc: 'Choisissez le moteur IA pour produire un dialogue Professeur/Étudiant avec diapositives et audio.',
  podcastTakeawaysTitle: 'Points clés pour l’examen',
  podcastTranscriptTitle: 'Chapitres & Transcription synchronisée',
  podcastDownloadAudio: 'Télécharger WAV',
  podcastTryGeminiFallback: 'Générer avec le moteur intégré (Gemini)',
  podcastLangLabel: 'Langue du podcast :',
  podcastLangAr: 'Arabe (العربية)',
  podcastLangFr: 'Français',
  podcastGenerateAudioArBtn: 'Générer l’audio en arabe (WAV)',
  podcastGenerateAudioFrBtn: 'Générer l’audio en français (WAV)',
  podcastSpeakerProf: 'Professeur',
  podcastSpeakerStudent: 'Étudiant',
  authSignInBtn: 'Connexion',
  authSignOutBtn: 'Déconnexion',
  authModalTitleSignIn: 'Connexion requise pour publier',
  authModalTitleSignUp: 'Créer un compte étudiant',
  authModalSubtitle: 'La consultation des cours est libre, mais le dépôt de fichiers nécessite une connexion et une validation par l’administrateur.',
  authTabSignIn: 'Se connecter',
  authTabSignUp: 'Créer un compte',
  authGoogleBtn: 'Continuer avec Google',
  authDividerOr: 'ou par e-mail',
  authNameLabel: 'Nom complet',
  authNamePlaceholder: 'Ex : Mohamed Saleh',
  authEmailLabel: 'Adresse e-mail',
  authEmailPlaceholder: 'etudiant@exemple.com',
  authPasswordLabel: 'Mot de passe',
  authPasswordPlaceholder: '6 caractères minimum',
  authForgotPassword: 'Mot de passe oublié ?',
  authResetSent: 'Un lien de réinitialisation a été envoyé à votre adresse e-mail.',
  authSubmitSignIn: 'Se connecter par e-mail',
  authSubmitSignUp: 'Créer le compte',
  authErrorEmailDisabled: 'La connexion par e-mail/mot de passe n’est pas encore activée dans la console Firebase Authentication. Activez-la ou utilisez Google.',
  authErrorInvalidCreds: 'E-mail ou mot de passe incorrect.',
  authErrorEmailInUse: 'Cette adresse e-mail est déjà utilisée. Essayez de vous connecter.',
  authErrorWeakPassword: 'Mot de passe trop court (6 caractères minimum).',
  authErrorPopupClosed: 'La fenêtre de connexion a été fermée avant la fin.',
  profileMenuAria: 'Profil et paramètres',
  profileLanguageLabel: 'Langue',
  profileResultsTitle: 'Lien des résultats & examens',
  profileResultsSubtitle: 'Consulter les notes et salles d’examen',
  adminBadge: 'Administrateur',
  adminPanelBtn: 'Administration',
  adminPanelTitle: 'Panneau d’administration & Modération',
  adminPanelSubtitle: 'Validez ou rejetez les documents soumis et synchronisez fichiers et logos dans Firebase Firestore.',
  adminTabPending: 'En attente',
  adminTabAll: 'Tous les fichiers',
  adminTabLogos: 'Logos & Firebase',
  adminApproveBtn: 'Approuver & Publier',
  adminRejectBtn: 'Rejeter',
  adminNoPendingTitle: 'Aucun fichier en attente de validation',
  adminNoPendingDesc: 'Toutes les soumissions ont été traitées. Les prochains dépôts apparaîtront ici.',
  adminSyncLogosBtn: 'Sauvegarder tous les logos & fichiers disponibles dans Firebase',
  adminSyncingLogos: 'Synchronisation Firebase en cours...',
  adminSyncLogosDone: 'Logos des matières et fichiers disponibles synchronisés dans Firebase Firestore.',
  adminChangeLogoBtn: 'Changer le logo',
  adminMissingBinaryBadge: 'PDF introuvable sur le serveur et ce navigateur — réimportez-le',
  adminRecoverablePdfBadge: 'Présent dans ce navigateur — prêt pour envoi auto vers Firebase',
  adminRecoverablePdfHint: 'Des fichiers PDF sont encore en cache dans ce navigateur (IndexedDB) ! Cliquez pour les récupérer automatiquement vers Firebase sans avoir besoin des fichiers originaux.',
  adminRecoverBrowserBtn: 'Récupérer vers Firebase maintenant',
  adminSyncSingleBtn: 'Envoyer vers Firebase',
  adminFirebaseStoredBadge: 'Stocké dans Firebase',
  adminLocalOnlyBadge: 'Local uniquement',
  adminReuploadPdfHint: 'Note : les anciens PDF absents du serveur et du cache de ce navigateur doivent être réimportés (ou synchronisés depuis le navigateur d’origine).',
  statusApproved: 'Publié',
  statusPending: 'En attente de validation',
  statusRejected: 'Rejeté',
  uploadPendingNotice: 'Votre document sera transmis à l’administrateur pour vérification avant d’être visible par toute la promotion.',
  uploadSubmittedPendingToast: 'Fichier envoyé avec succès ! Il sera publié après validation par l’administrateur.',
  uploadSubmittedApprovedToast: 'Fichier publié directement et enregistré dans Firebase.',
  sourceSelectAll: 'Tout sélectionner',
  sourceClearAll: 'Tout désélectionner',
  sourceSelectedLabel: 'sélectionné(s)',
  testMeSelectPromptTitle: 'Sur quel(s) TD voulez-vous être testé ?',
  testMeSelectPromptDesc: 'Choisissez un, deux ou tous les fichiers TD pour générer des exercices ciblés, ou testez-vous sur l’ensemble.',
  testMeStartSelectedBtn: 'Démarrer avec la sélection',
  testMeStartAllFallbackBtn: 'Tester sur tous les TD',
  testMeChangeTdBtn: 'Changer les TD',
  testMeSelectedTdsLabel: 'TD actifs :',
  testMeViewSavedMatchingBtn: 'Voir les défis enregistrés',
  flashcardsSelectPromptTitle: 'Depuis quels fichiers générer les flashcards ?',
  flashcardsSelectPromptDesc: 'Sélectionnez un, deux ou tous les fichiers du module, ou générez des cartes depuis tout le module.',
  flashcardsGenerateSelectedBtn: 'Générer depuis la sélection',
  flashcardsGenerateAllFallbackBtn: 'Générer depuis tout le module',
  flashcardsChangeFilesBtn: 'Changer les fichiers',
  flashcardsSelectedFilesLabel: 'Sources :',
  flashcardsViewSavedBtn: 'Voir les cartes enregistrées',
  questionCountLabel: 'Combien de questions voulez-vous générer ?',
  flashcardCountLabel: 'Combien de cartes voulez-vous générer ?',
  customCountPlaceholder: 'Autre',
  questionsUnit: 'questions',
  cardsUnit: 'cartes',
  prevChallengeAria: 'Défi précédent',
  nextChallengeAria: 'Défi suivant',
  mindMapSourcePickerLabel: 'Choisissez les fichiers Cours ou TD pour la carte :',
  mindMapChangeFilesBtn: 'Changer les fichiers',
  podcastSourcePickerLabel: 'Choisissez les fichiers sources du podcast :',
  podcastChangeFilesBtn: 'Changer les fichiers',
  podcastAskTitle: 'Poser une question sur l’épisode',
  podcastAskPlaceholder: 'Demandez une clarification ou un exemple sur ce passage...',
  podcastAskBtn: 'Demander',
  podcastAsking: 'Réponse...',
  podcastAskEmptyHint: 'Posez n’importe quelle question sur le contenu entendu ; réponse basée sur vos supports.',
  podcastAskReadReply: 'Écouter',
  flashcardsRateHard: 'Difficile',
  flashcardsRateMedium: 'Moyen',
  flashcardsRateEasy: 'Facile',
  flashcardsHardHint: 'À revoir vite',
  flashcardsMediumHint: '1–3 jours',
  flashcardsEasyHint: 'Maîtrisée (+4 j)',
  flashcardsFilterDue: 'À réviser',
  flashcardsFilterAll: 'Toutes',
  flashcardsDueCountLabel: 'à réviser',
  flashcardsAllCaughtUp: 'Bravo ! Toutes les cartes dues ont été révisées.',
  sandboxTitle: 'Bac à sable d’exécution (Python / SQL)',
  sandboxOpenBtn: 'Exécuter du code',
  sandboxRunCodeBtn: 'Exécuter',
  sandboxRunning: 'Exécution...',
  sandboxResetBtn: 'Réinitialiser',
  sandboxRunInSandboxBtn: 'Tester dans le sandbox',
  sandboxOutputLabel: 'Résultat d’exécution',
  sandboxSqlSeedNote: 'Tables de démonstration prêtes : etudiants, modules, notes (ou utilisez CREATE TABLE)',
  sandboxNoOutput: 'Exécution terminée sans sortie texte.',
  readinessSectionTitle: 'Indicateur de préparation aux examens',
  readinessScoreLabel: 'Préparation',
  readinessUntestedLabel: 'supports non testés',
  readinessDueCardsLabel: 'cartes à revoir',
  readinessWeakTopicsLabel: 'Points à renforcer :',
  readinessPracticeTdBtn: 'S’entraîner',
  readinessReviewCardsBtn: 'Réviser cartes',
  readinessAllReadyBadge: 'Prêt',
  cheatSheetBtn: 'Fiche de révision (PDF)',
  cheatSheetModalTitle: 'Fiche de révision synthétique (Cheat Sheet)',
  cheatSheetSubtitle: 'Regroupe vos notes, cartes difficiles et exercices clés pour impression ou export PDF.',
  cheatSheetPrintPdfBtn: 'Imprimer / Enregistrer en PDF',
  cheatSheetDownloadMdBtn: 'Télécharger Markdown',
  cheatSheetNotesHeading: 'Mes synthèses',
  cheatSheetCardsHeading: 'Cartes prioritaires',
  cheatSheetChallengesHeading: 'Modèles de code & erreurs fréquentes',
  cheatSheetMindMapHeading: 'Synthèse des concepts',
  cheatSheetEmptyHint: 'Ajoutez des notes, générez des cartes ou lancez un défi pour alimenter cette fiche.',
  pwaInstallBtn: 'Installer l’app',
  pwaInstalledBadge: 'Installée (PWA)',
  pwaIosTitle: 'Installer DA2I Archive',
  pwaIosSubtitle: 'Ajoutez la plateforme à votre écran d’accueil comme une application native.',
  pwaIosStep1: 'Appuyez sur le bouton Partager dans la barre de votre navigateur.',
  pwaIosStep2: 'Sélectionnez « Sur l’écran d’accueil » puis confirmez.',
  pwaIosGotIt: 'Compris',
  pwaOfflineBanner: 'Mode hors ligne — vos données enregistrées localement restent accessibles.',
  pomodoroPresetCustomLabel: 'Perso',
  pomodoroMinutesUnit: 'min',
  pomodoroHourUnit: '1 heure',
  pomodoroTestSoundBtn: 'Tester la sonnerie',
  pomodoroSoundOnLabel: 'Son activé',
  pomodoroSoundMutedLabel: 'Muet',
  pomodoroTimeUpTitle: 'Temps de concentration écoulé !',
  pomodoroTimeUpDesc: 'Bravo ! Accordez-vous une courte pause ou lancez une nouvelle session.',
  pomodoroDismissAlarmBtn: 'Arrêter l’alarme',
  plannerTargetTypeLabel: 'Élément à réviser',
  plannerTargetGeneral: 'Tâche générale',
  plannerTargetMaterial: 'Fichier précis',
  plannerTargetTd: 'TD précis',
  plannerTargetFlashcards: 'Flashcards',
  plannerTargetFileLabel: 'Choisir le fichier ou TD ciblé',
  plannerTargetNoFiles: 'Aucun fichier correspondant dans cette matière',
  plannerNotifyToggleLabel: 'Notifier sur l’écran de l’appareil à l’heure prévue',
  plannerNotifyBannerTitle: 'Notifications de révision sur l’appareil',
  plannerNotifyEnableBtn: 'Activer les notifications',
  plannerNotifyTestBtn: 'Tester une notification',
  plannerNotifyGrantedBadge: 'Notifications activées sur cet appareil',
  plannerNotifyDeniedHint: 'Notifications bloquées dans les réglages du navigateur — réactivez-les depuis le cadenas de l’URL. Les alertes sonores dans l’app restent actives.',
  plannerNotifyUnsupportedHint: 'Notifications système indisponibles sur ce navigateur ; les rappels audio et visuels restent actifs dans l’app.',
  plannerOpenLinkedTargetBtn: 'Ouvrir pour réviser',
  plannerDismissReminderBtn: 'OK',
  testMeModeMcq: 'QCM (choix multiples)',
  testMeMcqChooseFormulaHint: 'Choisissez la formule ou expression d’algèbre relationnelle correcte :',
  testMeMcqChooseMeaningHint: 'À quelle question correspond l’expression affichée ?',
  raStudioBtn: 'Algèbre relationnelle',
  raStudioSub: 'Exclusif Bases de données : apprendre la notation pas à pas',
  raStudioTitle: 'Atelier d’algèbre relationnelle',
  raStudioSubtitle: 'Apprenez à construire facilement les expressions de l’intérieur vers l’extérieur avec des exemples résolus et un éditeur mathématique en direct.',
  raExclusiveBadge: 'Exclusif Base de données',
  raTabLearn: 'Méthode pas à pas',
  raTabExamples: 'Exemples résolus',
  raTabPractice: 'Pratique interactive',
  raOpenStudioFromQuizBtn: 'Apprendre la méthode pas à pas',
  pythonCourseBtn: 'Cours Python animé',
  pythonCourseSub: 'Exclusif Python : apprendre toutes les notions par animation',
  pythonTd2Btn: 'Corrigé TD 2 audio',
  pythonTd2Sub: 'Explication audio et vidéo du TD 2 : prof puis méthode alternative',
  pythonCourseTitle: 'Cours Python interactif et animé',
  pythonCourseSubtitle: 'Visualisez en direct l’évolution des listes, chaînes, dictionnaires, boucles et fonctions en mémoire pour apprendre rapidement.',
  pythonCoursePlay: 'Lire',
  pythonCoursePause: 'Pause',
  pythonCourseReplay: 'Rejouer',
  pythonCourseAutoAdvance: 'Auto-suite',
  pythonCourseSpeed: 'Vitesse',
  pythonCourseTrySandboxBtn: 'Tester dans le sandbox',
  pythonCourseOpenFromQuizBtn: 'Ouvrir le cours Python animé',
};

export function getUiDict(lang: UiLang): UiDictionary {
  return lang === 'ar' ? AR_DICT : FR_DICT;
}

export function getCategoryLabel(category: MaterialCategory, dict: UiDictionary): string {
  switch (category) {
    case 'cours':
      return dict.catCours;
    case 'td':
      return dict.catTd;
    case 'devoir':
      return dict.catDevoir;
    case 'examen':
      return dict.catExamen;
  }
}
