import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FilePlus2,
  FolderOpen,
  Layers,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Zap,
} from 'lucide-react';
import type {
  CohortMaterial,
  FlashcardDifficulty,
  FlashcardItem,
  FlashcardScheduleRecord,
  UiLang,
} from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  countDueFlashcards,
  isCardDue,
  orderFlashcardsForReview,
  resolveSelectedMaterials,
  toggleIdInList,
} from '../utils/studyLogic';
import { SourceMaterialSelector } from './SourceMaterialSelector';
import { MathFormula, MixedMathText } from './MathFormula';
import { looksLikeFormulaBlock } from '../utils/relationalAlgebra';

interface FlashcardsViewProps {
  cards: FlashcardItem[];
  sourceFiles: CohortMaterial[];
  subjectTitleFr: string;
  masteredCardIds: string[];
  scheduleMap?: Record<string, FlashcardScheduleRecord>;
  uiLang: UiLang;
  dict: UiDictionary;
  isGenerating: boolean;
  aiError: string | null;
  onToggleMastered: (cardId: string) => void;
  onRateCard?: (cardId: string, rating: FlashcardDifficulty) => void;
  onGenerateAi: (selectedFiles: CohortMaterial[], count: number) => void;
  onOpenUpload: () => void;
  onBackToSubject: () => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  cards,
  sourceFiles,
  subjectTitleFr,
  masteredCardIds,
  scheduleMap = {},
  uiLang,
  dict,
  isGenerating,
  aiError,
  onToggleMastered,
  onRateCard,
  onGenerateAi,
  onOpenUpload,
  onBackToSubject,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [cardCount, setCardCount] = useState<number>(6);
  const [hasConfirmedSelection, setHasConfirmedSelection] = useState(false);
  const [awaitingFreshDeck, setAwaitingFreshDeck] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'due' | 'all'>('all');

