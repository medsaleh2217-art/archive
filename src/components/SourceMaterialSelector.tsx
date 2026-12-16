import React from 'react';
import { Check, CheckSquare, FileText, RefreshCw, Square } from 'lucide-react';
import type { CohortMaterial, UiLang } from '../types';
import { getCategoryLabel, type UiDictionary } from '../utils/i18n';
import { clampQuestionCount } from '../utils/studyLogic';

interface SourceMaterialSelectorProps {
  files: CohortMaterial[];
  selectedIds: string[];
  title: string;
  subtitle: string;
  confirmSelectedLabel: string;
  confirmAllFallbackLabel: string;
  generatingLabel: string;
  viewSavedLabel?: string;
  isGenerating: boolean;
  uiLang: UiLang;
  dict: UiDictionary;
  testIdPrefix: string;
  questionCount?: number;
  countOptions?: number[];
  minCount?: number;
  maxCount?: number;
  countPromptLabel?: string;
  countUnitLabel?: string;
  onChangeCount?: (next: number) => void;
  onToggleId: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onConfirm: () => void;
  onViewSaved?: () => void;
}

export const SourceMaterialSelector: React.FC<SourceMaterialSelectorProps> = ({
  files,
  selectedIds,
  title,
  subtitle,
  confirmSelectedLabel,
  confirmAllFallbackLabel,
  generatingLabel,
  viewSavedLabel,
  isGenerating,
  uiLang,
  dict,
  testIdPrefix,
  questionCount,
  countOptions = [2, 4, 6, 8],
  minCount = 1,
  maxCount = 12,
  countPromptLabel,
  countUnitLabel,
  onChangeCount,
  onToggleId,
  onSelectAll,
  onClearAll,
  onConfirm,
  onViewSaved,
}) => {
  const selectedSet = new Set(selectedIds);
  const allSelected = files.length > 0 && files.every((file) => selectedSet.has(file.id));
  const hasExplicitSelection = selectedIds.length > 0;
  const activeCount = typeof questionCount === 'number' ? questionCount : null;

  const confirmText = isGenerating
    ? generatingLabel
    : hasExplicitSelection
    ? activeCount !== null && countUnitLabel
      ? `${confirmSelectedLabel} (${selectedIds.length} · ${activeCount} ${countUnitLabel})`
      : `${confirmSelectedLabel} (${selectedIds.length})`
    : activeCount !== null && countUnitLabel
    ? `${confirmAllFallbackLabel} (${files.length} · ${activeCount} ${countUnitLabel})`
    : `${confirmAllFallbackLabel} (${files.length})`;

  return (
    <div
      data-testid={`${testIdPrefix}-selector`}
      className="max-w-2xl mx-auto bg-[#17212F] border border-[#2A394D] rounded-2xl p-5 sm:p-6 space-y-5 shadow-lg"
    >
      <div className="space-y-1.5">
        <h2 className="text-lg sm:text-xl font-bold text-white">{title}</h2>
        <p className="text-sm text-slate-300 leading-relaxed">{subtitle}</p>
      </div>

      {/* Selection Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#263447]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid={`${testIdPrefix}-select-all-btn`}
            onClick={allSelected ? onClearAll : onSelectAll}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              allSelected
                ? 'bg-[#2B8AE8]/20 border-[#2B8AE8] text-blue-200'
                : 'bg-[#1D2838] border-[#31435B] text-slate-200 hover:border-blue-400 hover:text-white'
            }`}
          >
            {allSelected ? (
              <CheckSquare className="w-3.5 h-3.5 text-blue-300" />
            ) : (
              <Square className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{allSelected ? dict.sourceClearAll : dict.sourceSelectAll}</span>
          </button>

          {hasExplicitSelection && !allSelected && (
            <button
              type="button"
              data-testid={`${testIdPrefix}-clear-btn`}
              onClick={onClearAll}
              className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-[#1B2533] border border-[#2B3A4E] hover:border-slate-500 transition-colors cursor-pointer"
            >
              {dict.sourceClearAll}
            </button>
          )}
        </div>

        <span
          data-testid={`${testIdPrefix}-selection-count`}
          className="text-xs font-mono font-semibold text-slate-300 tabular-nums"
        >
          {selectedIds.length} / {files.length} {dict.sourceSelectedLabel}
        </span>
      </div>

      {/* Interactive File List */}
      <div
        className="max-h-[300px] overflow-y-auto space-y-2 pe-1"
        role="group"
        aria-label={title}
      >
        {files.map((file) => {
          const isSelected = selectedSet.has(file.id);
          const categoryLabel = getCategoryLabel(file.category, dict);

          return (
            <button
              key={file.id}
              type="button"
              aria-pressed={isSelected}
              data-testid={`${testIdPrefix}-file-option-${file.id}`}
              onClick={() => onToggleId(file.id)}
              className={`w-full min-h-[54px] flex items-center gap-3.5 px-4 py-3 rounded-xl border text-start transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#1C314A] border-[#2B8AE8] text-white'
                  : 'bg-[#131B26] border-[#253345] text-slate-200 hover:border-[#3B526E] hover:bg-[#192434]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-[#2B8AE8] border-[#2B8AE8] text-white'
                    : 'bg-[#182230] border-[#3A4D66] text-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5 stroke-[2.75]" />
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span
                    dir="ltr"
                    className="text-sm font-semibold text-white truncate ltr-academic"
                  >
                    {file.title}
                  </span>
                </div>
                <div
                  dir={uiLang === 'ar' ? 'rtl' : 'ltr'}
                  className="text-[11px] text-slate-400 font-mono truncate"
                >
                  {categoryLabel} · {file.fileType.toUpperCase()} · {file.fileName}
                  {file.cohortYear ? ` · ${file.cohortYear}` : ''}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Question / Card Count Selector */}
      {activeCount !== null && onChangeCount && countPromptLabel && (
        <div className="pt-3 border-t border-[#263447] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${testIdPrefix}-custom-count-input`}
              className="text-xs sm:text-sm font-semibold text-slate-100"
            >
              {countPromptLabel}
            </label>
            <span className="text-xs font-mono text-blue-300 tabular-nums">
              {activeCount} {countUnitLabel || ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {countOptions.map((option) => {
              const isChosen = activeCount === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isChosen}
                  data-testid={`${testIdPrefix}-count-preset-${option}`}
                  onClick={() => onChangeCount(option)}
                  className={`min-w-[48px] h-10 px-3.5 rounded-xl border text-xs sm:text-sm font-mono font-bold tabular-nums transition-colors cursor-pointer ${
                    isChosen
                      ? 'bg-[#2B8AE8] border-[#2B8AE8] text-white'
                      : 'bg-[#131B26] border-[#2A3A4F] text-slate-200 hover:border-blue-400 hover:text-white'
                  }`}
                >
                  {option}
                </button>
              );
            })}

            <input
              id={`${testIdPrefix}-custom-count-input`}
              data-testid={`${testIdPrefix}-custom-count-input`}
              type="number"
              min={minCount}
              max={maxCount}
              value={activeCount}
              onChange={(e) => {
                const raw = e.target.value;
                if (!raw) return;
                onChangeCount(clampQuestionCount(Number(raw), minCount, maxCount, activeCount));
              }}
              aria-label={countPromptLabel}
              className="w-20 h-10 px-3 rounded-xl bg-[#131B26] border border-[#2A3A4F] focus:border-[#2B8AE8] focus:outline-none text-xs sm:text-sm font-mono font-bold text-white text-center tabular-nums"
              dir="ltr"
            />
          </div>
        </div>
      )}

      {/* Primary Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          data-testid={`${testIdPrefix}-confirm-btn`}
          onClick={onConfirm}
          disabled={isGenerating || files.length === 0}
          className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-[#2B8AE8] hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer shadow-lg"
        >
          <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
          <span>{confirmText}</span>
        </button>

        {onViewSaved && viewSavedLabel && (
          <button
            type="button"
            data-testid={`${testIdPrefix}-view-saved-btn`}
            onClick={onViewSaved}
            disabled={isGenerating}
            className="px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 bg-[#1B2533] border border-[#2F4058] hover:bg-[#233146] hover:text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {viewSavedLabel}
          </button>
        )}
      </div>
    </div>
  );
};
