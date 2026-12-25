import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AcademicModule,
  CohortMaterial,
  MaterialCategory,
  ModuleReadinessSummary,
  StudyTaskItem,
  StudyTaskKind,
  StudyTaskPriority,
  StudyTaskTargetType,
  UiLang,
} from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  detectExercisesInMaterial,
  formatIsoDateOffset,
  formatTaskDateHuman,
} from '../utils/exerciseDetector';
import { sanitizeScheduleTime, sortStudyTasks } from '../utils/studyLogic';

export interface PlannerSubjectBadge {
  iconType: 'image' | 'text';
  iconValue: string;
  gradient: string;
  shortName: string;
}

interface SubjectPlannerPanelProps {
  module: AcademicModule;
  badge: PlannerSubjectBadge;
  summary?: ModuleReadinessSummary;
  materials: CohortMaterial[];
  tasks: StudyTaskItem[];
  uiLang: UiLang;
  dict: UiDictionary;
  notificationPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  onRequestNotificationPermission: () => void;
  onAddTask: (task: StudyTaskItem) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenTaskTarget?: (task: StudyTaskItem) => void;
  onOpenSubjectTool?: (moduleId: string, tool: 'testme' | 'flashcards' | 'cheatsheet') => void;
  onClose: () => void;
}

type FileTabFilter = 'all' | MaterialCategory;

