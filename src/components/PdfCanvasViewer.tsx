import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { resolvePdfBytes } from '../utils/pdfStorage';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function getInitialScale(): number {
  if (typeof window === 'undefined') return 1.15;
  if (window.innerWidth < 768) {
    return Number(Math.max(0.45, Math.min(0.85, (window.innerWidth - 24) / 612)).toFixed(2));
  }
  return 1.25;
}

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  scrollRoot: HTMLDivElement | null;
  onVisibilityChange: (pageNumber: number, ratio: number) => void;
  registerElement: (pageNumber: number, el: HTMLDivElement | null) => void;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  scrollRoot,
  onVisibilityChange,
  registerElement,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 3);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      wrapperRef.current = node;
      registerElement(pageNumber, node);
    },
    [pageNumber, registerElement]
  );

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldRender(true);
          }
          onVisibilityChange(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
      },
      {
        root: scrollRoot,
        rootMargin: '500px 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [pageNumber, scrollRoot, onVisibilityChange]);

  useEffect(() => {
    if (!shouldRender || !canvasRef.current) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled || !canvasRef.current) return;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
        const rawDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
        const viewport = page.getViewport({ scale });
        const cssWidth = Math.max(1, Math.floor(viewport.width));
        const cssHeight = Math.max(1, Math.floor(viewport.height));

        // Guard mobile/desktop canvas backing-store area to prevent Safari/Android OOM blanks
        const maxArea = isMobile ? 4_000_000 : 12_000_000;
        const areaAtRawDpr = cssWidth * cssHeight * rawDpr * rawDpr;
        const safeDpr =
          areaAtRawDpr > maxArea
            ? Math.max(1, Math.sqrt(maxArea / (cssWidth * cssHeight)))
            : rawDpr;

        setDimensions({ width: cssWidth, height: cssHeight });
        canvas.width = Math.floor(viewport.width * safeDpr);
        canvas.height = Math.floor(viewport.height * safeDpr);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        context.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
        });
        return renderTask.promise;
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.name !== 'RenderingCancelledException') {
          // Ignore single-page transient cancellation
        }
      });

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, scale, shouldRender]);

  return (
    <div
      ref={setRefs}
      data-page-number={pageNumber}
      style={
        dimensions
          ? { width: dimensions.width, minHeight: dimensions.height }
          : { width: Math.floor(612 * scale), minHeight: Math.floor(792 * scale) }
      }
      className="bg-white shadow-2xl rounded-sm overflow-hidden shrink-0 flex items-center justify-center relative"
    >
      <canvas ref={canvasRef} className="block" />
    </div>
  );
};

interface PdfCanvasViewerProps {
  materialId?: string;
  url: string;
  title: string;
  fileName: string;
  metaBadge: string;
  downloadLabel: string;
  closeLabel: string;
  unavailableLabel: string;
  onDownload: () => void;
  onClose: () => void;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  materialId,
  url,
  title,
  fileName,
  metaBadge,
  downloadLabel,
  closeLabel,
  unavailableLabel,
  onDownload,
  onClose,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageElementsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const visibleRatiosRef = useRef<Map<number, number>>(new Map());
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState<number>(getInitialScale);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setScrollContainerRefs = useCallback((node: HTMLDivElement | null) => {
    scrollContainerRef.current = node;
    setScrollRoot(node);
  }, []);

  const registerElement = useCallback((pageNumber: number, el: HTMLDivElement | null) => {
    if (el) {
      pageElementsRef.current.set(pageNumber, el);
    } else {
      pageElementsRef.current.delete(pageNumber);
      visibleRatiosRef.current.delete(pageNumber);
    }
  }, []);

