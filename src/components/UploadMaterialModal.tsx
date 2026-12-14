import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Plus, Upload, X } from 'lucide-react';
import type {
  AcademicModule,
  CohortMaterial,
  MaterialCategory,
  MaterialFileType,
} from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  deriveTitleFromFileName,
  detectImageMimeFromBytes,
  detectImageMimeFromFileName,
  isImageFileName,
  sanitizeFileName,
} from '../utils/studyLogic';
import {
  loadLocalBinaryBytes,
  loadLocalPdfBytes,
  normalizePdfBytes,
  saveLocalBinaryBytes,
  saveLocalPdfBytes,
} from '../utils/pdfStorage';

const MAX_PDF_BYTES = 15 * 1024 * 1024;
const CODE_EXTENSIONS = new Set(['py', 'java', 'js', 'ts', 'html', 'css', 'sql', 'sh', 'c', 'h']);
const ACCEPTED_FILE_ATTR =
  '.pdf,.jpg,.jpeg,.png,.webp,.md,.txt,.py,.java,.js,.ts,.html,.css,.sql,.sh,.c,.h,application/pdf,image/jpeg,image/png,image/webp';

interface BatchFileDraft {
  localId: string;
  fileName: string;
  title: string;
  category: MaterialCategory;
  categoryTouched: boolean;
  fileType: MaterialFileType;
  content: string;
  pdfUrl?: string;
  fileSizeBytes?: number;
  summaryFr: string;
  status: 'uploading' | 'ready' | 'error';
  error?: string;
}

interface UploadMaterialModalProps {
  isOpen: boolean;
  modules: AcademicModule[];
  defaultModuleId: string;
  defaultCategory?: MaterialCategory;
  editingMaterial?: CohortMaterial | null;
  isAdmin: boolean;
  ownerId: string;
  ownerName: string;
  ownerEmail?: string;
  dict: UiDictionary;
  onClose: () => void;
  onSubmitBatch: (materials: CohortMaterial[]) => Promise<void>;
  onUpdateMaterial: (
    materialId: string,
    updated: CohortMaterial,
    previousPdfUrl?: string
  ) => Promise<void>;
}

function detectNonPdfFileType(ext: string): MaterialFileType {
  if (CODE_EXTENSIONS.has(ext)) return 'code';
  if (ext === 'md') return 'markdown';
  return 'text';
}

