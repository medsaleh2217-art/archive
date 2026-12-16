import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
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
} from 'lucide-react';
import type {
  AcademicModule,
  ModuleReadinessSummary,
  StudyTaskItem,
  StudyTaskKind,
  StudyTaskPriority,
} from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  computeTaskCompletionStats,
  groupTasksByScheduleDay,
  sanitizeScheduleTime,
  sortStudyTasks,
} from '../utils/studyLogic';

interface StudyPlannerViewProps {
  tasks: StudyTaskItem[];
  modules: AcademicModule[];
  readinessSummaries?: ModuleReadinessSummary[];
  defaultModuleId: string;
  prefilledTitle?: string;
  hasUploadedMaterials: boolean;
  dict: UiDictionary;
  isGeneratingAiPlan: boolean;
  aiError: string | null;
  onAddTask: (task: StudyTaskItem) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onGenerateAiPlan: () => void;
  onOpenSubjectTool?: (moduleId: string, tool: 'testme' | 'flashcards' | 'cheatsheet') => void;
  onBackHome: () => void;
}

type TaskFilter = 'all' | 'today' | 'pending' | 'completed';

const POMODORO_SECONDS = 25 * 60;

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  tasks,
  modules,
  readinessSummaries = [],
  defaultModuleId,
  prefilledTitle = '',
  hasUploadedMaterials,
  dict,
  isGeneratingAiPlan,
  aiError,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onGenerateAiPlan,
  onOpenSubjectTool,
  onBackHome,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState(prefilledTitle);
  const [moduleId, setModuleId] = useState(defaultModuleId);
  const [dueDate, setDueDate] = useState(todayIso);
  const [dueTime, setDueTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [priority, setPriority] = useState<StudyTaskPriority>('high');
  const [kind, setKind] = useState<StudyTaskKind>('revision');
  const [filter, setFilter] = useState<TaskFilter>('all');

  // Pomodoro Focus Timer
  const [secondsLeft, setSecondsLeft] = useState(POMODORO_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (prefilledTitle) {
      setTitle(prefilledTitle);
    }
  }, [prefilledTitle]);

  useEffect(() => {
    setModuleId(defaultModuleId);
  }, [defaultModuleId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    onAddTask({
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      moduleId,
      title: trimmed,
      dueDate: dueDate || todayIso,
      dueTime: sanitizeScheduleTime(dueTime),
      durationMinutes,
      priority,
      kind,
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
        return 'Révision';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6 pb-20"
    >
      {/* Top Planner Header + Pomodoro Focus Widget */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-ai-card flex flex-col justify-between gap-5">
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

        {/* Pomodoro Focus Timer Card */}
        <div className="lg:col-span-4 bg-[#161D29] text-slate-100 rounded-3xl border border-[#263245] p-6 flex flex-col justify-between gap-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-blue-300">
              <Timer className="w-4 h-4" />
              <span>{dict.pomodoroLabel}</span>
            </span>
            <span className="font-mono text-[11px] text-slate-400">25:00</span>
          </div>

          <div
            data-testid="pomodoro-display"
            className="text-4xl sm:text-5xl font-mono font-extrabold tracking-tight text-white text-center tabular-nums py-1"
            dir="ltr"
          >
            {mins}:{secs}
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timerRunning ? dict.pomodoroPause : dict.pomodoroStart}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(POMODORO_SECONDS);
              }}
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

      {/* Add Revision Task Form */}
      <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-4">
          {dict.plannerAddTaskTitle}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="sm:col-span-2 lg:col-span-5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={dict.plannerTaskTitlePlaceholder}
              aria-label={dict.plannerAddTaskTitle}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="lg:col-span-3">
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

          <div className="lg:col-span-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label={dict.plannerTaskDateLabel}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div className="lg:col-span-2">
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              aria-label={dict.plannerTaskTimeLabel}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              aria-label={dict.plannerDurationLabel}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
            >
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

          <div className="sm:col-span-2 lg:col-span-9 flex flex-wrap items-center justify-between gap-3 pt-1">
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

            <button
              type="submit"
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
                              <span className={`font-semibold border px-2 py-0.5 rounded-md ${prio.cls}`}>
                                {prio.label}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`${dict.deleteFile}: ${task.title}`}
                          className="self-end sm:self-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
