import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Play,
  RotateCw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CohortMaterial, UiLang } from '../types';
import { getCategoryLabel, type UiDictionary } from '../utils/i18n';
import {
  detectImageMimeFromBytes,
  detectImageMimeFromFileName,
  isCorruptedBinaryText,
  isImageMaterialRecord,
  sanitizeFileName,
} from '../utils/studyLogic';
import { detectSandboxLanguage, type SandboxLanguage } from '../utils/codeRunner';
import { resolveMaterialImageBytes, resolvePdfBytes } from '../utils/pdfStorage';
import { PdfCanvasViewer } from './PdfCanvasViewer';

interface DocumentReaderModalProps {
  material: CohortMaterial | null;
  uiLang: UiLang;
  dict: UiDictionary;
  canManageCurrent?: boolean;
  onReuploadCorrupted?: (material: CohortMaterial) => void;
  onOpenSandbox?: (code: string, language: SandboxLanguage, sourceLabel?: string) => void;
  onClose: () => void;
}

export async function triggerMaterialDownload(material: CohortMaterial): Promise<void> {
  if (material.fileType === 'pdf' && material.pdfUrl) {
    const fileName = sanitizeFileName(material.fileName || `${material.title}.pdf`);
    const bytes = await resolvePdfBytes(material.pdfUrl, material.id);
    if (bytes) {
      const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    const link = document.createElement('a');
    link.href = material.pdfUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  if (isImageMaterialRecord(material)) {
    const fileName = sanitizeFileName(material.fileName || `${material.title}.jpg`);
    const bytes = await resolveMaterialImageBytes(material.pdfUrl, material.id);
    if (bytes) {
      const mime =
        detectImageMimeFromBytes(bytes) ?? detectImageMimeFromFileName(fileName) ?? 'image/jpeg';
      const blob = new Blob([bytes.slice().buffer], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (material.pdfUrl && material.pdfUrl.startsWith('/api/files/')) {
      const link = document.createElement('a');
      link.href = material.pdfUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
  }

  const blob = new Blob([material.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = sanitizeFileName(material.fileName || `${material.title}.txt`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface ContentBlock {
  kind: 'code' | 'prose';
  lang?: string;
  body: string;
}

function splitMarkdownBlocks(content: string, fileType: CohortMaterial['fileType']): ContentBlock[] {
  if (fileType === 'code') {
    return [{ kind: 'code', body: content }];
  }

  const lines = content.split('\n');
  const blocks: ContentBlock[] = [];
  let inCode = false;
  let codeLang = '';
  let buffer: string[] = [];

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (!inCode) {
        if (buffer.length > 0) {
          blocks.push({ kind: 'prose', body: buffer.join('\n') });
          buffer = [];
        }
        inCode = true;
        codeLang = line.trim().slice(3).trim();
      } else {
        blocks.push({ kind: 'code', lang: codeLang, body: buffer.join('\n') });
        buffer = [];
        inCode = false;
        codeLang = '';
      }
    } else {
      buffer.push(line);
    }
  }

  if (buffer.length > 0) {
    blocks.push({ kind: inCode ? 'code' : 'prose', lang: codeLang, body: buffer.join('\n') });
  }

  return blocks;
}

function renderProseLines(prose: string) {
  return prose.split('\n').map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-2" />;
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-base font-bold text-slate-900 mt-4 mb-1.5">
          {trimmed.slice(4)}
        </h4>
      );
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h3 key={idx} className="text-lg font-bold text-slate-900 mt-5 mb-2 border-b border-slate-100 pb-1">
          {trimmed.slice(3)}
        </h3>
      );
    }
    if (trimmed.startsWith('# ')) {
      return (
        <h2 key={idx} className="text-xl font-bold text-slate-900 mt-1 mb-3">
          {trimmed.slice(2)}
        </h2>
      );
    }
    if (trimmed.startsWith('- ')) {
      return (
        <li key={idx} className="ms-5 list-disc text-sm leading-7 text-slate-700">
          {formatInlineCode(trimmed.slice(2))}
        </li>
      );
    }
    return (
      <p key={idx} className="text-sm leading-7 text-slate-700">
        {formatInlineCode(trimmed)}
      </p>
    );
  });
}

function formatInlineCode(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="font-mono text-xs bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded border border-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface ImageMaterialReaderProps {
  material: CohortMaterial;
  dict: UiDictionary;
  canManageCurrent: boolean;
  onReuploadCorrupted?: (material: CohortMaterial) => void;
  onClose: () => void;
}

const ImageMaterialReader: React.FC<ImageMaterialReaderProps> = ({
  material,
  dict,
  canManageCurrent,
  onReuploadCorrupted,
  onClose,
}) => {
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [zoomPct, setZoomPct] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);

  useEffect(() => {
    let active = true;
    let createdObjectUrl: string | null = null;

    setIsLoading(true);
    setImageObjectUrl(null);
    setZoomPct(100);
    setRotationDeg(0);

    const load = async () => {
      if (material.content.startsWith('data:image/')) {
        if (active) {
          setImageObjectUrl(material.content);
          setIsLoading(false);
        }
        return;
      }

      const bytes = await resolveMaterialImageBytes(material.pdfUrl, material.id);
      if (!active) return;

      if (bytes && bytes.length > 0) {
        const mime =
          detectImageMimeFromBytes(bytes) ??
          detectImageMimeFromFileName(material.fileName) ??
          'image/jpeg';
        const blob = new Blob([bytes.slice().buffer], { type: mime });
        createdObjectUrl = URL.createObjectURL(blob);
        setImageObjectUrl(createdObjectUrl);
      }
      setIsLoading(false);
    };

    void load();

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [material]);

  const isLegacyCorrupted = !imageObjectUrl && !isLoading && isCorruptedBinaryText(material.content);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200/80 bg-slate-50"
          dir="ltr"
        >
          <div className="min-w-0 ltr-academic text-left flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md inline-flex items-center gap-1">
                <ImageIcon className="w-3 h-3" />
                <span>{getCategoryLabel(material.category, dict)} · Promo {material.cohortYear}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600 truncate">{material.fileName}</span>
            </div>
            <h2 id="reader-modal-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {material.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {imageObjectUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setZoomPct((prev) => Math.max(50, prev - 25))}
                  aria-label={dict.readerImageZoomOut}
                  title={dict.readerImageZoomOut}
                  className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-slate-600 min-w-[46px] text-center">
                  {zoomPct}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomPct((prev) => Math.min(300, prev + 25))}
                  aria-label={dict.readerImageZoomIn}
                  title={dict.readerImageZoomIn}
                  className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotationDeg((prev) => (prev + 90) % 360)}
                  aria-label={dict.readerImageRotate}
                  title={dict.readerImageRotate}
                  className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomPct(100);
                    setRotationDeg(0);
                  }}
                  className="px-2.5 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 cursor-pointer"
                >
                  {dict.readerImageReset}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.closeReader}
              className="w-9 h-9 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-900/95 p-4 sm:p-6 flex flex-col items-center justify-center min-h-[340px]">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 text-slate-300">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              <span className="text-xs font-medium">{dict.uploadImageProcessing}</span>
            </div>
          ) : imageObjectUrl ? (
            <div className="overflow-auto max-w-full max-h-full flex items-center justify-center p-2">
              <img
                src={imageObjectUrl}
                alt={material.title}
                style={{
                  width: zoomPct === 100 ? 'auto' : `${zoomPct}%`,
                  maxWidth: zoomPct === 100 ? '100%' : 'none',
                  maxHeight: zoomPct === 100 ? '68vh' : 'none',
                  transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
                }}
                className="rounded-xl shadow-2xl object-contain transition-transform duration-200 bg-white"
              />
            </div>
          ) : isLegacyCorrupted ? (
            <div className="max-w-lg bg-white rounded-3xl border border-amber-200 p-6 text-center space-y-3 shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {dict.readerCorruptedImageTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {dict.readerCorruptedImageDesc}
              </p>
              {canManageCurrent && onReuploadCorrupted && (
                <button
                  type="button"
                  onClick={() => onReuploadCorrupted(material)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>{dict.readerReuploadImageBtn}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="max-w-md bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-2 shadow-xl">
              <ImageIcon className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">{dict.readerImageUnavailable}</p>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between gap-2.5">
          <p className="text-xs text-slate-500 truncate ltr-academic" dir="ltr">
            {material.summaryFr}
          </p>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              {dict.closeReader}
            </button>
            {imageObjectUrl && (
              <button
                type="button"
                onClick={() => void triggerMaterialDownload(material)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{dict.downloadFile}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const DocumentReaderModal: React.FC<DocumentReaderModalProps> = ({
  material,
  dict,
  canManageCurrent = false,
  onReuploadCorrupted,
  onOpenSandbox,
  onClose,
}) => {
  React.useEffect(() => {
    if (!material) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [material, onClose]);

  if (!material) return null;

  const isPdf = material.fileType === 'pdf' && Boolean(material.pdfUrl);
  if (isPdf) {
    return (
      <PdfCanvasViewer
        materialId={material.id}
        url={material.pdfUrl!}
        title={material.title}
        fileName={material.fileName}
        metaBadge={`${getCategoryLabel(material.category, dict)} · Promo ${material.cohortYear}`}
        downloadLabel={dict.downloadFile}
        closeLabel={dict.closeReader}
        unavailableLabel={dict.readerPdfUnavailable}
        onDownload={() => void triggerMaterialDownload(material)}
        onClose={onClose}
      />
    );
  }

  if (isImageMaterialRecord(material)) {
    return (
      <ImageMaterialReader
        material={material}
        dict={dict}
        canManageCurrent={canManageCurrent}
        onReuploadCorrupted={onReuploadCorrupted}
        onClose={onClose}
      />
    );
  }

  const isCorruptedText = isCorruptedBinaryText(material.content);
  const blocks = isCorruptedText ? [] : splitMarkdownBlocks(material.content, material.fileType);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div
          className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200/80 bg-slate-50"
          dir="ltr"
        >
          <div className="min-w-0 ltr-academic text-left">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
                {getCategoryLabel(material.category, dict)} · Promo {material.cohortYear}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600">{material.fileName}</span>
            </div>
            <h2 id="reader-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
              {material.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.closeReader}
              className="w-9 h-9 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 ltr-academic text-left" dir="ltr">
          <p className="text-sm text-slate-600 bg-slate-50/90 border border-slate-200/80 rounded-2xl px-4 py-3 leading-relaxed">
            {material.summaryFr}
          </p>

          {isCorruptedText ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-center space-y-2">
              <AlertTriangle className="w-7 h-7 text-amber-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">{dict.readerCorruptedImageTitle}</p>
              <p className="text-xs text-slate-600">{dict.readerCorruptedImageDesc}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {blocks.map((block, index) =>
                block.kind === 'code' ? (
                  <div
                    key={index}
                    className="bg-slate-900 text-slate-100 rounded-2xl p-4 sm:p-5 overflow-x-auto border border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pb-2.5 mb-3 border-b border-slate-800 font-mono">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-sky-400" />
                        {material.fileName}
                      </span>
                      <div className="flex items-center gap-2">
                        <span>{block.lang || 'DA2I Preview'}</span>
                        {onOpenSandbox && (
                          <button
                            type="button"
                            data-testid="reader-run-sandbox-btn"
                            onClick={() =>
                              onOpenSandbox(
                                block.body,
                                detectSandboxLanguage({
                                  fileName: material.fileName,
                                  blockLang: block.lang,
                                }),
                                material.title
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            <span>{dict.sandboxRunInSandboxBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <pre className="text-xs sm:text-[13px] leading-relaxed font-mono text-sky-300 whitespace-pre-wrap">
                      <code>{block.body}</code>
                    </pre>
                  </div>
                ) : (
                  <div key={index} className="space-y-1">
                    {renderProseLines(block.body)}
                  </div>
                )
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors"
          >
            {dict.closeReader}
          </button>
          <button
            type="button"
            onClick={() => void triggerMaterialDownload(material)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{dict.downloadFile}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

