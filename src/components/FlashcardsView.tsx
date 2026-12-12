import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Layers,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import type { CohortMaterial, FlashcardItem, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';

interface FlashcardsViewProps {
  cards: FlashcardItem[];
  sourceFiles: CohortMaterial[];
  subjectTitleFr: string;
  masteredCardIds: string[];
  uiLang: UiLang;
  dict: UiDictionary;
  isGenerating: boolean;
  aiError: string | null;
  onToggleMastered: (cardId: string) => void;
  onGenerateAi: () => void;
  onOpenUpload: () => void;
  onBackToSubject: () => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  cards,
  sourceFiles,
  subjectTitleFr,
  masteredCardIds,
  uiLang,
  dict,
  isGenerating,
  aiError,
  onToggleMastered,
  onGenerateAi,
  onOpenUpload,
  onBackToSubject,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const safeIndex = cards.length > 0 ? Math.min(currentIndex, cards.length - 1) : 0;
  const activeCard = cards[safeIndex];
  const masteredCount = cards.filter((c) => masteredCardIds.includes(c.id)).length;
  const progressPct = cards.length > 0 ? Math.round(((safeIndex + 1) / cards.length) * 100) : 0;

  const goTo = (nextIdx: number) => {
    setIsFlipped(false);
    setCurrentIndex(nextIdx);
  };

  const handleMarkAndAdvance = (cardId: string, shouldBeMastered: boolean) => {
    const alreadyMastered = masteredCardIds.includes(cardId);
    if (shouldBeMastered !== alreadyMastered) {
      onToggleMastered(cardId);
    }
    if (safeIndex < cards.length - 1) {
      goTo(safeIndex + 1);
    }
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 transition-colors"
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
            {cards.length > 0 ? `${safeIndex + 1} / ${cards.length}` : '0 / 0'}
          </span>
        </div>

        <button
          type="button"
          onClick={onGenerateAi}
          disabled={isGenerating || sourceFiles.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
          <span>{isGenerating ? dict.flashcardsGenerating : dict.flashcardsGenerateAi}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">{dict.flashcardsTitle}</h1>
          <p className="text-xs text-slate-400 ltr-academic mt-0.5">{subjectTitleFr}</p>
        </div>
        <div className="text-xs font-medium text-emerald-300 tabular-nums">
          {masteredCount} {dict.flashcardsMasteredBadge}
        </div>
      </div>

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
      ) : !activeCard ? (
        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D2838] border border-[#2F4058] text-blue-300 flex items-center justify-center mx-auto">
            <Layers className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-white">{dict.flashcardsReadyTitle}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{dict.flashcardsReadyDesc}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onGenerateAi}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer shadow-lg"
            >
              <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? dict.flashcardsGenerating : dict.flashcardsGenerateAi}</span>
            </button>
          </div>
        </div>
      ) : null}

      {sourceFiles.length > 0 && activeCard && (
        <div className="max-w-2xl mx-auto space-y-6 pt-2">
          {/* Stacked 3D Flip Deck */}
          <div className="relative perspective-1000">
            {/* Subtle deck card behind */}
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
                    {activeCard.frontFr}
                  </h2>
                </div>

                <div
                  dir="ltr"
                  className="text-xs text-slate-400 flex items-center justify-between"
                >
                  <span>Question</span>
                  {masteredCardIds.includes(activeCard.id) && (
                    <span className="text-emerald-300 font-semibold">
                      {dict.flashcardsMasteredBadge}
                    </span>
                  )}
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
                  <p className="text-base sm:text-lg leading-7 text-slate-100 font-medium">
                    {uiLang === 'ar' ? activeCard.backAr : activeCard.backFr}
                  </p>
                  {activeCard.codeSnippet && (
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

          {/* Tactile Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center justify-center gap-2.5 sm:order-2">
              <button
                type="button"
                onClick={() => handleMarkAndAdvance(activeCard.id, false)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-amber-200 bg-[#25242A] border border-amber-500/35 rounded-xl hover:bg-amber-950/50 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{dict.flashcardsReviewAgain}</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkAndAdvance(activeCard.id, true)}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                  masteredCardIds.includes(activeCard.id)
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/70'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{dict.flashcardsMarkMastered}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 sm:contents">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => goTo(safeIndex - 1)}
                className="sm:order-1 inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-200 bg-[#1B2636] border border-[#2E3F55] rounded-xl hover:bg-[#233146] disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{dict.flashcardsPrev}</span>
              </button>

              <button
                type="button"
                disabled={safeIndex >= cards.length - 1}
                onClick={() => goTo(safeIndex + 1)}
                className="sm:order-3 inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-200 bg-[#1B2636] border border-[#2E3F55] rounded-xl hover:bg-[#233146] disabled:opacity-35 transition-colors"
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
