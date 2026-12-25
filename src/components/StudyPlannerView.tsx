import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AcademicModule,
  CohortMaterial,
  ModuleReadinessSummary,
  StudyTaskItem,
  StudyTaskKind,
  StudyTaskPriority,
  StudyTaskTargetType,
  UiLang,
} from '../types';
import type { UiDictionary } from '../utils/i18n';
import type { DeviceNotificationPermissionState } from '../utils/studyAudio';
import {
  clampFocusDurationMinutes,
  computeTaskCompletionStats,
  FOCUS_TIMER_PRESETS_MINUTES,
  groupTasksByScheduleDay,
  sanitizeScheduleTime,
  sortStudyTasks,
} from '../utils/studyLogic';
import { formatTaskDateHuman } from '../utils/exerciseDetector';
import { SubjectPlannerPanel, type PlannerSubjectBadge } from './SubjectPlannerPanel';

interface StudyPlannerViewProps {
  tasks: StudyTaskItem[];
  modules: AcademicModule[];
  materials: CohortMaterial[];
  readinessSummaries?: ModuleReadinessSummary[];
  defaultModuleId: string;
  prefilledTitle?: string;
  hasUploadedMaterials: boolean;
  uiLang: UiLang;
  dict: UiDictionary;
  isGeneratingAiPlan: boolean;
  aiError: string | null;
  focusDurationMinutes: number;
  focusSecondsLeft: number;
  focusRunning: boolean;
  focusAlarmActive: boolean;
  focusSoundEnabled: boolean;
  notificationPermission: DeviceNotificationPermissionState;
  getModuleBadge?: (moduleId: string) => PlannerSubjectBadge;
  onSelectFocusDuration: (minutes: number) => void;
  onToggleFocusRunning: () => void;
  onResetFocusTimer: () => void;
  onToggleFocusSound: () => void;
  onTestFocusSound: () => void;
  onDismissFocusAlarm: () => void;
  onRequestNotificationPermission: () => void;
  onSendTestNotification: () => void;
  onAddTask: (task: StudyTaskItem) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenTaskTarget?: (task: StudyTaskItem) => void;
  onGenerateAiPlan: () => void;
  onOpenSubjectTool?: (moduleId: string, tool: 'testme' | 'flashcards' | 'cheatsheet') => void;
  onBackHome: () => void;
}

type TaskFilter = 'all' | 'today' | 'pending' | 'completed';

const DEFAULT_FALLBACK_BADGE = (mod: AcademicModule): PlannerSubjectBadge => ({
  iconType: 'text',
  iconValue: mod.code.slice(0, 2).toUpperCase(),
  gradient: 'from-blue-600 to-indigo-600',
  shortName: mod.titleFr,
});

interface MiniReadinessRingProps {
  pct: number;
  size?: number;
}

