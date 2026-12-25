import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  Download,
  Eye,
  FileCode,
  FileText,
  Gauge,
  GitBranch,
  Headphones,
  Image as ImageIcon,
  Layers,
  MoreVertical,
  Pencil,
  PlayCircle,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ACADEMIC_MODULES, SEED_MATERIALS } from './data/seedCatalog';
import type {
  AccessRequestRecord,
  AccessRequestStatus,
  AuthUserSummary,
  CodeChallenge,
  CohortMaterial,
  FlashcardDifficulty,
  FlashcardItem,
  FlashcardScheduleRecord,
  MaterialCategory,
  MindMapData,
  ModuleLogoRecord,
  ModuleProgress,
  ModuleReadinessTelemetry,
  PodcastEngine,
  PodcastEpisode,
  PodcastLang,
  PodcastQaItem,
  StudyNoteItem,
  StudyTaskItem,
  StudyTaskKind,
  StudyTaskPriority,
  UiLang,
} from './types';
import { getCategoryLabel, getUiDict } from './utils/i18n';
import {
  ADMIN_EMAIL,
  buildModuleCheatSheetData,
  buildScheduledTaskNotification,
  canIncludePdfBase64InRequest,
  canDeleteMaterial,
  canManageMaterial,
  canViewMaterial,
  clampFocusDurationMinutes,
  computeModuleReadiness,
  computeNextCardSchedule,
  countMaterialsByCategory,
  detectImageMimeFromBytes,
  detectImageMimeFromFileName,
  estimateBase64Length,
  filterMaterials,
  findDueUnnotifiedTasks,
  formatBytesApprox,
  getEffectiveMaterialStatus,
  groupModulesByCode,
  isCorruptedBinaryText,
  isImageMaterialRecord,
  parseSafeJsonText,
  partitionMaterialsByStatus,
  recordChallengeAttempt,
  removeMaterialById,
  sanitizeScheduleTime,
  selectFlashcardSourceMaterials,
  selectMindMapSourceMaterials,
  selectPodcastSourceMaterials,
  mergePodcastAudioResult,
  selectTestMeSourceMaterials,
  toggleIdInList,
  upsertMaterials,
} from './utils/studyLogic';
import {
  getDeviceNotificationPermission,
  playFocusAlarmBell,
  playWhatsAppStyleChime,
  requestDeviceNotificationPermission,
  showDeviceNotification,
  stopFocusAlarmBell,
  unlockStudyAudio,
  type DeviceNotificationPermissionState,
} from './utils/studyAudio';
import { detectSandboxLanguage, type SandboxLanguage } from './utils/codeRunner';
import {
  compressImageBytesForAi,
  deleteLocalPdfBytes,
  extractPdfTextClientSide,
  hasLocalPdfBytes,
  loadLocalBinaryBytes,
  loadLocalPdfBytes,
  registerRemoteBinaryLoader,
  registerRemotePdfLoader,
  resolveMaterialImageBytes,
  resolvePdfBytes,
  saveLocalBinaryBytes,
  saveLocalPdfBytes,
} from './utils/pdfStorage';
import {
  compressImageToFirestoreDataUrl,
  deleteAccessRequest,
  deleteMaterialFromFirestore,
  ensureAccessRequest,
  FIRESTORE_QUOTA_UPGRADE_URL,
  isQuotaExceededError,
  loadAccessibleMaterials,
  loadBinaryChunksFromFirestore,
  loadModuleLogosFromFirestore,
  loadPdfChunksFromFirestore,
  loadProgressFromFirestore,
  moderateMaterialInFirestore,
  saveMaterialToFirestore,
  saveModuleLogoToFirestore,
  saveProgressToFirestore,
  signOutUser,
  subscribeAllAccessRequests,
  subscribeAuthState,
  subscribeMyAccessRequest,
  syncUserProfile,
  toAuthUserSummary,
  updateAccessRequestStatus,
  updateMaterialInFirestore,
} from './lib/firebase';
import { AuthGateView, type GateState } from './components/AuthGateView';
import { WhatsAppToastBanner, type HeadsUpBannerPayload } from './components/WhatsAppToastBanner';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { DocumentReaderModal, triggerMaterialDownload } from './components/DocumentReaderModal';
import { UploadMaterialModal } from './components/UploadMaterialModal';
import { MindMapView } from './components/MindMapView';
import { FlashcardsView } from './components/FlashcardsView';
import { TestMeLab } from './components/TestMeLab';
import { PostReadingNotesModal } from './components/PostReadingNotesModal';
import { StudyPlannerView } from './components/StudyPlannerView';
import { PodcastView } from './components/PodcastView';
import { HeroIsometricSvg } from './components/HeroIsometricSvg';
import { AuthModal } from './components/AuthModal';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CodeSandboxModal } from './components/CodeSandboxModal';
import { CheatSheetModal } from './components/CheatSheetModal';
import { ProfileMenu } from './components/ProfileMenu';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RelationalAlgebraStudioView } from './components/RelationalAlgebraStudioView';
import { PythonCourseView } from './components/PythonCourseView';

type PageView =
  | 'home'
  | 'subject'
  | 'mindmap'
  | 'flashcards'
  | 'testme'
  | 'relational_algebra'
  | 'python_course'
  | 'planner'
  | 'podcast'
  | 'admin';

const LOCAL_MATERIALS_KEY = 'da2i_materials_v1';
const LOCAL_PROGRESS_KEY = 'da2i_progress_v1';
const LOCAL_LANG_KEY = 'da2i_lang_v1';
const LOCAL_MINDMAPS_KEY = 'da2i_mindmaps_v1';
const LOCAL_FLASHCARDS_KEY = 'da2i_flashcards_v1';
const LOCAL_CHALLENGES_KEY = 'da2i_challenges_v1';
const LOCAL_NOTES_KEY = 'da2i_study_notes_v1';
const LOCAL_TASKS_KEY = 'da2i_study_tasks_v1';
const LOCAL_PODCASTS_KEY = 'da2i_podcasts_v1';
const LOCAL_SRS_KEY = 'da2i_srs_v1';
const LOCAL_READINESS_KEY = 'da2i_readiness_v1';
const LOCAL_NOTIFIED_TASKS_KEY = 'da2i_notified_tasks_v1';
const LOCAL_FOCUS_DURATION_KEY = 'da2i_focus_minutes_v1';

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

interface CourseVisualBadge {
  iconType: 'image' | 'text';
  iconValue: string;
  gradient: string;
  shortName: string;
}

const DEFAULT_LOGO_PATHS: Record<string, string> = {
  arch: '/assets/aistudio/image_9a01071e.png',
  os: '/assets/aistudio/image_a8eb9a2f.png',
  unix: '/assets/aistudio/image_9e5c70e6.png',
  java: '/assets/aistudio/image_6b65dae4.png',
  web: '/assets/aistudio/96295-html_cd96d72b.png',
  python: '/assets/aistudio/629055-python_c705454d.png',
  sql: '/assets/aistudio/image_4aa11ea8.png',
  automates: '/assets/aistudio/image_c7b5125a.png',
};

const COURSE_BADGE_MAP: Record<string, CourseVisualBadge> = {
  arch: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.arch,
    gradient: 'from-indigo-600 to-blue-700',
    shortName: 'Architecture',
  },
  os: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.os,
    gradient: 'from-blue-600 to-cyan-600',
    shortName: 'Systèmes',
  },
  unix: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.unix,
    gradient: 'from-slate-700 to-slate-900',
    shortName: 'Unix',
  },
  java: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.java,
    gradient: 'from-orange-500 to-amber-600',
    shortName: 'JavaSE',
  },
  web: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.web,
    gradient: 'from-orange-500 to-blue-600',
    shortName: 'Web',
  },
  python: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.python,
    gradient: 'from-blue-600 to-indigo-600',
    shortName: 'Python',
  },
  sql: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.sql,
    gradient: 'from-emerald-600 to-teal-600',
    shortName: 'SQL / BDD',
  },
  automates: {
    iconType: 'image',
    iconValue: DEFAULT_LOGO_PATHS.automates,
    gradient: 'from-violet-600 to-purple-700',
    shortName: 'Automates',
  },
  anglais: { iconType: 'text', iconValue: 'EN', gradient: 'from-cyan-600 to-blue-600', shortName: 'Anglais III' },
  francais: { iconType: 'text', iconValue: 'FR', gradient: 'from-rose-500 to-pink-600', shortName: 'Français I' },
};