  const handlePageVisibilityChange = useCallback((pageNumber: number, ratio: number) => {
    visibleRatiosRef.current.set(pageNumber, ratio);
    let bestPage = 1;
    let bestRatio = -1;
    for (const [p, r] of visibleRatiosRef.current.entries()) {
      if (r > bestRatio + 0.01 || (Math.abs(r - bestRatio) <= 0.01 && p < bestPage)) {
        bestRatio = r;
        bestPage = p;
      }
    }
    if (bestRatio > 0) {
      setCurrentPage(bestPage);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    setLoading(true);
    setError(null);
    setCurrentPage(1);
    setNumPages(0);
    setPdfDoc(null);

    async function canBootModuleWorker(workerUrl: string): Promise<boolean> {
      if (typeof Worker === 'undefined') return false;
      return new Promise((resolve) => {
        let settled = false;
        let worker: Worker | null = null;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          worker?.terminate();
          resolve(ok);
        };
        const timer = setTimeout(() => finish(false), 2500);
        try {
          worker = new Worker(workerUrl, { type: 'module' });
          worker.addEventListener('error', () => finish(false));
          worker.addEventListener('message', () => finish(true));
        } catch {
          finish(false);
        }
      });
    }

    async function loadPdf() {
      const pdfBytes = await resolvePdfBytes(url, materialId);
      if (cancelled) return;

      if (!pdfBytes) {
        setError(unavailableLabel);
        setLoading(false);
        return;
      }

      const workerReady = await canBootModuleWorker(pdfWorkerUrl);
      if (cancelled) return;

      const openWithMode = async (mode: 'worker' | 'worker-safe' | 'in-memory' | 'in-memory-paths') => {
        if (mode === 'in-memory' || mode === 'in-memory-paths') {
          const workerMod = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
          (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = workerMod;
        }

        const useFullWorkerAssets = mode === 'worker';
        const isInMemory = mode === 'in-memory' || mode === 'in-memory-paths';

        const task = pdfjsLib.getDocument({
          data: pdfBytes.slice(),
          ...(useFullWorkerAssets
            ? {
                cMapUrl: '/pdfjs/cmaps/',
                cMapPacked: true,
                standardFontDataUrl: '/pdfjs/standard_fonts/',
                wasmUrl: '/pdfjs/wasm/',
              }
            : {
                useWorkerFetch: false,
                useWasm: false,
                isOffscreenCanvasSupported: false,
                isImageDecoderSupported: false,
                disableWorkerRendering: isInMemory,
                disableFontFace: mode === 'in-memory-paths',
              }),
        });
        activeTask = task;
        return await task.promise;
      };

      const modes: Array<'worker' | 'worker-safe' | 'in-memory' | 'in-memory-paths'> = workerReady
        ? ['worker', 'worker-safe', 'in-memory', 'in-memory-paths']
        : ['in-memory', 'in-memory-paths'];

      try {
        let doc: pdfjsLib.PDFDocumentProxy | null = null;
        let lastErr: unknown = null;

        for (const mode of modes) {
          if (cancelled) return;
          try {
            doc = await openWithMode(mode);
            break;
          } catch (err) {
            lastErr = err;
            if (activeTask) {
              void activeTask.destroy();
              activeTask = null;
            }
          }
        }

        if (!doc) {
          throw lastErr ?? new Error(unavailableLabel);
        }

        if (cancelled) {
          void doc.cleanup();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : unavailableLabel);
        setLoading(false);
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (activeTask) {
        void activeTask.destroy();
      }
      if (loadedDoc) {
        void loadedDoc.cleanup();
      }
    };
  }, [url, materialId, unavailableLabel]);

  const jumpToPage = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(numPages, targetPage));
    setCurrentPage(clamped);
    const targetEl = pageElementsRef.current.get(clamped);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-900 text-slate-100 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-fullscreen-title"
    >
      {/* Full-Screen PDF Viewer Toolbar */}
      <header
        className="h-14 shrink-0 bg-slate-950/95 border-b border-slate-800 px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3"
        dir="ltr"
      >
        {/* Document Identity */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-rose-600/20 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2
              id="pdf-fullscreen-title"
              className="text-xs sm:text-sm font-bold text-white truncate"
            >
              {title}
            </h2>
            <p className="text-[11px] text-slate-400 font-mono truncate hidden sm:block">
              {metaBadge} · {fileName}
            </p>
          </div>
        </div>

        {/* Page & Zoom Controls */}
        {numPages > 0 && (
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-900 border border-slate-800 rounded-xl px-1 sm:px-1.5 py-1">
              <button
                type="button"
                onClick={() => jumpToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Previous page"
                className="w-7 h-7 rounded-lg hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-[11px] sm:text-xs font-semibold text-slate-200 px-1 sm:px-1.5 tabular-nums">
                {currentPage} / {numPages}
              </span>
              <button
                type="button"
                onClick={() => jumpToPage(currentPage + 1)}
                disabled={currentPage >= numPages}
                aria-label="Next page"
                className="w-7 h-7 rounded-lg hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-900 border border-slate-800 rounded-xl px-1 sm:px-1.5 py-1">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.4, Number((s - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="w-7 h-7 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <span className="hidden sm:inline-block font-mono text-xs text-slate-300 w-12 text-center tabular-nums">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="w-7 h-7 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Download & Close Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownload}
            aria-label={downloadLabel}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{downloadLabel}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Full-Screen Scrollable PDF Canvas Viewport */}
      <div
        ref={setScrollContainerRefs}
        className="flex-1 overflow-auto bg-slate-800/95 p-3 sm:p-8 flex flex-col items-center gap-4 sm:gap-6"
        dir="ltr"
      >
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
          </div>
        ) : error || !pdfDoc ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center max-w-md px-4">
            <p className="text-sm text-slate-300 leading-relaxed">{unavailableLabel}</p>
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{downloadLabel}</span>
            </button>
          </div>
        ) : (
          Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
            <PdfPageCanvas
              key={pageNum}
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              scale={scale}
              scrollRoot={scrollRoot}
              onVisibilityChange={handlePageVisibilityChange}
              registerElement={registerElement}
            />
          ))
        )}
      </div>
    </div>
  );
};