  useEffect(() => {
    const validIds = new Set(sourceFiles.map((file) => file.id));
    setSelectedFileIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [sourceFiles]);

  useEffect(() => {
    if (!isGenerating && awaitingFreshDeck) {
      setAwaitingFreshDeck(false);
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  }, [isGenerating, awaitingFreshDeck]);

  const activeSelectedFiles = resolveSelectedMaterials(sourceFiles, selectedFileIds, true);

  const orderedCards = useMemo(
    () => orderFlashcardsForReview(cards, scheduleMap),
    [cards, scheduleMap]
  );

  const dueCount = useMemo(
    () => countDueFlashcards(cards, scheduleMap),
    [cards, scheduleMap]
  );

  const visibleCards = useMemo(() => {
    if (reviewFilter === 'due') {
      return orderedCards.filter((card) => isCardDue(scheduleMap[card.id]));
    }
    return orderedCards;
  }, [orderedCards, reviewFilter, scheduleMap]);

  const safeIndex =
    visibleCards.length > 0 ? Math.min(currentIndex, visibleCards.length - 1) : 0;
  const activeCard = visibleCards[safeIndex];
  const activeSchedule = activeCard ? scheduleMap[activeCard.id] : undefined;

  const masteredCount = cards.filter((c) => {
    const sched = scheduleMap[c.id];
    return sched?.rating === 'easy' || masteredCardIds.includes(c.id);
  }).length;
  const progressPct =
    visibleCards.length > 0 ? Math.round(((safeIndex + 1) / visibleCards.length) * 100) : 0;

  const goTo = (nextIdx: number) => {
    setIsFlipped(false);
    setCurrentIndex(nextIdx);
  };

  const handleRateAndAdvance = (cardId: string, rating: FlashcardDifficulty) => {
    if (onRateCard) {
      onRateCard(cardId, rating);
    } else {
      const alreadyMastered = masteredCardIds.includes(cardId);
      const shouldBeMastered = rating === 'easy';
      if (shouldBeMastered !== alreadyMastered) {
        onToggleMastered(cardId);
      }
    }
    setIsFlipped(false);
    if (reviewFilter === 'due') {
      // Next due card moves into safeIndex (or wraps smoothly if at end)
      setCurrentIndex((prev) => Math.max(0, Math.min(prev, Math.max(0, visibleCards.length - 2))));
    } else if (safeIndex < visibleCards.length - 1) {
      setCurrentIndex(safeIndex + 1);
    }
  };

  const handleToggleFileId = (id: string) => {
    setSelectedFileIds((prev) => toggleIdInList(prev, id, sourceFiles.length || 100));
  };

  const handleSelectAllFiles = () => {
    setSelectedFileIds(sourceFiles.map((file) => file.id));
  };

  const handleClearAllFiles = () => {
    setSelectedFileIds([]);
  };

  const triggerGenerateForFiles = (targetFiles: CohortMaterial[]) => {
    setAwaitingFreshDeck(true);
    setCurrentIndex(0);
    setIsFlipped(false);
    onGenerateAi(targetFiles, cardCount);
  };

  const handleConfirmFileSelection = () => {
    const targetFiles = resolveSelectedMaterials(sourceFiles, selectedFileIds, true);
    if (selectedFileIds.length === 0) {
      setSelectedFileIds(sourceFiles.map((file) => file.id));
    }
    setHasConfirmedSelection(true);
    triggerGenerateForFiles(targetFiles);
  };

  const getScheduleBadge = (rec?: FlashcardScheduleRecord) => {
    if (!rec) return null;
    if (rec.rating === 'hard') {
      return {
        label: `${dict.flashcardsRateHard} · ${dict.flashcardsHardHint}`,
        cls: 'text-rose-300',
      };
    }
    if (rec.rating === 'medium') {
      return {
        label: `${dict.flashcardsRateMedium} · ${rec.intervalDays}d`,
        cls: 'text-amber-300',
      };
    }
    return {
      label: `${dict.flashcardsRateEasy} · ${rec.intervalDays}d`,
      cls: 'text-emerald-300',
    };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#131B26] border border-[#243244] text-slate-100 rounded-2xl p-5 sm:p-8 space-y-6"
    >
      {/* Top Progress Bar & Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToSubject}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{dict.backToSubjectFiles}</span>
        </button>

        <div className="flex-1 max-w-md mx-2 flex items-center gap-3">
          <div className="flex-1 h-2.5 bg-[#243040] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-blue-500 rounded-full"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <span className="text-xs font-mono text-slate-300 tabular-nums" dir="ltr">
            {visibleCards.length > 0 ? `${safeIndex + 1} / ${visibleCards.length}` : '0 / 0'}
          </span>
        </div>

        {hasConfirmedSelection && (
          <button
            type="button"
            data-testid="flashcards-generate-ai-btn"
            onClick={() => triggerGenerateForFiles(activeSelectedFiles)}
            disabled={isGenerating || sourceFiles.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? dict.flashcardsGenerating : dict.flashcardsGenerateAi}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">{dict.flashcardsTitle}</h1>
          <p className="text-xs text-slate-400 ltr-academic mt-0.5">{subjectTitleFr}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {cards.length > 0 && hasConfirmedSelection && (
            <div className="inline-flex items-center bg-[#182230] p-1 rounded-xl border border-[#2B3B52] gap-1">
              <button
                type="button"
                data-testid="flashcards-filter-due"
                onClick={() => {
                  setReviewFilter('due');
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  reviewFilter === 'due'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {dict.flashcardsFilterDue} ({dueCount})
              </button>
              <button
                type="button"
                data-testid="flashcards-filter-all"
                onClick={() => {
                  setReviewFilter('all');
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  reviewFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {dict.flashcardsFilterAll} ({cards.length})
              </button>
            </div>
          )}

          <div className="text-xs font-medium text-slate-300 flex items-center gap-3 tabular-nums">
            <span className="text-amber-300">
              {dueCount} {dict.flashcardsDueCountLabel}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-emerald-300">
              {masteredCount} {dict.flashcardsMasteredBadge}
            </span>
          </div>
        </div>
      </div>

      {/* Active Selected Files Bar */}
      {sourceFiles.length > 0 && hasConfirmedSelection && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#182230] border border-[#28374B]">
          <div className="text-xs text-slate-300 flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="font-semibold text-blue-300 shrink-0">
              {dict.flashcardsSelectedFilesLabel}
            </span>
            <span dir="ltr" className="font-mono text-slate-100 truncate max-w-full ltr-academic">
              {activeSelectedFiles.length === sourceFiles.length && sourceFiles.length > 2
                ? `${dict.catAll} (${sourceFiles.length})`
                : activeSelectedFiles.map((file) => file.title).join(' · ')}
            </span>
          </div>
          <button
            type="button"
            data-testid="flashcards-change-files-btn"
            onClick={() => setHasConfirmedSelection(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-200 bg-[#1F2D40] border border-[#354B68] hover:bg-[#293B54] hover:text-white transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{dict.flashcardsChangeFilesBtn}</span>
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

      {sourceFiles.length === 0 ? (
        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D2838] border border-[#2F4058] text-indigo-300 flex items-center justify-center mx-auto">
            <Layers className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-white">{dict.flashcardsEmptyTitle}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{dict.flashcardsEmptyDesc}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{dict.addDocument}</span>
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
          files={sourceFiles}
          selectedIds={selectedFileIds}
          title={dict.flashcardsSelectPromptTitle}
          subtitle={dict.flashcardsSelectPromptDesc}
          confirmSelectedLabel={dict.flashcardsGenerateSelectedBtn}
          confirmAllFallbackLabel={dict.flashcardsGenerateAllFallbackBtn}
          generatingLabel={dict.flashcardsGenerating}
          viewSavedLabel={
            cards.length > 0 ? `${dict.flashcardsViewSavedBtn} (${cards.length})` : undefined
          }
          isGenerating={isGenerating}
          uiLang={uiLang}
          dict={dict}
          testIdPrefix="flashcards"
          questionCount={cardCount}
          countOptions={[4, 6, 8, 12]}
          minCount={1}
          maxCount={20}
          countPromptLabel={dict.flashcardCountLabel}
          countUnitLabel={dict.cardsUnit}
          onChangeCount={setCardCount}
          onToggleId={handleToggleFileId}
          onSelectAll={handleSelectAllFiles}
          onClearAll={handleClearAllFiles}
          onConfirm={handleConfirmFileSelection}
          onViewSaved={
            cards.length > 0
              ? () => {
                  setHasConfirmedSelection(true);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }
              : undefined
          }
        />
      ) : (awaitingFreshDeck && isGenerating) || cards.length === 0 ? (
        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D2838] border border-[#2F4058] text-blue-300 flex items-center justify-center mx-auto">
            {isGenerating ? (
              <RefreshCw className="w-7 h-7 animate-spin" />
            ) : (
              <Layers className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-lg font-bold text-white">
            {isGenerating ? dict.flashcardsGenerating : dict.flashcardsReadyTitle}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">{dict.flashcardsReadyDesc}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => triggerGenerateForFiles(activeSelectedFiles)}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer shadow-lg"
            >
              <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? dict.flashcardsGenerating : dict.flashcardsGenerateAi}</span>
            </button>
            <button
              type="button"
              onClick={() => setHasConfirmedSelection(false)}
              className="px-4 py-3 rounded-xl text-sm font-semibold text-slate-200 bg-[#1B2533] border border-[#2C3A4E] hover:bg-[#243144] transition-colors cursor-pointer"
            >
              {dict.flashcardsChangeFilesBtn}
            </button>
          </div>
        </div>
      ) : !activeCard && reviewFilter === 'due' ? (
        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-white">{dict.flashcardsAllCaughtUp}</h2>
          <button
            type="button"
            onClick={() => {
              setReviewFilter('all');
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer"
          >
            <span>
              {dict.flashcardsFilterAll} ({cards.length})
            </span>
          </button>
        </div>
      ) : null}

      {sourceFiles.length > 0 && hasConfirmedSelection && !(awaitingFreshDeck && isGenerating) && activeCard && (
        <div className="max-w-2xl mx-auto space-y-6 pt-2">
          {/* Stacked 3D Flip Deck */}
          <div className="relative perspective-1000">
            <div
              className="absolute inset-x-4 -bottom-2.5 h-8 bg-[#182231] border border-[#28384E] rounded-2xl opacity-70 pointer-events-none"
              aria-hidden="true"
            />

            <motion.button
              key={activeCard.id}
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotateY: isFlipped ? 180 : 0,
              }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full min-h-[290px] text-start preserve-3d cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-2xl"
            >
              {/* Front Face */}
              <div className="absolute inset-0 backface-hidden bg-[#1B2636] border border-[#2F4058] rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl">
                <div className="flex items-center justify-between gap-4 text-xs text-slate-400 w-full">
                  <span className="ltr-academic">{activeCard.sourceRef}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-blue-300">
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{dict.flashcardsFlipHint}</span>
                  </span>
                </div>

                <div className="py-6 ltr-academic text-left" dir="ltr">
                  <h2 className="text-xl sm:text-2xl font-bold text-white leading-relaxed text-balance">
                    <MixedMathText text={activeCard.frontFr} />
                  </h2>
                </div>

                <div
                  dir="ltr"
                  className="text-xs text-slate-400 flex items-center justify-between gap-2"
                >
                  <span>Question</span>
                  {(() => {
                    const badge = getScheduleBadge(activeSchedule);
                    if (badge) {
                      return <span className={`font-semibold ${badge.cls}`}>{badge.label}</span>;
                    }
                    if (masteredCardIds.includes(activeCard.id)) {
                      return (
                        <span className="text-emerald-300 font-semibold">
                          {dict.flashcardsMasteredBadge}
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>
              </div>

              {/* Back Face */}
              <div
                className="absolute inset-0 backface-hidden bg-[#182332] border border-blue-500/40 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl"
                style={{ transform: 'rotateY(180deg)' }}
              >
                <div className="flex items-center justify-between gap-4 text-xs text-blue-300 w-full">
                  <span className="ltr-academic">{activeCard.sourceRef}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{dict.flashcardsFlipHint}</span>
                  </span>
                </div>

                <div className="py-4 space-y-4 w-full">
                  <div className="text-base sm:text-lg leading-7 text-slate-100 font-medium">
                    <MixedMathText text={uiLang === 'ar' ? activeCard.backAr : activeCard.backFr} />
                  </div>
                  {(activeCard.formulaLatex?.trim() ||
                    (activeCard.codeSnippet && looksLikeFormulaBlock(activeCard.codeSnippet))) && (
                    <div
                      className="bg-[#0C121B] border border-blue-500/40 text-cyan-100 rounded-xl p-3.5 overflow-x-auto"
                      dir="ltr"
                    >
                      <MathFormula
                        latex={activeCard.formulaLatex?.trim() || activeCard.codeSnippet || ''}
                        displayMode
                        boxed
                        className="text-sm sm:text-base"
                      />
                    </div>
                  )}
                  {activeCard.codeSnippet &&
                    !activeCard.formulaLatex?.trim() &&
                    !looksLikeFormulaBlock(activeCard.codeSnippet) && (
                      <pre
                        className="bg-[#0C121B] border border-[#27364B] text-emerald-300 rounded-xl p-3.5 text-xs font-mono overflow-x-auto"
                        dir="ltr"
                      >
                        <code>{activeCard.codeSnippet}</code>
                      </pre>
                    )}
                </div>

                <div className="text-xs text-slate-400">
                  {uiLang === 'ar' ? 'الخلاصة' : 'Synthèse'}
                </div>
              </div>
            </motion.button>
          </div>

          {/* SM-2 Tactile Rating Buttons + Prev/Next */}
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                data-testid="flashcard-rate-hard"
                onClick={() => handleRateAndAdvance(activeCard.id, 'hard')}
                className={`flex flex-col items-center justify-center gap-0.5 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  activeSchedule?.rating === 'hard'
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-rose-950/50 border-rose-500/40 text-rose-200 hover:bg-rose-900/60'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{dict.flashcardsRateHard}</span>
                </span>
                <span className="text-[10px] opacity-80">{dict.flashcardsHardHint}</span>
              </button>

              <button
                type="button"
                data-testid="flashcard-rate-medium"
                onClick={() => handleRateAndAdvance(activeCard.id, 'medium')}
                className={`flex flex-col items-center justify-center gap-0.5 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  activeSchedule?.rating === 'medium'
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-amber-950/50 border-amber-500/40 text-amber-200 hover:bg-amber-900/60'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{dict.flashcardsRateMedium}</span>
                </span>
                <span className="text-[10px] opacity-80">{dict.flashcardsMediumHint}</span>
              </button>

              <button
                type="button"
                data-testid="flashcard-rate-easy"
                onClick={() => handleRateAndAdvance(activeCard.id, 'easy')}
                className={`flex flex-col items-center justify-center gap-0.5 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  activeSchedule?.rating === 'easy' || masteredCardIds.includes(activeCard.id)
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-emerald-950/55 border-emerald-500/45 text-emerald-200 hover:bg-emerald-900/70'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                  {activeSchedule?.rating === 'easy' ? (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{dict.flashcardsRateEasy}</span>
                </span>
                <span className="text-[10px] opacity-80">{dict.flashcardsEasyHint}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => goTo(safeIndex - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#1B2636] border border-[#2E3F55] rounded-xl hover:bg-[#233146] disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{dict.flashcardsPrev}</span>
              </button>

              <button
                type="button"
                disabled={safeIndex >= visibleCards.length - 1}
                onClick={() => goTo(safeIndex + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#1B2636] border border-[#2E3F55] rounded-xl hover:bg-[#233146] disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{dict.flashcardsNext}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
