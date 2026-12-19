import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CornerRightUp, X } from 'lucide-react';
import type { UiLang } from '../types';
import type {
  CompareAccent,
  CompareCardDef,
  CompareCardState,
  PythonCompareLesson,
} from '../data/pythonCompareData';

interface PythonCompareStageProps {
  lesson: PythonCompareLesson;
  stepIndex: number;
  uiLang: UiLang;
  captionLang: 'ar' | 'fr';
}

const ACCENT_STYLES: Record<
  CompareAccent,
  {
    border: string;
    borderActive: string;
    badgeBg: string;
    badgeText: string;
    labelText: string;
    glow: string;
    lineBg: string;
    pillBorder: string;
  }
> = {
  rose: {
    border: 'border-rose-500/40',
    borderActive: 'border-rose-400 shadow-[0_0_24px_-6px_rgba(251,113,133,0.45)]',
    badgeBg: 'bg-rose-500/20',
    badgeText: 'text-rose-200',
    labelText: 'text-rose-400',
    glow: 'bg-rose-500/10',
    lineBg: 'bg-rose-500/25 ring-1 ring-rose-400/60',
    pillBorder: 'border-rose-400/70',
  },
  amber: {
    border: 'border-amber-500/40',
    borderActive: 'border-amber-400 shadow-[0_0_24px_-6px_rgba(251,191,36,0.4)]',
    badgeBg: 'bg-amber-500/20',
    badgeText: 'text-amber-200',
    labelText: 'text-amber-400',
    glow: 'bg-amber-500/10',
    lineBg: 'bg-amber-500/25 ring-1 ring-amber-400/60',
    pillBorder: 'border-amber-400/70',
  },
  emerald: {
    border: 'border-emerald-500/40',
    borderActive: 'border-emerald-400 shadow-[0_0_24px_-6px_rgba(52,211,153,0.4)]',
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-200',
    labelText: 'text-emerald-400',
    glow: 'bg-emerald-500/10',
    lineBg: 'bg-emerald-500/25 ring-1 ring-emerald-400/60',
    pillBorder: 'border-emerald-400/70',
  },
  sky: {
    border: 'border-sky-500/40',
    borderActive: 'border-sky-400 shadow-[0_0_24px_-6px_rgba(56,189,248,0.4)]',
    badgeBg: 'bg-sky-500/20',
    badgeText: 'text-sky-200',
    labelText: 'text-sky-400',
    glow: 'bg-sky-500/10',
    lineBg: 'bg-sky-500/25 ring-1 ring-sky-400/60',
    pillBorder: 'border-sky-400/70',
  },
};

function renderCompareTokens(line: string): React.ReactNode[] {
  const regex =
    /("[^"]*"|'[^']*'|#.*$|\b(?:for|in|if|elif|else|break|continue|pass|print|range|append|extend|insert|pop|remove|clear|copy|find|index|add)\b|\b\d+\b)/g;
  return line.split(regex).map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('#')) {
      return (
        <span key={idx} className="text-slate-500 italic">
          {part}
        </span>
      );
    }
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'"))
    ) {
      return (
        <span key={idx} className="text-emerald-300">
          {part}
        </span>
      );
    }
    if (/^(break|continue|pass)$/.test(part)) {
      return (
        <span
          key={idx}
          className={
            part === 'break'
              ? 'text-rose-300 font-bold'
              : part === 'continue'
                ? 'text-amber-300 font-bold'
                : 'text-emerald-300 font-bold'
          }
        >
          {part}
        </span>
      );
    }
    if (/^(for|in|if|elif|else)$/.test(part)) {
      return (
        <span key={idx} className="text-sky-300 font-semibold">
          {part}
        </span>
      );
    }
    if (
      /^(print|range|append|extend|insert|pop|remove|clear|copy|find|index|add)$/.test(
        part,
      )
    ) {
      return (
        <span key={idx} className="text-amber-200">
          {part}
        </span>
      );
    }
    if (/^\d+$/.test(part)) {
      return (
        <span key={idx} className="text-orange-300">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="text-slate-100">
        {part}
      </span>
    );
  });
}

