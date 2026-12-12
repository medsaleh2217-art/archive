import React from 'react';
import { Download, X, FileText } from 'lucide-react';
import type { CohortMaterial, UiLang } from '../types';
import { getCategoryLabel, type UiDictionary } from '../utils/i18n';
import { sanitizeFileName } from '../utils/studyLogic';
import { resolvePdfBytes } from '../utils/pdfStorage';
import { PdfCanvasViewer } from './PdfCanvasViewer';

interface DocumentReaderModalProps {
  material: CohortMaterial | null;
  uiLang: UiLang;
  dict: UiDictionary;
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

export const DocumentReaderModal: React.FC<DocumentReaderModalProps> = ({
  material,
  dict,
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

  const blocks = splitMarkdownBlocks(material.content, material.fileType);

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

          <div className="space-y-3">
            {blocks.map((block, index) =>
              block.kind === 'code' ? (
                <div
                  key={index}
                  className="bg-slate-900 text-slate-100 rounded-2xl p-4 sm:p-5 overflow-x-auto border border-slate-800"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pb-2.5 mb-3 border-b border-slate-800 font-mono">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-sky-400" />
                      {material.fileName}
                    </span>
                    <span>{block.lang || 'DA2I Preview'}</span>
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
