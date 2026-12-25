import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  Lightbulb,
  Target,
  Zap,
} from 'lucide-react';
import type { UiLang } from '../types';
import {
  TD2_PHASE_LABELS,
  TD2_PHASE_ORDER,
  type Td2Exercise,
  type Td2MethodSolution,
  type Td2StepPhase,
  type Td2VarChip,
} from '../data/pythonTd2Data';

interface PythonTd2StageProps {
  exercise: Td2Exercise;
  method: Td2MethodSolution;
  stepIndex: number;
  uiLang: UiLang;
  captionLang: 'ar' | 'fr';
  onJumpToPhase?: (phase: Td2StepPhase) => void;
  isVoiceSpeaking?: boolean;
}

function renderTokens(line: string, highlightToken?: string): React.ReactNode {
  const token = highlightToken?.trim();
  if (token && line.includes(token)) {
    const idx = line.indexOf(token);
    return (
      <>
        {colorize(line.slice(0, idx))}
        <mark className="bg-amber-400/25 text-amber-200 ring-1 ring-amber-400/70 rounded px-1 py-0.5 font-semibold">
          {token}
        </mark>
        {colorize(line.slice(idx + token.length))}
      </>
    );
  }
  return colorize(line);
}

function colorize(segment: string): React.ReactNode[] {
  const regex =
    /("[^"]*"|'[^']*'|#.*$|\b(?:def|return|for|in|not|and|or|if|elif|else|while|try|except|from|import|lambda|break|continue|pass|True|False|None|print|range|len|set|dict|list|sorted|max|sum|float|int|input|bool|filter|re)\b|\b\d+\b)/g;
  return segment.split(regex).map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('#')) return <span key={idx} className="text-slate-500 italic">{part}</span>;
    if ((part.startsWith('"') && part.endsWith('"')) || (part.startsWith("'") && part.endsWith("'"))) {
      return <span key={idx} className="text-emerald-300">{part}</span>;
    }
    if (/^(def|return|for|in|not|and|or|if|elif|else|while|try|except|from|import|lambda|break|continue|pass|True|False|None)$/.test(part)) {
      return <span key={idx} className="text-sky-300 font-semibold">{part}</span>;
    }
    if (/^(print|range|len|set|dict|list|sorted|max|sum|float|int|input|bool|filter|re)$/.test(part)) {
      return <span key={idx} className="text-amber-300">{part}</span>;
    }
    if (/^\d+$/.test(part)) {
      return <span key={idx} className="text-orange-300">{part}</span>;
    }
    return <span key={idx} className="text-slate-100">{part}</span>;
  });
}

function varToneClass(tone: Td2VarChip['tone'] = 'default'): string {
  switch (tone) {
    case 'sky':
      return 'bg-sky-500/15 border-sky-400/70 text-sky-200';
    case 'amber':
      return 'bg-amber-500/15 border-amber-400/75 text-amber-200';
    case 'emerald':
      return 'bg-emerald-500/15 border-emerald-400/80 text-emerald-200';
    case 'rose':
      return 'bg-rose-500/15 border-rose-400/80 text-rose-200';
    default:
      return 'bg-[#1D2533] border-slate-600/80 text-slate-100';
  }
}

