import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Download,
  Eye,
  FileCode,
  FileText,
  GitBranch,
  Globe,
  Headphones,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ACADEMIC_MODULES, SEED_MATERIALS } from './data/seedCatalog';
import type {
  CodeChallenge,
  CohortMaterial,
  FlashcardItem,
  MaterialCategory,
  MindMapData,
  ModuleProgress,
  PodcastEngine,
  PodcastEpisode,
  StudyNoteItem,
  StudyTaskItem,
  StudyTaskKind,
  StudyTaskPriority,
  UiLang,
} from './types';
import { getCategoryLabel, getUiDict } from './utils/i18n';
import {
  countMaterialsByCategory,
  filterMaterials,
  formatBytesApprox,
  groupModulesByCode,
  removeMaterialById,
  selectFlashcardSourceMaterials,
  selectMindMapSourceMaterials,
  selectPodcastSourceMaterials,
  selectTestMeSourceMaterials,
  toggleIdInList,
  upsertMaterials,
} from './utils/studyLogic';
import { deleteLocalPdfBytes, resolvePdfBytes } from './utils/pdfStorage';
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

type PageView =
  | 'home'
  | 'subject'
  | 'mindmap'
  | 'flashcards'
  | 'testme'
  | 'planner'
  | 'podcast';

const LOCAL_MATERIALS_KEY = 'da2i_materials_v1';
const LOCAL_PROGRESS_KEY = 'da2i_progress_v1';
const LOCAL_LANG_KEY = 'da2i_lang_v1';
const LOCAL_MINDMAPS_KEY = 'da2i_mindmaps_v1';
const LOCAL_FLASHCARDS_KEY = 'da2i_flashcards_v1';
const LOCAL_CHALLENGES_KEY = 'da2i_challenges_v1';
const LOCAL_NOTES_KEY = 'da2i_study_notes_v1';
const LOCAL_TASKS_KEY = 'da2i_study_tasks_v1';
const LOCAL_PODCASTS_KEY = 'da2i_podcasts_v1';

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

const COURSE_BADGE_MAP: Record<string, CourseVisualBadge> = {
  arch: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/image_9a01071e.png',
    gradient: 'from-indigo-600 to-blue-700',
    shortName: 'Architecture',
  },
  os: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/image_a8eb9a2f.png',
    gradient: 'from-blue-600 to-cyan-600',
    shortName: 'Systèmes',
  },
  unix: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/image_9e5c70e6.png',
    gradient: 'from-slate-700 to-slate-900',
    shortName: 'Unix',
  },
  java: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/image_6b65dae4.png',
    gradient: 'from-orange-500 to-amber-600',
    shortName: 'JavaSE',
  },
  web: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/96295-html_cd96d72b.png',
    gradient: 'from-orange-500 to-blue-600',
    shortName: 'Web',
  },
  python: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/629055-python_c705454d.png',
    gradient: 'from-blue-600 to-indigo-600',
    shortName: 'Python',
  },
  sql: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/image_4aa11ea8.png',
    gradient: 'from-emerald-600 to-teal-600',
    shortName: 'SQL / BDD',
  },
  automates: {
    iconType: 'image',
    iconValue: '/public/assets/aistudio/image_c7b5125a.png',
    gradient: 'from-violet-600 to-purple-700',
    shortName: 'Automates',
  },
  anglais: { iconType: 'text', iconValue: 'EN', gradient: 'from-cyan-600 to-blue-600', shortName: 'Anglais III' },
  francais: { iconType: 'text', iconValue: 'FR', gradient: 'from-rose-500 to-pink-600', shortName: 'Français I' },
};

