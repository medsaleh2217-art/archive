import React, { useEffect } from 'react';
import { Loader2, Trash2, X } from 'lucide-react';
import type { CohortMaterial } from '../types';
import { getCategoryLabel, type UiDictionary } from '../utils/i18n';

interface ConfirmDeleteModalProps {
  material: CohortMaterial | null;
  dict: UiDictionary;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  material,
  dict,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!material) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [material, isDeleting, onCancel]);

  if (!material) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={() => {
        if (!isDeleting) onCancel();
      }}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 bg-rose-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <h2 id="delete-modal-title" className="text-base font-bold text-slate-900">
              {dict.deleteConfirmTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label={dict.uploadCancel}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 text-slate-500 flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">{dict.deleteConfirmDesc}</p>

          <div
            className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 space-y-1 ltr-academic text-left"
            dir="ltr"
          >
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
              <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                {getCategoryLabel(material.category, dict)}
              </span>
              <span className="truncate">{material.fileName}</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">{material.title}</p>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {dict.uploadCancel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isDeleting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] shadow-xs shadow-rose-600/20 disabled:opacity-60 transition-all cursor-pointer"
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span>{isDeleting ? dict.deleteDeleting : dict.deleteConfirmAction}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
