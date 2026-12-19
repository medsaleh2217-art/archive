import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Gauge,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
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
  const todayIso = new Date().toISOString().slice(0, 10);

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
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [customMinutesInput, setCustomMinutesInput] = useState<string>(String(focusDurationMinutes));

  useEffect(() => {
    if (prefilledTitle) {
      setTitle(prefilledTitle);
    }
  }, [prefilledTitle]);

  useEffect(() => {
    setModuleId(defaultModuleId);
  }, [defaultModuleId]);

  useEffect(() => {
    setCustomMinutesInput(String(focusDurationMinutes));
  }, [focusDurationMinutes]);

  const moduleMaterials = useMemo(() => {
    const modFiles = materials.filter((m) => m.moduleId === moduleId);
    if (targetType === 'td') {
      return modFiles.filter((m) => m.category === 'td');
    }
    return modFiles;
  }, [materials, moduleId, targetType]);

  // Keep selected material ID synced with chosen module/targetType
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
    const sorted = sortStudyTasks(tasks);
    switch (filter) {
      case 'today':
        return sorted.filter((t) => t.dueDate === todayIso);
      case 'pending':
        return sorted.filter((t) => !t.completed);
      case 'completed':
        return sorted.filter((t) => t.completed);
      default:
        return sorted;
    }
  }, [tasks, filter, todayIso]);

  const scheduleDays = useMemo(() => groupTasksByScheduleDay(visibleTasks), [visibleTasks]);

  const moduleTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of modules) {
      map.set(m.id, m.titleFr);
    }
    return map;
  }, [modules]);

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

    const modName = moduleTitleMap.get(moduleId) ?? moduleId;
    const autoTitle =
      targetType === 'flashcards'
        ? uiLang === 'ar'
          ? `مراجعة بطاقات ${modName}`
          : `Réviser flashcards ${modName}`
        : linkedMaterial
        ? uiLang === 'ar'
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
          }
        : {}),
      notifyOnDevice,
      completed: false,
      createdAtMs: Date.now(),
    });
    setTitle('');
    setDueTime('');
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
        return uiLang === 'ar' ? 'مراجعة' : 'Révision';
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
          ? `${dict.plannerTargetMaterial}: ${task.targetMaterialTitle}`
          : dict.plannerTargetMaterial;
      case 'flashcards':
        return dict.plannerTargetFlashcards;
      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6 pb-20"
    >
      {/* Top Planner Header + Customizable Focus Timer Widget */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-ai-card flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 px-4 py-2 rounded-full transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              <span>{dict.backToHome}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {dict.plannerTitle}
                </h1>
                <p className="text-sm text-slate-600 mt-1">{dict.plannerSubtitle}</p>
              </div>

              <button
                type="button"
                onClick={onGenerateAiPlan}
                disabled={isGeneratingAiPlan || !hasUploadedMaterials}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm cursor-pointer"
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
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span dir="ltr" className="font-mono tabular-nums">
                {stats.completed} / {stats.total}
              </span>
              <span dir="ltr" className="font-mono tabular-nums">
                {stats.pct}%
              </span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${stats.pct}%` }}
              />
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#232D3F] hover:bg-[#2E3B52] text-amber-300 border border-[#34435C] transition-colors cursor-pointer"
              >
                <BellRing className="w-3 h-3" />
                <span>{dict.pomodoroTestSoundBtn}</span>
              </button>
              <button
                type="button"
                onClick={onToggleFocusSound}
                aria-label={focusSoundEnabled ? dict.pomodoroSoundOnLabel : dict.pomodoroSoundMutedLabel}
                title={focusSoundEnabled ? dict.pomodoroSoundOnLabel : dict.pomodoroSoundMutedLabel}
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

          {/* Preset Duration Pills: 20, 25, 30, 45, 60 (1h) + Custom */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={dict.pomodoroLabel}>
              {FOCUS_TIMER_PRESETS_MINUTES.map((presetMin) => {
                const isSelected = focusDurationMinutes === presetMin;
                const label =
                  presetMin === 60
                    ? uiLang === 'ar'
                      ? '60 د (ساعة)'
                      : '60m (1h)'
                    : `${presetMin} ${dict.pomodoroMinutesUnit}`;
                return (
                  <button
                    key={presetMin}
                    type="button"
                    data-testid={`focus-preset-${presetMin}`}
                    onClick={() => onSelectFocusDuration(presetMin)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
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
                  className="text-[10px] font-bold text-blue-300 hover:text-white cursor-pointer"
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
                className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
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
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer"
            >
              {focusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{focusRunning ? dict.pomodoroPause : dict.pomodoroStart}</span>
            </button>

            <button
              type="button"
              onClick={onResetFocusTimer}
              aria-label={dict.pomodoroReset}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-200 bg-[#232D3F] hover:bg-[#2E3B52] border border-[#34435C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5 text-blue-600" />
              <span>{dict.plannerNotifyTestBtn}</span>
            </button>
          )}
        </div>
      </section>

      {/* Exam Readiness Dashboard */}
      {readinessSummaries.length > 0 && (
        <section
          data-testid="readiness-dashboard"
          className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-blue-600 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {dict.readinessSectionTitle}
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums" dir="ltr">
              {readinessSummaries.filter((r) => r.totalMaterials > 0).length} / {readinessSummaries.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {readinessSummaries.map((summary) => {
              const mod = modules.find((m) => m.id === summary.moduleId);
              if (!mod) return null;
              const isHighReady = summary.scorePct >= 75;
              const isMidReady = summary.scorePct >= 40 && summary.scorePct < 75;
              const barColor = isHighReady
                ? 'bg-emerald-500'
                : isMidReady
                ? 'bg-amber-500'
                : 'bg-blue-600';

              return (
                <article
                  key={summary.moduleId}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 ltr-academic text-left" dir="ltr">
                        <span className="font-mono text-[11px] font-bold text-blue-600">
                          {mod.code}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {mod.titleFr}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg tabular-nums ${
                          isHighReady
                            ? 'bg-emerald-100 text-emerald-800'
                            : isMidReady
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                        dir="ltr"
                      >
                        {summary.scorePct}%
                      </span>
                    </div>

                    <div className="h-2 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${summary.scorePct}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {summary.untestedMaterials.length} {dict.readinessUntestedLabel}
                        </span>
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {summary.dueCardsCount} {dict.readinessDueCardsLabel}
                        </span>
                      </span>
                    </div>

                    {summary.weakTopics.length > 0 && (
                      <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200/80 rounded-xl px-2.5 py-1.5 flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          {dict.readinessWeakTopicsLabel}{' '}
                          <span className="font-semibold ltr-academic" dir="ltr">
                            {summary.weakTopics.map((w) => w.topic).join(' · ')}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  {onOpenSubjectTool && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => onOpenSubjectTool(mod.id, 'testme')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Target className="w-3 h-3" />
                        <span>{dict.readinessPracticeTdBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSubjectTool(mod.id, 'flashcards')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Layers className="w-3 h-3 text-indigo-600" />
                        <span>{dict.readinessReviewCardsBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSubjectTool(mod.id, 'cheatsheet')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <FileText className="w-3 h-3 text-emerald-600" />
                        <span>PDF</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Add Revision Task Form (Supports General Task, Specific File, Specific TD, or Flashcards + Scheduled Notifications) */}
      <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-4">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">
          {dict.plannerAddTaskTitle}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Target Type Selector */}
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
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
                {(['revision', 'cours', 'td', 'devoir', 'examen'] as StudyTaskKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      kind === k
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {getKindLabel(k)}
                  </button>
                ))}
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
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{dict.plannerAddBtn}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter Tabs + Tasks Schedule List */}
      <section className="space-y-4">
        <div className="inline-flex items-center bg-white/90 p-1 rounded-xl border border-slate-200/80 gap-1 overflow-x-auto">
          {(
            [
              ['all', dict.plannerFilterAll],
              ['today', dict.plannerFilterToday],
              ['pending', dict.plannerFilterPending],
              ['completed', dict.plannerFilterCompleted],
            ] as Array<[TaskFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filter === key
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {visibleTasks.length === 0 ? (
          <div className="bg-white/90 rounded-3xl border border-slate-200/80 p-10 text-center space-y-2 shadow-ai-card">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">{dict.plannerEmptyTitle}</h3>
            <p className="text-sm text-slate-500">{dict.plannerEmptyDesc}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {scheduleDays.map((dayGroup) => (
              <div key={dayGroup.dateIso} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span className="font-mono" dir="ltr">
                      {dayGroup.dateIso}
                    </span>
                    {dayGroup.dateIso === todayIso && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-600 text-white">
                        {dict.plannerTodayBadge}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-500" dir="ltr">
                    {dayGroup.tasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {dayGroup.tasks.map((task) => {
                    const prio = getPriorityBadge(task.priority);
                    const modTitle = moduleTitleMap.get(task.moduleId) ?? task.moduleId;
                    const formattedTime = sanitizeScheduleTime(task.dueTime);
                    const targetBadgeLabel = getTargetBadgeLabel(task);
                    const hasLinkedAction = Boolean(
                      onOpenTaskTarget &&
                        (task.targetMaterialId || task.targetType === 'flashcards' || task.targetType === 'td')
                    );

                    return (
                      <div
                        key={task.id}
                        className={`bg-white/95 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all shadow-2xs ${
                          task.completed ? 'border-slate-200/70 opacity-75' : 'border-slate-200/90'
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
                              <Circle className="w-5 h-5 text-slate-400" />
                            )}
                          </button>

                          <div
                            className="shrink-0 min-w-[78px] px-2.5 py-1.5 rounded-xl bg-slate-100/90 border border-slate-200/80 text-center"
                            dir="ltr"
                          >
                            <div className="inline-flex items-center justify-center gap-1 text-xs font-mono font-bold text-slate-800">
                              <Clock className="w-3 h-3 text-blue-600" />
                              <span>{formattedTime ?? '--:--'}</span>
                            </div>
                            {task.durationMinutes ? (
                              <div className="text-[10px] font-mono text-slate-500">
                                {task.durationMinutes} min
                              </div>
                            ) : !formattedTime ? (
                              <div className="text-[10px] text-slate-500">{dict.plannerFlexibleTime}</div>
                            ) : null}
                          </div>

                          <div className="min-w-0 space-y-1.5 flex-1">
                            <p
                              className={`text-sm sm:text-base font-bold ${
                                task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="ltr-academic font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                                {modTitle}
                              </span>
                              <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                {getKindLabel(task.kind)}
                              </span>
                              {targetBadgeLabel && (
                                <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-md">
                                  <FileText className="w-3 h-3" />
                                  <span className="truncate max-w-[200px]">{targetBadgeLabel}</span>
                                </span>
                              )}
                              {formattedTime && task.notifyOnDevice !== false && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                  <Bell className="w-3 h-3" />
                                </span>
                              )}
                              <span className={`font-semibold border px-2 py-0.5 rounded-md ${prio.cls}`}>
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
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
};