function getCourseVisualBadge(moduleId: string): CourseVisualBadge {
  return (
    COURSE_BADGE_MAP[moduleId] ?? {
      iconType: 'text',
      iconValue: 'DA2I',
      gradient: 'from-blue-600 to-indigo-600',
      shortName: moduleId,
    }
  );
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

  const [readerMaterial, setReaderMaterial] = useState<CohortMaterial | null>(null);
  const [postReadMaterial, setPostReadMaterial] = useState<CohortMaterial | null>(null);
  const [plannerPrefillTitle, setPlannerPrefillTitle] = useState<string>('');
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

  // Load persisted cohort materials from Express server on boot
  useEffect(() => {
    let active = true;
    fetch('/api/cohort-materials')
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        if (!active || !Array.isArray(data.items)) return;
        setCustomMaterials((prev) => {
          const map = new Map<string, CohortMaterial>();
          for (const item of [...data.items, ...prev]) {
            if (item && typeof item.id === 'string') {
              map.set(item.id, item);
            }
          }
          return Array.from(map.values());
        });
      })
      .catch(() => {
        // Offline fallback already covered by localStorage
      });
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

  const allMaterials = useMemo(() => {
    const merged = new Map<string, CohortMaterial>();
    for (const item of SEED_MATERIALS) merged.set(item.id, item);
    for (const item of customMaterials) merged.set(item.id, item);
    return Array.from(merged.values());
  }, [customMaterials]);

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
        allMaterials.some((mat) => mat.moduleId === m.id && mat.cohortYear === cohortFilter);
      return matchText && matchPromo;
    });
    return groupModulesByCode(filtered);
  }, [subjectSearch, cohortFilter, allMaterials]);

  const activeModule = useMemo(
    () => ACADEMIC_MODULES.find((m) => m.id === activeModuleId) ?? ACADEMIC_MODULES[0],
    [activeModuleId]
  );

  const activeBadge = useMemo(
    () => getCourseVisualBadge(activeModule.id),
    [activeModule.id]
  );

  const categoryCounts = useMemo(
    () => countMaterialsByCategory(allMaterials, activeModule.id),
    [allMaterials, activeModule.id]
  );

  const visibleMaterials = useMemo(
    () =>
      filterMaterials(allMaterials, {
        moduleId: activeModule.id,
        category: categoryFilter,
        cohortYear: cohortFilter,
        searchQuery,
      }),
    [allMaterials, activeModule.id, categoryFilter, cohortFilter, searchQuery]
  );

  const moduleAllMaterials = useMemo(
    () => allMaterials.filter((m) => m.moduleId === activeModule.id),
    [allMaterials, activeModule.id]
  );

  const mindMapSourceSelection = useMemo(
    () => selectMindMapSourceMaterials(allMaterials, activeModule.id),
    [allMaterials, activeModule.id]
  );
  const testMeSourceFiles = useMemo(
    () => selectTestMeSourceMaterials(allMaterials, activeModule.id),
    [allMaterials, activeModule.id]
  );
  const flashcardSourceFiles = useMemo(
    () => selectFlashcardSourceMaterials(allMaterials, activeModule.id),
    [allMaterials, activeModule.id]
  );
  const podcastSourceFiles = useMemo(
    () => selectPodcastSourceMaterials(allMaterials, activeModule.id),
    [allMaterials, activeModule.id]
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
    target: 'mindmap' | 'flashcards' | 'testme' | 'planner' | 'podcast'
  ) => {
    setFabMenuOpen(false);
    setPageView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUploadModalWithCategory = (defaultCat: MaterialCategory = 'td') => {
    setEditingMaterial(null);
    setUploadDefaultCategory(defaultCat);
    setIsUploadOpen(true);
  };

  const handleSaveMaterials = async (materials: CohortMaterial[]) => {
    const savedItems: CohortMaterial[] = [];
    for (const material of materials) {
      const response = await fetch('/api/cohort-materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(material),
      });
      const saved = await response.json();
      if (!response.ok || !saved.item) {
        throw new Error(saved.error || 'Failed to save material');
      }
      savedItems.push(saved.item as CohortMaterial);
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

    setActiveModuleId(savedItems[0].moduleId);
    setPageView('subject');
    setCategoryFilter('all');
  };

  const handleUpdateMaterial = async (
    materialId: string,
    updated: CohortMaterial,
    previousPdfUrl?: string
  ) => {
    const response = await fetch(`/api/cohort-materials/${encodeURIComponent(materialId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    const saved = await response.json();
    if (!response.ok || !saved.item) {
      throw new Error(saved.error || 'Failed to update material');
    }

    const storedItem: CohortMaterial = saved.item;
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

    setActiveModuleId(storedItem.moduleId);
    setPageView('subject');
  };

  const handleConfirmDeleteMaterial = async () => {
    if (!pendingDeleteMaterial || isDeletingMaterial) return;
    const target = pendingDeleteMaterial;
    setIsDeletingMaterial(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/cohort-materials/${encodeURIComponent(target.id)}`, {
        method: 'DELETE',
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || dict.deleteError);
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
  };

  const handleToggleMastered = (cardId: string) => {
    const nextMastered = toggleIdInList(activeProgress.masteredCardIds, cardId);
    updateModuleProgress({
      ...activeProgress,
      masteredCardIds: nextMastered,
    });
  };

  const handleChallengeSolved = (challengeId: string) => {
    if (activeProgress.solvedChallengeIds.includes(challengeId)) return;
    const nextSolved = toggleIdInList(activeProgress.solvedChallengeIds, challengeId);
    updateModuleProgress({
      ...activeProgress,
      solvedChallengeIds: nextSolved,
    });
  };

  const prepareMaterialPayloads = async (files: CohortMaterial[]) => {
    const payloads = [];
    for (const file of files.slice(0, 6)) {
      let pdfBase64: string | undefined;
      if (file.fileType === 'pdf') {
        const bytes = await resolvePdfBytes(file.pdfUrl, file.id);
        if (bytes && bytes.length <= 6 * 1024 * 1024) {
          pdfBase64 = uint8ToBase64(bytes);
        }
      }
      payloads.push({
        id: file.id,
        title: file.title,
        category: file.category,
        cohortYear: file.cohortYear,
        fileType: file.fileType,
        fileName: file.fileName,
        content: file.content,
        summaryFr: file.summaryFr,
        pdfUrl: file.pdfUrl,
        ...(pdfBase64 ? { pdfBase64 } : {}),
      });
    }
    return payloads;
  };

  const handleGenerateMindMap = async () => {
    if (mindMapSourceSelection.sourceKind === 'none' || mindMapSourceSelection.files.length === 0) {
      setAiErrors((prev) => ({ ...prev, mindmap: dict.mindMapEmptyTitle }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, mindmap: true }));
    setAiErrors((prev) => ({ ...prev, mindmap: null }));
    try {
      const payloads = await prepareMaterialPayloads(mindMapSourceSelection.files);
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
      const data = await response.json();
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

  const handleGenerateFlashcards = async () => {
    if (flashcardSourceFiles.length === 0) {
      setAiErrors((prev) => ({ ...prev, flashcards: dict.flashcardsEmptyTitle }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, flashcards: true }));
    setAiErrors((prev) => ({ ...prev, flashcards: null }));
    try {
      const payloads = await prepareMaterialPayloads(flashcardSourceFiles);
      const response = await fetch('/api/ai/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleTitleFr: activeModule.titleFr,
          materials: payloads,
        }),
      });
      const data = await response.json();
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

  const handleGenerateChallenge = async (mode: 'fill_blanks' | 'bug_fix') => {
    if (testMeSourceFiles.length === 0) {
      setAiErrors((prev) => ({ ...prev, challenges: dict.testMeEmptyTitle }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, challenges: true }));
    setAiErrors((prev) => ({ ...prev, challenges: null }));
    try {
      const payloads = await prepareMaterialPayloads(testMeSourceFiles);
      const response = await fetch('/api/ai/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: activeModule.id,
          moduleTitleFr: activeModule.titleFr,
          programmingLang: activeModule.programmingLang,
          materials: payloads,
          mode,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.challenge) {
        throw new Error(data.error || 'Failed to generate challenge');
      }
      setExtraChallenges((prev) => {
        const next = [data.challenge as CodeChallenge, ...prev];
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
    const data = await response.json();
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
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.tasks)) {
        throw new Error(data.error || 'Failed to generate study plan');
      }

      const validModuleIds = new Set(ACADEMIC_MODULES.map((m) => m.id));
      const newTasks: StudyTaskItem[] = data.tasks
        .filter((item: any) => item && typeof item.title === 'string' && item.title.trim())
        .map((item: any, idx: number) => ({
          id: `task_ai_${Date.now()}_${idx}`,
          moduleId: validModuleIds.has(item.moduleId) ? item.moduleId : activeModule.id,
          title: item.title.trim(),
          dueDate:
            typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
              ? item.dueDate
              : new Date().toISOString().slice(0, 10),
          priority: (['high', 'medium', 'normal'].includes(item.priority)
            ? item.priority
            : 'medium') as StudyTaskPriority,
          kind: (['cours', 'td', 'devoir', 'examen', 'revision'].includes(item.kind)
            ? item.kind
            : 'revision') as StudyTaskKind,
          completed: false,
          createdAtMs: Date.now() + idx,
        }));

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
    spokenLang: 'fr' | 'ar'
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
      const data = await response.json();
      if (!response.ok || !data.audioUrl) {
        throw new Error(data.error || 'Failed to synthesize audio');
      }
      setPodcastsByModule((prev) => {
        const existing = prev[episode.moduleId];
        if (!existing || existing.id !== episode.id) return prev;
        const updated: PodcastEpisode = {
          ...existing,
          audioUrl: data.audioUrl,
          audioModel: data.audioModel,
        };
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

  const handleGeneratePodcast = async (engine: PodcastEngine, focusPrompt: string) => {
    if (podcastSourceFiles.length === 0) {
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
      const payloads = await prepareMaterialPayloads(podcastSourceFiles);
      const response = await fetch('/api/ai/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: activeModule.id,
          moduleTitleFr: activeModule.titleFr,
          materials: payloads,
          engine,
          focusPrompt,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.episode) {
        setAiErrors((prev) => ({
          ...prev,
          podcast: data.error || 'Failed to generate podcast',
          podcastCode: data.errorCode || null,
        }));
        return;
      }

      const savedEpisode = data.episode as PodcastEpisode;
      setPodcastsByModule((prev) => {
        const next = { ...prev, [activeModule.id]: savedEpisode };
        try {
          localStorage.setItem(LOCAL_PODCASTS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });

      void handleGeneratePodcastAudio(savedEpisode, 'fr');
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

  return (
    <div className="min-h-screen flex flex-col text-slate-900 overflow-x-hidden relative">
      {/* Ambient Backdrop & Subtle Dot Grid */}
      <div className="ai-ambient-bg" aria-hidden="true" />
      <div className="ai-dot-grid" aria-hidden="true" />

      {/* Clean Sticky Frosted Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/75">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-[70px] gap-1.5 sm:gap-3">
            {/* Brand Lockup */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                navigateHome();
              }}
              className="flex items-center gap-1.5 sm:gap-3 group text-start shrink-0"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform">
                <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="flex flex-col">
                <span className="ltr-academic text-sm sm:text-xl font-extrabold tracking-tight text-slate-900 leading-none whitespace-nowrap">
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

            {/* Right / End Tools: Study Planner + Language Switcher + Add File */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openStudyPage('planner')}
                aria-label={dict.navPlanner}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full text-[11px] sm:text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  pageView === 'planner'
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-slate-100/90 hover:bg-slate-200/70 border-slate-200/80 text-slate-700'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="hidden sm:inline">{dict.navPlanner}</span>
                {pendingTasksCount > 0 && (
                  <span className="font-mono text-[10px] font-bold bg-blue-600 text-white px-1.5 py-0.2 rounded-full tabular-nums">
                    {pendingTasksCount}
                  </span>
                )}
              </button>

              <div
                className="inline-flex items-center bg-slate-100/90 p-0.5 sm:p-1 rounded-full border border-slate-200/80 shadow-2xs"
                role="group"
                aria-label="Language"
              >
                <span className="px-2 text-slate-400 hidden sm:flex items-center">
                  <Globe className="w-4 h-4" />
                </span>
                <button
                  type="button"
                  onClick={() => setUiLang('ar')}
                  aria-label="العربية"
                  className={`px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap ${
                    uiLang === 'ar'
                      ? 'bg-white text-slate-900 font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  <span className="sm:hidden">عربي</span>
                  <span className="hidden sm:inline">العربية</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUiLang('fr')}
                  aria-label="Français"
                  className={`ltr-academic px-2 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap ${
                    uiLang === 'fr'
                      ? 'bg-white text-slate-900 font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  <span className="sm:hidden">FR</span>
                  <span className="hidden sm:inline">Français</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => openUploadModalWithCategory('td')}
                className="inline-flex items-center gap-1 sm:gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98] text-white text-[11px] sm:text-sm font-semibold px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-full shadow-sm shadow-blue-600/25 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                <span>{dict.addDocument}</span>
              </button>
            </div>
          </div>
        </div>
      </header>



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
                          const badge = getCourseVisualBadge(subject.id);
                          const docCount = allMaterials.filter(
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
                    className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 px-4 py-2 rounded-full transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                    <span>{dict.backToHome}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openStudyPage('podcast')}
                    data-testid="subject-podcast-btn"
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer"
                  >
                    <Headphones className="w-4 h-4" />
                    <span>{dict.navPodcast}</span>
                  </button>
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
                      onClick={() => {
                        setEditingMaterial(null);
                        setIsUploadOpen(true);
                      }}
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
                            {item.fileType === 'pdf' && (
                              <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                                PDF{item.pageCount && item.pageCount > 0 ? ` · ${item.pageCount}p` : ''}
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

                                <button
                                  type="button"
                                  role="menuitem"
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
                              </div>
                            )}
                          </div>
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
                dict={dict}
                isGenerating={aiLoading.mindmap}
                aiError={aiErrors.mindmap}
                onGenerateAi={() => void handleGenerateMindMap()}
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
                uiLang={uiLang}
                dict={dict}
                isGenerating={aiLoading.flashcards}
                aiError={aiErrors.flashcards}
                onToggleMastered={handleToggleMastered}
                onGenerateAi={() => void handleGenerateFlashcards()}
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
                onGenerateAiChallenge={(mode) => void handleGenerateChallenge(mode)}
                onOpenUploadTd={() => openUploadModalWithCategory('td')}
                onBackToSubject={() => setPageView('subject')}
              />
            </div>
          )}

          {/* PAGE 6: STUDY PLANNER & POMODORO */}
          {pageView === 'planner' && (
            <StudyPlannerView
              key="planner"
              tasks={studyTasks}
              modules={ACADEMIC_MODULES}
              defaultModuleId={activeModule.id}
              prefilledTitle={plannerPrefillTitle}
              hasUploadedMaterials={allMaterials.length > 0}
              dict={dict}
              isGeneratingAiPlan={aiLoading.studyPlan}
              aiError={aiErrors.studyPlan}
              onAddTask={handleAddStudyTask}
              onToggleTask={handleToggleStudyTask}
              onDeleteTask={handleDeleteStudyTask}
              onGenerateAiPlan={() => void handleGenerateAiStudyPlan()}
              onBackHome={navigateHome}
            />
          )}

          {/* PAGE 7: DEEP-DIVE PODCAST & VIDEO EXPLAINER STUDIO */}
          {pageView === 'podcast' && (
            <PodcastView
              key={`podcast-${activeModule.id}`}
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
              onGeneratePodcast={(engine, focus) => void handleGeneratePodcast(engine, focus)}
              onGenerateAudio={(ep, spokenLang) => void handleGeneratePodcastAudio(ep, spokenLang)}
              onOpenUpload={() => openUploadModalWithCategory('cours')}
              onBackToSubject={() => setPageView('subject')}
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

                {/* Option 5: Study Planner */}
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
        onClose={() => {
          const closedMat = readerMaterial;
          setReaderMaterial(null);
          if (closedMat) {
            setPostReadMaterial(closedMat);
          }
        }}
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
        dict={dict}
        onClose={() => {
          setIsUploadOpen(false);
          setEditingMaterial(null);
        }}
        onSubmitBatch={handleSaveMaterials}
        onUpdateMaterial={handleUpdateMaterial}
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