function getCourseVisualBadge(
  moduleId: string,
  firestoreLogos?: Record<string, ModuleLogoRecord>
): CourseVisualBadge {
  const base = COURSE_BADGE_MAP[moduleId] ?? {
    iconType: 'text' as const,
    iconValue: 'DA2I',
    gradient: 'from-blue-600 to-indigo-600',
    shortName: moduleId,
  };
  const remoteLogo = firestoreLogos?.[moduleId]?.dataUrl;
  if (remoteLogo) {
    return {
      ...base,
      iconType: 'image',
      iconValue: remoteLogo,
    };
  }
  return base;
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [uiLang, setUiLang] = useState<UiLang>(() => {
    const saved = readLocalJson<string>(LOCAL_LANG_KEY, 'ar');
    return saved === 'fr' ? 'fr' : 'ar';
  });

  const dict = useMemo(() => getUiDict(uiLang), [uiLang]);

  const [pageView, setPageView] = useState<PageView>('home');
  const [pythonCourseInitialTab, setPythonCourseInitialTab] = useState<'compare' | 'td2'>('compare');
  const [activeModuleId, setActiveModuleId] = useState<string>(ACADEMIC_MODULES[0].id);
  const [subjectSearch, setSubjectSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | 'all'>('all');
  const [cohortFilter, setCohortFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fabMenuOpen, setFabMenuOpen] = useState<boolean>(false);

  const fabWrapperRef = useRef<HTMLDivElement | null>(null);

  const [customMaterials, setCustomMaterials] = useState<CohortMaterial[]>(() =>
    readLocalJson<CohortMaterial[]>(LOCAL_MATERIALS_KEY, [])
  );

  const [mindMapsByModule, setMindMapsByModule] = useState<Record<string, MindMapData>>(() =>
    readLocalJson<Record<string, MindMapData>>(LOCAL_MINDMAPS_KEY, {})
  );
  const [flashcardsByModule, setFlashcardsByModule] = useState<Record<string, FlashcardItem[]>>(
    () => readLocalJson<Record<string, FlashcardItem[]>>(LOCAL_FLASHCARDS_KEY, {})
  );
  const [extraChallenges, setExtraChallenges] = useState<CodeChallenge[]>(() =>
    readLocalJson<CodeChallenge[]>(LOCAL_CHALLENGES_KEY, [])
  );
  const [studyNotesByModule, setStudyNotesByModule] = useState<Record<string, StudyNoteItem[]>>(
    () => readLocalJson<Record<string, StudyNoteItem[]>>(LOCAL_NOTES_KEY, {})
  );
  const [studyTasks, setStudyTasks] = useState<StudyTaskItem[]>(() =>
    readLocalJson<StudyTaskItem[]>(LOCAL_TASKS_KEY, [])
  );
  const [podcastsByModule, setPodcastsByModule] = useState<Record<string, PodcastEpisode>>(() =>
    readLocalJson<Record<string, PodcastEpisode>>(LOCAL_PODCASTS_KEY, {})
  );
  const [mistralConfigured, setMistralConfigured] = useState(false);
  const [progressByModule, setProgressByModule] = useState<Record<string, ModuleProgress>>(
    () => readLocalJson<Record<string, ModuleProgress>>(LOCAL_PROGRESS_KEY, {})
  );
  const [srsByModule, setSrsByModule] = useState<
    Record<string, Record<string, FlashcardScheduleRecord>>
  >(() => readLocalJson<Record<string, Record<string, FlashcardScheduleRecord>>>(LOCAL_SRS_KEY, {}));
  const [readinessByModule, setReadinessByModule] = useState<
    Record<string, ModuleReadinessTelemetry>
  >(() => readLocalJson<Record<string, ModuleReadinessTelemetry>>(LOCAL_READINESS_KEY, {}));

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingUploadAfterAuth, setPendingUploadAfterAuth] = useState<MaterialCategory | null>(null);
  const [moduleLogos, setModuleLogos] = useState<Record<string, ModuleLogoRecord>>({});
  const [missingPdfIds, setMissingPdfIds] = useState<Set<string>>(() => new Set());
  const [recoverablePdfIds, setRecoverablePdfIds] = useState<Set<string>>(() => new Set());
  const [firestoreMaterialIds, setFirestoreMaterialIds] = useState<Set<string>>(() => new Set());
  const [isSyncingFirebase, setIsSyncingFirebase] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);
  const [syncQuotaErrorUrl, setSyncQuotaErrorUrl] = useState<string | null>(null);
  const [submissionToast, setSubmissionToast] = useState<string | null>(null);

  const [readerMaterial, setReaderMaterial] = useState<CohortMaterial | null>(null);
  const [postReadMaterial, setPostReadMaterial] = useState<CohortMaterial | null>(null);
  const [plannerPrefillTitle, setPlannerPrefillTitle] = useState<string>('');
  const [sandboxState, setSandboxState] = useState<{
    isOpen: boolean;
    language: SandboxLanguage;
    code: string;
    sourceLabel?: string;
  }>({
    isOpen: false,
    language: 'python',
    code: '',
  });
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadDefaultCategory, setUploadDefaultCategory] = useState<MaterialCategory>('td');
  const [editingMaterial, setEditingMaterial] = useState<CohortMaterial | null>(null);
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);
  const [pendingDeleteMaterial, setPendingDeleteMaterial] = useState<CohortMaterial | null>(null);
  const [isDeletingMaterial, setIsDeletingMaterial] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState<{
    mindmap: boolean;
    flashcards: boolean;
    challenges: boolean;
    studyPlan: boolean;
    podcast: boolean;
    podcastAudio: boolean;
  }>({
    mindmap: false,
    flashcards: false,
    challenges: false,
    studyPlan: false,
    podcast: false,
    podcastAudio: false,
  });
  const [aiErrors, setAiErrors] = useState<{
    mindmap: string | null;
    flashcards: string | null;
    challenges: string | null;
    studyPlan: string | null;
    podcast: string | null;
    podcastCode: string | null;
  }>({
    mindmap: null,
    flashcards: null,
    challenges: null,
    studyPlan: null,
    podcast: null,
    podcastCode: null,
  });

  // Focus timer (lifted to App root so countdown & resonant bell alarm keep working across views)
  const [focusDurationMinutes, setFocusDurationMinutes] = useState<number>(() =>
    clampFocusDurationMinutes(readLocalJson<number>(LOCAL_FOCUS_DURATION_KEY, 25), 1, 180, 25)
  );
  const [focusSecondsLeft, setFocusSecondsLeft] = useState<number>(() =>
    clampFocusDurationMinutes(readLocalJson<number>(LOCAL_FOCUS_DURATION_KEY, 25), 1, 180, 25) * 60
  );
  const [focusRunning, setFocusRunning] = useState<boolean>(false);
  const [focusAlarmActive, setFocusAlarmActive] = useState<boolean>(false);
  const [focusSoundEnabled, setFocusSoundEnabled] = useState<boolean>(true);
  const focusEndsAtMsRef = useRef<number | null>(null);

  // Device screen notifications for scheduled revision tasks
  const [notificationPermission, setNotificationPermission] =
    useState<DeviceNotificationPermissionState>(() => getDeviceNotificationPermission());
  const notifiedTaskIdsRef = useRef<Set<string>>(
    new Set(readLocalJson<string[]>(LOCAL_NOTIFIED_TASKS_KEY, []))
  );
  const [headsUpBanner, setHeadsUpBanner] = useState<HeadsUpBannerPayload | null>(null);

  // Private site access gate & admin join-request approval queue
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [myAccessRequest, setMyAccessRequest] = useState<AccessRequestRecord | null>(null);
  const [accessCheckLoading, setAccessCheckLoading] = useState<boolean>(false);
  const [accessCheckError, setAccessCheckError] = useState<string | null>(null);
  const [accessRetryTick, setAccessRetryTick] = useState<number>(0);
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([]);
  const [adminInitialTab, setAdminInitialTab] = useState<'requests' | 'pending' | undefined>(undefined);
  const seenPendingRequestIdsRef = useRef<Set<string> | null>(null);

  // Sync HTML dir & lang attributes whenever language changes
  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LOCAL_LANG_KEY, JSON.stringify(uiLang));
    } catch {
      // Ignore storage quota errors
    }
  }, [uiLang]);

  // Close floating study tools menu on outside click or Escape
  useEffect(() => {
    if (!fabMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (fabWrapperRef.current && !fabWrapperRef.current.contains(event.target as Node)) {
        setFabMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFabMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [fabMenuOpen]);

  // Close document card three-dots menu on outside click or Escape
  useEffect(() => {
    if (!openCardMenuId) return;
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-card-menu-root]')) {
        setOpenCardMenuId(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenCardMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openCardMenuId]);

  // Register Firestore chunked PDF & binary image loaders globally
  useEffect(() => {
    registerRemotePdfLoader((materialId) => loadPdfChunksFromFirestore(materialId));
    registerRemoteBinaryLoader((materialId) => loadBinaryChunksFromFirestore(materialId));
    return () => {
      registerRemotePdfLoader(null);
      registerRemoteBinaryLoader(null);
    };
  }, []);

  // Load persisted cohort materials (Express + Firestore) & public module logos on boot
  useEffect(() => {
    let active = true;
    fetch('/api/cohort-materials')
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then(async (data) => {
        if (!active || !Array.isArray(data.items)) return;
        const missingSet = new Set<string>();
        const recoverableSet = new Set<string>();
        const cleanedItems: CohortMaterial[] = [];
        for (const raw of data.items) {
          if (raw && typeof raw.id === 'string') {
            if (raw.serverFileMissing && !raw.pdfStoredInFirestore) {
              const lookupKeys = [
                typeof raw.pdfUrl === 'string' ? raw.pdfUrl : '',
                raw.id,
              ];
              const cachedInBrowser =
                raw.fileType === 'image'
                  ? Boolean(await loadLocalBinaryBytes(lookupKeys))
                  : await hasLocalPdfBytes(lookupKeys);
              if (cachedInBrowser) {
                recoverableSet.add(raw.id);
              } else {
                missingSet.add(raw.id);
              }
            }
            const { serverFileMissing: _ignored, ...rest } = raw;
            cleanedItems.push(rest as CohortMaterial);
          }
        }
        if (!active) return;
        setRecoverablePdfIds(recoverableSet);
        setMissingPdfIds(missingSet);
        setCustomMaterials((prev) => {
          const map = new Map<string, CohortMaterial>();
          for (const item of [...cleanedItems, ...prev]) {
            map.set(item.id, item);
          }
          return Array.from(map.values());
        });
      })
      .catch(() => {
        // Offline / static host fallback covered by Firestore + localStorage
      });

    // Public moduleLogos fetch moved inside approved-member effect below so locked visitors don't trigger PERMISSION_DENIED

    fetch('/api/ai/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setMistralConfigured(Boolean(data.mistralConfigured));
      })
      .catch(() => {
        // Ignore capability check errors
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth state (unlocks gate only for Admin or explicitly approved accounts)
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeAuthState((user) => {
      if (!active) return;
      setFirebaseUser(user);
      const summary = toAuthUserSummary(user);
      setAuthUser(summary);
      setAuthReady(true);

      if (!user) {
        setMyAccessRequest(null);
        setAccessCheckLoading(false);
        setAccessCheckError(null);
        setAccessRequests([]);
        seenPendingRequestIdsRef.current = null;
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const isUnverifiedAdminAttempt = Boolean(
    firebaseUser &&
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL &&
      !firebaseUser.emailVerified
  );

  // For non-admin signed-in users: ensure a pending accessRequest doc exists & listen in real time
  useEffect(() => {
    if (!firebaseUser || authUser?.isAdmin || isUnverifiedAdminAttempt) {
      setAccessCheckLoading(false);
      setAccessCheckError(null);
      return;
    }

    let active = true;
    let unsubscribeReq: (() => void) | null = null;
    setAccessCheckLoading(true);
    setAccessCheckError(null);

    ensureAccessRequest(firebaseUser)
      .then((record) => {
        if (!active) return;
        setMyAccessRequest(record);
        setAccessCheckLoading(false);
        unsubscribeReq = subscribeMyAccessRequest(
          firebaseUser.uid,
          (liveRecord) => {
            if (!active) return;
            setMyAccessRequest(liveRecord);
          },
          (err) => {
            if (!active) return;
            setAccessCheckError(err.message);
          }
        );
      })
      .catch((err) => {
        if (!active) return;
        setAccessCheckError(
          err instanceof Error ? err.message : 'Unable to submit join request.'
        );
        setAccessCheckLoading(false);
      });

    return () => {
      active = false;
      unsubscribeReq?.();
    };
  }, [firebaseUser, authUser?.isAdmin, isUnverifiedAdminAttempt, accessRetryTick]);

  const isAccessGranted = Boolean(
    firebaseUser &&
      (authUser?.isAdmin || (!isUnverifiedAdminAttempt && myAccessRequest?.status === 'approved'))
  );

  // Load protected Firestore data ONLY after access is granted (Admin or approved member)
  useEffect(() => {
    if (!isAccessGranted || !firebaseUser) return;
    let active = true;

    void syncUserProfile(firebaseUser, uiLang).catch(() => {});

    loadProgressFromFirestore(firebaseUser.uid)
      .then((remoteProgress) => {
        if (!active || !remoteProgress) return;
        setProgressByModule((prev) => ({ ...prev, ...remoteProgress }));
      })
      .catch(() => {});

    loadModuleLogosFromFirestore()
      .then((logos) => {
        if (!active || !logos) return;
        setModuleLogos(logos);
      })
      .catch(() => {});

    loadAccessibleMaterials(authUser)
      .then((firestoreMaterials) => {
        if (!active || !firestoreMaterials) return;
        setFirestoreMaterialIds(new Set(firestoreMaterials.map((m) => m.id)));
        setCustomMaterials((prev) => upsertMaterials(prev, firestoreMaterials));
        setMissingPdfIds((prev) => {
          const next = new Set(prev);
          for (const fm of firestoreMaterials) {
            const isBinaryMat = fm.fileType === 'pdf' || fm.fileType === 'image';
            if (fm.pdfStoredInFirestore || !isBinaryMat) {
              next.delete(fm.id);
            }
          }
          return next;
        });
        setRecoverablePdfIds((prev) => {
          const next = new Set(prev);
          for (const fm of firestoreMaterials) {
            const isBinaryMat = fm.fileType === 'pdf' || fm.fileType === 'image';
            if (fm.pdfStoredInFirestore || !isBinaryMat) {
              next.delete(fm.id);
            }
          }
          return next;
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isAccessGranted, firebaseUser?.uid, authUser?.isAdmin]);

  // Admin real-time listener for incoming join requests -> WhatsApp-style alert + native popup
  useEffect(() => {
    if (!authUser?.isAdmin || !firebaseUser) {
      setAccessRequests([]);
      seenPendingRequestIdsRef.current = null;
      return;
    }

    const unsubscribe = subscribeAllAccessRequests(
      (list) => {
        setAccessRequests(list);
        const pendingItems = list.filter((r) => r.status === 'pending');

        if (seenPendingRequestIdsRef.current === null) {
          seenPendingRequestIdsRef.current = new Set(pendingItems.map((r) => r.uid));
          return;
        }

        const fresh = pendingItems.filter((r) => !seenPendingRequestIdsRef.current!.has(r.uid));
        for (const r of pendingItems) {
          seenPendingRequestIdsRef.current.add(r.uid);
        }

        if (fresh.length > 0) {
          const newest = fresh[0];
          const notifTitle =
            uiLang === 'ar'
              ? `طلب انضمام جديد: ${newest.displayName}`
              : `Nouvelle demande : ${newest.displayName}`;
          const notifBody = newest.email;

          if (focusSoundEnabled) {
            void playWhatsAppStyleChime();
          }
          void showDeviceNotification({
            title: notifTitle,
            body: notifBody,
            tag: `da2i-join-${newest.uid}`,
          });
          setHeadsUpBanner({
            id: `join-${newest.uid}-${Date.now()}`,
            kind: 'access_request',
            sourceLabel: uiLang === 'ar' ? 'طلب انضمام للموقع' : "Demande d'accès",
            title: notifTitle,
            body: notifBody,
            actionLabel: uiLang === 'ar' ? 'مراجعة الطلب' : 'Examiner',
            onAction: () => {
              setAdminInitialTab('requests');
              setPageView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            },
          });
        }
      },
      () => {
        // Ignore transient permission errors on sign-out
      }
    );

    return () => unsubscribe();
  }, [authUser?.isAdmin, firebaseUser?.uid, uiLang, focusSoundEnabled]);

  const allMaterials = useMemo(() => {
    const merged = new Map<string, CohortMaterial>();
    for (const item of SEED_MATERIALS) merged.set(item.id, item);
    for (const item of customMaterials) merged.set(item.id, item);
    return Array.from(merged.values());
  }, [customMaterials]);

  const visibleCatalogMaterials = useMemo(
    () =>
      allMaterials.filter((m) =>
        canViewMaterial(m, authUser?.uid ?? null, Boolean(authUser?.isAdmin))
      ),
    [allMaterials, authUser]
  );

  const adminModerationStats = useMemo(
    () => partitionMaterialsByStatus(allMaterials),
    [allMaterials]
  );

  const pendingJoinRequestsCount = useMemo(
    () => accessRequests.filter((r) => r.status === 'pending').length,
    [accessRequests]
  );

  const handleUpdateAccessRequest = async (uid: string, status: AccessRequestStatus) => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    await updateAccessRequestStatus(uid, status, firebaseUser);
  };

  const handleDeleteAccessRequest = async (uid: string) => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    await deleteAccessRequest(uid);
  };

  const moduleGroups = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    const filtered = ACADEMIC_MODULES.filter((m) => {
      const matchText =
        !q ||
        m.titleFr.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.descriptionFr.toLowerCase().includes(q) ||
        m.topicsFr.some((t) => t.toLowerCase().includes(q));
      const matchPromo =
        cohortFilter === 'all' ||
        visibleCatalogMaterials.some(
          (mat) => mat.moduleId === m.id && mat.cohortYear === cohortFilter
        );
      return matchText && matchPromo;
    });
    return groupModulesByCode(filtered);
  }, [subjectSearch, cohortFilter, visibleCatalogMaterials]);

  const activeModule = useMemo(
    () => ACADEMIC_MODULES.find((m) => m.id === activeModuleId) ?? ACADEMIC_MODULES[0],
    [activeModuleId]
  );

  const activeBadge = useMemo(
    () => getCourseVisualBadge(activeModule.id, moduleLogos),
    [activeModule.id, moduleLogos]
  );

  const categoryCounts = useMemo(
    () => countMaterialsByCategory(visibleCatalogMaterials, activeModule.id),
    [visibleCatalogMaterials, activeModule.id]
  );

  const visibleMaterials = useMemo(
    () =>
      filterMaterials(visibleCatalogMaterials, {
        moduleId: activeModule.id,
        category: categoryFilter,
        cohortYear: cohortFilter,
        searchQuery,
      }),
    [visibleCatalogMaterials, activeModule.id, categoryFilter, cohortFilter, searchQuery]
  );

  const moduleAllMaterials = useMemo(
    () => visibleCatalogMaterials.filter((m) => m.moduleId === activeModule.id),
    [visibleCatalogMaterials, activeModule.id]
  );

  const mindMapSourceSelection = useMemo(
    () => selectMindMapSourceMaterials(visibleCatalogMaterials, activeModule.id),
    [visibleCatalogMaterials, activeModule.id]
  );
  const testMeSourceFiles = useMemo(
    () => selectTestMeSourceMaterials(visibleCatalogMaterials, activeModule.id),
    [visibleCatalogMaterials, activeModule.id]
  );
  const flashcardSourceFiles = useMemo(
    () => selectFlashcardSourceMaterials(visibleCatalogMaterials, activeModule.id),
    [visibleCatalogMaterials, activeModule.id]
  );
  const podcastSourceFiles = useMemo(
    () => selectPodcastSourceMaterials(visibleCatalogMaterials, activeModule.id),
    [visibleCatalogMaterials, activeModule.id]
  );

  const activeMindMap =
    mindMapSourceSelection.sourceKind === 'none'
      ? null
      : mindMapsByModule[activeModule.id] ?? null;
  const activeFlashcards =
    flashcardSourceFiles.length === 0 ? [] : flashcardsByModule[activeModule.id] ?? [];
  const activeChallenges = useMemo(
    () =>
      testMeSourceFiles.length === 0
        ? []
        : extraChallenges.filter((c) => c.moduleId === activeModule.id),
    [extraChallenges, activeModule.id, testMeSourceFiles.length]
  );
  const activePodcast =
    podcastSourceFiles.length === 0 ? null : podcastsByModule[activeModule.id] ?? null;
  const activeStudyNotes = studyNotesByModule[activeModule.id] ?? [];
  const pendingTasksCount = useMemo(
    () => studyTasks.filter((t) => !t.completed).length,
    [studyTasks]
  );

  const activeProgress: ModuleProgress = progressByModule[activeModule.id] ?? {
    masteredCardIds: [],
    solvedChallengeIds: [],
  };

  const activeSrsMap = srsByModule[activeModule.id] ?? {};

  const allReadinessSummaries = useMemo(
    () =>
      ACADEMIC_MODULES.map((mod) =>
        computeModuleReadiness({
          moduleId: mod.id,
          materials: visibleCatalogMaterials,
          challenges: extraChallenges.filter((c) => c.moduleId === mod.id),
          cards: flashcardsByModule[mod.id] ?? [],
          notes: studyNotesByModule[mod.id] ?? [],
          progress: progressByModule[mod.id],
          scheduleMap: srsByModule[mod.id],
          telemetry: readinessByModule[mod.id],
        })
      ),
    [
      visibleCatalogMaterials,
      extraChallenges,
      flashcardsByModule,
      studyNotesByModule,
      progressByModule,
      srsByModule,
      readinessByModule,
    ]
  );

  const activeReadinessSummary = useMemo(
    () =>
      allReadinessSummaries.find((s) => s.moduleId === activeModule.id) ??
      computeModuleReadiness({
        moduleId: activeModule.id,
        materials: visibleCatalogMaterials,
        challenges: activeChallenges,
        cards: activeFlashcards,
        notes: activeStudyNotes,
        progress: activeProgress,
        scheduleMap: activeSrsMap,
        telemetry: readinessByModule[activeModule.id],
      }),
    [
      allReadinessSummaries,
      activeModule.id,
      visibleCatalogMaterials,
      activeChallenges,
      activeFlashcards,
      activeStudyNotes,
      activeProgress,
      activeSrsMap,
      readinessByModule,
    ]
  );

  const activeCheatSheetData = useMemo(
    () =>
      buildModuleCheatSheetData({
        moduleId: activeModule.id,
        notes: activeStudyNotes,
        cards: activeFlashcards,
        challenges: activeChallenges,
        mindMap: activeMindMap,
        progress: activeProgress,
        scheduleMap: activeSrsMap,
        telemetry: readinessByModule[activeModule.id],
      }),
    [
      activeModule.id,
      activeStudyNotes,
      activeFlashcards,
      activeChallenges,
      activeMindMap,
      activeProgress,
      activeSrsMap,
      readinessByModule,
    ]
  );

  const navigateHome = () => {
    setFabMenuOpen(false);
    setPageView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSubject = (moduleId: string) => {
    setActiveModuleId(moduleId);
    setCategoryFilter('all');
    setSearchQuery('');
    setFabMenuOpen(false);
    setPageView('subject');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStudyPage = (
    target:
      | 'mindmap'
      | 'flashcards'
      | 'testme'
      | 'relational_algebra'
      | 'python_course'
      | 'planner'
      | 'podcast'
      | 'admin'
  ) => {
    setFabMenuOpen(false);
    if (target === 'relational_algebra' && activeModule.id !== 'sql') {
      return;
    }
    if (target === 'python_course' && activeModule.id !== 'python') {
      return;
    }
    setPageView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPythonView = (tab: 'compare' | 'td2') => {
    setPythonCourseInitialTab(tab);
    openStudyPage('python_course');
  };

  const openUploadModalWithCategory = (defaultCat: MaterialCategory = 'td') => {
    if (!firebaseUser) {
      setPendingUploadAfterAuth(defaultCat);
      setIsAuthModalOpen(true);
      return;
    }
    setEditingMaterial(null);
    setUploadDefaultCategory(defaultCat);
    setIsUploadOpen(true);
  };

  const handleAuthenticatedFromModal = (user: User) => {
    setFirebaseUser(user);
    const summary = toAuthUserSummary(user);
    setAuthUser(summary);

    setIsAuthModalOpen(false);
    if (summary?.isAdmin) {
      setPendingUploadAfterAuth(null);
      setPageView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (pendingUploadAfterAuth) {
      const cat = pendingUploadAfterAuth;
      setPendingUploadAfterAuth(null);
      setEditingMaterial(null);
      setUploadDefaultCategory(cat);
      setIsUploadOpen(true);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setFirebaseUser(null);
    setAuthUser(null);
    if (pageView === 'admin') {
      setPageView('home');
    }
  };

  const handleSaveMaterials = async (materials: CohortMaterial[]) => {
    if (!firebaseUser) {
      setIsAuthModalOpen(true);
      throw new Error(dict.authModalTitleSignIn);
    }

    const savedItems: CohortMaterial[] = [];
    for (const material of materials) {
      let binaryBytes: Uint8Array | null = null;
      if (material.fileType === 'pdf') {
        binaryBytes = await loadLocalPdfBytes([material.pdfUrl ?? '', material.id]);
      } else if (material.fileType === 'image') {
        binaryBytes = await loadLocalBinaryBytes([material.pdfUrl ?? '', material.id]);
      }

      let firestoreSaved: CohortMaterial;
      try {
        firestoreSaved = await saveMaterialToFirestore(material, firebaseUser, binaryBytes);
      } catch (err) {
        if (isQuotaExceededError(err)) {
          throw new Error(
            uiLang === 'ar'
              ? 'تم الوصول إلى الحد اليومي المجاني للكتابة في Firestore (يتجدد تلقائياً منتصف الليل بتوقيت المحيط الهادئ).'
              : 'Quota quotidien d’écriture Firestore atteint (réinitialisation à minuit, heure du Pacifique).'
          );
        }
        throw err;
      }
      savedItems.push(firestoreSaved);
      setFirestoreMaterialIds((prev) => new Set(prev).add(firestoreSaved.id));

      if ((material.fileType === 'pdf' || material.fileType === 'image') && binaryBytes) {
        await saveLocalBinaryBytes(
          [firestoreSaved.id, firestoreSaved.pdfUrl ?? ''].filter(Boolean),
          binaryBytes
        );
      }

      try {
        await fetch('/api/cohort-materials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(firestoreSaved),
        });
      } catch {
        // Static deploy fallback: Firestore already persisted the file
      }
    }

    if (savedItems.length === 0) return;

    setCustomMaterials((prev) => {
      const nextLocal = upsertMaterials(prev, savedItems);
      try {
        localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(nextLocal));
      } catch {
        // Ignore storage quota error
      }
      return nextLocal;
    });

    setSubmissionToast(
      authUser?.isAdmin ? dict.uploadSubmittedApprovedToast : dict.uploadSubmittedPendingToast
    );
    setActiveModuleId(savedItems[0].moduleId);
    setPageView('subject');
    setCategoryFilter('all');
  };

  const handleUpdateMaterial = async (
    materialId: string,
    updated: CohortMaterial,
    previousPdfUrl?: string
  ) => {
    if (!firebaseUser) {
      setIsAuthModalOpen(true);
      throw new Error(dict.authModalTitleSignIn);
    }

    let binaryBytes: Uint8Array | null = null;
    if (updated.fileType === 'pdf') {
      binaryBytes = await loadLocalPdfBytes([updated.pdfUrl ?? '', materialId]);
    } else if (updated.fileType === 'image') {
      binaryBytes = await loadLocalBinaryBytes([updated.pdfUrl ?? '', materialId]);
    }

    let storedItem: CohortMaterial;
    try {
      storedItem = await updateMaterialInFirestore(materialId, updated, firebaseUser, binaryBytes);
    } catch (err) {
      if (isQuotaExceededError(err)) {
        throw new Error(
          uiLang === 'ar'
            ? 'تم الوصول إلى الحد اليومي المجاني للكتابة في Firestore (يتجدد تلقائياً منتصف الليل بتوقيت المحيط الهادئ).'
            : 'Quota quotidien d’écriture Firestore atteint (réinitialisation à minuit, heure du Pacifique).'
        );
      }
      throw err;
    }
    setFirestoreMaterialIds((prev) => new Set(prev).add(storedItem.id));

    if ((updated.fileType === 'pdf' || updated.fileType === 'image') && binaryBytes) {
      await saveLocalBinaryBytes(
        [storedItem.id, storedItem.pdfUrl ?? ''].filter(Boolean),
        binaryBytes
      );
    }

    try {
      await fetch(`/api/cohort-materials/${encodeURIComponent(materialId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(storedItem),
      });
    } catch {
      // Static deploy fallback
    }

    const isBinaryStored = storedItem.fileType === 'pdf' || storedItem.fileType === 'image';
    setMissingPdfIds((prev) => {
      const next = new Set(prev);
      if (storedItem.pdfStoredInFirestore || !isBinaryStored) {
        next.delete(materialId);
      }
      return next;
    });
    setRecoverablePdfIds((prev) => {
      const next = new Set(prev);
      if (storedItem.pdfStoredInFirestore || !isBinaryStored) {
        next.delete(materialId);
      }
      return next;
    });

    setCustomMaterials((prev) => {
      const nextLocal = upsertMaterials(prev, [storedItem]);
      try {
        localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(nextLocal));
      } catch {
        // Ignore storage quota error
      }
      return nextLocal;
    });

    if (previousPdfUrl && previousPdfUrl !== storedItem.pdfUrl) {
      await deleteLocalPdfBytes([previousPdfUrl]);
    }

    if (readerMaterial?.id === materialId) {
      setReaderMaterial(storedItem);
    }

    if (pageView !== 'admin') {
      setActiveModuleId(storedItem.moduleId);
      setPageView('subject');
    }
  };

  const handleConfirmDeleteMaterial = async () => {
    if (!pendingDeleteMaterial || isDeletingMaterial) return;
    if (!canDeleteMaterial(Boolean(authUser?.isAdmin)) || !firebaseUser) {
      setDeleteError(dict.deleteAdminOnlyError);
      return;
    }
    const target = pendingDeleteMaterial;
    setIsDeletingMaterial(true);
    setDeleteError(null);

    try {
      await deleteMaterialFromFirestore(target.id);

      try {
        const idToken = await firebaseUser.getIdToken();
        const delRes = await fetch(`/api/cohort-materials/${encodeURIComponent(target.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (delRes.status === 401 || delRes.status === 403) {
          throw new Error(dict.deleteAdminOnlyError);
        }
      } catch (serverErr) {
        if (serverErr instanceof Error && serverErr.message === dict.deleteAdminOnlyError) {
          throw serverErr;
        }
        // Static deploy fallback
      }

      const nextLocal = removeMaterialById(customMaterials, target.id);
      setCustomMaterials(nextLocal);
      try {
        localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(nextLocal));
      } catch {
        // Ignore storage quota error
      }

      await deleteLocalPdfBytes([target.pdfUrl ?? '', target.id]);

      if (readerMaterial?.id === target.id) {
        setReaderMaterial(null);
      }
      setPendingDeleteMaterial(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : dict.deleteError);
    } finally {
      setIsDeletingMaterial(false);
    }
  };

  const handleApproveMaterial = async (materialId: string) => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    await moderateMaterialInFirestore(materialId, 'approved', firebaseUser);
    setCustomMaterials((prev) => {
      const next = prev.map((item) =>
        item.id === materialId ? { ...item, status: 'approved' as const } : item
      );
      try {
        localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
    const target = allMaterials.find((m) => m.id === materialId);
    if (target) {
      void fetch(`/api/cohort-materials/${encodeURIComponent(materialId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...target, status: 'approved' }),
      }).catch(() => {});
    }
  };

  const handleRejectMaterial = async (materialId: string) => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    await deleteMaterialFromFirestore(materialId);
    const nextLocal = removeMaterialById(customMaterials, materialId);
    setCustomMaterials(nextLocal);
    try {
      localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(nextLocal));
    } catch {
      // Ignore storage quota
    }
    try {
      const idToken = await firebaseUser.getIdToken();
      void fetch(`/api/cohort-materials/${encodeURIComponent(materialId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      }).catch(() => {});
    } catch {
      // Ignore fallback
    }
  };

  const handleSyncAllToFirebase = async () => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    setIsSyncingFirebase(true);
    setSyncStatusMessage(null);
    setSyncQuotaErrorUrl(null);
    let logosSynced = 0;
    let pdfsSynced = 0;
    let textSynced = 0;
    let stillMissing = 0;
    let failedCount = 0;
    let quotaHit = false;

    try {
      const syncedLogos: Record<string, ModuleLogoRecord> = { ...moduleLogos };
      for (const [modId, imgUrl] of Object.entries(DEFAULT_LOGO_PATHS)) {
        if (syncedLogos[modId]?.dataUrl) continue;
        try {
          const compressed = await compressImageToFirestoreDataUrl(imgUrl, 192);
          const saved = await saveModuleLogoToFirestore(
            modId,
            compressed.dataUrl,
            compressed.mimeType,
            firebaseUser
          );
          syncedLogos[modId] = saved;
          logosSynced += 1;
        } catch (err) {
          if (isQuotaExceededError(err)) {
            quotaHit = true;
            break;
          }
          console.warn('Logo sync skipped for', modId, err);
          failedCount += 1;
        }
      }
      setModuleLogos(syncedLogos);

      const migratedItems: CohortMaterial[] = [];
      const nextRecoverable = new Set(recoverablePdfIds);
      const nextMissing = new Set(missingPdfIds);
      const nextFirestoreIds = new Set(firestoreMaterialIds);

      if (!quotaHit) {
        const orderedMaterials = [...allMaterials].sort((a, b) => {
          const aBin = a.fileType === 'pdf' || a.fileType === 'image' ? 1 : 0;
          const bBin = b.fileType === 'pdf' || b.fileType === 'image' ? 1 : 0;
          if (aBin !== bBin) return aBin - bBin;
          return (a.fileSizeBytes ?? 0) - (b.fileSizeBytes ?? 0);
        });

        for (const mat of orderedMaterials) {
          try {
            const isBinaryMat = mat.fileType === 'pdf' || mat.fileType === 'image';
            if (!isBinaryMat) {
              if (nextFirestoreIds.has(mat.id)) continue;
              const saved = await saveMaterialToFirestore(
                { ...mat, status: mat.status ?? 'approved' },
                firebaseUser
              );
              migratedItems.push(saved);
              nextFirestoreIds.add(saved.id);
              textSynced += 1;
            } else if (!mat.pdfStoredInFirestore) {
              const bytes =
                mat.fileType === 'image'
                  ? await resolveMaterialImageBytes(mat.pdfUrl, mat.id)
                  : await resolvePdfBytes(mat.pdfUrl, mat.id);
              if (bytes) {
                const saved = await saveMaterialToFirestore(
                  { ...mat, status: mat.status ?? 'approved' },
                  firebaseUser,
                  bytes
                );
                await saveLocalBinaryBytes([saved.id, saved.pdfUrl ?? ''].filter(Boolean), bytes);
                migratedItems.push(saved);
                nextFirestoreIds.add(saved.id);
                nextRecoverable.delete(mat.id);
                nextMissing.delete(mat.id);
                pdfsSynced += 1;
                void fetch('/api/cohort-materials', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(saved),
                }).catch(() => {});
              } else {
                stillMissing += 1;
              }
            }
          } catch (err) {
            if (isQuotaExceededError(err)) {
              quotaHit = true;
              break;
            }
            console.warn('Material sync failed for', mat.id, err);
            failedCount += 1;
          }
        }
      }

      setFirestoreMaterialIds(nextFirestoreIds);
      setRecoverablePdfIds(nextRecoverable);
      setMissingPdfIds(nextMissing);

      if (migratedItems.length > 0) {
        setCustomMaterials((prev) => {
          const nextLocal = upsertMaterials(prev, migratedItems);
          try {
            localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(nextLocal));
          } catch {
            // Ignore quota
          }
          return nextLocal;
        });
      }

      if (quotaHit) {
        setSyncQuotaErrorUrl(FIRESTORE_QUOTA_UPGRADE_URL);
        if (uiLang === 'ar') {
          setSyncStatusMessage(
            `توقفت المزامنة مؤقتاً بسبب بلوغ الحد اليومي المجاني للكتابة في Firestore (تم حفظ ${logosSynced} شعارات و${pdfsSynced} ملف PDF و${textSynced} ملفات نصية قبل التوقف). يتجدد الحد يومياً عند منتصف الليل بتوقيت المحيط الهادئ، أو يمكنك الترقية من وحدة تحكم Firebase.`
          );
        } else {
          setSyncStatusMessage(
            `Synchronisation interrompue : quota quotidien d’écriture Firestore atteint (${logosSynced} logos, ${pdfsSynced} PDF, ${textSynced} documents texte sauvegardés avant l’arrêt). Réinitialisation à minuit (PT) ou mise à niveau via Firebase.`
          );
        }
      } else if (uiLang === 'ar') {
        setSyncStatusMessage(
          `تمت مزامنة ${logosSynced} شعارات، ${pdfsSynced} ملف PDF، و${textSynced} ملفات نصية في Firebase.` +
            (stillMissing > 0 ? ` (${stillMissing} ملف PDF مفقود من الخادم وهذا المتصفح)` : '') +
            (failedCount > 0 ? ` — تعذر رفع ${failedCount} عنصر.` : '')
        );
      } else {
        setSyncStatusMessage(
          `Synchronisé dans Firebase : ${logosSynced} logos, ${pdfsSynced} PDF, ${textSynced} documents texte.` +
            (stillMissing > 0 ? ` (${stillMissing} PDF absents du serveur et de ce navigateur)` : '') +
            (failedCount > 0 ? ` — ${failedCount} erreur(s).` : '')
        );
      }
    } finally {
      setIsSyncingFirebase(false);
    }
  };

  const handleSyncSingleToFirebase = async (mat: CohortMaterial) => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    setSyncStatusMessage(null);
    setSyncQuotaErrorUrl(null);
    try {
      const isBinaryMat = mat.fileType === 'pdf' || mat.fileType === 'image';
      const bytes =
        mat.fileType === 'image'
          ? await resolveMaterialImageBytes(mat.pdfUrl, mat.id)
          : mat.fileType === 'pdf'
          ? await resolvePdfBytes(mat.pdfUrl, mat.id)
          : null;
      if (isBinaryMat && !bytes) {
        setSyncStatusMessage(dict.adminMissingBinaryBadge);
        return;
      }
      const saved = await saveMaterialToFirestore(
        { ...mat, status: mat.status ?? 'approved' },
        firebaseUser,
        bytes
      );
      if (isBinaryMat && bytes) {
        await saveLocalBinaryBytes([saved.id, saved.pdfUrl ?? ''].filter(Boolean), bytes);
      }
      setFirestoreMaterialIds((prev) => new Set(prev).add(saved.id));
      setRecoverablePdfIds((prev) => {
        const next = new Set(prev);
        next.delete(mat.id);
        return next;
      });
      setMissingPdfIds((prev) => {
        const next = new Set(prev);
        next.delete(mat.id);
        return next;
      });
      setCustomMaterials((prev) => {
        const nextLocal = upsertMaterials(prev, [saved]);
        try {
          localStorage.setItem(LOCAL_MATERIALS_KEY, JSON.stringify(nextLocal));
        } catch {
          // Ignore quota
        }
        return nextLocal;
      });
      void fetch('/api/cohort-materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saved),
      }).catch(() => {});
      setSyncStatusMessage(
        uiLang === 'ar'
          ? `تم حفظ «${saved.title}» في Firebase بنجاح.`
          : `« ${saved.title} » enregistré dans Firebase avec succès.`
      );
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setSyncQuotaErrorUrl(FIRESTORE_QUOTA_UPGRADE_URL);
        setSyncStatusMessage(
          uiLang === 'ar'
            ? 'تعذر الرفع الآن لأن الحصة اليومية المجانية للكتابة في Firestore قد امتلأت (تتجدد عند منتصف الليل بتوقيت المحيط الهادئ).'
            : 'Envoi impossible pour le moment : quota quotidien d’écriture Firestore atteint (réinitialisation à minuit PT).'
        );
      } else {
        setSyncStatusMessage(
          err instanceof Error ? err.message : dict.adminMissingBinaryBadge
        );
      }
    }
  };

  const handleUploadModuleLogo = async (moduleId: string, file: File) => {
    if (!firebaseUser || !authUser?.isAdmin) return;
    const compressed = await compressImageToFirestoreDataUrl(file, 192);
    const saved = await saveModuleLogoToFirestore(
      moduleId,
      compressed.dataUrl,
      compressed.mimeType,
      firebaseUser
    );
    setModuleLogos((prev) => ({ ...prev, [moduleId]: saved }));
  };

  const updateModuleProgress = (nextProgress: ModuleProgress) => {
    const updated = {
      ...progressByModule,
      [activeModule.id]: nextProgress,
    };
    setProgressByModule(updated);
    try {
      localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    if (firebaseUser) {
      void saveProgressToFirestore(firebaseUser.uid, activeModule.id, nextProgress).catch(() => {});
    }
  };

  const handleToggleMastered = (cardId: string) => {
    const nextMastered = toggleIdInList(activeProgress.masteredCardIds, cardId);
    updateModuleProgress({
      ...activeProgress,
      masteredCardIds: nextMastered,
    });
  };

  const handleRateFlashcard = (cardId: string, rating: FlashcardDifficulty) => {
    const currentMap = srsByModule[activeModule.id] ?? {};
    const nextRecord = computeNextCardSchedule(cardId, rating, currentMap[cardId]);
    const nextSrs = {
      ...srsByModule,
      [activeModule.id]: {
        ...currentMap,
        [cardId]: nextRecord,
      },
    };
    setSrsByModule(nextSrs);
    try {
      localStorage.setItem(LOCAL_SRS_KEY, JSON.stringify(nextSrs));
    } catch {
      // Ignore storage error
    }

    const isMasteredNow = activeProgress.masteredCardIds.includes(cardId);
    const shouldBeMastered = rating === 'easy';
    if (shouldBeMastered !== isMasteredNow) {
      const nextMastered = shouldBeMastered
        ? toggleIdInList(activeProgress.masteredCardIds, cardId)
        : activeProgress.masteredCardIds.filter((id) => id !== cardId);
      updateModuleProgress({
        ...activeProgress,
        masteredCardIds: nextMastered,
      });
    }
  };

  const handleChallengeSolved = (challengeId: string) => {
    if (activeProgress.solvedChallengeIds.includes(challengeId)) return;
    const nextSolved = toggleIdInList(activeProgress.solvedChallengeIds, challengeId);
    updateModuleProgress({
      ...activeProgress,
      solvedChallengeIds: nextSolved,
    });
  };

  const handleChallengeAttempt = (challenge: CodeChallenge, isCorrect: boolean) => {
    const nextTelemetry = recordChallengeAttempt(
      readinessByModule[activeModule.id],
      challenge,
      isCorrect
    );
    const nextMap = {
      ...readinessByModule,
      [activeModule.id]: nextTelemetry,
    };
    setReadinessByModule(nextMap);
    try {
      localStorage.setItem(LOCAL_READINESS_KEY, JSON.stringify(nextMap));
    } catch {
      // Ignore storage error
    }
  };

  const openSandboxWithCode = (
    code?: string,
    language?: SandboxLanguage,
    sourceLabel?: string
  ) => {
    const fallbackLang = detectSandboxLanguage({ moduleLang: activeModule.programmingLang });
    setFabMenuOpen(false);
    setSandboxState({
      isOpen: true,
      language: language ?? fallbackLang,
      code: code ?? '',
      sourceLabel: sourceLabel ?? activeModule.titleFr,
    });
  };

  const openSubjectToolFromPlanner = (
    moduleId: string,
    tool: 'testme' | 'flashcards' | 'cheatsheet'
  ) => {
    setActiveModuleId(moduleId);
    setCategoryFilter('all');
    setSearchQuery('');
    setFabMenuOpen(false);
    if (tool === 'cheatsheet') {
      setPageView('subject');
      setIsCheatSheetOpen(true);
    } else {
      setPageView(tool);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const readJsonSafely = async <T = any>(response: Response): Promise<T> => {
    const rawText = await response.text();
    const parsed = parseSafeJsonText(rawText, response.status);
    if (!parsed.ok || !parsed.data) {
      throw new Error(parsed.errorMessage || `Server returned status ${response.status}`);
    }
    return parsed.data as T;
  };

  const prepareMaterialPayloads = async (files: CohortMaterial[]) => {
    const payloads = [];
    let usedBinaryBase64Chars = 0;
    let inlinePdfCount = 0;
    let inlineImageCount = 0;

    // Prioritize readable files (PDF, real binary/data-URL images, or valid text) before legacy corrupted text records
    const prioritized = [...files].sort((a, b) => {
      const aCorrupted = isCorruptedBinaryText(a.content) && !a.pdfUrl && a.fileType !== 'pdf';
      const bCorrupted = isCorruptedBinaryText(b.content) && !b.pdfUrl && b.fileType !== 'pdf';
      if (aCorrupted !== bCorrupted) return aCorrupted ? 1 : -1;
      return b.createdAtMs - a.createdAtMs;
    });

    for (const file of prioritized.slice(0, 20)) {
      let pdfBase64: string | undefined;
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;
      let extractedContent = isCorruptedBinaryText(file.content) ? '' : file.content;

      if (file.fileType === 'pdf') {
        const bytes = await resolvePdfBytes(file.pdfUrl, file.id);
        if (bytes && bytes.length > 0) {
          if (
            inlinePdfCount < 3 &&
            canIncludePdfBase64InRequest(bytes.length, usedBinaryBase64Chars)
          ) {
            pdfBase64 = uint8ToBase64(bytes);
            usedBinaryBase64Chars += estimateBase64Length(bytes.length);
            inlinePdfCount += 1;
          } else {
            const clientText = await extractPdfTextClientSide(bytes, 10000);
            if (clientText) {
              extractedContent = clientText;
            }
          }
        }
      } else if (isImageMaterialRecord(file)) {
        const rawBytes = await resolveMaterialImageBytes(file.pdfUrl, file.id);
        if (rawBytes && rawBytes.length > 0) {
          const detectedMime =
            detectImageMimeFromBytes(rawBytes) ??
            detectImageMimeFromFileName(file.fileName) ??
            'image/jpeg';
          const prepared = await compressImageBytesForAi(rawBytes, detectedMime, 1800, 900_000);
          if (
            inlineImageCount < 6 &&
            canIncludePdfBase64InRequest(prepared.bytes.length, usedBinaryBase64Chars)
          ) {
            imageBase64 = uint8ToBase64(prepared.bytes);
            imageMimeType = prepared.mimeType;
            usedBinaryBase64Chars += estimateBase64Length(prepared.bytes.length);
            inlineImageCount += 1;
          }
        }
      }

      payloads.push({
        id: file.id,
        title: file.title,
        category: file.category,
        cohortYear: file.cohortYear,
        fileType: file.fileType,
        fileName: file.fileName,
        content: extractedContent,
        summaryFr: file.summaryFr,
        pdfUrl: file.pdfUrl,
        ...(pdfBase64 ? { pdfBase64 } : {}),
        ...(imageBase64 ? { imageBase64, imageMimeType } : {}),
      });
    }
    return payloads;
  };

  const handleGenerateMindMap = async (selectedFiles?: CohortMaterial[]) => {
    const targetFiles =
      selectedFiles && selectedFiles.length > 0 ? selectedFiles : mindMapSourceSelection.files;
    if (mindMapSourceSelection.sourceKind === 'none' || targetFiles.length === 0) {
      setAiErrors((prev) => ({ ...prev, mindmap: dict.mindMapEmptyTitle }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, mindmap: true }));
    setAiErrors((prev) => ({ ...prev, mindmap: null }));
    try {
      const payloads = await prepareMaterialPayloads(targetFiles);
      const response = await fetch('/api/ai/mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: activeModule.id,
          moduleTitleFr: activeModule.titleFr,
          materials: payloads,
          sourceKind: mindMapSourceSelection.sourceKind,
          uiLang,
        }),
      });
      const data = await readJsonSafely(response);
      if (!response.ok || !data.mindMap) {
        throw new Error(data.error || 'Failed to generate mind map');
      }
      setMindMapsByModule((prev) => {
        const next = { ...prev, [activeModule.id]: data.mindMap as MindMapData };
        try {
          localStorage.setItem(LOCAL_MINDMAPS_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        mindmap: err instanceof Error ? err.message : 'Erreur inconnue',
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, mindmap: false }));
    }
  };

  const handleGenerateFlashcards = async (
    selectedFiles?: CohortMaterial[],
    count = 6
  ) => {
    const targetFiles =
      selectedFiles && selectedFiles.length > 0 ? selectedFiles : flashcardSourceFiles;
    if (targetFiles.length === 0) {
      setAiErrors((prev) => ({ ...prev, flashcards: dict.flashcardsEmptyTitle }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, flashcards: true }));
    setAiErrors((prev) => ({ ...prev, flashcards: null }));
    try {
      const payloads = await prepareMaterialPayloads(targetFiles);
      const existingFronts = activeFlashcards.map((c) => c.frontFr).slice(0, 15);
      const response = await fetch('/api/ai/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleTitleFr: activeModule.titleFr,
          materials: payloads,
          count,
          existingFronts,
        }),
      });
      const data = await readJsonSafely(response);
      if (!response.ok || !Array.isArray(data.cards)) {
        throw new Error(data.error || 'Failed to generate flashcards');
      }
      setFlashcardsByModule((prev) => {
        const next = { ...prev, [activeModule.id]: data.cards as FlashcardItem[] };
        try {
          localStorage.setItem(LOCAL_FLASHCARDS_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        flashcards: err instanceof Error ? err.message : 'Erreur inconnue',
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, flashcards: false }));
    }
  };

  const handleGenerateChallenge = async (
    mode: 'fill_blanks' | 'bug_fix' | 'mcq',
    selectedFiles?: CohortMaterial[],
    count = 4
  ) => {
    const targetFiles =
      selectedFiles && selectedFiles.length > 0 ? selectedFiles : testMeSourceFiles;
    if (targetFiles.length === 0) {
      setAiErrors((prev) => ({ ...prev, challenges: dict.testMeEmptyTitle }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, challenges: true }));
    setAiErrors((prev) => ({ ...prev, challenges: null }));
    try {
      const payloads = await prepareMaterialPayloads(targetFiles);
      const existingPrompts = activeChallenges
        .filter((c) => c.kind === mode)
        .map((c) => c.promptFr)
        .slice(0, 16);

      const response = await fetch('/api/ai/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: activeModule.id,
          moduleTitleFr: activeModule.titleFr,
          programmingLang: activeModule.programmingLang,
          materials: payloads,
          mode,
          count,
          existingPrompts,
        }),
      });
      const data = await readJsonSafely(response);
      const incomingList: CodeChallenge[] = Array.isArray(data.challenges)
        ? (data.challenges as CodeChallenge[])
        : data.challenge
        ? [data.challenge as CodeChallenge]
        : [];
      if (!response.ok || incomingList.length === 0) {
        throw new Error(data.error || 'Failed to generate challenge');
      }
      const sourceIds = targetFiles.map((file) => file.id);
      const stampedBatch: CodeChallenge[] = incomingList.map((item) => ({
        ...item,
        sourceMaterialIds: sourceIds,
      }));
      setExtraChallenges((prev) => {
        const next = [...stampedBatch, ...prev];
        try {
          localStorage.setItem(LOCAL_CHALLENGES_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        challenges: err instanceof Error ? err.message : 'Erreur inconnue',
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, challenges: false }));
    }
  };

  const handleExtractPostReadNotes = async (
    material: CohortMaterial,
    userIdeas: string
  ): Promise<StudyNoteItem> => {
    const mod = ACADEMIC_MODULES.find((m) => m.id === material.moduleId) ?? activeModule;
    const [payload] = await prepareMaterialPayloads([material]);

    const response = await fetch('/api/ai/extract-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: mod.id,
        moduleTitleFr: mod.titleFr,
        material: payload,
        userIdeas,
      }),
    });
    const data = await readJsonSafely(response);
    if (!response.ok || !data.note) {
      throw new Error(data.error || 'Failed to extract notes');
    }

    const savedNote: StudyNoteItem = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      moduleId: mod.id,
      materialId: material.id,
      materialTitle: material.title,
      title: data.note.title || material.title,
      userRawIdeas: userIdeas,
      structuredSummaryFr: data.note.structuredSummaryFr || '',
      structuredSummaryAr: data.note.structuredSummaryAr || '',
      keyPoints: Array.isArray(data.note.keyPoints) ? data.note.keyPoints : [],
      codeOrFormula: data.note.codeOrFormula || undefined,
      createdAtMs: Date.now(),
    };

    setStudyNotesByModule((prev) => {
      const next = {
        ...prev,
        [mod.id]: [savedNote, ...(prev[mod.id] ?? [])],
      };
      try {
        localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });

    return savedNote;
  };

  const handleDeleteStudyNote = (moduleId: string, noteId: string) => {
    setStudyNotesByModule((prev) => {
      const next = {
        ...prev,
        [moduleId]: (prev[moduleId] ?? []).filter((n) => n.id !== noteId),
      };
      try {
        localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const updateStudyTasks = (updater: (prev: StudyTaskItem[]) => StudyTaskItem[]) => {
    setStudyTasks((prev) => {
      const nextTasks = updater(prev);
      try {
        localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(nextTasks));
      } catch {
        // Ignore quota errors
      }
      return nextTasks;
    });
  };

  const handleAddStudyTask = (task: StudyTaskItem) => {
    updateStudyTasks((prev) => [task, ...prev]);
    setPlannerPrefillTitle('');
  };

  const handleToggleStudyTask = (taskId: string) => {
    updateStudyTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteStudyTask = (taskId: string) => {
    updateStudyTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleScheduleTaskFromMaterial = (material: CohortMaterial) => {
    setPostReadMaterial(null);
    setActiveModuleId(material.moduleId);
    setPlannerPrefillTitle(
      uiLang === 'ar' ? `مراجعة ${material.title}` : `Réviser ${material.title}`
    );
    openStudyPage('planner');
  };

  // Focus timer countdown & completion alarm
  useEffect(() => {
    if (!focusRunning) return;
    if (!focusEndsAtMsRef.current) {
      focusEndsAtMsRef.current = Date.now() + focusSecondsLeft * 1000;
    }

    const tick = () => {
      const targetEnd = focusEndsAtMsRef.current;
      if (!targetEnd) return;
      const remaining = Math.max(0, Math.ceil((targetEnd - Date.now()) / 1000));
      setFocusSecondsLeft(remaining);
      if (remaining <= 0) {
        focusEndsAtMsRef.current = null;
        setFocusRunning(false);
        setFocusAlarmActive(true);
        if (focusSoundEnabled) {
          void playFocusAlarmBell(4);
        }
        void showDeviceNotification({
          title: dict.pomodoroTimeUpTitle,
          body: dict.pomodoroTimeUpDesc,
          tag: 'da2i-focus-complete',
        });
        setHeadsUpBanner({
          id: `focus-${Date.now()}`,
          kind: 'focus',
          sourceLabel: uiLang === 'ar' ? 'مؤقت التركيز' : 'Minuteur focus',
          title: dict.pomodoroTimeUpTitle,
          body: dict.pomodoroTimeUpDesc,
          actionLabel: uiLang === 'ar' ? 'إيقاف التنبيه' : 'Arrêter',
          onAction: () => {
            stopFocusAlarmBell();
            setFocusAlarmActive(false);
          },
        });
      }
    };

    const id = window.setInterval(tick, 350);
    return () => window.clearInterval(id);
  }, [focusRunning, focusSoundEnabled, dict.pomodoroTimeUpTitle, dict.pomodoroTimeUpDesc]);

  // Scheduled task device screen notifications watcher
  useEffect(() => {
    const checkDueTasks = () => {
      const dueTasks = findDueUnnotifiedTasks(
        studyTasks,
        notifiedTaskIdsRef.current,
        Date.now()
      );
      if (dueTasks.length === 0) return;

      for (const task of dueTasks) {
        notifiedTaskIdsRef.current.add(task.id);
      }
      try {
        localStorage.setItem(
          LOCAL_NOTIFIED_TASKS_KEY,
          JSON.stringify(Array.from(notifiedTaskIdsRef.current).slice(-200))
        );
      } catch {
        // Ignore storage quota errors
      }

      const first = dueTasks[0];
      const modTitle =
        ACADEMIC_MODULES.find((m) => m.id === first.moduleId)?.titleFr ?? first.moduleId;
      const formatted = buildScheduledTaskNotification(first, modTitle, uiLang);
      if (focusSoundEnabled) {
        void playWhatsAppStyleChime();
      }
      setHeadsUpBanner({
        id: `task-${first.id}-${Date.now()}`,
        kind: 'task',
        sourceLabel: uiLang === 'ar' ? 'جدول المهام' : 'Planning',
        title: formatted.title,
        body: formatted.body,
        actionLabel: dict.plannerOpenLinkedTargetBtn,
        onAction: () => handleOpenTaskTarget(first),
      });

      for (const task of dueTasks) {
        const mTitle =
          ACADEMIC_MODULES.find((m) => m.id === task.moduleId)?.titleFr ?? task.moduleId;
        const msg = buildScheduledTaskNotification(task, mTitle, uiLang);
        void showDeviceNotification({
          title: msg.title,
          body: msg.body,
          tag: `da2i-task-${task.id}`,
        });
      }
    };

    checkDueTasks();
    const id = window.setInterval(checkDueTasks, 10_000);
    window.addEventListener('visibilitychange', checkDueTasks);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('visibilitychange', checkDueTasks);
    };
  }, [studyTasks, uiLang, focusSoundEnabled]);

  const handleSelectFocusDuration = (minutes: number) => {
    const clamped = clampFocusDurationMinutes(minutes, 1, 180, 25);
    void unlockStudyAudio();
    stopFocusAlarmBell();
    setFocusAlarmActive(false);
    setFocusRunning(false);
    focusEndsAtMsRef.current = null;
    setFocusDurationMinutes(clamped);
    setFocusSecondsLeft(clamped * 60);
    try {
      localStorage.setItem(LOCAL_FOCUS_DURATION_KEY, JSON.stringify(clamped));
    } catch {
      // Ignore storage error
    }
  };

  const handleToggleFocusRunning = () => {
    void unlockStudyAudio();
    stopFocusAlarmBell();
    setFocusAlarmActive(false);
    if (focusRunning) {
      if (focusEndsAtMsRef.current) {
        const remaining = Math.max(
          0,
          Math.ceil((focusEndsAtMsRef.current - Date.now()) / 1000)
        );
        setFocusSecondsLeft(remaining);
      }
      focusEndsAtMsRef.current = null;
      setFocusRunning(false);
    } else {
      const baseSeconds =
        focusSecondsLeft > 0 ? focusSecondsLeft : focusDurationMinutes * 60;
      setFocusSecondsLeft(baseSeconds);
      focusEndsAtMsRef.current = Date.now() + baseSeconds * 1000;
      setFocusRunning(true);
    }
  };

  const handleResetFocusTimer = () => {
    stopFocusAlarmBell();
    setFocusAlarmActive(false);
    setFocusRunning(false);
    focusEndsAtMsRef.current = null;
    setFocusSecondsLeft(focusDurationMinutes * 60);
  };

  const handleTestFocusSound = () => {
    void unlockStudyAudio().then(() => playFocusAlarmBell(2));
  };

  const handleDismissFocusAlarm = () => {
    stopFocusAlarmBell();
    setFocusAlarmActive(false);
  };

  const handleRequestNotificationPermission = async () => {
    void unlockStudyAudio();
    const perm = await requestDeviceNotificationPermission();
    setNotificationPermission(perm);
  };

  const handleSendTestNotification = async () => {
    void unlockStudyAudio();
    let perm = getDeviceNotificationPermission();
    if (perm === 'default') {
      perm = await requestDeviceNotificationPermission();
      setNotificationPermission(perm);
    }
    if (focusSoundEnabled) {
      void playWhatsAppStyleChime();
    }
    const sampleTitle =
      uiLang === 'ar'
        ? `حان وقت مراجعة المادة: ${activeModule.titleFr}`
        : `Rappel de révision : ${activeModule.titleFr}`;
    const sampleBody =
      uiLang === 'ar'
        ? 'هذا شكل الإشعار المنبثق على الشاشة تماماً مثل رسالة واتساب لمهامك وطلبات الانضمام.'
        : 'Aperçu de notification contextuelle pour vos révisions et demandes d’accès.';

    await showDeviceNotification({
      title: sampleTitle,
      body: sampleBody,
      tag: `da2i-test-${Date.now()}`,
    });

    setHeadsUpBanner({
      id: `test-${Date.now()}`,
      kind: 'test',
      sourceLabel: uiLang === 'ar' ? 'إشعار DA2I' : 'Notification DA2I',
      title: sampleTitle,
      body: sampleBody,
      actionLabel: uiLang === 'ar' ? 'فتح جدول المهام' : 'Ouvrir le planning',
      onAction: () => openStudyPage('planner'),
    });
  };

  const handleOpenTaskTarget = (task: StudyTaskItem) => {
    setHeadsUpBanner(null);
    setActiveModuleId(task.moduleId);
    setCategoryFilter('all');
    setSearchQuery('');

    if (task.targetMaterialId) {
      const targetMat = visibleCatalogMaterials.find((m) => m.id === task.targetMaterialId);
      if (targetMat) {
        if (task.targetType === 'td') {
          setPageView('testme');
        } else {
          setPageView('subject');
          setReaderMaterial(targetMat);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    if (task.targetType === 'flashcards') {
      setPageView('flashcards');
    } else if (task.targetType === 'td') {
      setPageView('testme');
    } else {
      setPageView('subject');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateAiStudyPlan = async () => {
    if (allMaterials.length === 0) return;
    setAiLoading((prev) => ({ ...prev, studyPlan: true }));
    setAiErrors((prev) => ({ ...prev, studyPlan: null }));
    try {
      const materialsSummary = allMaterials.map((m) => ({
        moduleId: m.moduleId,
        title: m.title,
        category: m.category,
        summaryFr: m.summaryFr,
      }));
      const response = await fetch('/api/ai/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialsSummary,
          existingTasks: studyTasks.map((t) => ({ title: t.title, moduleId: t.moduleId })),
          todayIso: new Date().toISOString().slice(0, 10),
          uiLang,
        }),
      });
      const data = await readJsonSafely(response);
      if (!response.ok || !Array.isArray(data.tasks)) {
        throw new Error(data.error || 'Failed to generate study plan');
      }

      const validModuleIds = new Set(ACADEMIC_MODULES.map((m) => m.id));
      const newTasks: StudyTaskItem[] = data.tasks
        .filter((item: any) => item && typeof item.title === 'string' && item.title.trim())
        .map((item: any, idx: number) => {
          const validTime = sanitizeScheduleTime(item.dueTime);
          const rawDuration = Number(item.durationMinutes);
          const durationMinutes =
            Number.isFinite(rawDuration) && rawDuration >= 15 && rawDuration <= 240
              ? Math.round(rawDuration)
              : undefined;
          return {
            id: `task_ai_${Date.now()}_${idx}`,
            moduleId: validModuleIds.has(item.moduleId) ? item.moduleId : activeModule.id,
            title: item.title.trim(),
            dueDate:
              typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
                ? item.dueDate
                : new Date().toISOString().slice(0, 10),
            ...(validTime ? { dueTime: validTime } : {}),
            ...(durationMinutes ? { durationMinutes } : {}),
            priority: (['high', 'medium', 'normal'].includes(item.priority)
              ? item.priority
              : 'medium') as StudyTaskPriority,
            kind: (['cours', 'td', 'devoir', 'examen', 'revision'].includes(item.kind)
              ? item.kind
              : 'revision') as StudyTaskKind,
            completed: false,
            createdAtMs: Date.now() + idx,
          };
        });

      updateStudyTasks((prev) => [...newTasks, ...prev]);
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        studyPlan: err instanceof Error ? err.message : 'Erreur inconnue',
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, studyPlan: false }));
    }
  };

  const handleGeneratePodcastAudio = async (
    episode: PodcastEpisode,
    spokenLang: PodcastLang
  ) => {
    setAiLoading((prev) => ({ ...prev, podcastAudio: true }));
    try {
      const response = await fetch('/api/ai/podcast-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          turns: episode.turns,
          spokenLang,
        }),
      });
      const data = await readJsonSafely(response);
      if (!response.ok || !data.audioUrl) {
        throw new Error(data.error || 'Failed to synthesize audio');
      }
      setPodcastsByModule((prev) => {
        const existing = prev[episode.moduleId];
        if (!existing || existing.id !== episode.id) return prev;
        const updated = mergePodcastAudioResult(
          existing,
          spokenLang,
          data.audioUrl,
          data.audioModel
        );
        const next = { ...prev, [episode.moduleId]: updated };
        try {
          localStorage.setItem(LOCAL_PODCASTS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        podcast: err instanceof Error ? err.message : 'Erreur audio',
        podcastCode: null,
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, podcastAudio: false }));
    }
  };

  const handleGeneratePodcast = async (
    engine: PodcastEngine,
    focusPrompt: string,
    language: PodcastLang,
    selectedFiles?: CohortMaterial[]
  ) => {
    const targetFiles =
      selectedFiles && selectedFiles.length > 0 ? selectedFiles : podcastSourceFiles;
    if (targetFiles.length === 0) {
      setAiErrors((prev) => ({
        ...prev,
        podcast: dict.podcastEmptyTitle,
        podcastCode: null,
      }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, podcast: true }));
    setAiErrors((prev) => ({ ...prev, podcast: null, podcastCode: null }));
    try {
      const payloads = await prepareMaterialPayloads(targetFiles);
      const response = await fetch('/api/ai/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: activeModule.id,
          moduleTitleFr: activeModule.titleFr,
          materials: payloads,
          engine,
          focusPrompt,
          language,
        }),
      });
      const data = await readJsonSafely(response);
      if (!response.ok || !data.episode) {
        setAiErrors((prev) => ({
          ...prev,
          podcast: data.error || 'Failed to generate podcast',
          podcastCode: data.errorCode || null,
        }));
        return;
      }

      const savedEpisode: PodcastEpisode = {
        ...(data.episode as PodcastEpisode),
        language: (data.episode as PodcastEpisode).language ?? language,
      };
      setPodcastsByModule((prev) => {
        const next = { ...prev, [activeModule.id]: savedEpisode };
        try {
          localStorage.setItem(LOCAL_PODCASTS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });

      if (activeModule.id !== 'arch') {
        void handleGeneratePodcastAudio(savedEpisode, language);
      }
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        podcast: err instanceof Error ? err.message : 'Erreur inconnue',
        podcastCode: null,
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, podcast: false }));
    }
  };

  const handleAskPodcastQuestion = async (
    episode: PodcastEpisode,
    question: string,
    spokenLang: PodcastLang,
    selectedFiles: CohortMaterial[]
  ): Promise<PodcastQaItem | null> => {
    const targetFiles =
      selectedFiles && selectedFiles.length > 0 ? selectedFiles : podcastSourceFiles;
    const payloads = await prepareMaterialPayloads(targetFiles.slice(0, 6));
    const response = await fetch('/api/ai/podcast-ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: activeModule.id,
        moduleTitleFr: activeModule.titleFr,
        question,
        language: spokenLang,
        episodeContext: {
          titleFr: episode.titleFr,
          overviewFr: episode.overviewFr,
          turns: episode.turns.slice(0, 6),
        },
        materials: payloads,
      }),
    });
    const data = await readJsonSafely(response);
    if (!response.ok || !data.answer) {
      throw new Error(data.error || 'Failed to answer question');
    }
    return data.answer as PodcastQaItem;
  };

  const liveTimerMins = String(Math.floor(focusSecondsLeft / 60)).padStart(2, '0');
  const liveTimerSecs = String(focusSecondsLeft % 60).padStart(2, '0');

  // Private site gate: only admin (medsaleh2217@gmail.com verified) or explicitly approved users enter
  if (!authReady || !isAccessGranted) {
    let gateState: GateState = 'loading';
    if (!authReady) {
      gateState = 'loading';
    } else if (!firebaseUser) {
      gateState = 'signed_out';
    } else if (isUnverifiedAdminAttempt) {
      gateState = 'unverified_admin';
    } else if (accessCheckError) {
      gateState = 'error';
    } else if (accessCheckLoading || !myAccessRequest) {
      gateState = 'request_loading';
    } else if (myAccessRequest.status === 'rejected') {
      gateState = 'rejected';
    } else {
      gateState = 'pending';
    }

    return (
      <AuthGateView
        gateState={gateState}
        user={firebaseUser}
        accessRequest={myAccessRequest}
        gateError={accessCheckError}
        uiLang={uiLang}
        dict={dict}
        onToggleLang={() => setUiLang((prev) => (prev === 'ar' ? 'fr' : 'ar'))}
        onAuthenticated={(user) => {
          setFirebaseUser(user);
          const summary = toAuthUserSummary(user);
          setAuthUser(summary);
        }}
        onRetryCheck={() => setAccessRetryTick((t) => t + 1)}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900 overflow-x-clip relative">
      {/* Ambient Backdrop & Subtle Dot Grid */}
      <div className="ai-ambient-bg" aria-hidden="true" />
      <div className="ai-dot-grid" aria-hidden="true" />

      <WhatsAppToastBanner
        banner={headsUpBanner}
        uiLang={uiLang}
        onDismiss={() => setHeadsUpBanner(null)}
      />

      <OfflineIndicator dict={dict} />

      {/* Clean Sticky Frosted Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/75">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-[70px] gap-1.5 sm:gap-3">
            {/* Brand Lockup with Custom DA2I Archive SVG Logo */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                navigateHome();
              }}
              className="flex items-center gap-1.5 sm:gap-3 group text-start shrink-0"
            >
              <img
                src="/icon.svg"
                alt="DA2I Archive"
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform shrink-0"
              />
              <div className="flex flex-col">
                <span className="ltr-academic text-[13px] sm:text-xl font-extrabold tracking-tight text-slate-900 leading-none whitespace-nowrap">
                  DA2I{' '}
                  <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    Archive
                  </span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-0.5 hidden sm:inline">
                  {dict.brandSubtitle}
                </span>
              </div>
            </a>

            {/* Right / End Tools: PWA Install + Live Timer + Admin + Planner + Add File + Profile Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <PWAInstallButton dict={dict} />

              {(focusRunning || focusAlarmActive) && pageView !== 'planner' && (
                <button
                  type="button"
                  onClick={() => openStudyPage('planner')}
                  data-testid="header-live-timer-pill"
                  className={`inline-flex items-center gap-1.5 h-9 sm:h-auto px-2.5 sm:px-3 sm:py-1.5 rounded-full text-xs font-mono font-bold border transition-all cursor-pointer tabular-nums shrink-0 ${
                    focusAlarmActive
                      ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                      : 'bg-slate-900 border-slate-800 text-white hover:bg-slate-800'
                  }`}
                  dir="ltr"
                >
                  <Timer className="w-3.5 h-3.5 text-blue-300" />
                  <span>
                    {liveTimerMins}:{liveTimerSecs}
                  </span>
                </button>
              )}

              {authUser?.isAdmin && (
                <button
                  type="button"
                  onClick={() => openStudyPage('admin')}
                  data-testid="header-admin-btn"
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 h-8 sm:h-auto px-2 sm:px-3.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    pageView === 'admin'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{dict.adminPanelBtn}</span>
                  {(adminModerationStats.pending.length + pendingJoinRequestsCount) > 0 && (
                    <span className="font-mono text-[10px] font-bold bg-rose-500 text-white px-1.5 py-0.2 rounded-full tabular-nums">
                      {adminModerationStats.pending.length + pendingJoinRequestsCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => openStudyPage('planner')}
                aria-label={dict.navPlanner}
                className={`relative inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  pageView === 'planner'
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-slate-100/90 hover:bg-slate-200/70 border-slate-200/80 text-slate-700'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="hidden md:inline">{dict.navPlanner}</span>
                {pendingTasksCount > 0 && (
                  <span className="font-mono text-[10px] font-bold bg-blue-600 text-white px-1.5 py-0.2 rounded-full tabular-nums">
                    {pendingTasksCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => openUploadModalWithCategory('td')}
                data-testid="header-add-file-btn"
                aria-label={dict.addDocument}
                className="inline-flex items-center gap-1 sm:gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98] text-white text-[11px] sm:text-sm font-semibold px-3 sm:px-5 py-2 sm:py-2.5 rounded-full shadow-sm shadow-blue-600/25 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                <span className="sm:hidden">{uiLang === 'ar' ? 'إضافة' : 'Ajouter'}</span>
                <span className="hidden sm:inline">{dict.addDocument}</span>
              </button>

              <ProfileMenu
                authUser={authUser}
                uiLang={uiLang}
                dict={dict}
                onChangeLang={setUiLang}
                onOpenSignIn={() => {
                  setPendingUploadAfterAuth(null);
                  setIsAuthModalOpen(true);
                }}
                onSignOut={() => void handleSignOut()}
              />
            </div>
          </div>
        </div>
      </header>

      {submissionToast && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{submissionToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setSubmissionToast(null)}
              aria-label={dict.uploadCancel}
              className="w-7 h-7 rounded-full hover:bg-emerald-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {focusAlarmActive && pageView !== 'planner' && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            role="alert"
            className="rounded-2xl bg-rose-600 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg"
          >
            <div className="flex items-center gap-2.5">
              <BellRing className="w-5 h-5 shrink-0 animate-bounce" />
              <div>
                <p className="text-sm font-extrabold">{dict.pomodoroTimeUpTitle}</p>
                <p className="text-xs text-rose-100">{dict.pomodoroTimeUpDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissFocusAlarm}
              className="px-4 py-1.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-extrabold cursor-pointer"
            >
              {dict.pomodoroDismissAlarmBtn}
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp-style floating popup notification replaces the old static inline bar */}



      {/* Main Multi-Page Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
        <AnimatePresence mode="wait">
          {/* PAGE 1: HOME — HERO GLASS + 4 OFFICIAL DA2I MODULES */}
          {pageView === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-10"
            >
              {/* Frosted Glass Hero Card with Isometric Vector Illustration */}
              <section className="hero-glass rounded-3xl border border-blue-200/70 shadow-ai-card relative overflow-hidden">
                <div
                  className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"
                  aria-hidden="true"
                />
                <div
                  className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"
                  aria-hidden="true"
                />

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-4">
                  {/* Text & Filters Column */}
                  <div className="lg:col-span-7 p-6 sm:p-9 lg:py-11 lg:px-11 space-y-5">


                    <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-tight">
                      <span>{dict.heroTitlePrefix} </span>
                      <span className="ltr-academic bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        DA2I
                      </span>
                    </h1>

                    <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                      {dict.homeSubtitle}
                    </p>                    <div className="pt-2 max-w-2xl">
                      <div className="relative w-full">
                        <input
                          type="search"
                          value={subjectSearch}
                          onChange={(e) => setSubjectSearch(e.target.value)}
                          placeholder={dict.searchSubjectsPlaceholder}
                          className="w-full bg-white/95 hover:bg-white border border-slate-200/90 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-2xl py-3 ps-4 pe-10 text-sm text-slate-800 placeholder:text-slate-400 shadow-2xs outline-none transition-all"
                        />
                        <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute top-1/2 -translate-y-1/2 end-3.5" />
                      </div>
                    </div>
                  </div>

                  {/* Floating Isometric Illustration Column */}
                  <div className="lg:col-span-5 relative flex items-center justify-center px-4 pb-6 lg:p-0 lg:h-full min-h-[250px] sm:min-h-[290px]">
                    <div
                      className="absolute w-72 h-72 bg-blue-500/15 rounded-full blur-3xl pointer-events-none"
                      aria-hidden="true"
                    />
                    <div className="w-full max-w-[440px] lg:max-w-none lg:w-[110%] animate-float illustration-mask select-none">
                      <HeroIsometricSvg />
                    </div>
                  </div>
                </div>
              </section>

              {/* Empty Search State */}
              {moduleGroups.length === 0 ? (
                <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-slate-200/80 p-10 text-center space-y-3 shadow-ai-card">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{dict.noMaterialsTitle}</h3>
                  <p className="text-sm text-slate-500">{dict.noMaterialsDesc}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubjectSearch('');
                      setCohortFilter('all');
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 pt-1 cursor-pointer"
                  >
                    {dict.resetFilters}
                  </button>
                </div>
              ) : (
                /* 4 University Modules Grid (C14L231 .. C14L234) */
                <div className="space-y-10">
                  {moduleGroups.map((group, gIdx) => (
                    <motion.section
                      key={group.groupCode}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: gIdx * 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="space-y-4"
                    >
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pb-1 ltr-academic"
                        dir="ltr"
                      >
                        <h2 className="text-[15px] sm:text-base font-bold text-slate-800 flex flex-wrap items-center gap-2">
                          <span className="text-blue-600 font-extrabold tracking-wide bg-blue-50/90 border border-blue-200/70 px-2.5 py-0.5 rounded-lg whitespace-nowrap shrink-0">
                            Module : {group.groupCode}
                          </span>
                          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                            |
                          </span>
                          <span>{group.groupTitleFr}</span>
                        </h2>
                        <span className="text-xs font-semibold text-slate-500 bg-white/80 border border-slate-200/80 px-3 py-1 rounded-full shadow-2xs tabular-nums whitespace-nowrap shrink-0">
                          {group.subjects.length}{' '}
                          {group.subjects.length === 1 ? 'matière' : 'matières'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {group.subjects.map((subject) => {
                          const badge = getCourseVisualBadge(subject.id, moduleLogos);
                          const docCount = visibleCatalogMaterials.filter(
                            (m) =>
                              m.moduleId === subject.id &&
                              (cohortFilter === 'all' || m.cohortYear === cohortFilter)
                          ).length;

                          return (
                            <button
                              key={subject.id}
                              type="button"
                              onClick={() => openSubject(subject.id)}
                              className="course-card group text-left rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer ltr-academic"
                              dir="ltr"
                            >
                              <div className="space-y-3.5 w-full">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${badge.gradient} text-white font-mono text-xs font-bold flex items-center justify-center shadow-xs overflow-hidden shrink-0`}
                                    >
                                      {badge.iconType === 'image' ? (
                                        <img
                                          src={badge.iconValue}
                                          alt={badge.shortName}
                                          className="w-full h-full object-cover p-1 bg-white"
                                        />
                                      ) : (
                                        badge.iconValue
                                      )}
                                    </div>
                                    <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                                      {subject.code}
                                    </span>
                                  </div>
                                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                                    {subject.credits} crédits · {docCount} doc
                                    {docCount > 1 ? 's' : ''}
                                  </span>
                                </div>

                                <h3 className="text-lg font-bold text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                                  {subject.titleFr}
                                </h3>

                                <p className="text-[13.5px] text-slate-500 leading-relaxed line-clamp-2">
                                  {subject.descriptionFr}
                                </p>
                              </div>

                              <div
                                dir={uiLang === 'ar' ? 'rtl' : 'ltr'}
                                className="w-full pt-3.5 border-t border-slate-100 flex items-center justify-between text-blue-600 font-bold text-[13.5px]"
                              >
                                <span>{dict.openSubjectLabel}</span>
                                <ArrowRight className="w-4 h-4 transition-transform rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.section>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* PAGE 2: SUBJECT FILES ARCHIVE */}
          {pageView === 'subject' && (
            <motion.div
              key={`subject-${activeModule.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 pb-20"
            >
              {/* Frosted Subject Header Card */}
              <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-ai-card relative overflow-hidden">
                <div
                  className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <button
                    type="button"
                    onClick={navigateHome}
                    className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 px-4 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                    <span>{dict.backToHome}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openStudyPage('planner')}
                      data-testid="subject-readiness-btn"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 px-3 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      <Gauge className="w-3.5 h-3.5 text-blue-600" />
                      <span>
                        {dict.readinessScoreLabel}: {activeReadinessSummary.scorePct}%
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openSandboxWithCode()}
                      data-testid="subject-sandbox-btn"
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Code2 className="w-4 h-4" />
                      <span>{dict.sandboxOpenBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCheatSheetOpen(true)}
                      data-testid="subject-cheatsheet-btn"
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3.5 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{dict.cheatSheetBtn}</span>
                    </button>

                    {activeModule.id === 'sql' && (
                      <button
                        type="button"
                        onClick={() => openStudyPage('relational_algebra')}
                        data-testid="subject-ra-studio-btn"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 px-3.5 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Database className="w-4 h-4 text-blue-700" />
                        <span>{dict.raStudioBtn}</span>
                      </button>
                    )}

                    {activeModule.id === 'python' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openPythonView('compare')}
                          data-testid="subject-python-course-btn"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-300 hover:bg-amber-400 border border-amber-400 px-3.5 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          <PlayCircle className="w-4 h-4 text-slate-950" />
                          <span>{dict.pythonCourseBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openPythonView('td2')}
                          data-testid="subject-python-td2-btn"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 px-3.5 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          <Headphones className="w-4 h-4 text-white" />
                          <span>{dict.pythonTd2Btn}</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => openStudyPage('podcast')}
                      data-testid="subject-podcast-btn"
                      className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Headphones className="w-4 h-4" />
                      <span>{dict.navPodcast}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 ltr-academic text-left" dir="ltr">
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] font-semibold text-slate-500">
                    <span className="text-blue-600 font-bold bg-blue-50 px-2.5 py-0.5 rounded-md font-mono">
                      Module {activeModule.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeModule.credits} crédits</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeModule.moduleGroupTitleFr}</span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight text-balance">
                    {activeModule.titleFr}
                  </h1>

                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-4xl">
                    {activeModule.descriptionFr}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {activeModule.topicsFr.map((topic) => (
                      <span
                        key={topic}
                        className="text-xs font-medium text-slate-600 bg-slate-100/90 border border-slate-200/80 px-3 py-1 rounded-full"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              {/* Subject Files Filter Bar */}
              <section className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-ai-card flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={dict.searchPlaceholder}
                      className="w-full bg-slate-50/80 focus:bg-white border border-slate-200/90 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl py-2.5 ps-4 pe-10 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all"
                    />
                    <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute top-1/2 -translate-y-1/2 end-3.5" />
                  </div>


                </div>

                {/* Category Tabs */}
                <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 overflow-x-auto gap-1 shrink-0">
                  {(['all', 'cours', 'td', 'devoir', 'examen'] as const).map((cat) => {
                    const label = cat === 'all' ? dict.catAll : getCategoryLabel(cat, dict);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          categoryFilter === cat
                            ? 'bg-white text-blue-600 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}{' '}
                        <span className="font-mono text-[11px] tabular-nums opacity-80">
                          {categoryCounts[cat]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Document Rows */}
              {visibleMaterials.length === 0 ? (
                <div className="bg-white/90 rounded-2xl border border-slate-200/80 p-10 text-center space-y-3 shadow-ai-card">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-base font-bold text-slate-900">
                    {moduleAllMaterials.length === 0
                      ? uiLang === 'ar'
                        ? 'لا توجد ملفات مضافة لهذه المادة بعد'
                        : 'Aucun document ajouté pour cette matière'
                      : dict.noMaterialsTitle}
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    {moduleAllMaterials.length === 0
                      ? uiLang === 'ar'
                        ? 'يمكنك إضافة ملفات الدروس والتمارين أو الامتحانات الخاصة بهذه المادة عبر زر إضافة ملف.'
                        : 'Ajoutez des cours, TD ou examens pour cette matière via le bouton Ajouter un fichier.'
                      : dict.noMaterialsDesc}
                  </p>
                  {moduleAllMaterials.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => openUploadModalWithCategory('cours')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{dict.addDocument}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('all');
                        setCohortFilter('all');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      {dict.resetFilters}
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {visibleMaterials.map((item, idx) => {
                    const isImageMat = isImageMaterialRecord(item);
                    const sizeKb = Math.max(
                      1,
                      Math.round((item.fileSizeBytes ?? formatBytesApprox(item.content)) / 1024)
                    );
                    return (
                      <motion.article
                        key={item.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                        className={`relative bg-white/95 hover:bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-5 sm:p-6 shadow-ai-card transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                          openCardMenuId === item.id ? 'z-20' : ''
                        }`}
                      >
                        <div className="min-w-0 space-y-1.5 flex-1 ltr-academic text-left" dir="ltr">
                          <div className="font-mono flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                              {getCategoryLabel(item.category, dict)}
                            </span>
                            {getEffectiveMaterialStatus(item) === 'pending' && (
                              <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                                <Clock className="w-3 h-3" />
                                <span>{dict.statusPending}</span>
                              </span>
                            )}
                            {getEffectiveMaterialStatus(item) === 'rejected' && (
                              <span className="font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                                {dict.statusRejected}
                              </span>
                            )}
                            {item.fileType === 'pdf' && (
                              <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                                PDF{item.pageCount && item.pageCount > 0 ? ` · ${item.pageCount}p` : ''}
                              </span>
                            )}
                            {isImageMat && (
                              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                IMG
                              </span>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>Promo {item.cohortYear}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-700 font-medium">{item.fileName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{sizeKb} Ko</span>
                          </div>

                          <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                            {item.fileType === 'code' ? (
                              <FileCode className="w-4 h-4 text-blue-600 shrink-0" />
                            ) : item.fileType === 'pdf' ? (
                              <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                            ) : isImageMat ? (
                              <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                            )}
                            <span className="truncate">{item.title}</span>
                          </h3>

                          <p className="text-xs sm:text-[13.5px] text-slate-500 leading-relaxed line-clamp-2">
                            {item.summaryFr}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                          <button
                            type="button"
                            onClick={() => setReaderMaterial(item)}
                            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-4 h-4 text-slate-500" />
                            <span>{dict.readInApp}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => triggerMaterialDownload(item)}
                            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2.5 rounded-xl shadow-xs shadow-blue-600/20 transition-all cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-4 h-4" />
                            <span>{dict.downloadFile}</span>
                          </button>

                          {canManageMaterial(
                            item,
                            authUser?.uid ?? null,
                            Boolean(authUser?.isAdmin)
                          ) && (
                            <div className="relative" data-card-menu-root>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenCardMenuId((prev) => (prev === item.id ? null : item.id));
                                }}
                                aria-label={`${dict.moreActionsAria}: ${item.title}`}
                                aria-haspopup="menu"
                                aria-expanded={openCardMenuId === item.id}
                                className="w-10 h-10 inline-flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {openCardMenuId === item.id && (
                                <div
                                  role="menu"
                                  className="absolute end-0 top-full mt-1.5 w-40 bg-white rounded-2xl border border-slate-200/90 shadow-xl py-1.5 z-30"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenCardMenuId(null);
                                      setEditingMaterial(item);
                                      setIsUploadOpen(true);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-start"
                                  >
                                    <Pencil className="w-4 h-4 text-blue-600 shrink-0" />
                                    <span>{dict.editFile}</span>
                                  </button>

                                  {canDeleteMaterial(Boolean(authUser?.isAdmin)) && (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      data-testid="material-delete-btn"
                                      onClick={() => {
                                        setOpenCardMenuId(null);
                                        setDeleteError(null);
                                        setPendingDeleteMaterial(item);
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-start"
                                    >
                                      <Trash2 className="w-4 h-4 shrink-0" />
                                      <span>{dict.deleteFile}</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}

              {/* Saved AI Study Notes Section for this Subject */}
              {activeStudyNotes.length > 0 && (
                <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        {dict.studyNotesSectionTitle}
                      </h2>
                    </div>
                    <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                      {activeStudyNotes.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeStudyNotes.map((note) => (
                      <article
                        key={note.id}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 ltr-academic" dir="ltr">
                              {note.title}
                            </h3>
                            {note.materialTitle && (
                              <span className="text-[11px] font-mono text-slate-500 ltr-academic">
                                {note.materialTitle}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudyNote(activeModule.id, note.id)}
                            aria-label={`${dict.studyNotesDelete}: ${note.title}`}
                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {uiLang === 'ar' ? note.structuredSummaryAr : note.structuredSummaryFr}
                        </p>

                        {note.keyPoints.length > 0 && (
                          <ul className="space-y-1 ps-4 list-disc text-xs text-slate-600">
                            {note.keyPoints.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ul>
                        )}

                        {note.codeOrFormula && (
                          <pre
                            className="bg-slate-900 text-emerald-300 rounded-xl p-2.5 text-xs font-mono overflow-x-auto"
                            dir="ltr"
                          >
                            <code>{note.codeOrFormula}</code>
                          </pre>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </motion.div>
          )}

          {/* PAGE 3: DEDICATED NOTEBOOKLM FRENCH MIND MAP */}
          {pageView === 'mindmap' && (
            <div className="pb-20">
              <MindMapView
                key={`${activeModule.id}-${activeMindMap?.branches[0]?.id ?? 'empty'}`}
                mindMap={activeMindMap}
                subjectTitleFr={activeModule.titleFr}
                sourceSelection={mindMapSourceSelection}
                uiLang={uiLang}
                dict={dict}
                isGenerating={aiLoading.mindmap}
                aiError={aiErrors.mindmap}
                onGenerateAi={(selectedFiles) => void handleGenerateMindMap(selectedFiles)}
                onOpenUpload={() => openUploadModalWithCategory('cours')}
                onBackToSubject={() => setPageView('subject')}
              />
            </div>
          )}

          {/* PAGE 4: DEDICATED INTERACTIVE 3D FLASHCARDS DECK */}
          {pageView === 'flashcards' && (
            <div className="pb-20">
              <FlashcardsView
                key={activeModule.id}
                cards={activeFlashcards}
                sourceFiles={flashcardSourceFiles}
                subjectTitleFr={activeModule.titleFr}
                masteredCardIds={activeProgress.masteredCardIds}
                scheduleMap={activeSrsMap}
                uiLang={uiLang}
                dict={dict}
                isGenerating={aiLoading.flashcards}
                aiError={aiErrors.flashcards}
                onToggleMastered={handleToggleMastered}
                onRateCard={handleRateFlashcard}
                onGenerateAi={(selectedFiles, count) =>
                  void handleGenerateFlashcards(selectedFiles, count)
                }
                onOpenUpload={() => openUploadModalWithCategory('cours')}
                onBackToSubject={() => setPageView('subject')}
              />
            </div>
          )}

          {/* PAGE 5: DEDICATED MIMO-STYLE INTERACTIVE CODE LAB (STRICTLY FROM TD) */}
          {pageView === 'testme' && (
            <div className="pb-20">
              <TestMeLab
                key={activeModule.id}
                challenges={activeChallenges}
                tdSourceFiles={testMeSourceFiles}
                subjectTitleFr={activeModule.titleFr}
                solvedChallengeIds={activeProgress.solvedChallengeIds}
                uiLang={uiLang}
                dict={dict}
                isGenerating={aiLoading.challenges}
                aiError={aiErrors.challenges}
                onChallengeSolved={handleChallengeSolved}
                onChallengeAttempt={handleChallengeAttempt}
                onOpenSandbox={openSandboxWithCode}
                onOpenRelationalAlgebraStudio={
                  activeModule.id === 'sql'
                    ? () => setPageView('relational_algebra')
                    : undefined
                }
                onOpenPythonCourse={
                  activeModule.id === 'python'
                    ? () => setPageView('python_course')
                    : undefined
                }
                onGenerateAiChallenge={(mode, selectedFiles, count) =>
                  void handleGenerateChallenge(mode, selectedFiles, count)
                }
                onOpenUploadTd={() => openUploadModalWithCategory('td')}
                onBackToSubject={() => setPageView('subject')}
              />
            </div>
          )}

          {/* EXCLUSIVE PAGE: RELATIONAL ALGEBRA STUDIO (ONLY BASES DE DONNÉES — moduleId === 'sql') */}
          {pageView === 'relational_algebra' && activeModule.id === 'sql' && (
            <div className="pb-20">
              <RelationalAlgebraStudioView
                uiLang={uiLang}
                dict={dict}
                onBackToSubject={() => setPageView('subject')}
                onOpenTestMe={() => setPageView('testme')}
              />
            </div>
          )}

          {/* EXCLUSIVE PAGE: ANIMATED PYTHON COURSE (ONLY PYTHON — moduleId === 'python') */}
          {pageView === 'python_course' && activeModule.id === 'python' && (
            <PythonCourseView
              uiLang={uiLang}
              dict={dict}
              initialTab={pythonCourseInitialTab}
              pythonMaterials={visibleCatalogMaterials.filter((m) => m.moduleId === 'python')}
              onBackToSubject={() => setPageView('subject')}
              onOpenTestMe={() => setPageView('testme')}
              onOpenSandbox={openSandboxWithCode}
            />
          )}

          {/* PAGE 6: STUDY PLANNER & FOCUS TIMER & READINESS DASHBOARD */}
          {pageView === 'planner' && (
            <StudyPlannerView
              key="planner"
              tasks={studyTasks}
              modules={ACADEMIC_MODULES}
              materials={visibleCatalogMaterials}
              readinessSummaries={allReadinessSummaries}
              defaultModuleId={activeModule.id}
              prefilledTitle={plannerPrefillTitle}
              hasUploadedMaterials={allMaterials.length > 0}
              uiLang={uiLang}
              dict={dict}
              isGeneratingAiPlan={aiLoading.studyPlan}
              aiError={aiErrors.studyPlan}
              focusDurationMinutes={focusDurationMinutes}
              focusSecondsLeft={focusSecondsLeft}
              focusRunning={focusRunning}
              focusAlarmActive={focusAlarmActive}
              focusSoundEnabled={focusSoundEnabled}
              notificationPermission={notificationPermission}
              getModuleBadge={(id) => getCourseVisualBadge(id, moduleLogos)}
              onSelectFocusDuration={handleSelectFocusDuration}
              onToggleFocusRunning={handleToggleFocusRunning}
              onResetFocusTimer={handleResetFocusTimer}
              onToggleFocusSound={() => setFocusSoundEnabled((prev) => !prev)}
              onTestFocusSound={handleTestFocusSound}
              onDismissFocusAlarm={handleDismissFocusAlarm}
              onRequestNotificationPermission={() => void handleRequestNotificationPermission()}
              onSendTestNotification={() => void handleSendTestNotification()}
              onAddTask={handleAddStudyTask}
              onToggleTask={handleToggleStudyTask}
              onDeleteTask={handleDeleteStudyTask}
              onOpenTaskTarget={handleOpenTaskTarget}
              onGenerateAiPlan={() => void handleGenerateAiStudyPlan()}
              onOpenSubjectTool={openSubjectToolFromPlanner}
              onBackHome={navigateHome}
            />
          )}

          {/* PAGE 7: DEEP-DIVE PODCAST & VIDEO EXPLAINER STUDIO */}
          {pageView === 'podcast' && (
            <PodcastView
              key={`podcast-${activeModule.id}`}
              moduleId={activeModule.id}
              episode={activePodcast}
              sourceFiles={podcastSourceFiles}
              subjectTitleFr={activeModule.titleFr}
              uiLang={uiLang}
              dict={dict}
              mistralConfigured={mistralConfigured}
              isGenerating={aiLoading.podcast}
              isGeneratingAudio={aiLoading.podcastAudio}
              error={aiErrors.podcast}
              errorCode={aiErrors.podcastCode}
              onGeneratePodcast={(engine, focus, language, selectedFiles) =>
                void handleGeneratePodcast(engine, focus, language, selectedFiles)
              }
              onGenerateAudio={(ep, spokenLang) => void handleGeneratePodcastAudio(ep, spokenLang)}
              onAskPodcastQuestion={handleAskPodcastQuestion}
              onOpenUpload={() => openUploadModalWithCategory('cours')}
              onBackToSubject={() => setPageView('subject')}
            />
          )}

          {/* PAGE 8: ADMIN MANAGEMENT & MODERATION PANEL */}
          {pageView === 'admin' && authUser?.isAdmin && (
            <AdminDashboardView
              key="admin"
              materials={allMaterials}
              modules={ACADEMIC_MODULES}
              moduleLogos={moduleLogos}
              defaultLogoPaths={DEFAULT_LOGO_PATHS}
              missingPdfIds={missingPdfIds}
              recoverablePdfIds={recoverablePdfIds}
              dict={dict}
              isSyncingFirebase={isSyncingFirebase}
              syncStatusMessage={syncStatusMessage}
              syncQuotaErrorUrl={syncQuotaErrorUrl}
              onApprove={handleApproveMaterial}
              onReject={handleRejectMaterial}
              onEdit={(mat) => {
                setEditingMaterial(mat);
                setIsUploadOpen(true);
              }}
              onDelete={(mat) => {
                setDeleteError(null);
                setPendingDeleteMaterial(mat);
              }}
              onPreview={(mat) => setReaderMaterial(mat)}
              onDownload={(mat) => void triggerMaterialDownload(mat)}
              onSyncSingle={handleSyncSingleToFirebase}
              onOpenUpload={() => openUploadModalWithCategory('cours')}
              onSyncAllToFirebase={handleSyncAllToFirebase}
              onUploadModuleLogo={handleUploadModuleLogo}
              accessRequests={accessRequests}
              initialTab={adminInitialTab}
              uiLang={uiLang}
              onUpdateAccessRequest={handleUpdateAccessRequest}
              onDeleteAccessRequest={handleDeleteAccessRequest}
              onBackHome={navigateHome}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Squircle Floating Action Button (Visible inside Subject Files Archive) */}
      {pageView === 'subject' && (
        <div
          ref={fabWrapperRef}
          className={`fixed bottom-6 z-40 flex flex-col ${
            uiLang === 'ar' ? 'left-6 items-start' : 'right-6 items-end'
          }`}
        >
          <AnimatePresence>
            {fabMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="mb-3.5 w-72 bg-white/95 backdrop-blur-xl rounded-2xl border border-blue-200/80 shadow-2xl p-2 space-y-1.5"
              >
                <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    {dict.fabMenuHeader}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                    {activeBadge.shortName}
                  </span>
                </div>

                {/* Option 1: Mind Map */}
                <button
                  type="button"
                  onClick={() => openStudyPage('mindmap')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-blue-50/90 text-slate-800 hover:text-blue-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <GitBranch className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">{dict.navMindMap}</span>
                    <span className="text-[11px] text-slate-400">{dict.toolMindmapSub}</span>
                  </div>
                </button>

                {/* Option 2: Flashcards */}
                <button
                  type="button"
                  onClick={() => openStudyPage('flashcards')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-indigo-50/90 text-slate-800 hover:text-indigo-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-100/80 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">
                      {dict.navFlashcards} ({activeFlashcards.length})
                    </span>
                    <span className="text-[11px] text-slate-400">{dict.toolFlashcardsSub}</span>
                  </div>
                </button>

                {/* Option 3: Test Me (Mimo Code Lab) */}
                <button
                  type="button"
                  onClick={() => openStudyPage('testme')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-sky-50/90 text-slate-800 hover:text-sky-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-sky-100/80 text-sky-600 group-hover:bg-sky-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">
                      {dict.navTestMe} ({activeChallenges.length})
                    </span>
                    <span className="text-[11px] text-slate-400">{dict.toolTestMeSub}</span>
                  </div>
                </button>

                {/* Option 4: Deep-Dive Podcast */}
                <button
                  type="button"
                  onClick={() => openStudyPage('podcast')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-violet-50/90 text-slate-800 hover:text-violet-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-violet-100/80 text-violet-600 group-hover:bg-violet-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">{dict.navPodcast}</span>
                    <span className="text-[11px] text-slate-400">{dict.toolPodcastSub}</span>
                  </div>
                </button>

                {/* EXCLUSIVE: Relational Algebra Studio (ONLY for Base de données / sql) */}
                {activeModule.id === 'sql' && (
                  <button
                    type="button"
                    data-testid="fab-ra-studio-btn"
                    onClick={() => openStudyPage('relational_algebra')}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-blue-50/90 text-slate-800 hover:text-blue-700"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-700 group-hover:bg-blue-700 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <Database className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 text-start">
                      <span className="text-sm font-bold leading-tight">{dict.raStudioBtn}</span>
                      <span className="text-[11px] text-slate-400">{dict.raStudioSub}</span>
                    </div>
                  </button>
                )}

                {/* EXCLUSIVE: Animated Python Course & TD 2 Audio Solutions (ONLY for Python / python) */}
                {activeModule.id === 'python' && (
                  <>
                    <button
                      type="button"
                      data-testid="fab-python-course-btn"
                      onClick={() => openPythonView('compare')}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-amber-50 text-slate-800 hover:text-slate-950"
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-100 text-slate-950 group-hover:bg-amber-400 flex items-center justify-center shrink-0 transition-colors">
                        <PlayCircle className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col flex-1 text-start">
                        <span className="text-sm font-bold leading-tight">{dict.pythonCourseBtn}</span>
                        <span className="text-[11px] text-slate-400">{dict.pythonCourseSub}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      data-testid="fab-python-td2-btn"
                      onClick={() => openPythonView('td2')}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-emerald-50 text-slate-800 hover:text-slate-950"
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <Headphones className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col flex-1 text-start">
                        <span className="text-sm font-bold leading-tight">{dict.pythonTd2Btn}</span>
                        <span className="text-[11px] text-slate-400">{dict.pythonTd2Sub}</span>
                      </div>
                    </button>
                  </>
                )}

                {/* Option 5: Code Sandbox */}
                <button
                  type="button"
                  onClick={() => openSandboxWithCode()}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-emerald-50/90 text-slate-800 hover:text-emerald-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-100/80 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Code2 className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">{dict.sandboxOpenBtn}</span>
                    <span className="text-[11px] text-slate-400">Python · SQL · JS</span>
                  </div>
                </button>

                {/* Option 6: Printable Cheat Sheet */}
                <button
                  type="button"
                  onClick={() => {
                    setFabMenuOpen(false);
                    setIsCheatSheetOpen(true);
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-blue-50/90 text-slate-800 hover:text-blue-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <Printer className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">{dict.cheatSheetBtn}</span>
                    <span className="text-[11px] text-slate-400">PDF · Markdown</span>
                  </div>
                </button>

                {/* Option 7: Study Planner */}
                <button
                  type="button"
                  onClick={() => openStudyPage('planner')}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-all group cursor-pointer text-start hover:bg-emerald-50/90 text-slate-800 hover:text-emerald-700"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-100/80 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col flex-1 text-start">
                    <span className="text-sm font-bold leading-tight">
                      {dict.navPlanner} ({pendingTasksCount})
                    </span>
                    <span className="text-[11px] text-slate-400">{dict.plannerSubtitle}</span>
                  </div>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setFabMenuOpen((prev) => !prev)}
            aria-expanded={fabMenuOpen}
            aria-label={dict.studyToolsTrigger}
            className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 hover:from-blue-700 hover:to-indigo-700 text-white shadow-fab-glow flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border border-white/25 group"
          >
            {fabMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Sparkles className="w-6 h-6 transition-transform duration-300 group-hover:rotate-12" />
            )}
          </button>
        </div>
      )}

      {/* Clean Frosted Footer */}
      <footer className="mt-auto border-t border-slate-200/75 bg-white/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="ltr-academic font-bold text-slate-800">{dict.brandName}</span>
            <span aria-hidden="true">•</span>
            <span>{dict.footerDesc}</span>
          </div>
          <div className="font-mono text-slate-400" dir="ltr">
            C14L231 · C14L232 · C14L233 · C14L234
          </div>
        </div>
      </footer>

      <DocumentReaderModal
        material={readerMaterial}
        uiLang={uiLang}
        dict={dict}
        canManageCurrent={Boolean(
          readerMaterial &&
            canManageMaterial(
              readerMaterial,
              authUser?.uid ?? null,
              Boolean(authUser?.isAdmin)
            )
        )}
        onReuploadCorrupted={(mat) => {
          setReaderMaterial(null);
          setEditingMaterial(mat);
          setIsUploadOpen(true);
        }}
        onOpenSandbox={openSandboxWithCode}
        onClose={() => {
          const closedMat = readerMaterial;
          setReaderMaterial(null);
          if (closedMat) {
            setPostReadMaterial(closedMat);
          }
        }}
      />

      <CodeSandboxModal
        isOpen={sandboxState.isOpen}
        initialLanguage={sandboxState.language}
        initialCode={sandboxState.code}
        sourceLabel={sandboxState.sourceLabel}
        dict={dict}
        onClose={() => setSandboxState((prev) => ({ ...prev, isOpen: false }))}
      />

      <CheatSheetModal
        isOpen={isCheatSheetOpen}
        subject={activeModule}
        data={activeCheatSheetData}
        readinessPct={activeReadinessSummary.scorePct}
        uiLang={uiLang}
        dict={dict}
        onClose={() => setIsCheatSheetOpen(false)}
      />

      <PostReadingNotesModal
        material={postReadMaterial}
        moduleTitleFr={
          ACADEMIC_MODULES.find((m) => m.id === postReadMaterial?.moduleId)?.titleFr ??
          activeModule.titleFr
        }
        uiLang={uiLang}
        dict={dict}
        onClose={() => setPostReadMaterial(null)}
        onExtractWithAi={handleExtractPostReadNotes}
        onScheduleTask={handleScheduleTaskFromMaterial}
      />

      <UploadMaterialModal
        key={`${activeModule.id}-${editingMaterial?.id ?? 'new'}-${uploadDefaultCategory}`}
        isOpen={isUploadOpen}
        modules={ACADEMIC_MODULES}
        defaultModuleId={activeModule.id}
        defaultCategory={uploadDefaultCategory}
        editingMaterial={editingMaterial}
        isAdmin={Boolean(authUser?.isAdmin)}
        ownerId={authUser?.uid ?? 'da2i-cohort'}
        ownerName={authUser?.displayName ?? 'Contribution Promo DA2I'}
        ownerEmail={authUser?.email}
        dict={dict}
        onClose={() => {
          setIsUploadOpen(false);
          setEditingMaterial(null);
        }}
        onSubmitBatch={handleSaveMaterials}
        onUpdateMaterial={handleUpdateMaterial}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        dict={dict}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingUploadAfterAuth(null);
        }}
        onAuthenticated={handleAuthenticatedFromModal}
      />

      <ConfirmDeleteModal
        material={pendingDeleteMaterial}
        dict={dict}
        isDeleting={isDeletingMaterial}
        error={deleteError}
        onCancel={() => {
          setPendingDeleteMaterial(null);
          setDeleteError(null);
        }}
        onConfirm={() => void handleConfirmDeleteMaterial()}
      />
    </div>
  );
}
