import React, { useEffect, useState } from 'react';
import { CalendarPlus, CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import type { CohortMaterial, StudyNoteItem, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';

interface PostReadingNotesModalProps {
  material: CohortMaterial | null;
  moduleTitleFr: string;
  uiLang: UiLang;
  dict: UiDictionary;
  onClose: () => void;
  onExtractWithAi: (material: CohortMaterial, userIdeas: string) => Promise<StudyNoteItem>;
  onScheduleTask: (material: CohortMaterial) => void;
}

export const PostReadingNotesModal: React.FC<PostReadingNotesModalProps> = ({
  material,
  moduleTitleFr,
  uiLang,
  dict,
  onClose,
  onExtractWithAi,
  onScheduleTask,
}) => {
  const [userIdeas, setUserIdeas] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedNote, setExtractedNote] = useState<StudyNoteItem | null>(null);

  useEffect(() => {
    setUserIdeas('');
    setIsExtracting(false);
    setError(null);
    setExtractedNote(null);
  }, [material?.id]);

  useEffect(() => {
    if (!material) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isExtracting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [material, isExtracting, onClose]);

  if (!material) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExtracting) return;
    setIsExtracting(true);
    setError(null);
    try {
      const saved = await onExtractWithAi(material, userIdeas.trim());
      setExtractedNote(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract ideas.');
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-read-modal-title"
      onClick={() => {
        if (!isExtracting) onClose();
      }}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200/80 bg-gradient-to-r from-blue-50/80 to-indigo-50/70">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
              <Sparkles className="w-3.5 h-3.5" />
              <span className="ltr-academic" dir="ltr">
                {moduleTitleFr} · {material.title}
              </span>
            </div>
            <h2 id="post-read-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
              {dict.postReadPromptTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isExtracting}
            aria-label={dict.postReadDismissBtn}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">{dict.postReadPromptDesc}</p>

          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 break-words overflow-hidden"
            >
              {dict.aiErrorPrefix} {error}
            </div>
          )}

          {extractedNote ? (
            <div className="space-y-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{dict.postReadSavedTitle}</span>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 ltr-academic" dir="ltr">
                  {extractedNote.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {uiLang === 'ar'
                    ? extractedNote.structuredSummaryAr
                    : extractedNote.structuredSummaryFr}
                </p>
                {extractedNote.keyPoints.length > 0 && (
                  <ul className="space-y-1 ps-4 list-disc text-xs sm:text-sm text-slate-700">
                    {extractedNote.keyPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                )}
                {extractedNote.codeOrFormula && (
                  <pre
                    className="bg-slate-900 text-emerald-300 rounded-xl p-3 text-xs font-mono overflow-x-auto"
                    dir="ltr"
                  >
                    <code>{extractedNote.codeOrFormula}</code>
                  </pre>
                )}
              </div>
            </div>
          ) : (
            <form id="post-read-extract-form" onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="post-read-ideas"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {dict.postReadIdeasLabel}
                </label>
                <textarea
                  id="post-read-ideas"
                  rows={4}
                  value={userIdeas}
                  onChange={(e) => setUserIdeas(e.target.value)}
                  placeholder={dict.postReadIdeasPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </form>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onScheduleTask(material)}
            disabled={isExtracting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition-colors cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{dict.postReadAddTaskBtn}</span>
          </button>

          <div className="flex items-center gap-2 ms-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isExtracting}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              {dict.postReadDismissBtn}
            </button>

            {!extractedNote && (
              <button
                type="submit"
                form="post-read-extract-form"
                disabled={isExtracting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
              >
                {isExtracting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{isExtracting ? dict.postReadExtracting : dict.postReadExtractBtn}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