export const SubjectPlannerPanel: React.FC<SubjectPlannerPanelProps> = ({
  module,
  badge,
  summary,
  materials,
  tasks,
  uiLang,
  dict,
  notificationPermission,
  onRequestNotificationPermission,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onOpenTaskTarget,
  onOpenSubjectTool,
  onClose,
}) => {
  const isAr = uiLang === 'ar';
  const todayIso = formatIsoDateOffset(0);
  const tomorrowIso = formatIsoDateOffset(1);
  const dayAfterIso = formatIsoDateOffset(2);

  const [fileFilter, setFileFilter] = useState<FileTabFilter>('all');
  const [kind, setKind] = useState<StudyTaskKind>('td');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [exerciseScope, setExerciseScope] = useState<'full' | 'selected'>('full');
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [customExerciseText, setCustomExerciseText] = useState('');
  const [extraExercises, setExtraExercises] = useState<string[]>([]);
  const [customTitle, setCustomTitle] = useState('');
  const [dueDate, setDueDate] = useState(todayIso);
  const [dueTime, setDueTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [priority, setPriority] = useState<StudyTaskPriority>('high');
  const [notifyOnDevice, setNotifyOnDevice] = useState(true);
  const [justAdded, setJustAdded] = useState(false);

  const moduleMaterials = useMemo(
    () => materials.filter((m) => m.moduleId === module.id),
    [materials, module.id],
  );

  const untestedIdSet = useMemo(
    () => new Set((summary?.untestedMaterials ?? []).map((m) => m.id)),
    [summary],
  );

  const subjectTasks = useMemo(
    () => sortStudyTasks(tasks.filter((t) => t.moduleId === module.id)),
    [tasks, module.id],
  );

  const tasksCountByMaterial = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of subjectTasks) {
      if (t.targetMaterialId && !t.completed) {
        map.set(t.targetMaterialId, (map.get(t.targetMaterialId) ?? 0) + 1);
      }
    }
    return map;
  }, [subjectTasks]);

  const filteredMaterials = useMemo(() => {
    if (fileFilter === 'all') return moduleMaterials;
    return moduleMaterials.filter((m) => m.category === fileFilter);
  }, [moduleMaterials, fileFilter]);

  const selectedMaterial = useMemo(
    () => moduleMaterials.find((m) => m.id === selectedMaterialId) ?? null,
    [moduleMaterials, selectedMaterialId],
  );

  // Auto-select first matching file when switching module or kind
  useEffect(() => {
    setExtraExercises([]);
    setSelectedExercises([]);
    setExerciseScope('full');
    setCustomTitle('');
    const firstTd = moduleMaterials.find((m) => m.category === 'td');
    setSelectedMaterialId(firstTd?.id ?? moduleMaterials[0]?.id ?? '');
    setFileFilter('all');
    setKind(firstTd ? 'td' : moduleMaterials[0]?.category ?? 'revision');
  }, [module.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const detectedExercises = useMemo(() => {
    const base = detectExercisesInMaterial(selectedMaterial);
    return Array.from(new Set([...base, ...extraExercises]));
  }, [selectedMaterial, extraExercises]);

  const categoryLabels: Record<MaterialCategory | 'revision', string> = {
    cours: dict.catCours,
    td: dict.catTd,
    devoir: dict.catDevoir,
    examen: dict.catExamen,
    revision: isAr ? 'مراجعة' : 'Révision',
  };

  const handleSelectKind = (nextKind: StudyTaskKind) => {
    setKind(nextKind);
    if (nextKind === 'cours' || nextKind === 'td' || nextKind === 'devoir' || nextKind === 'examen') {
      setFileFilter(nextKind);
      const match = moduleMaterials.find((m) => m.category === nextKind);
      if (match) {
        setSelectedMaterialId(match.id);
      }
    }
  };

  const handlePickMaterial = (mat: CohortMaterial) => {
    setSelectedMaterialId(mat.id);
    setKind(mat.category);
    setSelectedExercises([]);
    setExtraExercises([]);
    setCustomTitle('');
  };

  const toggleExercise = (exLabel: string) => {
    setExerciseScope('selected');
    setSelectedExercises((prev) =>
      prev.includes(exLabel) ? prev.filter((item) => item !== exLabel) : [...prev, exLabel],
    );
  };

  const handleAddCustomExercise = () => {
    const clean = customExerciseText.trim().slice(0, 24);
    if (!clean) return;
    if (!detectedExercises.includes(clean)) {
      setExtraExercises((prev) => [...prev, clean]);
    }
    if (!selectedExercises.includes(clean)) {
      setSelectedExercises((prev) => [...prev, clean]);
    }
    setExerciseScope('selected');
    setCustomExerciseText('');
  };

  const autoGeneratedTitle = useMemo(() => {
    const baseName = selectedMaterial
      ? selectedMaterial.title
      : `${categoryLabels[kind]} ${badge.shortName}`;
    if (exerciseScope === 'selected' && selectedExercises.length > 0) {
      return `${baseName} · ${selectedExercises.join(', ')}`;
    }
    if (selectedMaterial) {
      return isAr ? `${baseName} · الملف كاملاً` : `${baseName} · Complet`;
    }
    return baseName;
  }, [selectedMaterial, kind, badge.shortName, exerciseScope, selectedExercises, isAr]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = customTitle.trim() || autoGeneratedTitle;
    if (!finalTitle) return;

    const targetType: StudyTaskTargetType = selectedMaterial
      ? selectedMaterial.category === 'td'
        ? 'td'
        : 'material'
      : 'general';

    onAddTask({
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      moduleId: module.id,
      title: finalTitle,
      dueDate: dueDate || todayIso,
      dueTime: sanitizeScheduleTime(dueTime),
      durationMinutes,
      priority,
      kind,
      targetType,
      ...(selectedMaterial
        ? {
            targetMaterialId: selectedMaterial.id,
            targetMaterialTitle: selectedMaterial.title,
          }
        : {}),
      exerciseScope,
      ...(exerciseScope === 'selected' && selectedExercises.length > 0
        ? { selectedExercises }
        : {}),
      notifyOnDevice,
      completed: false,
      createdAtMs: Date.now(),
    });

    setCustomTitle('');
    setSelectedExercises([]);
    setDueTime('');
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  // SVG Ring math
  const scorePct = summary?.scorePct ?? 0;
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (scorePct / 100) * circumference;
  const ringColor =
    scorePct >= 75 ? '#10B981' : scorePct >= 40 ? '#F59E0B' : '#2563EB';

  const testedCount = summary?.testedMaterialsCount ?? 0;
  const totalMaterials = summary?.totalMaterials ?? moduleMaterials.length;
  const solvedChallenges = summary?.solvedChallengesCount ?? 0;
  const totalChallenges = summary?.totalChallenges ?? 0;
  const masteredCards = summary?.masteredCardsCount ?? 0;
  const totalCards = summary?.totalCards ?? 0;
  const notesCount = summary?.notesCount ?? 0;

  return (
    <motion.section
      key={`subject-panel-${module.id}`}
      data-testid={`planner-subject-panel-${module.id}`}
      initial={{ opacity: 0, y: 18, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.99 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden"
    >
      {/* Subject Header & Animated Readiness Overview */}
      <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-br from-slate-50/90 via-white to-blue-50/40">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${badge.gradient} text-white font-mono text-sm font-bold flex items-center justify-center shadow-sm overflow-hidden shrink-0`}
            >
              {badge.iconType === 'image' ? (
                <img
                  src={badge.iconValue}
                  alt={badge.shortName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover p-1.5 bg-white"
                />
              ) : (
                badge.iconValue
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-bold text-blue-600">{module.code}</span>
                <span aria-hidden="true">·</span>
                <span>{module.credits} crédits</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {totalMaterials} {isAr ? 'ملفات' : 'docs'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate ltr-academic" dir="ltr">
                {module.titleFr}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenSubjectTool && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenSubjectTool(module.id, 'testme')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>{dict.readinessPracticeTdBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSubjectTool(module.id, 'flashcards')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{dict.readinessReviewCardsBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSubjectTool(module.id, 'cheatsheet')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  <span>PDF</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق لوحة المادة' : 'Fermer'}
              className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Animated Readiness Ring + 4 Real Progress Indicators */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 flex items-center gap-4">
            <div className="relative w-[88px] h-[88px] shrink-0">
              <svg viewBox="0 0 88 88" className="w-full h-full -rotate-90">
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums" dir="ltr">
                  {scorePct}%
                </span>
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-slate-900">
                {isAr ? 'مستوى الاستعداد للامتحان' : 'Niveau de préparation'}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {scorePct >= 75
                  ? isAr
                    ? 'جاهزية عالية! واصل مراجعة النقاط الدقيقة.'
                    : 'Très bien préparé ! Continuez à consolider.'
                  : scorePct >= 40
                    ? isAr
                      ? 'تقدّم جيد — اختبر الملفات المتبقية لرفع جاهزيتك.'
                      : 'Bon rythme — testez les fichiers restants.'
                    : isAr
                      ? 'ابدأ بجدولة ملفات TD واختبار فهمك لها.'
                      : 'Planifiez vos TD et commencez à vous tester.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: isAr ? 'ملفات مختبرة' : 'Docs testés',
                value: `${testedCount}/${totalMaterials}`,
                pct: totalMaterials > 0 ? Math.round((testedCount / totalMaterials) * 100) : 0,
                color: 'bg-blue-600',
              },
              {
                label: isAr ? 'تحديات محلولة' : 'Défis réussis',
                value: `${solvedChallenges}/${totalChallenges}`,
                pct: totalChallenges > 0 ? Math.round((solvedChallenges / totalChallenges) * 100) : 0,
                color: 'bg-emerald-500',
              },
              {
                label: isAr ? 'بطاقات متقنة' : 'Cartes maîtrisées',
                value: `${masteredCards}/${totalCards}`,
                pct: totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0,
                color: 'bg-indigo-600',
              },
              {
                label: isAr ? 'ملخصات محفوظة' : 'Notes',
                value: String(notesCount),
                pct: Math.min(100, notesCount * 33),
                color: 'bg-amber-500',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white border border-slate-200/80 p-3 space-y-2"
              >
                <div className="text-[11px] font-medium text-slate-500 truncate">{stat.label}</div>
                <div className="font-mono text-base font-extrabold text-slate-900 tabular-nums" dir="ltr">
                  {stat.value}
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stat.pct}%` }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${stat.color}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weak Topics Banner */}
        {summary && summary.weakTopics.length > 0 && (
          <div className="mt-4 rounded-xl bg-rose-50/90 border border-rose-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>
              <strong>{dict.readinessWeakTopicsLabel}</strong>{' '}
              <span className="ltr-academic font-semibold" dir="ltr">
                {summary.weakTopics.map((w) => w.topic).join(' · ')}
              </span>
            </span>
          </div>
        )}

        {/* Mobile Quick Tool Actions */}
        {onOpenSubjectTool && (
          <div className="mt-4 flex sm:hidden flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenSubjectTool(module.id, 'testme')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer"
            >
              <Target className="w-3.5 h-3.5" />
              <span>{dict.readinessPracticeTdBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSubjectTool(module.id, 'flashcards')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>{dict.readinessReviewCardsBtn}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main 2-Column Split: Files Library (Left/Start) + Precision Scheduler (Right/End) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-100">
        {/* Column 1: Subject Files Library & Tested Status */}
        <div className="lg:col-span-5 p-5 sm:p-6 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {isAr ? 'ملفات المادة وحالة اختبارك' : 'Fichiers du module'}
              </h3>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {filteredMaterials.length}
              </span>
            </div>

            {/* Animated Category Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: isAr ? 'الكل' : 'Tous' },
                  { id: 'cours', label: dict.catCours },
                  { id: 'td', label: dict.catTd },
                  { id: 'devoir', label: dict.catDevoir },
                  { id: 'examen', label: dict.catExamen },
                ] as const
              ).map((tab) => {
                const active = fileFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFileFilter(tab.id)}
                    className={`relative flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="planner-file-filter-pill"
                        className="absolute inset-0 bg-white rounded-lg shadow-xs"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 max-h-[380px] overflow-y-auto pe-1">
            {filteredMaterials.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-1.5">
                <FileText className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {isAr
                    ? 'لا توجد ملفات في هذا القسم بعد'
                    : 'Aucun fichier dans cette catégorie'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isAr
                    ? 'يمكنك جدولة مهمة عامة من النموذج المجاور أو رفع ملفات للمادة.'
                    : 'Planifiez une tâche libre à côté ou ajoutez des fichiers.'}
                </p>
              </div>
            ) : (
              filteredMaterials.map((mat) => {
                const isSelected = mat.id === selectedMaterialId;
                const isUntested = untestedIdSet.has(mat.id);
                const taskCount = tasksCountByMaterial.get(mat.id) ?? 0;

                return (
                  <motion.button
                    key={mat.id}
                    type="button"
                    whileHover={{ x: isAr ? -2 : 2 }}
                    whileTap={{ scale: 0.99 }}
                    data-testid={`planner-file-item-${mat.id}`}
                    onClick={() => handlePickMaterial(mat)}
                    className={`w-full text-start rounded-2xl border p-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-400 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="font-semibold text-blue-700">
                          {categoryLabels[mat.category]}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span
                          className={`font-semibold ${
                            isUntested ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {isUntested
                            ? isAr
                              ? 'لم يُختبر بعد'
                              : 'Non testé'
                            : isAr
                              ? 'مختبر ✓'
                              : 'Testé ✓'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate ltr-academic" dir="ltr">
                        {mat.title}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                        <span className="font-mono">{mat.cohortYear}</span>
                        {taskCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-700 font-semibold">
                              {isAr ? `${taskCount} مجدولة` : `${taskCount} planifiée(s)`}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <span
                      className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </motion.button>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2: Precision Scheduler Form (File + Exercises + Date & Time) */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              {isAr ? 'جدولة مهمة مراجعة دقيقة' : 'Planifier une session précise'}
            </h3>
            {selectedMaterial && (
              <button
                type="button"
                onClick={() => setSelectedMaterialId('')}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {isAr ? 'إلغاء ربط الملف' : 'Détacher le fichier'}
              </button>
            )}
          </div>

          {/* Step 1: Kind Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              {isAr ? '1. نوع المراجعة' : '1. Type de session'}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['cours', 'td', 'devoir', 'examen', 'revision'] as StudyTaskKind[]).map((k) => {
                const active = kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    data-testid={`planner-kind-${k}`}
                    onClick={() => handleSelectKind(k)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {categoryLabels[k]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Exercise Scope (Full File vs Specific Exercises!) */}
          <div className="space-y-2.5 rounded-2xl bg-slate-50/90 border border-slate-200/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>
                  {isAr ? '2. حدّد التمارين أو الملف كاملاً' : '2. Exercices ou fichier complet'}
                </span>
              </span>

              <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80">
                {(
                  [
                    { id: 'full', label: isAr ? 'الملف كاملاً' : 'Fichier complet' },
                    { id: 'selected', label: isAr ? 'تمارين محددة' : 'Exercices précis' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`planner-scope-${opt.id}`}
                    onClick={() => setExerciseScope(opt.id)}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      exerciseScope === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {selectedMaterial && (
              <div className="text-[11px] text-slate-600 flex items-center gap-1.5 truncate">
                <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate font-semibold ltr-academic" dir="ltr">
                  {selectedMaterial.title}
                </span>
              </div>
            )}

            <AnimatePresence initial={false}>
              {exerciseScope === 'selected' && (
                <motion.div
                  key="exercise-chips-area"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden space-y-2.5 pt-1"
                >
                  <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
                    {detectedExercises.map((exLabel) => {
                      const picked = selectedExercises.includes(exLabel);
                      return (
                        <motion.button
                          key={exLabel}
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          data-testid={`planner-exercise-chip-${exLabel.replace(/\s+/g, '-')}`}
                          onClick={() => toggleExercise(exLabel)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                            picked
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {exLabel}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Quick Range Helpers + Custom Exercise Input */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSelectedExercises(detectedExercises.slice(0, 2))}
                        className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
                      >
                        {isAr ? 'أول تمرينين' : '1–2'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedExercises(detectedExercises.slice(0, 3))}
                        className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
                      >
                        {isAr ? 'أول 3 تمارين' : '1–3'}
                      </button>
                      {selectedExercises.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedExercises([])}
                          className="px-2 py-1 rounded-md text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                        >
                          {isAr ? 'مسح' : 'Effacer'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={customExerciseText}
                        onChange={(e) => setCustomExerciseText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomExercise();
                          }
                        }}
                        placeholder={isAr ? 'تمرين مخصص (Ex 7)' : 'Ex 7...'}
                        className="w-32 px-2.5 py-1 text-xs rounded-lg bg-white border border-slate-200 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomExercise}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Step 3: Date, Time, Duration & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-600">{dict.plannerTaskDateLabel}</label>
                <div className="flex items-center gap-1">
                  {[
                    { iso: todayIso, label: isAr ? 'اليوم' : 'Auj.' },
                    { iso: tomorrowIso, label: isAr ? 'غداً' : 'Dem.' },
                    { iso: dayAfterIso, label: isAr ? '+2' : '+2j' },
                  ].map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setDueDate(d.iso)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                        dueDate === d.iso
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                data-testid="planner-date-input"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                {dict.plannerTaskTimeLabel}
              </label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                data-testid="planner-time-input"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                {dict.plannerDurationLabel}
              </label>
              <div className="flex items-center gap-1.5">
                {[25, 45, 60, 90].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDurationMinutes(min)}
                    className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold border transition-colors cursor-pointer tabular-nums ${
                      durationMinutes === min
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                {dict.plannerTaskPriorityLabel}
              </label>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'high', label: dict.plannerPriorityHigh },
                    { id: 'medium', label: dict.plannerPriorityMedium },
                    { id: 'normal', label: dict.plannerPriorityNormal },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      priority === p.id
                        ? p.id === 'high'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : p.id === 'medium'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 4: Editable Title Preview */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-600">
              {isAr ? 'عنوان المهمة (يتولّد تلقائياً أو عدّله)' : 'Titre de la tâche'}
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={autoGeneratedTitle}
              data-testid="planner-title-input"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
              <Bell className="w-3.5 h-3.5 text-slate-500" />
              <span>{isAr ? 'تنبيه عند حلول الوقت' : 'Notification à l’heure'}</span>
            </label>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              data-testid="planner-add-task-submit"
              className={`btn-premium inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white transition-colors shadow-sm cursor-pointer ${
                justAdded ? 'bg-emerald-600' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {justAdded ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'تمت الإضافة!' : 'Ajoutée !'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>{dict.plannerAddBtn}</span>
                </>
              )}
            </motion.button>
          </div>
        </form>
      </div>

      {/* Subject-Specific Scheduled Tasks Preview */}
      {subjectTasks.length > 0 && (
        <div className="p-5 sm:p-6 bg-slate-50/70 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800">
              {isAr ? `مهامك المجدولة لمادة ${badge.shortName}` : `Tâches planifiées (${badge.shortName})`}
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {subjectTasks.filter((t) => t.completed).length}/{subjectTasks.length}
            </span>
          </div>

          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {subjectTasks.map((task) => {
                const timeText = sanitizeScheduleTime(task.dueTime);
                return (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: isAr ? 20 : -20 }}
                    transition={{ duration: 0.2 }}
                    className={`rounded-xl bg-white border border-slate-200/90 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
                      task.completed ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={task.title}
                        className="shrink-0 cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 hover:text-blue-600" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs sm:text-sm font-bold truncate ${
                            task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{formatTaskDateHuman(task.dueDate, uiLang)}</span>
                          </span>
                          {timeText && (
                            <span className="inline-flex items-center gap-1 font-mono text-blue-700 font-semibold" dir="ltr">
                              <Clock className="w-3 h-3" />
                              <span>{timeText}</span>
                            </span>
                          )}
                          {task.durationMinutes && (
                            <span className="font-mono" dir="ltr">{task.durationMinutes}m</span>
                          )}
                          {task.selectedExercises && task.selectedExercises.length > 0 && (
                            <span className="text-indigo-700 font-mono font-semibold" dir="ltr">
                              {task.selectedExercises.join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onOpenTaskTarget && (task.targetMaterialId || task.targetType === 'td') && (
                        <button
                          type="button"
                          onClick={() => onOpenTaskTarget(task)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{dict.plannerOpenLinkedTargetBtn}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`${dict.deleteFile}: ${task.title}`}
                        className="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </motion.section>
  );
};