function getActiveLineClass(lineTone?: CompareCardState['lineTone']): string {
  switch (lineTone) {
    case 'rose':
      return 'bg-rose-500/25 ring-1 ring-rose-400/70';
    case 'amber':
      return 'bg-amber-500/25 ring-1 ring-amber-400/70';
    case 'emerald':
      return 'bg-emerald-500/25 ring-1 ring-emerald-400/70';
    default:
      return 'bg-sky-500/20 ring-1 ring-sky-400/50';
  }
}

const CompareCardRow: React.FC<{
  card: CompareCardDef;
  state: CompareCardState;
  isActive: boolean;
}> = ({ card, state, isActive }) => {
  const accent = ACCENT_STYLES[card.accent];

  return (
    <motion.div
      layout
      data-testid={`python-compare-card-${card.id}`}
      animate={{
        opacity: isActive || state.outputs.length > 0 || state.statusTag || state.varValue ? 1 : 0.62,
        scale: isActive ? 1.005 : 1,
      }}
      transition={{ duration: 0.22 }}
      dir="ltr"
      className={`relative rounded-xl border bg-[#0E141E] px-3 py-2 sm:px-4 sm:py-3 lg:px-5 lg:py-3.5 transition-colors flex flex-col md:flex-row md:items-center gap-2 md:gap-4 ${
        isActive ? accent.borderActive : accent.border
      }`}
    >
      {/* Left: Label + Code Lines */}
      <div className="flex items-start gap-3 md:w-[46%] lg:w-[45%] shrink-0 min-w-0">
        <div className="w-[4.75rem] sm:w-[6rem] lg:w-[6.75rem] shrink-0 pt-0.5">
          <span
            className={`inline-block font-mono text-xs sm:text-[13px] lg:text-sm font-extrabold tracking-tight ${accent.labelText}`}
          >
            {card.label}
          </span>
        </div>

        <div className="relative flex-1 font-mono text-[11px] sm:text-xs lg:text-[13.5px] leading-[1.5] min-w-0 overflow-x-auto">
          {card.codeLines.map((line, idx) => {
            const lineNum = idx + 1;
            const highlighted = state.activeLine === lineNum;
            return (
              <div
                key={lineNum}
                className={`rounded px-1.5 py-0.5 whitespace-pre transition-colors duration-150 ${
                  highlighted ? getActiveLineClass(state.lineTone) : ''
                }`}
              >
                {renderCompareTokens(line)}
              </div>
            );
          })}

          {/* Animated upward amber jump arrow for `continue` */}
          <AnimatePresence>
            {state.jumpArrow && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                aria-label="jump to loop start"
                className="pointer-events-none absolute right-1 top-1 flex flex-col items-center text-amber-400"
              >
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)]">
                  <CornerRightUp className="w-3.5 h-3.5" />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Middle: Rolling Variable Box + Output Tiles */}
      <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center gap-3 min-w-0">
        {card.varLabel && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
              {card.varLabel}
            </span>
            <div className="relative w-9 h-8 sm:w-11 sm:h-9 rounded-lg border-2 border-sky-400/75 bg-[#09111B] flex items-center justify-center overflow-hidden shadow-inner">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={state.varValue ?? 'empty'}
                  initial={{ y: -14, opacity: 0, scale: 0.7 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 14, opacity: 0, scale: 0.7 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 26 }}
                  className="font-mono text-xs sm:text-sm font-extrabold text-sky-200 whitespace-nowrap"
                >
                  {state.varValue ?? '·'}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Output Row */}
        <div className="flex-1 flex items-center gap-1.5 min-w-0 overflow-x-auto">
          <span className="text-[9px] sm:text-[10px] font-mono font-bold tracking-wider uppercase text-slate-500 shrink-0 mr-1">
            OUT
          </span>
          <div className="flex items-center gap-1.5 min-h-[2rem]">
            <AnimatePresence mode="popLayout">
              {state.outputs.map((val, idx) => {
                const isCrash = val === 'CRASH';
                return (
                  <motion.span
                    key={`${val}-${idx}`}
                    layout
                    initial={{ opacity: 0, scale: 0.55, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                    data-testid={`python-compare-out-${card.id}-${idx}`}
                    className={`inline-flex items-center justify-center min-w-[1.85rem] h-7 px-2 rounded-lg border font-mono text-xs font-extrabold whitespace-nowrap shadow-sm ${
                      isCrash
                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                        : 'bg-emerald-500/20 border-emerald-400/90 text-emerald-200'
                    }`}
                  >
                    {val}
                  </motion.span>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Right: Floating Condition Check Pill / Status Tag */}
      <div className="flex items-center md:justify-end md:w-[7.5rem] shrink-0 min-h-[1.75rem]">
        <AnimatePresence mode="popLayout">
          {state.condText ? (
            <motion.span
              key={`cond-${state.condText}-${String(state.condOk)}`}
              initial={{ opacity: 0, scale: 0.78, x: 8 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.78 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[11px] font-bold whitespace-nowrap ${
                state.condOk
                  ? 'bg-emerald-500/20 border-emerald-400/80 text-emerald-200'
                  : 'bg-rose-500/18 border-rose-400/75 text-rose-200'
              }`}
            >
              <span>{state.condText}</span>
              {state.condOk ? (
                <Check className="w-3 h-3 stroke-[3]" />
              ) : (
                <X className="w-3 h-3 stroke-[3]" />
              )}
            </motion.span>
          ) : state.statusTag ? (
            <motion.span
              key={`tag-${state.statusTag}`}
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.72 }}
              transition={{ type: 'spring', stiffness: 460, damping: 22 }}
              data-testid={`python-compare-status-${card.id}`}
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-mono text-[11px] font-extrabold tracking-tight whitespace-nowrap ${
                state.statusTone === 'emerald'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : state.statusTone === 'amber'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-rose-500/25 border-rose-400 text-rose-200'
              }`}
            >
              {state.statusTag}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export const PythonCompareStage: React.FC<PythonCompareStageProps> = ({
  lesson,
  stepIndex,
  uiLang,
  captionLang,
}) => {
  const safeIdx = Math.max(0, Math.min(lesson.steps.length - 1, stepIndex));
  const step = lesson.steps[safeIdx];
  const shownTakeaways = new Set(step.showTakeawayIds ?? []);
  const showArabic = captionLang === 'ar' || uiLang === 'ar';

  return (
    <div
      data-testid="python-compare-stage"
      className="flex-1 flex flex-col justify-between gap-2.5 min-h-0"
    >
      {/* Stacked color-coded bordered execution cards */}
      <div className="flex flex-col gap-2 flex-1 justify-center min-h-0">
        {lesson.cards.map((card) => {
          const state = step.cards[card.id] ?? { outputs: [] };
          return (
            <CompareCardRow
              key={card.id}
              card={card}
              state={state}
              isActive={step.activeCardId === card.id}
            />
          );
        })}
      </div>

      {/* Bottom Summary Takeaway Pills — pop in cleanly as each card finishes */}
      <div
        className={`grid grid-cols-1 gap-2 min-h-[2.65rem] shrink-0 ${
          lesson.cards.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
        }`}
        data-testid="python-compare-takeaways"
      >
        {lesson.cards.map((card) => {
          const visible = shownTakeaways.has(card.id);
          const accent = ACCENT_STYLES[card.accent];
          return (
            <div key={card.id} className="min-h-[2.45rem] flex items-stretch">
              <AnimatePresence>
                {visible ? (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    data-testid={`python-compare-takeaway-${card.id}`}
                    className={`w-full rounded-xl border ${accent.pillBorder} ${accent.glow} px-2.5 py-1.5 flex items-center justify-between gap-2`}
                  >
                    <span
                      dir="ltr"
                      className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-extrabold whitespace-nowrap shrink-0 ${accent.badgeBg} ${accent.badgeText}`}
                    >
                      {card.label}
                    </span>
                    <span
                      dir={showArabic ? 'rtl' : 'ltr'}
                      className="text-[11px] sm:text-xs font-bold text-slate-100 leading-tight truncate"
                    >
                      {showArabic ? card.takeawayAr : card.takeawayEn}
                    </span>
                  </motion.div>
                ) : (
                  <div
                    className="w-full rounded-xl border border-dashed border-slate-800/90 bg-[#0B1018]/60 px-2.5 py-1.5 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <span dir="ltr" className="font-mono text-[10px] text-slate-700">
                      {card.label}
                    </span>
                  </div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};
