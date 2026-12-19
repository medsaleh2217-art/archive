import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  FilePlus2,
  FolderOpen,
  Languages,
  Play,
  RefreshCw,
  RotateCcw,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { CodeChallenge, CohortMaterial, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';
import { detectSandboxLanguage, type SandboxLanguage } from '../utils/codeRunner';
import {
  evaluateCodeChallenge,
  filterChallengesBySelectedMaterials,
  parseCodeTemplateBlanks,
  resolveChallengeTexts,
  resolveSelectedMaterials,
  toggleIdInList,
} from '../utils/studyLogic';
import { SourceMaterialSelector } from './SourceMaterialSelector';
import { MathFormula, MixedMathText } from './MathFormula';
import { Database, ListChecks, PlayCircle } from 'lucide-react';
import { isRelationalAlgebraText, looksLikeFormulaBlock } from '../utils/relationalAlgebra';

interface TestMeLabProps {
  challenges: CodeChallenge[];
  tdSourceFiles: CohortMaterial[];
  subjectTitleFr: string;
  solvedChallengeIds: string[];
  uiLang: UiLang;
  dict: UiDictionary;
  isGenerating: boolean;
  aiError: string | null;
  onChallengeSolved: (challengeId: string) => void;
  onChallengeAttempt?: (challenge: CodeChallenge, isCorrect: boolean) => void;
  onOpenSandbox?: (code: string, language: SandboxLanguage, sourceLabel?: string) => void;
  onOpenRelationalAlgebraStudio?: () => void;
  onOpenPythonCourse?: () => void;
  onGenerateAiChallenge: (
    mode: 'fill_blanks' | 'bug_fix' | 'mcq',
    selectedFiles: CohortMaterial[],
    count: number
  ) => void;
  onOpenUploadTd: () => void;
  onBackToSubject: () => void;
}

const MentorAvatar: React.FC<{ mood: 'neutral' | 'happy' | 'retry' }> = ({ mood }) => (
  <motion.svg
    width="84"
    height="88"
    viewBox="0 0 84 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
    animate={
      mood === 'happy'
        ? { y: [0, -5, 0] }
        : mood === 'retry'
        ? { x: [0, -3, 3, 0] }
        : { y: [0, -2, 0] }
    }
    transition={{ duration: mood === 'neutral' ? 3 : 0.45, repeat: mood === 'neutral' ? Infinity : 0 }}
    aria-hidden="true"
  >
    {/* Shoulders / Coat */}
    <path d="M18 86C18 68 29 58 42 58C55 58 66 68 66 86H18Z" fill="#6D872E" />
    {/* Top bun */}
    <circle cx="42" cy="14" r="10" fill="#F8FAFC" />
    {/* Face */}
    <circle cx="42" cy="36" r="16" fill="#F4C198" />
    {/* Hair sides */}
    <path d="M26 34C26 24 33 18 42 18C51 18 58 24 58 34C54 27 49 25 42 25C35 25 30 27 26 34Z" fill="#F8FAFC" />
    {/* Eyes */}
    <ellipse cx="37" cy="34" rx="3" ry="4" fill="#FFFFFF" />
    <ellipse cx="47" cy="34" rx="3" ry="4" fill="#FFFFFF" />
    <circle cx="37.5" cy="34.5" r="1.7" fill="#0F172A" />
    <circle cx="46.5" cy="34.5" r="1.7" fill="#0F172A" />
    {/* Beard / mustache */}
    <path
      d="M27 42C27 40 31 39 42 39C53 39 57 40 57 42C59 50 53 64 42 64C31 64 25 50 27 42Z"
      fill="#F8FAFC"
    />
    {/* Accent cheek indicator */}
    {mood === 'happy' && (
      <circle cx="56" cy="24" r="5" fill="#10B981" />
    )}
    {mood === 'retry' && (
      <circle cx="56" cy="24" r="5" fill="#F59E0B" />
    )}
  </motion.svg>
);

function renderHighlightedText(text: string): React.ReactNode[] {
  const tokens = text.split(/("[^"]*"|'[^']*')/g);
  return tokens.map((part, idx) => {
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'"))
    ) {
      return (
        <span key={idx} className="text-amber-400">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const TestMeLab: React.FC<TestMeLabProps> = ({
  challenges,
  tdSourceFiles,
  subjectTitleFr,
  solvedChallengeIds,
  uiLang,
  dict,
  isGenerating,
  aiError,
  onChallengeSolved,
  onChallengeAttempt,
  onOpenSandbox,
  onOpenRelationalAlgebraStudio,
  onOpenPythonCourse,
  onGenerateAiChallenge,
  onOpenUploadTd,
  onBackToSubject,
}) => {
  const [mode, setMode] = useState<'fill_blanks' | 'bug_fix' | 'mcq'>('fill_blanks');
  const [selectedTdIds, setSelectedTdIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(4);
  const [hasConfirmedSelection, setHasConfirmedSelection] = useState(false);
  const [awaitingFreshSet, setAwaitingFreshSet] = useState(false);
  const [indexByMode, setIndexByMode] = useState<{
    fill_blanks: number;
    bug_fix: number;
    mcq: number;
  }>({
    fill_blanks: 0,
    bug_fix: 0,
    mcq: 0,
  });
  const [blankTokens, setBlankTokens] = useState<Array<string | null>>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showArabicTranslation, setShowArabicTranslation] = useState(false);
  const prevTopChallengeIdRef = useRef<string | undefined>(challenges[0]?.id);

  // Keep selectedTdIds synced if materials list updates (e.g. deletion)
  useEffect(() => {
    const validIds = new Set(tdSourceFiles.map((file) => file.id));
    setSelectedTdIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [tdSourceFiles]);

  // Focus newly generated challenge immediately at index 0
  useEffect(() => {
    const newest = challenges[0];
    if (newest && newest.id !== prevTopChallengeIdRef.current) {
      prevTopChallengeIdRef.current = newest.id;
      setIndexByMode((prev) => ({
        ...prev,
        [newest.kind]: 0,
      }));
    } else if (!newest) {
      prevTopChallengeIdRef.current = undefined;
    }
  }, [challenges]);

  useEffect(() => {
    if (!isGenerating && awaitingFreshSet) {
      setAwaitingFreshSet(false);
      setIndexByMode((prev) => ({ ...prev, [mode]: 0 }));
    }
  }, [isGenerating, awaitingFreshSet, mode]);

  const activeSelectedFiles = resolveSelectedMaterials(tdSourceFiles, selectedTdIds, true);
  const matchingSelectedChallenges = filterChallengesBySelectedMaterials(
    challenges,
    activeSelectedFiles
  );
  const filteredChallenges = matchingSelectedChallenges.filter((c) => c.kind === mode);
  const currentIdx =
    filteredChallenges.length > 0
      ? Math.min(indexByMode[mode], filteredChallenges.length - 1)
      : 0;
  const activeChallenge = filteredChallenges[currentIdx];

  useEffect(() => {
    if (activeChallenge) {
      setBlankTokens(new Array(activeChallenge.correctTokens.length).fill(null));
    } else {
      setBlankTokens([]);
    }
    setSelectedOptionId(null);
    setSubmitted(false);
    setShowArabicTranslation(false);
  }, [activeChallenge?.id, mode]);

  const handleToggleTdId = (id: string) => {
    setSelectedTdIds((prev) => toggleIdInList(prev, id, tdSourceFiles.length || 100));
  };

  const handleSelectAllTds = () => {
    setSelectedTdIds(tdSourceFiles.map((file) => file.id));
  };

  const handleClearAllTds = () => {
    setSelectedTdIds([]);
  };

  const triggerGenerateBatch = (targetFiles: CohortMaterial[]) => {
    setAwaitingFreshSet(true);
    setIndexByMode((prev) => ({ ...prev, [mode]: 0 }));
    onGenerateAiChallenge(mode, targetFiles, questionCount);
  };

  const handleConfirmTdSelection = () => {
    const targetFiles = resolveSelectedMaterials(tdSourceFiles, selectedTdIds, true);
    if (selectedTdIds.length === 0) {
      setSelectedTdIds(tdSourceFiles.map((file) => file.id));
    }
    setHasConfirmedSelection(true);
    triggerGenerateBatch(targetFiles);
  };

  const handleViewSavedMatching = () => {
    setAwaitingFreshSet(false);
    setHasConfirmedSelection(true);
    setIndexByMode((prev) => ({ ...prev, [mode]: 0 }));
  };

  const handleTokenPick = (token: string) => {
    if (submitted) return;
    const firstEmpty = blankTokens.findIndex((t) => t === null);
    if (firstEmpty === -1) return;
    const next = [...blankTokens];
    next[firstEmpty] = token;
    setBlankTokens(next);
  };

  const handleBlankClear = (blankIdx: number) => {
    if (submitted) return;
    const next = [...blankTokens];
    next[blankIdx] = null;
    setBlankTokens(next);
  };

  const handleResetAllBlanks = () => {
    if (!activeChallenge) return;
    setBlankTokens(new Array(activeChallenge.correctTokens.length).fill(null));
    setSelectedOptionId(null);
    setSubmitted(false);
  };

  const isMcqChallenge = Boolean(
    activeChallenge &&
      activeChallenge.kind === 'mcq' &&
      Array.isArray(activeChallenge.mcqOptions) &&
      activeChallenge.mcqOptions.length > 0
  );

  const evaluateActive = () => {
    if (!activeChallenge || !submitted) return null;
    if (isMcqChallenge) {
      const ok = Boolean(
        selectedOptionId &&
          activeChallenge.correctOptionId &&
          selectedOptionId === activeChallenge.correctOptionId
      );
      return { isCorrect: ok, perBlankCorrect: [ok] };
    }
    return evaluateCodeChallenge(activeChallenge, blankTokens);
  };

  const handleCheck = () => {
    if (!activeChallenge) return;
    setSubmitted(true);
    const result = isMcqChallenge
      ? {
          isCorrect: Boolean(
            selectedOptionId &&
              activeChallenge.correctOptionId &&
              selectedOptionId === activeChallenge.correctOptionId
          ),
        }
      : evaluateCodeChallenge(activeChallenge, blankTokens);
    onChallengeAttempt?.(activeChallenge, result.isCorrect);
    if (result.isCorrect) {
      onChallengeSolved(activeChallenge.id);
    }
  };

  const handleNext = () => {
    if (filteredChallenges.length <= 1) return;
    setIndexByMode((prev) => ({
      ...prev,
      [mode]: (currentIdx + 1) % filteredChallenges.length,
    }));
  };

  const handlePrev = () => {
    if (filteredChallenges.length <= 1) return;
    setIndexByMode((prev) => ({
      ...prev,
      [mode]: (currentIdx - 1 + filteredChallenges.length) % filteredChallenges.length,
    }));
  };

  const evaluation = evaluateActive();

  const allFilled = isMcqChallenge
    ? Boolean(selectedOptionId)
    : Boolean(
        activeChallenge &&
          blankTokens.length === activeChallenge.correctTokens.length &&
          blankTokens.every((t) => t !== null && t.length > 0)
      );

  const isActiveRa = Boolean(
    activeChallenge &&
      (activeChallenge.isRelationalAlgebra ||
        Boolean(activeChallenge.latexFormula?.trim()) ||
        isRelationalAlgebraText(activeChallenge.codeTemplate) ||
        isRelationalAlgebraText(activeChallenge.languageLabel) ||
        isRelationalAlgebraText(activeChallenge.sourceTdTitle))
  );

  const solvedInModule = challenges.filter((c) => solvedChallengeIds.includes(c.id)).length;
  const progressPct =
    filteredChallenges.length > 0
      ? Math.round(((currentIdx + 1) / filteredChallenges.length) * 100)
      : 0;

  const mentorMood: 'neutral' | 'happy' | 'retry' = !evaluation
    ? 'neutral'
    : evaluation.isCorrect
    ? 'happy'
    : 'retry';

  const challengeTexts = activeChallenge
    ? resolveChallengeTexts(activeChallenge, showArabicTranslation)
    : null;
  const hasArabicText = Boolean(
    activeChallenge?.promptAr?.trim() || activeChallenge?.explanationAr?.trim()
  );

  // Split template into numbered lines preserving blank indices across lines
  const renderLineByLineCode = (challenge: CodeChallenge) => {
    const segments = parseCodeTemplateBlanks(challenge.codeTemplate);
    // Group segments into lines
    const lines: Array<Array<{ type: 'text' | 'blank'; value: string; blankIndex?: number }>> = [[]];

    for (const seg of segments) {
      if (seg.type === 'blank') {
        lines[lines.length - 1].push(seg);
      } else {
        const textLines = seg.value.split('\n');
        textLines.forEach((linePart, idx) => {
          if (idx > 0) {
            lines.push([]);
          }
          if (linePart.length > 0) {
            lines[lines.length - 1].push({ type: 'text', value: linePart });
          }
        });
      }
    }

    return lines.map((lineSegs, lineIdx) => (
      <div key={lineIdx} className="flex items-center gap-3 leading-8 min-h-[2rem]">
        <span className="w-5 text-right text-xs text-slate-500 select-none shrink-0 tabular-nums">
          {lineIdx + 1}
        </span>
        <div className="flex-1 flex flex-wrap items-center gap-1 whitespace-pre-wrap break-words">
          {lineSegs.map((seg, segIdx) => {
            if (seg.type === 'text') {
              return <span key={segIdx}>{renderHighlightedText(seg.value)}</span>;
            }
            const bIdx = seg.blankIndex ?? 0;
            const filled = blankTokens[bIdx] ?? null;
            const isBlankCorrect = evaluation ? evaluation.perBlankCorrect[bIdx] : null;

            let slotClass =
              'bg-[#232F3E] border-[#38495E] text-slate-300 hover:border-blue-400';
            if (evaluation) {
              slotClass = isBlankCorrect
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                : 'bg-red-950/90 border-red-400 text-red-300';
            } else if (filled) {
              slotClass = 'bg-[#1D3549] border-blue-400 text-emerald-300';
            }

            return (
              <motion.button
                key={segIdx}
                type="button"
                layout
                whileTap={{ scale: 0.95 }}
                onClick={() => handleBlankClear(bIdx)}
                aria-label={`Slot ${bIdx + 1}`}
                className={`inline-flex items-center justify-center min-w-[54px] h-8 px-2.5 rounded-lg border-2 font-mono text-xs sm:text-sm font-semibold transition-colors ${slotClass}`}
              >
                {filled ? (
                  <motion.span
                    key={filled}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.15 }}
                  >
                    {filled}
                  </motion.span>
                ) : (
                  <span className="opacity-40 text-[11px]">···</span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    ));
  };

  // Track which chip occurrences are used so duplicate chips still work cleanly
  const usedCounts = new Map<string, number>();
  for (const t of blankTokens) {
    if (t) {
      usedCounts.set(t, (usedCounts.get(t) ?? 0) + 1);
    }
  }
  const seenCounts = new Map<string, number>();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#131B26] border border-[#243244] text-slate-100 rounded-2xl p-5 sm:p-8 space-y-6 shadow-xl"
    >
      {/* Mimo-style Top Bar: Close X + Progress Bar + Streak Counter */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToSubject}
          aria-label={dict.backToSubjectFiles}
          className="p-2 text-slate-400 hover:text-white hover:bg-[#1E2A3B] rounded-xl transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 max-w-xl h-2.5 bg-[#253141] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-[#2B8AE8] rounded-full"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <div
          className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-slate-200 tabular-nums shrink-0"
          dir="ltr"
        >
          <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
          <span>x{solvedInModule}</span>
        </div>
      </div>

      {/* Mode Switcher & AI TD Generator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">{dict.testMeTitle}</h1>
          <p className="text-xs text-slate-400 ltr-academic mt-0.5">{subjectTitleFr}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-[#1B2533] border border-[#2A384C] rounded-xl">
            <button
              type="button"
              onClick={() => setMode('fill_blanks')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                mode === 'fill_blanks'
                  ? 'bg-[#2B8AE8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{dict.testMeModeBlanks}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('bug_fix')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'bug_fix'
                  ? 'bg-[#2B8AE8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{dict.testMeModeBugFix}</span>
            </button>
            <button
              type="button"
              data-testid="testme-mode-mcq-btn"
              onClick={() => setMode('mcq')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'mcq'
                  ? 'bg-[#2B8AE8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>{dict.testMeModeMcq}</span>
            </button>
          </div>

          {onOpenRelationalAlgebraStudio && (
            <button
              type="button"
              data-testid="testme-open-ra-studio-btn"
              onClick={onOpenRelationalAlgebraStudio}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#1B2533] border border-[#324359] rounded-xl hover:bg-[#243244] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-slate-300" />
              <span>{dict.raOpenStudioFromQuizBtn}</span>
            </button>
          )}

          {onOpenPythonCourse && (
            <button
              type="button"
              data-testid="testme-open-python-course-btn"
              onClick={onOpenPythonCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 border border-amber-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>{dict.pythonCourseOpenFromQuizBtn}</span>
            </button>
          )}

          {hasConfirmedSelection && (
            <button
              type="button"
              data-testid="testme-generate-ai-btn"
              onClick={() => triggerGenerateBatch(activeSelectedFiles)}
              disabled={isGenerating || tdSourceFiles.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F2D40] border border-[#354B68] rounded-xl hover:bg-[#283952] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? dict.testMeGenerating : dict.testMeGenerateAi}</span>
            </button>
          )}
        </div>
      </div>

      {/* Selected TD Scope Bar when active */}
      {tdSourceFiles.length > 0 && hasConfirmedSelection && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#182230] border border-[#28374B]">
          <div className="text-xs text-slate-300 flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="font-semibold text-blue-300 shrink-0">
              {dict.testMeSelectedTdsLabel}
            </span>
            <span dir="ltr" className="font-mono text-slate-100 truncate max-w-full ltr-academic">
              {activeSelectedFiles.length === tdSourceFiles.length && tdSourceFiles.length > 2
                ? `${dict.catAll} (${tdSourceFiles.length} TD)`
                : activeSelectedFiles.map((file) => file.title).join(' · ')}
            </span>
          </div>
          <button
            type="button"
            data-testid="testme-change-td-btn"
            onClick={() => setHasConfirmedSelection(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-200 bg-[#1F2D40] border border-[#354B68] hover:bg-[#293B54] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{dict.testMeChangeTdBtn}</span>
          </button>
        </div>
      )}

      {aiError && (
        <div
          role="alert"
          className="text-xs text-red-200 bg-red-950/60 border border-red-700/60 rounded-xl px-4 py-3 break-words overflow-hidden"
        >
          {dict.aiErrorPrefix} {aiError}
        </div>
      )}

      {tdSourceFiles.length === 0 ? (
        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D2838] border border-[#2F4058] text-blue-300 flex items-center justify-center mx-auto">
            <Code2 className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-white">{dict.testMeEmptyTitle}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{dict.testMeEmptyDesc}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenUploadTd}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#2B8AE8] hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{dict.testMeAddTdCta}</span>
            </button>
            <button
              type="button"
              onClick={onBackToSubject}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-300 bg-[#1B2533] border border-[#2C3A4E] hover:bg-[#243144] transition-colors cursor-pointer"
            >
              {dict.backToSubjectFiles}
            </button>
          </div>
        </div>
      ) : !hasConfirmedSelection ? (
        <SourceMaterialSelector
          files={tdSourceFiles}
          selectedIds={selectedTdIds}
          title={dict.testMeSelectPromptTitle}
          subtitle={dict.testMeSelectPromptDesc}
          confirmSelectedLabel={dict.testMeStartSelectedBtn}
          confirmAllFallbackLabel={dict.testMeStartAllFallbackBtn}
          generatingLabel={dict.testMeGenerating}
          viewSavedLabel={
            filteredChallenges.length > 0
              ? `${dict.testMeViewSavedMatchingBtn} (${filteredChallenges.length})`
              : undefined
          }
          isGenerating={isGenerating}
          uiLang={uiLang}
          dict={dict}
          testIdPrefix="testme"
          questionCount={questionCount}
          countOptions={[2, 4, 6, 8]}
          minCount={1}
          maxCount={12}
          countPromptLabel={dict.questionCountLabel}
          countUnitLabel={dict.questionsUnit}
          onChangeCount={setQuestionCount}
          onToggleId={handleToggleTdId}
          onSelectAll={handleSelectAllTds}
          onClearAll={handleClearAllTds}
          onConfirm={handleConfirmTdSelection}
          onViewSaved={filteredChallenges.length > 0 ? handleViewSavedMatching : undefined}
        />
      ) : (awaitingFreshSet && isGenerating) || !activeChallenge ? (
        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D2838] border border-[#2F4058] text-emerald-300 flex items-center justify-center mx-auto">
            {isGenerating ? (
              <RefreshCw className="w-7 h-7 animate-spin" />
            ) : (
              <Code2 className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-lg font-bold text-white">
            {isGenerating ? dict.testMeGenerating : dict.testMeReadyTitle}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">{dict.testMeReadyDesc}</p>
          <div className="text-xs font-mono text-slate-300 ltr-academic" dir="ltr">
            {activeSelectedFiles.map((file) => file.title).join(' · ')}
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => triggerGenerateBatch(activeSelectedFiles)}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#2B8AE8] hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer shadow-lg"
            >
              <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? dict.testMeGenerating : dict.testMeGenerateAi}</span>
            </button>
            <button
              type="button"
              onClick={() => setHasConfirmedSelection(false)}
              className="px-4 py-3 rounded-xl text-sm font-semibold text-slate-200 bg-[#1B2533] border border-[#2C3A4E] hover:bg-[#243144] transition-colors cursor-pointer"
            >
              {dict.testMeChangeTdBtn}
            </button>
          </div>
        </div>
      ) : null}

      {tdSourceFiles.length > 0 && hasConfirmedSelection && !(awaitingFreshSet && isGenerating) && activeChallenge && (
        <motion.div
          key={activeChallenge.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="max-w-2xl mx-auto space-y-6"
        >
          {/* Mentor + Speech Bubble Prompt (French by default with Arabic translation toggle) */}
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-[#1B2533] border border-[#2C3A4E] rounded-2xl px-5 py-4 relative">
              <div className="text-[11px] text-blue-300 mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span>{dict.testMeSourceLabel}</span>
                  <span dir="ltr" className="ltr-academic font-semibold text-blue-200">
                    {activeChallenge.sourceTdTitle}
                    {activeChallenge.topicTag ? (
                      <span className="text-slate-300 font-normal">
                        {' · '}
                        {activeChallenge.topicTag}
                      </span>
                    ) : null}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {hasArabicText && (
                    <button
                      type="button"
                      onClick={() => setShowArabicTranslation((prev) => !prev)}
                      aria-pressed={showArabicTranslation}
                      data-testid="testme-translate-btn"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                        showArabicTranslation
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-200 hover:bg-amber-500/25'
                          : 'bg-[#223044] border-[#33465F] text-blue-200 hover:border-blue-400 hover:text-white'
                      }`}
                    >
                      <Languages className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {showArabicTranslation ? dict.testMeShowFrench : dict.testMeTranslateToAr}
                      </span>
                    </button>
                  )}
                  <div className="inline-flex items-center gap-1 font-mono text-slate-300" dir="ltr">
                    {filteredChallenges.length > 1 && (
                      <button
                        type="button"
                        data-testid="testme-prev-btn"
                        aria-label={dict.prevChallengeAria}
                        onClick={handlePrev}
                        className="p-1 rounded-md hover:bg-[#263549] text-slate-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span data-testid="testme-index-indicator" className="tabular-nums">
                      {currentIdx + 1} / {filteredChallenges.length}
                    </span>
                    {filteredChallenges.length > 1 && (
                      <button
                        type="button"
                        data-testid="testme-next-btn"
                        aria-label={dict.nextChallengeAria}
                        onClick={handleNext}
                        className="p-1 rounded-md hover:bg-[#263549] text-slate-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div
                data-testid="testme-prompt-text"
                dir={challengeTexts?.isArabic ? 'rtl' : 'ltr'}
                className="text-sm sm:text-base font-medium text-slate-100 leading-relaxed"
              >
                <MixedMathText text={challengeTexts?.promptText ?? ''} />
              </div>
            </div>
            <MentorAvatar mood={mentorMood} />
          </div>

          {/* Optional Broken Reference Code in Bug Fix Mode */}
          {activeChallenge.kind === 'bug_fix' && activeChallenge.buggyCode && (
            <div className="bg-[#1B1D29] border border-amber-500/30 rounded-xl p-4 space-y-2">
              <div className="text-xs font-semibold text-amber-300">
                {dict.testMeBuggyReferenceTitle}
              </div>
              <pre
                className="text-xs font-mono text-amber-100/90 overflow-x-auto leading-6"
                dir="ltr"
              >
                <code>{activeChallenge.buggyCode}</code>
              </pre>
            </div>
          )}

          {/* MCQ Mode (Question -> Boxed Formula OR Boxed Formula -> Question) */}
          {isMcqChallenge && activeChallenge.mcqOptions ? (
            <div className="space-y-4">
              {activeChallenge.format === 'mcq_meaning' &&
                (activeChallenge.latexFormula || activeChallenge.codeTemplate) && (
                  <div className="bg-[#0B121B] border border-blue-500/45 rounded-2xl p-5 text-white shadow-lg overflow-x-auto">
                    <MathFormula
                      latex={activeChallenge.latexFormula || activeChallenge.codeTemplate}
                      displayMode
                      boxed
                      className="text-base sm:text-lg"
                    />
                  </div>
                )}

              <p className="text-xs font-medium text-slate-400 text-center">
                {activeChallenge.format === 'mcq_meaning'
                  ? dict.testMeMcqChooseMeaningHint
                  : dict.testMeMcqChooseFormulaHint}
              </p>

              <div className="grid grid-cols-1 gap-3">
                {activeChallenge.mcqOptions.map((opt, idx) => {
                  const isPicked = selectedOptionId === opt.id;
                  const isRight = activeChallenge.correctOptionId === opt.id;
                  let optStyle =
                    'bg-[#1B2533] border-[#304055] text-slate-100 hover:border-blue-400 hover:bg-[#223043]';
                  if (submitted) {
                    if (isRight) {
                      optStyle = 'bg-emerald-950/75 border-emerald-400 text-emerald-100';
                    } else if (isPicked && !isRight) {
                      optStyle = 'bg-red-950/75 border-red-400 text-red-100';
                    } else {
                      optStyle = 'bg-[#17202D] border-[#253244] text-slate-400 opacity-65';
                    }
                  } else if (isPicked) {
                    optStyle = 'bg-[#1D3549] border-blue-400 text-white shadow-md';
                  }

                  const optionFormula =
                    opt.latex?.trim() ||
                    (looksLikeFormulaBlock(opt.textFr) ? opt.textFr : '');
                  const labelText =
                    showArabicTranslation && opt.textAr?.trim() ? opt.textAr : opt.textFr;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      data-testid={`testme-mcq-option-${idx}`}
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full text-start rounded-2xl border-2 px-4 py-3.5 transition-all cursor-pointer flex items-start gap-3 ${optStyle}`}
                    >
                      <span
                        dir="ltr"
                        className="w-7 h-7 rounded-lg bg-slate-900/60 border border-current/25 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5"
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <div className="flex-1 min-w-0 overflow-x-auto">
                        {optionFormula ? (
                          <MathFormula
                            latex={optionFormula}
                            displayMode
                            boxed
                            className="text-sm sm:text-base"
                          />
                        ) : (
                          <div dir={showArabicTranslation && opt.textAr ? 'rtl' : 'ltr'} className="text-sm leading-relaxed font-medium">
                            <MixedMathText text={labelText} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Mimo-style Dark Code / Formula Card */}
              <div className="bg-[#1D2836] border border-[#2D3C50] rounded-2xl overflow-hidden shadow-lg">
                <div
                  className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#2A384A] text-xs font-mono text-slate-300"
                  dir="ltr"
                >
                  <span className="text-slate-400">
                    {solvedChallengeIds.includes(activeChallenge.id) ? dict.testMeSolvedStatus : ''}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {onOpenSandbox && !isActiveRa && (
                      <button
                        type="button"
                        data-testid="testme-run-sandbox-btn"
                        onClick={() => {
                          const assembledCode = activeChallenge.codeTemplate.replace(
                            /___(\d+)___/g,
                            (_, idxStr) => {
                              const idx = Number.parseInt(idxStr, 10) - 1;
                              return blankTokens[idx] ?? activeChallenge.correctTokens[idx] ?? '';
                            }
                          );
                          onOpenSandbox(
                            assembledCode,
                            detectSandboxLanguage({ moduleLang: activeChallenge.languageLabel }),
                            activeChallenge.sourceTdTitle
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>{dict.sandboxRunInSandboxBtn}</span>
                      </button>
                    )}
                    <span className="font-semibold text-slate-200">
                      {activeChallenge.languageLabel}
                    </span>
                  </div>
                </div>

                {activeChallenge.latexFormula && isActiveRa && (
                  <div className="bg-[#0B121B] border-b border-[#2A384A] px-4 py-4 text-white">
                    <MathFormula
                      latex={activeChallenge.latexFormula.replace(/___(\d+)___/g, (_, idxStr) => {
                        const idx = Number.parseInt(idxStr, 10) - 1;
                        return blankTokens[idx] ?? '\\;\\square\\;';
                      })}
                      displayMode
                      boxed
                      className="text-sm sm:text-base"
                    />
                  </div>
                )}

                <div
                  className="bg-[#0E151F] px-4 py-5 font-mono text-xs sm:text-sm text-slate-100 overflow-x-auto space-y-1"
                  dir="ltr"
                >
                  {renderLineByLineCode(activeChallenge)}
                </div>
              </div>

              {/* Interactive Word Bank Chips */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-slate-400 text-center">
                  {dict.testMeWordBankTitle}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3" dir="ltr">
                  {activeChallenge.wordBank.map((token, idx) => {
                    const totalUsedForToken = usedCounts.get(token) ?? 0;
                    const prevSeen = seenCounts.get(token) ?? 0;
                    seenCounts.set(token, prevSeen + 1);
                    const isAlreadyPlaced = prevSeen < totalUsedForToken;

                    return (
                      <motion.button
                        key={`${token}-${idx}`}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.94 }}
                        disabled={submitted || isAlreadyPlaced}
                        onClick={() => handleTokenPick(token)}
                        className={`px-5 py-2.5 rounded-xl border-2 font-mono text-sm font-semibold transition-colors ${
                          isAlreadyPlaced
                            ? 'bg-[#17202D] border-[#253244] text-slate-600 opacity-45'
                            : 'bg-[#1B2533] border-[#304055] text-emerald-400 hover:border-blue-400 hover:bg-[#223043]'
                        }`}
                      >
                        {token}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Feedback Explanation Drawer */}
          <AnimatePresence>
            {evaluation && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2 }}
                role="status"
                className={`rounded-2xl border p-5 space-y-2.5 ${
                  evaluation.isCorrect
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-100'
                    : 'bg-red-950/60 border-red-500/50 text-red-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {evaluation.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    )}
                    <span>
                      {evaluation.isCorrect ? dict.testMeCorrectTitle : dict.testMeWrongTitle}
                    </span>
                  </div>
                  {hasArabicText && (
                    <button
                      type="button"
                      onClick={() => setShowArabicTranslation((prev) => !prev)}
                      aria-pressed={showArabicTranslation}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                        showArabicTranslation
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-200 hover:bg-amber-500/25'
                          : 'bg-[#1D2836]/80 border-[#33465F] text-blue-200 hover:border-blue-400 hover:text-white'
                      }`}
                    >
                      <Languages className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {showArabicTranslation ? dict.testMeShowFrench : dict.testMeTranslateToAr}
                      </span>
                    </button>
                  )}
                </div>
                <div
                  data-testid="testme-explanation-text"
                  dir={challengeTexts?.isArabic ? 'rtl' : 'ltr'}
                  className="text-sm leading-7 text-slate-100"
                >
                  <MixedMathText text={challengeTexts?.explanationText ?? ''} />
                </div>
                {!evaluation.isCorrect && !isMcqChallenge && (
                  <div className="text-xs font-mono text-emerald-300 pt-1" dir="ltr">
                    Solution : {activeChallenge.correctTokens.join(' · ')}
                  </div>
                )}
                {isActiveRa && activeChallenge.latexFormula && !isMcqChallenge && (
                  <div className="bg-[#0B121B] border border-emerald-500/30 rounded-xl p-3 text-white mt-2">
                    <MathFormula
                      latex={activeChallenge.latexFormula.replace(/___(\d+)___/g, (_, idxStr) => {
                        const idx = Number.parseInt(idxStr, 10) - 1;
                        return activeChallenge.correctTokens[idx] ?? '';
                      })}
                      displayMode
                      boxed
                    />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Action Strip (matches Image 2: wide Check button + circular Reset button) */}
          <div className="flex items-center gap-3 pt-2">
            {!submitted ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                disabled={!allFilled}
                onClick={handleCheck}
                className={`flex-1 py-3.5 px-6 rounded-2xl text-sm font-bold transition-colors ${
                  allFilled
                    ? 'bg-[#2B8AE8] hover:bg-blue-500 text-white shadow-lg shadow-blue-950/50'
                    : 'bg-[#253140] text-slate-400 cursor-not-allowed'
                }`}
              >
                {dict.testMeCheckAnswer}
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={
                  filteredChallenges.length > 1 ? handleNext : handleResetAllBlanks
                }
                className="flex-1 py-3.5 px-6 rounded-2xl text-sm font-bold bg-[#2B8AE8] hover:bg-blue-500 text-white transition-colors"
              >
                {filteredChallenges.length > 1
                  ? dict.testMeNextChallenge
                  : dict.testMeResetBlank}
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ rotate: -90, scale: 0.94 }}
              onClick={handleResetAllBlanks}
              aria-label={dict.testMeResetBlank}
              className="w-12 h-12 shrink-0 flex items-center justify-center rounded-2xl bg-[#1B2533] border border-[#2E3F55] text-slate-300 hover:text-white hover:border-slate-400 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </motion.button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};