export const UploadMaterialModal: React.FC<UploadMaterialModalProps> = ({
  isOpen,
  modules,
  defaultModuleId,
  defaultCategory = 'td',
  editingMaterial = null,
  isAdmin,
  ownerId,
  ownerName,
  ownerEmail,
  dict,
  onClose,
  onSubmitBatch,
  onUpdateMaterial,
}) => {
  const isEditMode = Boolean(editingMaterial);

  const [moduleId, setModuleId] = useState(defaultModuleId);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MaterialCategory>(defaultCategory);
  const [cohortYear, setCohortYear] = useState('2025-2026');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<MaterialFileType>('markdown');
  const [content, setContent] = useState('');
  const [pdfUrl, setPdfUrl] = useState<string | undefined>(undefined);
  const [fileSizeBytes, setFileSizeBytes] = useState<number | undefined>(undefined);
  const [pageCount, setPageCount] = useState<number | undefined>(undefined);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [summaryFr, setSummaryFr] = useState('');
  const [batchItems, setBatchItems] = useState<BatchFileDraft[]>([]);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setIsSaving(false);
    setIsUploadingPdf(false);
    setBatchItems([]);

    if (editingMaterial) {
      setModuleId(editingMaterial.moduleId);
      setTitle(editingMaterial.title);
      setCategory(editingMaterial.category);
      setCohortYear(editingMaterial.cohortYear);
      setFileName(editingMaterial.fileName);
      setFileType(editingMaterial.fileType);
      setContent(editingMaterial.content);
      setPdfUrl(editingMaterial.pdfUrl);
      setFileSizeBytes(editingMaterial.fileSizeBytes);
      setPageCount(editingMaterial.pageCount);
      setSummaryFr(editingMaterial.summaryFr);
    } else {
      setModuleId(defaultModuleId);
      setTitle('');
      setCategory(defaultCategory);
      setCohortYear('2025-2026');
      setFileName('');
      setFileType('markdown');
      setContent('');
      setPdfUrl(undefined);
      setFileSizeBytes(undefined);
      setPageCount(undefined);
      setSummaryFr('');
    }
  }, [isOpen, editingMaterial, defaultModuleId, defaultCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const clearAttachedFile = () => {
    setFileName('');
    setFileType('markdown');
    setPdfUrl(undefined);
    setFileSizeBytes(undefined);
    setPageCount(undefined);
    setContent('');
    setError('');
  };

  const uploadSinglePdfFile = async (
    file: File
  ): Promise<{ pdfUrl: string; fileSizeBytes: number }> => {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(dict.uploadPdfSizeError);
    }
    const buffer = await file.arrayBuffer();
    const normalizedBytes = normalizePdfBytes(new Uint8Array(buffer));
    if (!normalizedBytes) {
      throw new Error(dict.uploadPdfTypeError);
    }

    let resolvedPdfUrl = `firestore://pdf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.pdf`;
    let resolvedSize = normalizedBytes.byteLength;

    try {
      const res = await fetch('/api/upload-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf' },
        body: normalizedBytes.slice().buffer,
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.pdfUrl) {
          resolvedPdfUrl = String(data.pdfUrl);
        }
        if (typeof data?.fileSizeBytes === 'number') {
          resolvedSize = data.fileSizeBytes;
        }
      }
    } catch {
      // Static/serverless deploy fallback: PDF bytes persist via IndexedDB + Firestore chunks
    }

    await saveLocalPdfBytes([resolvedPdfUrl], normalizedBytes);
    return {
      pdfUrl: resolvedPdfUrl,
      fileSizeBytes: resolvedSize,
    };
  };

  const uploadSingleImageFile = async (
    file: File
  ): Promise<{ fileUrl: string; fileSizeBytes: number; mimeType: string }> => {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(dict.uploadImageSizeError);
    }
    const buffer = await file.arrayBuffer();
    const rawBytes = new Uint8Array(buffer);
    const detectedMime =
      detectImageMimeFromBytes(rawBytes) ??
      detectImageMimeFromFileName(file.name) ??
      (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp'
        ? file.type
        : null);

    if (!detectedMime || rawBytes.byteLength === 0) {
      throw new Error(dict.uploadImageTypeError);
    }

    const ext =
      detectedMime === 'image/png' ? 'png' : detectedMime === 'image/webp' ? 'webp' : 'jpg';
    let resolvedUrl = `firestore://image_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    let resolvedSize = rawBytes.byteLength;

    try {
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': detectedMime },
        body: rawBytes.slice().buffer,
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.fileUrl || data?.pdfUrl) {
          resolvedUrl = String(data.fileUrl || data.pdfUrl);
        }
        if (typeof data?.fileSizeBytes === 'number') {
          resolvedSize = data.fileSizeBytes;
        }
      }
    } catch {
      // Static/serverless deploy fallback: image bytes persist via IndexedDB + Firestore chunks
    }

    await saveLocalBinaryBytes([resolvedUrl], rawBytes);
    return {
      fileUrl: resolvedUrl,
      fileSizeBytes: resolvedSize,
      mimeType: detectedMime,
    };
  };

  const handleSingleFileLoad = async (file: File) => {
    setError('');
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const isPdf = file.type === 'application/pdf' || ext === 'pdf';
    const isImage =
      file.type.startsWith('image/') || isImageFileName(file.name);

    if (isPdf) {
      setIsUploadingPdf(true);
      setFileType('pdf');
      setFileName(file.name);
      setFileSizeBytes(file.size);
      if (!title.trim() || !isEditMode) {
        if (!title.trim()) {
          setTitle(deriveTitleFromFileName(file.name));
        }
      }

      try {
        const uploaded = await uploadSinglePdfFile(file);
        setPdfUrl(uploaded.pdfUrl);
        setFileSizeBytes(uploaded.fileSizeBytes);
        setPageCount(undefined);
        setContent('');
      } catch (err) {
        if (!isEditMode) {
          clearAttachedFile();
        }
        setError(err instanceof Error ? err.message : dict.uploadPdfTypeError);
      } finally {
        setIsUploadingPdf(false);
      }
      return;
    }

    if (isImage) {
      setIsUploadingPdf(true);
      setFileType('image');
      setFileName(file.name);
      setFileSizeBytes(file.size);
      if (!title.trim()) {
        setTitle(deriveTitleFromFileName(file.name));
      }

      try {
        const uploaded = await uploadSingleImageFile(file);
        setPdfUrl(uploaded.fileUrl);
        setFileSizeBytes(uploaded.fileSizeBytes);
        setPageCount(undefined);
        setContent('');
      } catch (err) {
        if (!isEditMode) {
          clearAttachedFile();
        }
        setError(err instanceof Error ? err.message : dict.uploadImageTypeError);
      } finally {
        setIsUploadingPdf(false);
      }
      return;
    }

    const detectedType = detectNonPdfFileType(ext);
    const textBody = (await file.text()).slice(0, 75000);
    setFileType(detectedType);
    setFileName(file.name);
    setPdfUrl(undefined);
    setFileSizeBytes(file.size);
    setPageCount(undefined);
    setContent(textBody);
    if (!title.trim()) {
      setTitle(deriveTitleFromFileName(file.name));
    }
  };

  const processBatchDrafts = async (files: File[], seedExistingSingle: boolean) => {
    setError('');
    const initialDrafts: BatchFileDraft[] = [];

    if (seedExistingSingle && (pdfUrl || fileName.trim() || content.trim())) {
      const existingFileName =
        fileName.trim() ||
        sanitizeFileName(
          `${title.trim() || 'document'}.${fileType === 'pdf' ? 'pdf' : 'md'}`
        );
      initialDrafts.push({
        localId: `draft_existing_${Date.now()}`,
        fileName: existingFileName,
        title: title.trim() || deriveTitleFromFileName(existingFileName),
        category,
        categoryTouched: false,
        fileType,
        content: content.trim(),
        pdfUrl,
        fileSizeBytes,
        summaryFr: summaryFr.trim(),
        status: 'ready',
      });
      clearAttachedFile();
      setTitle('');
      setSummaryFr('');
    }

    const newDrafts: BatchFileDraft[] = files.map((file, index) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const isPdf = file.type === 'application/pdf' || ext === 'pdf';
      const isImage = file.type.startsWith('image/') || isImageFileName(file.name);
      return {
        localId: `draft_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
        fileName: file.name,
        title: deriveTitleFromFileName(file.name) || file.name,
        category,
        categoryTouched: false,
        fileType: isPdf ? 'pdf' : isImage ? 'image' : detectNonPdfFileType(ext),
        content: '',
        fileSizeBytes: file.size,
        summaryFr: '',
        status: 'uploading',
      };
    });

    setBatchItems((prev) => [...prev, ...initialDrafts, ...newDrafts]);

    await Promise.all(
      files.map(async (file, idx) => {
        const draftId = newDrafts[idx].localId;
        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        const isPdf = file.type === 'application/pdf' || ext === 'pdf';
        const isImage = file.type.startsWith('image/') || isImageFileName(file.name);

        try {
          if (isPdf) {
            const uploaded = await uploadSinglePdfFile(file);
            setBatchItems((prev) =>
              prev.map((item) =>
                item.localId === draftId
                  ? {
                      ...item,
                      pdfUrl: uploaded.pdfUrl,
                      fileSizeBytes: uploaded.fileSizeBytes,
                      status: 'ready',
                    }
                  : item
              )
            );
          } else if (isImage) {
            const uploaded = await uploadSingleImageFile(file);
            setBatchItems((prev) =>
              prev.map((item) =>
                item.localId === draftId
                  ? {
                      ...item,
                      pdfUrl: uploaded.fileUrl,
                      fileSizeBytes: uploaded.fileSizeBytes,
                      status: 'ready',
                    }
                  : item
              )
            );
          } else {
            const textBody = (await file.text()).slice(0, 75000);
            if (!textBody.trim()) {
              throw new Error(dict.uploadValidationError);
            }
            setBatchItems((prev) =>
              prev.map((item) =>
                item.localId === draftId
                  ? {
                      ...item,
                      content: textBody,
                      status: 'ready',
                    }
                  : item
              )
            );
          }
        } catch (err) {
          setBatchItems((prev) =>
            prev.map((item) =>
              item.localId === draftId
                ? {
                    ...item,
                    status: 'error',
                    error: err instanceof Error ? err.message : dict.uploadPdfTypeError,
                  }
                : item
            )
          );
        }
      })
    );
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (fileList.length === 0) return;

    if (isEditMode) {
      await handleSingleFileLoad(fileList[0]);
      return;
    }

    const hasExistingSingleFile = Boolean(pdfUrl || fileName.trim());
    if (batchItems.length > 0 || fileList.length > 1 || hasExistingSingleFile) {
      await processBatchDrafts(fileList, batchItems.length === 0 && hasExistingSingleFile);
      return;
    }

    await handleSingleFileLoad(fileList[0]);
  };

  const handleTopCategoryChange = (nextCategory: MaterialCategory) => {
    setCategory(nextCategory);
    if (batchItems.length > 0) {
      setBatchItems((prev) =>
        prev.map((item) =>
          item.categoryTouched ? item : { ...item, category: nextCategory }
        )
      );
    }
  };

  const handleRemoveBatchItem = (localId: string) => {
    setBatchItems((prev) => prev.filter((item) => item.localId !== localId));
  };

  const isBatchMode = !isEditMode && batchItems.length > 0;
  const hasUploadingBatchItems = batchItems.some((item) => item.status === 'uploading');
  const readyBatchCount = batchItems.filter((item) => item.status === 'ready').length;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingPdf || hasUploadingBatchItems || isSaving) return;

    if (isBatchMode) {
      const readyItems = batchItems.filter((item) => item.status === 'ready');
      const hasInvalidTitle = readyItems.some((item) => !item.title.trim());
      if (readyItems.length === 0 || hasInvalidTitle) {
        setError(dict.uploadBatchValidationError);
        return;
      }

      setError('');
      setIsSaving(true);
      try {
        const baseNow = Date.now();
        const materialsToSave: CohortMaterial[] = [];

        for (let i = 0; i < readyItems.length; i++) {
          const item = readyItems[i];
          const isPdf = item.fileType === 'pdf';
          const isImage = item.fileType === 'image';
          const isBinary = isPdf || isImage;
          const resolvedFileName =
            item.fileName.trim() ||
            sanitizeFileName(
              `${item.title.trim()}.${isPdf ? 'pdf' : isImage ? 'jpg' : item.fileType === 'code' ? 'txt' : 'md'}`
            );
          const resolvedSummary =
            item.summaryFr.trim() ||
            (isPdf
              ? `Document PDF — ${resolvedFileName}`
              : isImage
              ? `Image — ${resolvedFileName}`
              : item.title.trim());

          const material: CohortMaterial = {
            id: `mat_${baseNow}_${i}_${Math.random().toString(36).slice(2, 7)}`,
            moduleId,
            title: item.title.trim(),
            category: item.category,
            cohortYear: cohortYear.trim() || '2025-2026',
            fileType: item.fileType,
            fileName: resolvedFileName,
            content: isBinary ? '' : item.content.trim(),
            ...(isBinary && item.pdfUrl ? { pdfUrl: item.pdfUrl } : {}),
            ...(typeof item.fileSizeBytes === 'number'
              ? { fileSizeBytes: item.fileSizeBytes }
              : {}),
            summaryFr: resolvedSummary,
            ownerId,
            ownerName,
            ...(ownerEmail ? { ownerEmail } : {}),
            visibility: 'cohort',
            status: isAdmin ? 'approved' : 'pending',
            createdAtMs: baseNow + i,
          };

          if (isBinary && item.pdfUrl) {
            const cached = isPdf
              ? await loadLocalPdfBytes([item.pdfUrl])
              : await loadLocalBinaryBytes([item.pdfUrl]);
            if (cached) {
              await saveLocalBinaryBytes([material.id, item.pdfUrl], cached);
            }
          }

          materialsToSave.push(material);
        }

        await onSubmitBatch(materialsToSave);
        setBatchItems([]);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const isPdf = fileType === 'pdf';
    const isImage = fileType === 'image';
    const isBinary = isPdf || isImage;
    if (isBinary) {
      if (!title.trim() || !pdfUrl) {
        setError(dict.uploadPdfValidationError);
        return;
      }
    } else if (!title.trim() || !content.trim()) {
      setError(dict.uploadValidationError);
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const resolvedFileName =
        fileName.trim() ||
        sanitizeFileName(
          `${title.trim()}.${isPdf ? 'pdf' : isImage ? 'jpg' : fileType === 'code' ? 'txt' : 'md'}`
        );

      const resolvedSummary =
        summaryFr.trim() ||
        (isPdf
          ? `Document PDF${
              pageCount && pageCount > 0
                ? ` (${pageCount} ${pageCount === 1 ? 'page' : 'pages'})`
                : ''
            } — ${resolvedFileName}`
          : isImage
          ? `Image — ${resolvedFileName}`
          : title.trim());

      if (editingMaterial) {
        const updatedMaterial: CohortMaterial = {
          ...editingMaterial,
          moduleId,
          title: title.trim(),
          category,
          cohortYear: cohortYear.trim() || '2025-2026',
          fileType,
          fileName: resolvedFileName,
          content: isBinary ? '' : content.trim(),
          pdfUrl: isBinary ? pdfUrl : undefined,
          fileSizeBytes: typeof fileSizeBytes === 'number' ? fileSizeBytes : undefined,
          pageCount: isPdf && typeof pageCount === 'number' && pageCount > 0 ? pageCount : undefined,
          summaryFr: resolvedSummary,
        };

        if (isBinary && pdfUrl) {
          const cached = isPdf
            ? await loadLocalPdfBytes([pdfUrl, editingMaterial.id])
            : await loadLocalBinaryBytes([pdfUrl, editingMaterial.id]);
          if (cached) {
            await saveLocalBinaryBytes([editingMaterial.id, pdfUrl], cached);
          }
        }

        await onUpdateMaterial(editingMaterial.id, updatedMaterial, editingMaterial.pdfUrl);
        onClose();
        return;
      }

      const newMaterial: CohortMaterial = {
        id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        moduleId,
        title: title.trim(),
        category,
        cohortYear: cohortYear.trim() || '2025-2026',
        fileType,
        fileName: resolvedFileName,
        content: isBinary ? '' : content.trim(),
        ...(isBinary && pdfUrl ? { pdfUrl } : {}),
        ...(typeof fileSizeBytes === 'number' ? { fileSizeBytes } : {}),
        ...(isPdf && typeof pageCount === 'number' && pageCount > 0 ? { pageCount } : {}),
        summaryFr: resolvedSummary,
        ownerId,
        ownerName,
        ...(ownerEmail ? { ownerEmail } : {}),
        visibility: 'cohort',
        status: isAdmin ? 'approved' : 'pending',
        createdAtMs: Date.now(),
      };

      if (isBinary && pdfUrl) {
        const cached = isPdf
          ? await loadLocalPdfBytes([pdfUrl])
          : await loadLocalBinaryBytes([pdfUrl]);
        if (cached) {
          await saveLocalBinaryBytes([newMaterial.id, pdfUrl], cached);
        }
      }

      await onSubmitBatch([newMaterial]);
      setTitle('');
      setSummaryFr('');
      clearAttachedFile();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 bg-slate-50/80">
          <h2 id="upload-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
            {isEditMode ? dict.editModalTitle : dict.uploadModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label={dict.uploadCancel}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {!isAdmin && !isEditMode && (
            <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {dict.uploadPendingNotice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="upload-module" className="block text-xs font-bold text-slate-700 mb-1.5">
                {dict.uploadModuleLabel}
              </label>
              <select
                id="upload-module"
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ltr-academic"
              >
                {modules.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {mod.titleFr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-category" className="block text-xs font-bold text-slate-700 mb-1.5">
                {dict.uploadCategoryLabel}
              </label>
              <select
                id="upload-category"
                value={category}
                onChange={(e) => handleTopCategoryChange(e.target.value as MaterialCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              >
                <option value="cours">{dict.catCours}</option>
                <option value="td">{dict.catTd}</option>
                <option value="devoir">{dict.catDevoir}</option>
                <option value="examen">{dict.catExamen}</option>
              </select>
            </div>

            <div>
              <label htmlFor="upload-cohort" className="block text-xs font-bold text-slate-700 mb-1.5">
                {dict.uploadCohortLabel}
              </label>
              <input
                id="upload-cohort"
                type="text"
                value={cohortYear}
                onChange={(e) => setCohortYear(e.target.value)}
                placeholder="2025-2026"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 font-mono"
              />
            </div>
          </div>

          {isBatchMode ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">
                  {batchItems.length} {dict.uploadBatchReadyHint}
                </p>
                <label
                  htmlFor="upload-batch-add-more"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{dict.uploadAddMoreFiles}</span>
                  <input
                    id="upload-batch-add-more"
                    type="file"
                    multiple
                    accept={ACCEPTED_FILE_ATTR}
                    onChange={handleFilePick}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pe-1">
                {batchItems.map((item) => (
                  <div
                    key={item.localId}
                    className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                      item.status === 'error'
                        ? 'border-red-200 bg-red-50/50'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 ltr-academic text-left" dir="ltr">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono uppercase shrink-0 ${
                            item.fileType === 'pdf'
                              ? 'bg-rose-100 text-rose-700'
                              : item.fileType === 'image'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {item.fileType === 'pdf'
                            ? 'PDF'
                            : item.fileType === 'image'
                              ? 'IMG'
                              : item.fileType}
                        </span>
                        <span className="text-xs font-mono text-slate-600 truncate">
                          {item.fileName}
                        </span>
                        {typeof item.fileSizeBytes === 'number' && (
                          <span className="text-[11px] font-mono text-slate-400 shrink-0">
                            · {Math.max(1, Math.round(item.fileSizeBytes / 1024))} Ko
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.status === 'uploading' && (
                          <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                        )}
                        {item.status === 'ready' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveBatchItem(item.localId)}
                          aria-label={`${dict.uploadBatchRemoveItem}: ${item.fileName}`}
                          className="w-7 h-7 rounded-full bg-white hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.status === 'error' ? (
                      <p className="text-xs font-medium text-red-700">{item.error}</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBatchItems((prev) =>
                              prev.map((row) =>
                                row.localId === item.localId ? { ...row, title: val } : row
                              )
                            );
                          }}
                          placeholder={dict.uploadTitlePlaceholder}
                          aria-label={dict.uploadTitleLabel}
                          className="sm:col-span-2 w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 ltr-academic"
                        />
                        <select
                          value={item.category}
                          onChange={(e) => {
                            const nextCat = e.target.value as MaterialCategory;
                            setBatchItems((prev) =>
                              prev.map((row) =>
                                row.localId === item.localId
                                  ? { ...row, category: nextCat, categoryTouched: true }
                                  : row
                              )
                            );
                          }}
                          aria-label={dict.uploadCategoryLabel}
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                        >
                          <option value="cours">{dict.catCours}</option>
                          <option value="td">{dict.catTd}</option>
                          <option value="devoir">{dict.catDevoir}</option>
                          <option value="examen">{dict.catExamen}</option>
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="upload-title" className="block text-xs font-bold text-slate-700 mb-1.5">
                  {dict.uploadTitleLabel}
                </label>
                <input
                  id="upload-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={dict.uploadTitlePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ltr-academic"
                />
              </div>

              <div>
                <label
                  htmlFor="upload-file-input"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {isEditMode ? dict.editFilePickerLabel : dict.uploadFilePickerLabel}
                </label>
                {(fileType === 'pdf' || fileType === 'image') && pdfUrl ? (
                  <div className="space-y-2">
                    <div
                      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border ${
                        fileType === 'pdf'
                          ? 'bg-rose-50/70 border-rose-200'
                          : 'bg-emerald-50/70 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 ltr-academic text-left" dir="ltr">
                        <div
                          className={`w-9 h-9 rounded-xl text-white text-xs font-bold font-mono flex items-center justify-center shrink-0 ${
                            fileType === 'pdf' ? 'bg-rose-600' : 'bg-emerald-600'
                          }`}
                        >
                          {fileType === 'pdf' ? 'PDF' : 'IMG'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {fileName}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono flex flex-wrap items-center gap-1.5">
                            {typeof fileSizeBytes === 'number' && (
                              <span>{Math.max(1, Math.round(fileSizeBytes / 1024))} Ko</span>
                            )}
                            {fileType === 'pdf' && pageCount && pageCount > 0 && (
                              <span>
                                · {pageCount} {pageCount === 1 ? 'page' : 'pages'}
                              </span>
                            )}
                            <span
                              dir="auto"
                              className={`font-sans font-medium ${
                                fileType === 'pdf' ? 'text-rose-700' : 'text-emerald-700'
                              }`}
                            >
                              · {fileType === 'pdf' ? dict.uploadPdfReady : dict.uploadImageReady}
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearAttachedFile}
                        aria-label={dict.uploadCancel}
                        className={`w-8 h-8 rounded-full bg-white flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          fileType === 'pdf'
                            ? 'hover:bg-rose-100 text-rose-600'
                            : 'hover:bg-emerald-100 text-emerald-600'
                        }`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {!isEditMode && (
                      <label
                        htmlFor="upload-file-input-more"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{dict.uploadAddMoreFiles}</span>
                        <input
                          id="upload-file-input-more"
                          type="file"
                          multiple
                          accept={ACCEPTED_FILE_ATTR}
                          onChange={handleFilePick}
                          disabled={isUploadingPdf}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                ) : (
                  <label
                    htmlFor="upload-file-input"
                    className="flex items-center gap-2.5 px-4 py-3.5 text-xs font-semibold text-blue-700 bg-blue-50/40 border-2 border-dashed border-blue-200 rounded-2xl cursor-pointer hover:bg-blue-50/70 transition-colors"
                  >
                    {isUploadingPdf ? (
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                    ) : (
                      <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                    )}
                    <span className="truncate">
                      {isUploadingPdf
                        ? fileType === 'image'
                          ? dict.uploadImageProcessing
                          : dict.uploadPdfProcessing
                        : fileName ||
                          (isEditMode ? dict.editFilePickerLabel : dict.uploadFilePickerLabel)}
                    </span>
                    <input
                      id="upload-file-input"
                      type="file"
                      multiple={!isEditMode}
                      accept={ACCEPTED_FILE_ATTR}
                      onChange={handleFilePick}
                      disabled={isUploadingPdf}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div>
                <label
                  htmlFor="upload-summary"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {dict.uploadSummaryLabel}
                </label>
                <input
                  id="upload-summary"
                  type="text"
                  value={summaryFr}
                  onChange={(e) => setSummaryFr(e.target.value)}
                  placeholder={dict.uploadSummaryPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ltr-academic"
                />
              </div>

              {fileType !== 'pdf' && fileType !== 'image' && (
                <div>
                  <label
                    htmlFor="upload-content"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    {dict.uploadContentLabel}
                  </label>
                  <textarea
                    id="upload-content"
                    rows={7}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={dict.uploadContentPlaceholder}
                    className="w-full px-3.5 py-2.5 text-xs font-mono bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    dir="ltr"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              {dict.uploadCancel}
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingPdf || hasUploadingBatchItems}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isEditMode
                  ? dict.editSubmit
                  : isBatchMode
                    ? `${dict.uploadSubmitBatchPrefix} (${readyBatchCount})`
                    : dict.uploadSubmit}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
