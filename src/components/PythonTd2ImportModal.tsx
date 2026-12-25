import React, { useMemo, useState } from 'react';
import { FileUp, Loader2, Sparkles, X } from 'lucide-react';
import type { CohortMaterial, UiLang } from '../types';
import { normalizeAiTdExercises, type Td2Exercise } from '../data/pythonTd2Data';

interface PythonTd2ImportModalProps {
  uiLang: UiLang;
  pythonMaterials: CohortMaterial[];
  onClose: () => void;
  onImported: (exercises: Td2Exercise[]) => void;
}

export const PythonTd2ImportModal: React.FC<PythonTd2ImportModalProps> = ({
  uiLang,
  pythonMaterials,
  onClose,
  onImported,
}) => {
  const isAr = uiLang === 'ar';

  const tdCandidates = useMemo(() => {
    const sorted = [...pythonMaterials].sort((a, b) => {
      const aMatch = /td\s*2|s[eé]rie\s*2/i.test(`${a.title} ${a.fileName ?? ''}`) ? -1 : 0;
      const bMatch = /td\s*2|s[eé]rie\s*2/i.test(`${b.title} ${b.fileName ?? ''}`) ? -1 : 0;
      if (aMatch !== bMatch) return aMatch - bMatch;
      if (a.category === 'td' && b.category !== 'td') return -1;
      if (b.category === 'td' && a.category !== 'td') return 1;
      return b.createdAtMs - a.createdAtMs;
    });
    return sorted;
  }, [pythonMaterials]);

  const [mode, setMode] = useState<'file' | 'paste'>(tdCandidates.length > 0 ? 'file' : 'paste');
  const [selectedId, setSelectedId] = useState<string>(tdCandidates[0]?.id ?? '');
  const [pastedText, setPastedText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleGenerate = async () => {
    setError('');
    if (mode === 'file' && !selectedId) {
      setError(isAr ? 'اختر ملف TD أولاً.' : 'Sélectionnez un fichier TD.');
      return;
    }
    if (mode === 'paste' && pastedText.trim().length < 10) {
      setError(isAr ? 'الصق نص التمرين أولاً.' : 'Collez l’énoncé de l’exercice.');
      return;
    }

    setLoading(true);
    try {
      const selectedMat = tdCandidates.find((m) => m.id === selectedId);
      const body =
        mode === 'file' && selectedMat
          ? {
              materials: [
                {
                  id: selectedMat.id,
                  title: selectedMat.title,
                  fileName: selectedMat.fileName,
                  fileType: selectedMat.fileType,
                  pdfUrl: selectedMat.pdfUrl,
                  content: selectedMat.content,
                },
              ],
            }
          : { pastedText: pastedText.trim() };

      const res = await fetch('/api/ai/python-td-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || (isAr ? 'تعذّر توليد الفيديوهات الآن.' : 'Échec de génération.'));
      }

      const normalized = normalizeAiTdExercises(
        data?.exercises,
        mode === 'file' ? selectedMat?.title : 'TD 2',
      );
      if (normalized.length === 0) {
        throw new Error(
          isAr
            ? 'لم يُعثر على تمارين صالحة داخل المحتوى.'
            : 'Aucun exercice valide trouvé.',
        );
      }

      onImported(normalized);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
              {isAr ? 'توليد فيديوهات حلول من ملف TD 2' : 'Générer les vidéos depuis TD 2'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                mode === 'file'
                  ? 'bg-slate-900 border-slate-900 text-amber-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isAr ? 'من ملف TD المرفوع' : 'Depuis un fichier TD'}
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                mode === 'paste'
                  ? 'bg-slate-900 border-slate-900 text-amber-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isAr ? 'لصق نص التمارين' : 'Coller un exercice'}
            </button>
          </div>

          {mode === 'file' ? (
            tdCandidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 space-y-1">
                <FileUp className="w-5 h-5 mx-auto text-slate-400" />
                <p>{isAr ? 'لا توجد ملفات بايثون مرفوعة بعد. استخدم خيار اللصق.' : 'Aucun fichier Python importé.'}</p>
              </div>
            ) : (
              <div className="max-h-52 overflow-y-auto space-y-1.5">
                {tdCandidates.map((mat) => {
                  const selected = mat.id === selectedId;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => setSelectedId(mat.id)}
                      className={`w-full text-start px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-amber-50 border-amber-400 text-slate-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{mat.title}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-mono uppercase shrink-0">
                        {mat.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={5}
              placeholder={
                isAr
                  ? 'الصق نص تمارين TD 2 هنا (بالعربية أو الفرنسية)...'
                  : 'Collez l’énoncé des exercices TD 2 ici...'
              }
              className="w-full rounded-xl border border-slate-300 p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {isAr
              ? 'سيقوم النظام بتحليل كل تمرين وإنشاء 3 طرق حل تفاعلية (المطلب ← التحليل ← الطريقة ← الكود ← التتبع ← النتيجة ← الخلاصة) وحفظها للمشاهدة دائماً.'
              : 'Chaque exercice sera transformé en vidéos multi-méthodes (Énoncé → Analyse → Approche → Code → Trace → Résultat → Bilan).'}
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Annuler'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-amber-300 text-xs font-bold cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isAr ? 'جارٍ التحليل وبناء الفيديوهات...' : 'Génération...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إنشاء فيديوهات الحل' : 'Générer les vidéos'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