export const PythonTd2Stage: React.FC<PythonTd2StageProps> = ({
  exercise,
  method,
  stepIndex,
  uiLang,
  captionLang,
  onJumpToPhase,
  isVoiceSpeaking = false,
}) => {
  const safeIdx = Math.max(0, Math.min(method.steps.length - 1, stepIndex));
  const step = method.steps[safeIdx];
  const isAr = captionLang === 'ar';
  const currentPhaseRank = TD2_PHASE_ORDER.indexOf(step.phase);
  const availablePhases = new Set(method.steps.map((s) => s.phase));

  return (
    <div
      data-testid="python-td2-stage"
      className="flex-1 flex flex-col justify-between gap-2.5 min-h-0"
    >
      {/* Top Pedagogical Roadmap Strip: Problem → Analysis → Strategy → Code → Trace → Output → Summary */}
      <div
        className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar shrink-0"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center gap-1">
          {TD2_PHASE_ORDER.map((ph, idx) => {
            const exists = availablePhases.has(ph);
            const active = step.phase === ph;
            const passed = currentPhaseRank > idx;
            if (!exists) return null;
            return (
              <React.Fragment key={ph}>
                {idx > 0 && (
                  <span className="text-slate-700 text-[10px] select-none" aria-hidden="true">
                    {isAr ? '‹' : '›'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpToPhase?.(ph);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : passed
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#121822] border-slate-700/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isAr ? TD2_PHASE_LABELS[ph].ar : TD2_PHASE_LABELS[ph].fr}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <span
          dir="ltr"
          className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#121822] border border-sky-500/40 text-sky-300 font-mono text-[10px] font-bold shrink-0"
        >
          {method.complexity}
        </span>
      </div>

      {/* Main Dynamic Phase Canvas */}
      <div className="flex-1 flex flex-col justify-center min-h-0 overflow-y-auto">
        <AnimatePresence mode="wait">
          {step.phase === 'problem' && (
            <motion.div
              key="phase-problem"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              dir={isAr ? 'rtl' : 'ltr'}
              className="rounded-2xl bg-[#0F1622] border border-sky-500/40 p-4 sm:p-6 space-y-4 shadow-inner"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-300">
                    <FileText className="w-4 h-4" />
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-sky-300">
                    {isAr ? `التمرين ${exercise.number} · مطلب السؤال` : `Exercice ${exercise.number} · Énoncé`}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/60 text-amber-300 text-[11px] font-bold">
                  {isAr
                    ? `${exercise.methods.length} طرق · الآن: ${method.labelAr}`
                    : `${exercise.methods.length} méthodes · ${method.labelFr}`}
                </span>
              </div>

              <h3 className="text-base sm:text-xl font-extrabold text-white leading-snug">
                {isAr ? exercise.titleAr : exercise.titleFr}
              </h3>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {isAr ? exercise.statementAr : exercise.statementFr}
              </p>

              {(exercise.exampleInput || exercise.exampleOutput) && (
                <div
                  dir="ltr"
                  className="flex flex-wrap items-center gap-2.5 pt-1 font-mono text-xs sm:text-sm"
                >
                  {exercise.exampleInput && (
                    <div className="px-3 py-2 rounded-xl bg-[#090E16] border border-slate-700 text-sky-200">
                      <span className="text-[10px] uppercase text-slate-500 block">Input</span>
                      {exercise.exampleInput}
                    </div>
                  )}
                  <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
                  {exercise.exampleOutput && (
                    <div className="px-3 py-2 rounded-xl bg-[#0A1813] border border-emerald-500/60 text-emerald-200 font-bold">
                      <span className="text-[10px] uppercase text-emerald-400/80 block">Output</span>
                      {exercise.exampleOutput}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {step.phase === 'analysis' && (
            <motion.div
              key="phase-analysis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              dir={isAr ? 'rtl' : 'ltr'}
              className="space-y-3"
            >
              <div className="flex items-center gap-2 px-1">
                <Compass className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  {isAr ? step.headlineAr : step.headlineFr}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#0F1622] border border-sky-500/50 p-4 space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    {isAr ? '1. المدخلات (Input)' : '1. Entrées'}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                    {exercise.inputsAr}
                  </p>
                </div>

                <div className="rounded-xl bg-[#0F1622] border border-emerald-500/50 p-4 space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                    <Target className="w-3.5 h-3.5" />
                    {isAr ? '2. المطلوب (Goal)' : '2. Objectif'}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                    {exercise.goalAr}
                  </p>
                </div>

                <div className="rounded-xl bg-[#0F1622] border border-amber-500/50 p-4 space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {isAr ? '3. حالات خاصة (Edge Cases)' : '3. Cas limites'}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                    {exercise.edgeCasesAr}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {step.phase === 'strategy' && (
            <motion.div
              key="phase-strategy"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              dir={isAr ? 'rtl' : 'ltr'}
              className="rounded-2xl bg-[#101826] border border-amber-400/60 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm">
                    {method.methodNum}
                  </span>
                  <div>
                    <span className="block text-[11px] font-bold text-amber-300">
                      {isAr ? `${method.labelAr} · ${method.levelTagAr}` : `${method.labelFr} · ${method.levelTagFr}`}
                    </span>
                    <h3 className="text-base sm:text-lg font-extrabold text-white">
                      {isAr ? method.titleAr : method.titleFr}
                    </h3>
                  </div>
                </div>

                <span
                  dir="ltr"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/60 text-sky-200 font-mono text-xs font-bold"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {method.complexity}
                </span>
              </div>

              <div className="rounded-xl bg-[#0B1018] border border-slate-700/80 p-3.5 flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium">
                  {isAr ? step.noteAr : step.noteFr}
                </p>
              </div>

              {/* Show all methods roadmap so student sees there are multiple video approaches */}
              <div className="flex flex-wrap gap-2 pt-1">
                {exercise.methods.map((m) => {
                  const active = m.id === method.id;
                  return (
                    <span
                      key={m.id}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        active
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                          : 'bg-[#0B1018] border-slate-800 text-slate-500'
                      }`}
                    >
                      {isAr ? `${m.labelAr}: ${m.titleAr}` : `${m.labelFr}: ${m.titleFr}`}
                    </span>
                  );
                })}
              </div>
            </motion.div>
          )}

          {(step.phase === 'code' || step.phase === 'trace' || step.phase === 'output') && (
            <motion.div
              key="phase-code"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch flex-1 min-h-0"
            >
              {/* main.py Code Editor */}
              <div
                className="lg:col-span-6 rounded-xl bg-[#0E141E] border border-slate-800 flex flex-col overflow-hidden"
                dir="ltr"
              >
                <div className="px-3.5 py-1.5 bg-[#121822] border-b border-slate-800 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        method.isProfessorSolution ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    <span className="text-[11px] font-mono text-slate-300">
                      {method.fileLabel || `ex${exercise.number}_method${method.methodNum}.py`}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{method.complexity}</span>
                </div>

                <div className="p-3 font-mono text-xs sm:text-[13px] leading-6 space-y-0.5 overflow-x-auto flex-1">
                  {method.codeLines.map((line, idx) => {
                    const lineNum = idx + 1;
                    const visible = lineNum <= step.visibleLines;
                    const isActive = lineNum === step.activeLine;
                    return (
                      <div
                        key={lineNum}
                        className={`flex items-start gap-2.5 px-1.5 py-0.5 rounded transition-all duration-200 ${
                          !visible
                            ? 'opacity-15'
                            : isActive
                              ? 'bg-amber-400/15 ring-1 ring-amber-400/50'
                              : 'opacity-90'
                        }`}
                      >
                        <span className="w-4 text-right text-slate-500 select-none shrink-0">
                          {lineNum}
                        </span>
                        <code className="whitespace-pre">
                          {renderTokens(line, isActive ? step.highlightToken : undefined)}
                        </code>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Variables & Output Panel */}
              <div className="lg:col-span-6 rounded-xl bg-[#131A26] border border-slate-700/80 p-3.5 sm:p-4 flex flex-col justify-between gap-3 overflow-y-auto">
                <div className="space-y-3">
                  <div
                    dir={isAr ? 'rtl' : 'ltr'}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/60 text-amber-300 text-[11px] font-bold">
                      {isAr ? step.badgeAr : step.badgeFr}
                    </span>
                    <span className="text-xs font-extrabold text-white truncate">
                      {isAr ? step.headlineAr : step.headlineFr}
                    </span>
                  </div>

                  {/* Animated Variable Chips */}
                  {step.vars.length > 0 && (
                    <div className="flex flex-wrap gap-2" dir="ltr">
                      <AnimatePresence mode="popLayout">
                        {step.vars.map((v, idx) => (
                          <motion.div
                            key={`${v.name}-${v.value}-${idx}`}
                            layout
                            initial={{ opacity: 0, scale: 0.85, y: 6 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                            className={`border rounded-xl px-3 py-1.5 font-mono text-xs sm:text-[13px] ${varToneClass(v.tone)}`}
                          >
                            <span className="block text-[10px] opacity-75 font-bold">{v.name}</span>
                            <span className="font-extrabold whitespace-nowrap">{v.value}</span>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Beginner-First: WHY do we write this line? */}
                  {step.whyAr && (
                    <div
                      dir="rtl"
                      data-testid="python-td2-why-box"
                      className="rounded-xl bg-sky-500/10 border border-sky-400/40 px-3 py-2 flex items-start gap-2"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
                      <div className="text-[11px] sm:text-xs leading-relaxed text-sky-100">
                        <span className="font-extrabold text-sky-300">لماذا؟ </span>
                        {step.whyAr}
                      </div>
                    </div>
                  )}

                  {/* All "What if...?" Possibilities */}
                  {step.whatIfsAr && step.whatIfsAr.length > 0 && (
                    <div
                      dir="rtl"
                      data-testid="python-td2-whatif-list"
                      className="rounded-xl bg-[#0D131D] border border-amber-400/35 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>ماذا لو غيّرنا أو حذفنا؟ (كل الاحتمالات)</span>
                      </div>
                      <div className="space-y-1">
                        {step.whatIfsAr.map((item, idx) => (
                          <div
                            key={`${idx}-${item.question}`}
                            className="rounded-lg bg-[#151D2B] border border-slate-700/70 px-2.5 py-1.5 text-[11px] leading-snug"
                          >
                            <span className="font-bold text-amber-200">{item.question}</span>
                            <span className="mx-1.5 text-slate-500">←</span>
                            <span className="text-slate-200">{item.outcome}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Output Block */}
                <AnimatePresence>
                  {step.output !== undefined && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      data-testid="python-td2-output"
                      dir="ltr"
                      className="rounded-xl bg-[#0A1813] border border-emerald-400/80 px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="block text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                          Output
                        </span>
                        <pre className="font-mono text-xs sm:text-sm font-extrabold text-emerald-200 whitespace-pre-wrap break-words">
                          {step.output}
                        </pre>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {step.phase === 'summary' && (
            <motion.div
              key="phase-summary"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              dir={isAr ? 'rtl' : 'ltr'}
              className="rounded-2xl bg-[#0E1818] border border-emerald-400/60 p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    {isAr
                      ? `خلاصة ${method.labelAr}: ${method.titleAr}`
                      : `Bilan ${method.labelFr}: ${method.titleFr}`}
                  </h3>
                </div>
                {step.output && (
                  <span
                    dir="ltr"
                    className="px-3 py-1 rounded-lg bg-[#0A1813] border border-emerald-400/70 text-emerald-200 font-mono text-xs font-extrabold"
                  >
                    Output: {step.output}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#0B1416] border border-emerald-500/40 p-3.5 space-y-1">
                  <span className="text-xs font-extrabold text-emerald-300">
                    {isAr ? '✓ المميزات' : '✓ Points forts'}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{method.prosAr}</p>
                </div>

                <div className="rounded-xl bg-[#0B1416] border border-amber-500/40 p-3.5 space-y-1">
                  <span className="text-xs font-extrabold text-amber-300">
                    {isAr ? '! ملاحظة / انتبه' : '! Limite'}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                    {method.consAr || method.whenToUseAr}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#0B1018] border border-slate-700/80 px-3.5 py-2.5 text-xs sm:text-sm text-slate-200 font-medium">
                <span className="font-extrabold text-amber-300">
                  {isAr ? 'متى تستخدمها؟ ' : 'Quand l’utiliser ? '}
                </span>
                {method.whenToUseAr}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Concise 1-line live explanation strip */}
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        data-testid="python-td2-cue"
        className="rounded-xl bg-[#0E141E] border border-slate-800 px-3.5 py-2 shrink-0 flex items-center gap-2.5"
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
            isVoiceSpeaking ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
          }`}
          aria-hidden="true"
        />
        <p className="text-xs sm:text-[13px] font-medium text-slate-200 truncate flex-1">
          {isAr ? step.noteAr || step.headlineAr : step.noteFr || step.headlineFr}
        </p>
        <span className="hidden sm:inline text-[10px] font-mono text-slate-500 shrink-0">
          {uiLang === 'ar' ? `خطوة ${safeIdx + 1}/${method.steps.length}` : `${safeIdx + 1}/${method.steps.length}`}
        </span>
      </div>
    </div>
  );
};