const MiniReadinessRing: React.FC<MiniReadinessRingProps> = ({ pct, size = 44 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 75 ? '#10b981' : clamped >= 40 ? '#f59e0b' : '#2563eb';
  const textColor =
    clamped >= 75 ? 'text-emerald-700' : clamped >= 40 ? 'text-amber-700' : 'text-blue-700';

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
      dir="ltr"
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span
        className={`absolute font-mono text-[10px] font-extrabold tabular-nums ${textColor}`}
      >
        {clamped}%
      </span>
    </div>
  );
};

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  tasks,
  modules,
  materials,
  readinessSummaries = [],
  defaultModuleId,
  prefilledTitle = '',
  hasUploadedMaterials,
  uiLang,
  dict,
  isGeneratingAiPlan,
  aiError,
  focusDurationMinutes,
  focusSecondsLeft,
  focusRunning,
  focusAlarmActive,
  focusSoundEnabled,
  notificationPermission,
  getModuleBadge,
  onSelectFocusDuration,
  onToggleFocusRunning,
  onResetFocusTimer,
  onToggleFocusSound,
  onTestFocusSound,
  onDismissFocusAlarm,
  onRequestNotificationPermission,
  onSendTestNotification,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onOpenTaskTarget,
  onGenerateAiPlan,
  onOpenSubjectTool,
  onBackHome,
}) => {
  const isAr = uiLang === 'ar';
  const todayIso = new Date().toISOString().slice(0, 10);

  // Selected subject card whose readiness + file/exercise scheduler drawer is expanded
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const subjectPanelRef = useRef<HTMLDivElement | null>(null);

  // Quick manual add drawer (collapsed by default so subject cards shine cleanly)
  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(Boolean(prefilledTitle));
  const [title, setTitle] = useState(prefilledTitle);
  const [moduleId, setModuleId] = useState(defaultModuleId);
  const [dueDate, setDueDate] = useState(todayIso);
  const [dueTime, setDueTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [priority, setPriority] = useState<StudyTaskPriority>('high');
  const [kind, setKind] = useState<StudyTaskKind>('revision');
  const [targetType, setTargetType] = useState<StudyTaskTargetType>('general');
  const [targetMaterialId, setTargetMaterialId] = useState<string>('');
  const [notifyOnDevice, setNotifyOnDevice] = useState<boolean>(true);

  // Schedule timeline filters
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [scheduleSubjectFilter, setScheduleSubjectFilter] = useState<string>('all');
  const [customMinutesInput, setCustomMinutesInput] = useState<string>(String(focusDurationMinutes));

  useEffect(() => {
    if (prefilledTitle) {
      setTitle(prefilledTitle);
      setQuickAddOpen(true);
    }
  }, [prefilledTitle]);

  useEffect(() => {
    setModuleId(defaultModuleId);
  }, [defaultModuleId]);

  useEffect(() => {
    setCustomMinutesInput(String(focusDurationMinutes));
  }, [focusDurationMinutes]);

  // Smooth scroll when user clicks a subject card to open its panel
  const handleToggleSubjectCard = (id: string) => {
    setSelectedSubjectId((prev) => {
      const next = prev === id ? null : id;
      if (next) {
        window.setTimeout(() => {
          subjectPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 90);
      }
      return next;
    });
  };

  const resolveBadge = (mod: AcademicModule): PlannerSubjectBadge => {
    if (getModuleBadge) return getModuleBadge(mod.id);
    return DEFAULT_FALLBACK_BADGE(mod);
  };

  const summaryMap = useMemo(() => {
    const map = new Map<string, ModuleReadinessSummary>();
    for (const s of readinessSummaries) {
      map.set(s.moduleId, s);
    }
    return map;
  }, [readinessSummaries]);

  const moduleMap = useMemo(() => {
    const map = new Map<string, AcademicModule>();
    for (const m of modules) {
      map.set(m.id, m);
    }
    return map;
  }, [modules]);

  const materialsCountByModule = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of materials) {
      map.set(m.moduleId, (map.get(m.moduleId) ?? 0) + 1);
    }
    return map;
  }, [materials]);

  const pendingCountByModule = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tasks) {
      if (!t.completed) {
        map.set(t.moduleId, (map.get(t.moduleId) ?? 0) + 1);
      }
    }
    return map;
  }, [tasks]);

  const avgReadinessPct = useMemo(() => {
    if (readinessSummaries.length === 0) return 0;
    const sum = readinessSummaries.reduce((acc, s) => acc + s.scorePct, 0);
    return Math.round(sum / readinessSummaries.length);
  }, [readinessSummaries]);

  const todayPendingCount = useMemo(
    () => tasks.filter((t) => t.dueDate === todayIso && !t.completed).length,
    [tasks, todayIso]
  );

  const selectedSubject = selectedSubjectId ? moduleMap.get(selectedSubjectId) ?? null : null;

  const moduleMaterials = useMemo(() => {
    const modFiles = materials.filter((m) => m.moduleId === moduleId);
    if (targetType === 'td') {
      return modFiles.filter((m) => m.category === 'td');
    }
    return modFiles;
  }, [materials, moduleId, targetType]);

  useEffect(() => {
    if (targetType === 'material' || targetType === 'td') {
      if (moduleMaterials.length === 0) {
        setTargetMaterialId('');
      } else if (!moduleMaterials.some((m) => m.id === targetMaterialId)) {
        setTargetMaterialId(moduleMaterials[0].id);
      }
    } else {
      setTargetMaterialId('');
    }
  }, [moduleMaterials, targetType, targetMaterialId]);

  const totalHours = Math.floor(focusSecondsLeft / 3600);
  const mins = String(Math.floor((focusSecondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(focusSecondsLeft % 60).padStart(2, '0');
  const formattedTimer =
    totalHours > 0 ? `${String(totalHours).padStart(2, '0')}:${mins}:${secs}` : `${mins}:${secs}`;

  const stats = useMemo(() => computeTaskCompletionStats(tasks), [tasks]);

  const visibleTasks = useMemo(() => {
    let filtered = sortStudyTasks(tasks);
    if (scheduleSubjectFilter !== 'all') {
      filtered = filtered.filter((t) => t.moduleId === scheduleSubjectFilter);
    }
    switch (filter) {
      case 'today':
        return filtered.filter((t) => t.dueDate === todayIso);
      case 'pending':
        return filtered.filter((t) => !t.completed);
      case 'completed':
        return filtered.filter((t) => t.completed);
      default:
        return filtered;
    }
  }, [tasks, filter, scheduleSubjectFilter, todayIso]);

  const scheduleDays = useMemo(() => groupTasksByScheduleDay(visibleTasks), [visibleTasks]);

  const handleApplyCustomMinutes = () => {
    const parsed = clampFocusDurationMinutes(customMinutesInput, 1, 180, focusDurationMinutes);
    setCustomMinutesInput(String(parsed));
    onSelectFocusDuration(parsed);
  };

  const handleSelectTargetType = (nextType: StudyTaskTargetType) => {
    setTargetType(nextType);
    if (nextType === 'td') {
      setKind('td');
    } else if (nextType === 'flashcards') {
      setKind('revision');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const linkedMaterial =
      targetType === 'material' || targetType === 'td'
        ? moduleMaterials.find((m) => m.id === targetMaterialId)
        : undefined;

    const modName = moduleMap.get(moduleId)?.titleFr ?? moduleId;
    const autoTitle =
      targetType === 'flashcards'
        ? isAr
          ? `مراجعة بطاقات ${modName}`
          : `Réviser flashcards ${modName}`
        : linkedMaterial
        ? isAr
          ? `مراجعة ${linkedMaterial.title}`
          : `Réviser ${linkedMaterial.title}`
        : '';

    const finalTitle = title.trim() || autoTitle;
    if (!finalTitle) return;

    onAddTask({
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      moduleId,
      title: finalTitle,
      dueDate: dueDate || todayIso,
      dueTime: sanitizeScheduleTime(dueTime),
      durationMinutes,
      priority,
      kind,
      targetType,
      ...(linkedMaterial
        ? {
            targetMaterialId: linkedMaterial.id,
            targetMaterialTitle: linkedMaterial.title,
            exerciseScope: 'full' as const,
          }
        : {}),
      notifyOnDevice,
      completed: false,
      createdAtMs: Date.now(),
    });
    setTitle('');
    setDueTime('');
    setQuickAddOpen(false);
  };

  const getPriorityBadge = (p: StudyTaskPriority) => {
    switch (p) {
      case 'high':
        return {
          label: dict.plannerPriorityHigh,
          cls: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      case 'medium':
        return {
          label: dict.plannerPriorityMedium,
          cls: 'bg-amber-50 text-amber-700 border-amber-200',
        };
      default:
        return {
          label: dict.plannerPriorityNormal,
          cls: 'bg-slate-100 text-slate-700 border-slate-200',
        };
    }
  };

  const getKindLabel = (k: StudyTaskKind) => {
    switch (k) {
      case 'cours':
        return dict.catCours;
      case 'td':
        return dict.catTd;
      case 'devoir':
        return dict.catDevoir;
      case 'examen':
        return dict.catExamen;
      default:
        return isAr ? 'مراجعة' : 'Révision';
    }
  };

  const getKindColor = (k: StudyTaskKind) => {
    switch (k) {
      case 'cours':
        return 'bg-sky-50 text-sky-700 border-sky-200/70';
      case 'td':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/70';
      case 'devoir':
        return 'bg-amber-50 text-amber-700 border-amber-200/70';
      case 'examen':
        return 'bg-rose-50 text-rose-700 border-rose-200/70';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200/70';
    }
  };

  const getTargetBadgeLabel = (task: StudyTaskItem) => {
    switch (task.targetType) {
      case 'td':
        return task.targetMaterialTitle
          ? `${dict.catTd}: ${task.targetMaterialTitle}`
          : dict.plannerTargetTd;
      case 'material':
        return task.targetMaterialTitle
          ? task.targetMaterialTitle
          : dict.plannerTargetMaterial;
      case 'flashcards':
        return dict.plannerTargetFlashcards;
      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 pb-20"
    >
      {/* Top Planner Hero Header + Customizable Focus Timer Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-ai-card flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 px-4 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{dict.backToHome}</span>
              </button>

              <button
                type="button"
                onClick={onGenerateAiPlan}
                disabled={isGeneratingAiPlan || !hasUploadedMaterials}
                className="btn-premium inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm cursor-pointer whitespace-nowrap"
              >
                {isGeneratingAiPlan ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {isGeneratingAiPlan ? dict.plannerAiSuggesting : dict.plannerAiSuggestBtn}
                </span>
              </button>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {dict.plannerTitle}
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                {isAr
                  ? 'اختر أي مادة لمتابعة مدى استعدادك وملفاتك المختبرة، ثم حدد الملف والتمارين والتوقيت الدقيق للمراجعة.'
                  : 'Choisissez une matière pour suivre votre préparation et planifier un fichier ou des exercices précis.'}
              </p>
            </div>
          </div>

          {/* Clean unboxed KPI row + Animated overall progress bar */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {isAr ? 'مهام اليوم المتبقية' : "Restant aujourd'hui"}
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                  {todayPendingCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {isAr ? 'المكتملة / الكل' : 'Terminées / Total'}
                </p>
                <p
                  className="text-xl sm:text-2xl font-extrabold text-blue-600 font-mono tabular-nums mt-0.5"
                  dir="ltr"
                >
                  {stats.completed}/{stats.total}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {isAr ? 'متوسط الاستعداد' : 'Préparation moy.'}
                </p>
                <p
                  className={`text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-0.5 ${
                    avgReadinessPct >= 75
                      ? 'text-emerald-600'
                      : avgReadinessPct >= 40
                      ? 'text-amber-600'
                      : 'text-slate-900'
                  }`}
                  dir="ltr"
                >
                  {avgReadinessPct}%
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>{isAr ? 'تقدم إنجاز جدول المراجعة' : 'Progression du planning'}</span>
                <span dir="ltr" className="font-mono tabular-nums text-slate-700">
                  {stats.pct}%
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.pct}%` }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Customizable Focus Timer Card with Resonant Bell Alarm */}
        <div
          data-testid="focus-timer-card"
          className={`lg:col-span-5 rounded-3xl border p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xl transition-colors ${
            focusAlarmActive
              ? 'bg-gradient-to-br from-rose-950 via-[#1A2233] to-[#161D29] border-rose-500/70'
              : 'bg-[#161D29] border-[#263245]'
          } text-slate-100`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-blue-300">
              <Timer className="w-4 h-4" />
              <span>{dict.pomodoroLabel}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTestFocusSound}
                data-testid="focus-test-sound-btn"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#232D3F] hover:bg-[#2E3B52] text-amber-300 border border-[#34435C] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BellRing className="w-3 h-3" />
                <span>{dict.pomodoroTestSoundBtn}</span>
              </button>
              <button
                type="button"
                onClick={onToggleFocusSound}
                aria-label={
                  focusSoundEnabled ? dict.pomodoroSoundOnLabel : dict.pomodoroSoundMutedLabel
                }
                title={
                  focusSoundEnabled ? dict.pomodoroSoundOnLabel : dict.pomodoroSoundMutedLabel
                }
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  focusSoundEnabled
                    ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                    : 'bg-[#232D3F] border-[#34435C] text-slate-400'
                }`}
              >
                {focusSoundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={dict.pomodoroLabel}
            >
              {FOCUS_TIMER_PRESETS_MINUTES.map((presetMin) => {
                const isSelected = focusDurationMinutes === presetMin;
                const label =
                  presetMin === 60
                    ? isAr
                      ? '60 د (ساعة)'
                      : '60m (1h)'
                    : `${presetMin} ${dict.pomodoroMinutesUnit}`;
                return (
                  <button
                    key={presetMin}
                    type="button"
                    data-testid={`focus-preset-${presetMin}`}
                    onClick={() => onSelectFocusDuration(presetMin)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer tabular-nums whitespace-nowrap ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-[#232D3F] hover:bg-[#2E3B52] text-slate-300 border border-[#34435C]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              <div className="inline-flex items-center gap-1 ms-auto bg-[#232D3F] border border-[#34435C] rounded-lg px-2 py-0.5">
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={customMinutesInput}
                  onChange={(e) => setCustomMinutesInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCustomMinutes();
                    }
                  }}
                  aria-label={dict.pomodoroPresetCustomLabel}
                  data-testid="focus-custom-minutes"
                  className="w-11 bg-transparent text-center font-mono text-[11px] font-bold text-white focus:outline-none tabular-nums"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomMinutes}
                  className="text-[10px] font-bold text-blue-300 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  {dict.pomodoroPresetCustomLabel}
                </button>
              </div>
            </div>
          </div>

          <div
            data-testid="pomodoro-display"
            className={`text-4xl sm:text-5xl font-mono font-extrabold tracking-tight text-center tabular-nums py-1 ${
              focusAlarmActive ? 'text-rose-200 animate-pulse' : 'text-white'
            }`}
            dir="ltr"
          >
            {formattedTimer}
          </div>

          {focusAlarmActive && (
            <div
              role="alert"
              data-testid="focus-time-up-banner"
              className="rounded-xl bg-rose-500/20 border border-rose-400/50 px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-rose-100">{dict.pomodoroTimeUpTitle}</p>
                <p className="text-[11px] text-rose-200/90 truncate">{dict.pomodoroTimeUpDesc}</p>
              </div>
              <button
                type="button"
                onClick={onDismissFocusAlarm}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                {dict.pomodoroDismissAlarmBtn}
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              data-testid="focus-start-pause-btn"
              onClick={onToggleFocusRunning}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              {focusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{focusRunning ? dict.pomodoroPause : dict.pomodoroStart}</span>
            </button>

            <button
              type="button"
              onClick={onResetFocusTimer}
              aria-label={dict.pomodoroReset}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-200 bg-[#232D3F] hover:bg-[#2E3B52] border border-[#34435C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{dict.pomodoroReset}</span>
            </button>
          </div>
        </div>
      </section>

      {aiError && (
        <div
          role="alert"
          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 break-words overflow-hidden"
        >
          {dict.aiErrorPrefix} {aiError}
        </div>
      )}

      {/* Device Screen Notification Permission Bar */}
      <section
        data-testid="planner-notifications-bar"
        className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 px-4 sm:px-5 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              notificationPermission === 'granted'
                ? 'bg-emerald-50 text-emerald-600'
                : notificationPermission === 'denied'
                ? 'bg-amber-50 text-amber-600'
                : 'bg-blue-50 text-blue-600'
            }`}
          >
            {notificationPermission === 'denied' ? (
              <BellOff className="w-4 h-4" />
            ) : (
              <BellRing className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900">
              {dict.plannerNotifyBannerTitle}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-600">
              {notificationPermission === 'granted'
                ? dict.plannerNotifyGrantedBadge
                : notificationPermission === 'denied'
                ? dict.plannerNotifyDeniedHint
                : notificationPermission === 'unsupported'
                ? dict.plannerNotifyUnsupportedHint
                : dict.plannerNotifyToggleLabel}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {notificationPermission === 'default' && (
            <button
              type="button"
              onClick={onRequestNotificationPermission}
              data-testid="enable-device-notifications-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{dict.plannerNotifyEnableBtn}</span>
            </button>
          )}
          {notificationPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={onSendTestNotification}
              data-testid="test-device-notification-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5 text-blue-600" />
              <span>{dict.plannerNotifyTestBtn}</span>
            </button>
          )}
        </div>
      </section>

      {/* SUBJECT CARDS GRID — Matches home page `.course-card` design with animations */}
      <section data-testid="readiness-dashboard" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {isAr ? 'موادك الدراسية وخطة المراجعة' : 'Vos matières et planning de révision'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {isAr
                ? 'اضغط على أي بطاقة مادة لفتح لوحة الاستعداد والملفات وتحديد التمارين بدقة'
                : 'Cliquez sur une matière pour ouvrir son suivi et planifier ses fichiers ou exercices'}
            </p>
          </div>

          <button
            type="button"
            data-testid="toggle-quick-add-btn"
            onClick={() => setQuickAddOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            {quickAddOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-blue-600" />}
            <span>
              {quickAddOpen
                ? isAr
                  ? 'إغلاق الإضافة السريعة'
                  : 'Fermer'
                : isAr
                ? 'إضافة مهمة سريعة'
                : 'Ajout rapide'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {modules.map((mod, idx) => {
            const badge = resolveBadge(mod);
            const summary = summaryMap.get(mod.id);
            const docCount = materialsCountByModule.get(mod.id) ?? 0;
            const pendingCount = pendingCountByModule.get(mod.id) ?? 0;
            const scorePct = summary?.scorePct ?? 0;
            const untestedCount = summary?.untestedMaterials.length ?? 0;
            const testedCount = Math.max(0, docCount - untestedCount);
            const dueCardsCount = summary?.dueCardsCount ?? 0;
            const isSelected = selectedSubjectId === mod.id;

            const barColor =
              scorePct >= 75
                ? 'bg-emerald-500'
                : scorePct >= 40
                ? 'bg-amber-500'
                : 'bg-blue-600';

            return (
              <motion.button
                key={mod.id}
                type="button"
                data-testid={`planner-subject-card-${mod.id}`}
                onClick={() => handleToggleSubjectCard(mod.id)}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.32,
                  delay: Math.min(idx * 0.04, 0.28),
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.985 }}
                className={`course-card group text-left rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-4 cursor-pointer ltr-academic transition-all ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-lg bg-white'
                    : 'border-slate-200/90'
                }`}
                dir="ltr"
              >
                <div className="space-y-3.5 w-full">
                  {/* Top Row: Subject Logo + Code + Credits/Docs + Readiness Ring */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${badge.gradient} text-white font-mono text-xs font-bold flex items-center justify-center shadow-xs overflow-hidden shrink-0`}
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
                      <div className="min-w-0">
                        <span className="inline-block font-mono text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                          {mod.code}
                        </span>
                        <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-0.5">
                          {mod.credits} crédits · {docCount} doc{docCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>

                    <MiniReadinessRing pct={scorePct} size={46} />
                  </div>

                  {/* Subject Title */}
                  <h3 className="text-[17px] font-bold text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                    {mod.titleFr}
                  </h3>

                  {/* Animated Readiness Progress Bar */}
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${barColor}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${scorePct}%` }}
                      transition={{ duration: 0.6, delay: Math.min(idx * 0.04, 0.25), ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>

                  {/* Compact Unboxed Status Summary */}
                  <div
                    dir={isAr ? 'rtl' : 'ltr'}
                    className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] font-medium text-slate-600 tabular-nums"
                  >
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {isAr
                          ? `${testedCount}/${docCount} مختبرة`
                          : `${testedCount}/${docCount} testés`}
                      </span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        pendingCount > 0 ? 'text-blue-700 font-semibold' : ''
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 text-blue-500/80" />
                      <span>
                        {isAr
                          ? `${pendingCount} ${pendingCount === 1 ? 'مهمة' : 'مهام'}`
                          : `${pendingCount} tâche${pendingCount !== 1 ? 's' : ''}`}
                      </span>
                    </span>
                    {dueCardsCount > 0 && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 text-indigo-700">
                          <Layers className="w-3.5 h-3.5 text-indigo-500" />
                          <span>
                            {isAr ? `${dueCardsCount} بطاقات` : `${dueCardsCount} cartes`}
                          </span>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Weak Topics Highlight (only if any) */}
                  {summary && summary.weakTopics.length > 0 && (
                    <div
                      dir={isAr ? 'rtl' : 'ltr'}
                      className="text-[11px] text-rose-700 bg-rose-50/90 border border-rose-200/70 rounded-xl px-2.5 py-1.5 flex items-start gap-1.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">
                        {dict.readinessWeakTopicsLabel}{' '}
                        <span className="font-semibold ltr-academic" dir="ltr">
                          {summary.weakTopics.map((w) => w.topic).join(' · ')}
                        </span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Footer matching home page card footer */}
                <div
                  dir={isAr ? 'rtl' : 'ltr'}
                  className="w-full pt-3 border-t border-slate-100 flex items-center justify-between text-[13px] font-bold"
                >
                  <span className={isSelected ? 'text-blue-700' : 'text-blue-600'}>
                    {isSelected
                      ? isAr
                        ? 'إخفاء لوحة المادة'
                        : 'Masquer le détail'
                      : isAr
                      ? 'الاستعداد وجدولة المهام'
                      : 'Préparation & planning'}
                  </span>
                  {isSelected ? (
                    <ChevronDown className="w-4 h-4 text-blue-700 rotate-180 transition-transform" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-blue-600 transition-transform rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* EXPANDABLE PER-SUBJECT READINESS + FILE & EXERCISE SCHEDULER PANEL */}
      <div ref={subjectPanelRef} className="scroll-mt-24">
        <AnimatePresence mode="wait">
          {selectedSubject && (
            <motion.div
              key={selectedSubject.id}
              initial={{ opacity: 0, y: 18, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <SubjectPlannerPanel
                module={selectedSubject}
                badge={resolveBadge(selectedSubject)}
                summary={summaryMap.get(selectedSubject.id)}
                materials={materials}
                tasks={tasks}
                uiLang={uiLang}
                dict={dict}
                notificationPermission={notificationPermission}
                onRequestNotificationPermission={onRequestNotificationPermission}
                onAddTask={onAddTask}
                onToggleTask={onToggleTask}
                onDeleteTask={onDeleteTask}
                onOpenTaskTarget={onOpenTaskTarget}
                onOpenSubjectTool={onOpenSubjectTool}
                onClose={() => setSelectedSubjectId(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Collapsible Quick Add Task Form */}
      <AnimatePresence initial={false}>
        {quickAddOpen && (
          <motion.section
            key="quick-add-form"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {dict.plannerAddTaskTitle}
              </h2>
              <button
                type="button"
                onClick={() => setQuickAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label={isAr ? 'إغلاق' : 'Fermer'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
            >
              <div className="sm:col-span-2 lg:col-span-12 space-y-1.5">
                <label className="block text-xs font-bold text-slate-600">
                  {dict.plannerTargetTypeLabel}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: 'general', label: dict.plannerTargetGeneral, icon: CheckCircle2 },
                      { key: 'material', label: dict.plannerTargetMaterial, icon: FileText },
                      { key: 'td', label: dict.plannerTargetTd, icon: BookOpen },
                      { key: 'flashcards', label: dict.plannerTargetFlashcards, icon: Layers },
                    ] as const
                  ).map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      data-testid={`task-target-type-${key}`}
                      onClick={() => handleSelectTargetType(key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        targetType === key
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4">
                <select
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value)}
                  aria-label={dict.uploadModuleLabel}
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 ltr-academic"
                >
                  {modules.map((mod) => (
                    <option key={mod.id} value={mod.id}>
                      {mod.titleFr}
                    </option>
                  ))}
                </select>
              </div>

              {(targetType === 'material' || targetType === 'td') && (
                <div className="lg:col-span-4">
                  {moduleMaterials.length > 0 ? (
                    <select
                      value={targetMaterialId}
                      onChange={(e) => setTargetMaterialId(e.target.value)}
                      aria-label={dict.plannerTargetFileLabel}
                      data-testid="task-target-file-select"
                      className="w-full px-3 py-2.5 text-sm bg-blue-50/50 focus:bg-white border border-blue-200 rounded-xl focus:outline-none focus:border-blue-500 ltr-academic"
                    >
                      {moduleMaterials.map((mat) => (
                        <option key={mat.id} value={mat.id}>
                          {mat.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full px-3 py-2.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl">
                      {dict.plannerTargetNoFiles}
                    </div>
                  )}
                </div>
              )}

              <div
                className={
                  targetType === 'material' || targetType === 'td'
                    ? 'sm:col-span-2 lg:col-span-4'
                    : 'sm:col-span-2 lg:col-span-8'
                }
              >
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={dict.plannerTaskTitlePlaceholder}
                  aria-label={dict.plannerAddTaskTitle}
                  required={targetType === 'general'}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="lg:col-span-3">
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  aria-label={dict.plannerTaskDateLabel}
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="lg:col-span-3">
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  aria-label={dict.plannerTaskTimeLabel}
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="lg:col-span-6 flex items-center gap-2">
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  aria-label={dict.plannerDurationLabel}
                  className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                >
                  <option value={20}>20 min</option>
                  <option value={25}>25 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                  <option value={90}>90 min</option>
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as StudyTaskPriority)}
                  aria-label={dict.plannerTaskPriorityLabel}
                  className="w-full px-2.5 py-2.5 text-xs sm:text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="high">{dict.plannerPriorityHigh}</option>
                  <option value="medium">{dict.plannerPriorityMedium}</option>
                  <option value="normal">{dict.plannerPriorityNormal}</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['revision', 'cours', 'td', 'devoir', 'examen'] as StudyTaskKind[]).map(
                      (k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setKind(k)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            kind === k
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {getKindLabel(k)}
                        </button>
                      )
                    )}
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={notifyOnDevice}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setNotifyOnDevice(checked);
                        if (checked && notificationPermission === 'default') {
                          onRequestNotificationPermission();
                        }
                      }}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{dict.plannerNotifyToggleLabel}</span>
                  </label>
                </div>

                <button
                  type="submit"
                  data-testid="planner-add-task-submit"
                  className="btn-premium inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{dict.plannerAddBtn}</span>
                </button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Master Schedule Timeline (All Subjects) */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600 shrink-0" />
            <h2 className="text-lg font-extrabold text-slate-900">
              {isAr ? 'الجدول الزمني الشامل' : 'Planning global'}
            </h2>
            <span className="text-xs font-mono font-bold text-slate-500 tabular-nums" dir="ltr">
              ({visibleTasks.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Subject Filter */}
            <select
              value={scheduleSubjectFilter}
              onChange={(e) => setScheduleSubjectFilter(e.target.value)}
              aria-label={isAr ? 'تصفية حسب المادة' : 'Filtrer par matière'}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="all">{isAr ? 'كل المواد' : 'Toutes les matières'}</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.titleFr}
                </option>
              ))}
            </select>

            {/* Segmented Status Filter with animated layoutId pill */}
            <div className="inline-flex items-center bg-white/95 p-1 rounded-xl border border-slate-200/90 gap-1 overflow-x-auto">
              {(
                [
                  ['all', dict.plannerFilterAll],
                  ['today', dict.plannerFilterToday],
                  ['pending', dict.plannerFilterPending],
                  ['completed', dict.plannerFilterCompleted],
                ] as Array<[TaskFilter, string]>
              ).map(([key, label]) => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="plannerFilterPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-blue-600 rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {visibleTasks.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white/95 rounded-3xl border border-slate-200/80 p-10 text-center space-y-2 shadow-ai-card"
          >
            <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">{dict.plannerEmptyTitle}</h3>
            <p className="text-sm text-slate-500">
              {isAr
                ? 'اضغط على أي مادة بالأعلى لإضافة جلسة مراجعة مرتبطة بملف وتمارين محددة.'
                : 'Cliquez sur une matière ci-dessus pour planifier un fichier ou des exercices précis.'}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-5">
            {scheduleDays.map((dayGroup) => (
              <div key={dayGroup.dateIso} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span>{formatTaskDateHuman(dayGroup.dateIso, uiLang)}</span>
                    {formatTaskDateHuman(dayGroup.dateIso, uiLang) !== dayGroup.dateIso && (
                      <span className="font-mono text-xs text-slate-400 font-medium" dir="ltr">
                        ({dayGroup.dateIso})
                      </span>
                    )}
                    {dayGroup.dateIso === todayIso && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-600 text-white">
                        {dict.plannerTodayBadge}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-500 tabular-nums" dir="ltr">
                    {dayGroup.tasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <AnimatePresence initial={false}>
                    {dayGroup.tasks.map((task) => {
                      const prio = getPriorityBadge(task.priority);
                      const mod = moduleMap.get(task.moduleId);
                      const badge = mod
                        ? resolveBadge(mod)
                        : {
                            iconType: 'text' as const,
                            iconValue: task.moduleId.slice(0, 2).toUpperCase(),
                            gradient: 'from-slate-500 to-slate-700',
                            shortName: task.moduleId,
                          };
                      const modTitle = mod?.titleFr ?? task.moduleId;
                      const formattedTime = sanitizeScheduleTime(task.dueTime);
                      const targetBadgeLabel = getTargetBadgeLabel(task);
                      const hasLinkedAction = Boolean(
                        onOpenTaskTarget &&
                          (task.targetMaterialId ||
                            task.targetType === 'flashcards' ||
                            task.targetType === 'td')
                      );

                      return (
                        <motion.div
                          key={task.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: isAr ? 24 : -24, transition: { duration: 0.18 } }}
                          className={`bg-white/95 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-shadow shadow-2xs hover:shadow-md ${
                            task.completed
                              ? 'border-slate-200/70 opacity-70'
                              : 'border-slate-200/90'
                          }`}
                        >
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => onToggleTask(task.id)}
                              aria-label={task.title}
                              className="mt-0.5 text-blue-600 hover:text-blue-700 shrink-0 cursor-pointer"
                            >
                              {task.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              ) : (
                                <Circle className="w-5 h-5 text-slate-400 hover:text-blue-500 transition-colors" />
                              )}
                            </button>

                            {/* Time & Duration block */}
                            <div
                              className="shrink-0 min-w-[78px] px-2.5 py-1.5 rounded-xl bg-slate-100/90 border border-slate-200/80 text-center"
                              dir="ltr"
                            >
                              <div className="inline-flex items-center justify-center gap-1 text-xs font-mono font-bold text-slate-800 tabular-nums">
                                <Clock className="w-3 h-3 text-blue-600" />
                                <span>{formattedTime ?? '--:--'}</span>
                              </div>
                              {task.durationMinutes ? (
                                <div className="text-[10px] font-mono text-slate-500 tabular-nums">
                                  {task.durationMinutes} min
                                </div>
                              ) : !formattedTime ? (
                                <div className="text-[10px] text-slate-500">
                                  {dict.plannerFlexibleTime}
                                </div>
                              ) : null}
                            </div>

                            {/* Real Subject Logo Mini Badge */}
                            <div
                              className={`hidden sm:flex w-9 h-9 rounded-xl bg-gradient-to-br ${badge.gradient} text-white font-mono text-[11px] font-bold items-center justify-center shadow-2xs overflow-hidden shrink-0`}
                              title={modTitle}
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

                            <div className="min-w-0 space-y-1.5 flex-1">
                              <p
                                className={`text-sm sm:text-base font-bold leading-snug ${
                                  task.completed
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-900'
                                }`}
                              >
                                {task.title}
                              </p>

                              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                                <span className="ltr-academic font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                                  {modTitle}
                                </span>

                                <span
                                  className={`font-semibold border px-2 py-0.5 rounded-md ${getKindColor(
                                    task.kind
                                  )}`}
                                >
                                  {getKindLabel(task.kind)}
                                </span>

                                {targetBadgeLabel && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md">
                                    <FileText className="w-3 h-3 text-slate-500 shrink-0" />
                                    <span className="truncate max-w-[190px] ltr-academic" dir="ltr">
                                      {targetBadgeLabel}
                                    </span>
                                  </span>
                                )}

                                {/* Exercise Scope Chips */}
                                {task.exerciseScope === 'selected' &&
                                task.selectedExercises &&
                                task.selectedExercises.length > 0 ? (
                                  <span
                                    className="inline-flex flex-wrap items-center gap-1"
                                    dir="ltr"
                                  >
                                    {task.selectedExercises.map((ex) => (
                                      <span
                                        key={ex}
                                        className="font-mono text-[10.5px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-md"
                                      >
                                        {ex}
                                      </span>
                                    ))}
                                  </span>
                                ) : task.targetMaterialId && task.exerciseScope === 'full' ? (
                                  <span className="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md">
                                    {isAr ? 'الملف كاملاً' : 'Fichier complet'}
                                  </span>
                                ) : null}

                                {formattedTime && task.notifyOnDevice !== false && (
                                  <span
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md"
                                    title={dict.plannerNotifyToggleLabel}
                                  >
                                    <Bell className="w-3 h-3" />
                                  </span>
                                )}

                                <span
                                  className={`font-semibold border px-2 py-0.5 rounded-md ${prio.cls}`}
                                >
                                  {prio.label}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            {hasLinkedAction && (
                              <button
                                type="button"
                                onClick={() => onOpenTaskTarget?.(task)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>{dict.plannerOpenLinkedTargetBtn}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              aria-label={`${dict.deleteFile}: ${task.title}`}
                              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};
