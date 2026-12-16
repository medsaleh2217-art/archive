import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  FilePlus2,
  FolderOpen,
  GitBranch,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import type { CohortMaterial, MindMapData, UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';
import type { MindMapSourceSelection } from '../utils/studyLogic';
import { countMindMapNodes, resolveSelectedMaterials } from '../utils/studyLogic';
import { SourceMaterialSelector } from './SourceMaterialSelector';

interface MindMapViewProps {
  mindMap: MindMapData | null;
  subjectTitleFr: string;
  sourceSelection: MindMapSourceSelection;
  uiLang: UiLang;
  dict: UiDictionary;
  isGenerating: boolean;
  aiError: string | null;
  onGenerateAi: (selectedFiles: CohortMaterial[]) => void;
  onOpenUpload: () => void;
  onBackToSubject: () => void;
}

interface BezierLink {
  id: string;
  d: string;
}

function buildMindMapMarkdown(map: MindMapData): string {
  const lines: string[] = [`# ${map.rootLabel}`, '', map.rootNote, ''];
  for (const branch of map.branches) {
    lines.push(`## ${branch.label} (${branch.sourceRef})`);
    if (branch.note) lines.push(branch.note);
    for (const sub of branch.subtopics) {
      lines.push(`- **${sub.label}**: ${sub.note}${sub.example ? ` \`${sub.example}\`` : ''}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export const MindMapView: React.FC<MindMapViewProps> = ({
  mindMap,
  subjectTitleFr,
  sourceSelection,
  uiLang,
  dict,
  isGenerating,
  aiError,
  onGenerateAi,
  onOpenUpload,
  onBackToSubject,
}) => {
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [isChoosingSources, setIsChoosingSources] = useState(false);
  // Collapsed by default matching NotebookLM: only Root Node + ">" chevron initially
  const [rootExpanded, setRootExpanded] = useState(false);
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedNote, setSelectedNote] = useState<{
    title: string;
    note: string;
    sourceRef?: string;
    example?: string;
  } | null>(null);

  const treeStageRef = useRef<HTMLDivElement | null>(null);
  const rootAnchorRef = useRef<HTMLButtonElement | null>(null);
  const branchCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const branchToggleRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const subCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [links, setLinks] = useState<BezierLink[]>([]);

  // Reset to collapsed root whenever a fresh mindMap arrives
  useEffect(() => {
    setRootExpanded(false);
    setExpandedBranches({});
    setSelectedId(null);
    setSelectedNote(null);
    setZoom(1);
    setIsChoosingSources(false);
  }, [mindMap?.moduleId, mindMap?.rootLabel, mindMap?.branches.length]);

  useEffect(() => {
    const validIds = new Set(sourceSelection.files.map((f) => f.id));
    setSelectedFileIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [sourceSelection.files]);

  const activeSourceFiles = resolveSelectedMaterials(
    sourceSelection.files,
    selectedFileIds,
    true
  );

  const handleToggleFileId = (id: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerateWithSelection = () => {
    setIsChoosingSources(false);
    onGenerateAi(activeSourceFiles);
  };

  const recomputeLinks = useCallback(() => {
    const stage = treeStageRef.current;
    if (!stage || !mindMap || !rootExpanded) {
      setLinks([]);
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const scale = zoom || 1;
    const nextLinks: BezierLink[] = [];

    const rootToggle = rootAnchorRef.current;
    if (rootToggle) {
      const rRect = rootToggle.getBoundingClientRect();
      const x1 = (rRect.left + rRect.width / 2 - stageRect.left) / scale;
      const y1 = (rRect.top + rRect.height / 2 - stageRect.top) / scale;

      for (const branch of mindMap.branches) {
        const bCard = branchCardRefs.current[branch.id];
        if (!bCard) continue;
        const bRect = bCard.getBoundingClientRect();
        const x2 = (bRect.left - stageRect.left) / scale;
        const y2 = (bRect.top + bRect.height / 2 - stageRect.top) / scale;
        const dx = Math.max(28, (x2 - x1) * 0.52);
        nextLinks.push({
          id: `root->${branch.id}`,
          d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
        });

        if (expandedBranches[branch.id]) {
          const bToggle = branchToggleRefs.current[branch.id];
          if (bToggle) {
            const btRect = bToggle.getBoundingClientRect();
            const bx1 = (btRect.left + btRect.width / 2 - stageRect.left) / scale;
            const by1 = (btRect.top + btRect.height / 2 - stageRect.top) / scale;

            for (const sub of branch.subtopics) {
              const sCard = subCardRefs.current[sub.id];
              if (!sCard) continue;
              const sRect = sCard.getBoundingClientRect();
              const sx2 = (sRect.left - stageRect.left) / scale;
              const sy2 = (sRect.top + sRect.height / 2 - stageRect.top) / scale;
              const sdx = Math.max(24, (sx2 - bx1) * 0.52);
              nextLinks.push({
                id: `${branch.id}->${sub.id}`,
                d: `M ${bx1} ${by1} C ${bx1 + sdx} ${by1}, ${sx2 - sdx} ${sy2}, ${sx2} ${sy2}`,
              });
            }
          }
        }
      }
    }

    setLinks(nextLinks);
  }, [mindMap, rootExpanded, expandedBranches, zoom]);

  useLayoutEffect(() => {
    recomputeLinks();
    const raf = requestAnimationFrame(recomputeLinks);
    const timer = window.setTimeout(recomputeLinks, 240);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [recomputeLinks]);

  useEffect(() => {
    const handleResize = () => recomputeLinks();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [recomputeLinks]);

  const toggleBranch = (branchId: string) => {
    setExpandedBranches((prev) => ({
      ...prev,
      [branchId]: !prev[branchId],
    }));
  };

  const handleToggleAll = () => {
    if (!mindMap) return;
    const anyBranchOpen =
      rootExpanded && mindMap.branches.some((b) => expandedBranches[b.id]);
    if (anyBranchOpen) {
      setRootExpanded(false);
      setExpandedBranches({});
    } else {
      const next: Record<string, boolean> = {};
      for (const b of mindMap.branches) next[b.id] = true;
      setRootExpanded(true);
      setExpandedBranches(next);
    }
  };

  const handleDownload = () => {
    if (!mindMap) return;
    const md = buildMindMapMarkdown(mindMap);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mindMap.moduleId}-mindmap.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const sourceBadgeText =
    sourceSelection.sourceKind === 'cours'
      ? dict.mindMapSourceCoursBadge
      : sourceSelection.sourceKind === 'td'
      ? dict.mindMapSourceTdFallbackBadge
      : '';

  // Empty state when neither Cours nor TD files are uploaded for this module
  if (sourceSelection.sourceKind === 'none') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="bg-[#1B1F27] border border-[#2D3545] text-slate-100 rounded-3xl p-6 sm:p-10 space-y-6 shadow-xl"
      >
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToSubject}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{dict.backToSubjectFiles}</span>
          </button>
          <span className="text-xs text-slate-400 ltr-academic" dir="ltr">
            {subjectTitleFr}
          </span>
        </div>

        <div className="max-w-lg mx-auto py-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#2B3342] border border-[#3E485C] text-blue-300 flex items-center justify-center mx-auto">
            <GitBranch className="w-7 h-7" />
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-white">{dict.mindMapEmptyTitle}</h1>
          <p className="text-sm text-slate-300 leading-relaxed">{dict.mindMapEmptyDesc}</p>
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
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-300 bg-[#272D39] hover:bg-[#323949] transition-colors cursor-pointer"
            >
              {dict.backToSubjectFiles}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // Ready or re-selecting source files
  if (!mindMap || isChoosingSources) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="bg-[#1B1F27] border border-[#2D3545] text-slate-100 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={mindMap && isChoosingSources ? () => setIsChoosingSources(false) : onBackToSubject}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{dict.backToSubjectFiles}</span>
          </button>

          <span className="text-xs font-medium text-indigo-200 ltr-academic" dir="ltr">
            {subjectTitleFr} · {sourceBadgeText} ({sourceSelection.files.length})
          </span>
        </div>

        {aiError && (
          <div
            role="alert"
            className="text-xs text-red-200 bg-red-950/60 border border-red-700/60 rounded-xl px-4 py-3 break-words overflow-hidden"
          >
            {dict.aiErrorPrefix} {aiError}
          </div>
        )}

        <SourceMaterialSelector
          files={sourceSelection.files}
          selectedIds={selectedFileIds}
          title={dict.mindMapReadyPromptTitle}
          subtitle={dict.mindMapSourcePickerLabel}
          confirmSelectedLabel={dict.mindMapGenerateAi}
          confirmAllFallbackLabel={dict.mindMapGenerateAi}
          generatingLabel={dict.mindMapGenerating}
          viewSavedLabel={mindMap && isChoosingSources ? dict.closeReader : undefined}
          isGenerating={isGenerating}
          uiLang={uiLang}
          dict={dict}
          testIdPrefix="mindmap"
          onToggleId={handleToggleFileId}
          onSelectAll={() => setSelectedFileIds(sourceSelection.files.map((f) => f.id))}
          onClearAll={() => setSelectedFileIds([])}
          onConfirm={handleGenerateWithSelection}
          onViewSaved={mindMap && isChoosingSources ? () => setIsChoosingSources(false) : undefined}
        />
      </motion.div>
    );
  }

  const totalNodes = countMindMapNodes(mindMap);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      {/* Compact Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1B1F27] text-slate-100 rounded-2xl px-5 py-4 border border-[#2C3341]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToSubject}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{dict.backToSubjectFiles}</span>
            </button>
            <span className="text-[11px] font-medium text-indigo-200 bg-[#293040] border border-[#3B445A] px-2.5 py-0.5 rounded-full">
              {sourceBadgeText}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-base sm:text-lg font-bold text-white">{dict.mindMapTitle}</h1>
            <span className="text-xs text-slate-400 ltr-academic" dir="ltr">
              · {subjectTitleFr}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-slate-400 tabular-nums px-2" dir="ltr">
            {mindMap.branches.length} branches · {totalNodes} nodes
          </span>
          <button
            type="button"
            data-testid="mindmap-change-files-btn"
            onClick={() => setIsChoosingSources(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#272F40] hover:bg-[#323C52] border border-[#3A455C] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-3.5 h-3.5 text-indigo-300" />
            <span>{dict.mindMapChangeFilesBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onGenerateAi(activeSourceFiles)}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4F63D2] hover:bg-[#5E72E4] rounded-xl disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? dict.mindMapGenerating : dict.mindMapGenerateAi}</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div
          role="alert"
          className="text-xs text-red-200 bg-red-950/70 border border-red-700/60 rounded-xl px-4 py-3 break-words overflow-hidden"
        >
          {dict.aiErrorPrefix} {aiError}
        </div>
      )}

      {/* NotebookLM Slate Canvas matching attached screenshots */}
      <div
        className="relative bg-[#1B1F27] border border-[#2C3341] rounded-3xl overflow-hidden shadow-2xl"
        dir="ltr"
      >
        {/* Scrollable interactive canvas */}
        <div
          data-testid="mindmap-canvas"
          className="min-h-[450px] sm:min-h-[540px] w-full overflow-auto p-5 pb-20 sm:p-10 sm:pe-20 flex items-center"
        >
          <div
            ref={treeStageRef}
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'left center',
            }}
            className="relative inline-flex items-center transition-transform duration-150 py-6 mx-auto"
          >
            {/* Dynamic Lavender-Blue Bezier Connectors */}
            {rootExpanded && links.length > 0 && (
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                aria-hidden="true"
              >
                {links.map((link) => (
                  <path
                    key={link.id}
                    d={link.d}
                    fill="none"
                    stroke="#7D8BC7"
                    strokeWidth="1.65"
                    strokeLinecap="round"
                  />
                ))}
              </svg>
            )}

            {/* Level 0: Root Node + Circular Expand/Collapse Toggle (>) */}
            <div className="relative z-10 flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedId('root');
                  setSelectedNote({
                    title: mindMap.rootLabel || subjectTitleFr,
                    note: mindMap.rootNote,
                  });
                }}
                className={`px-5 py-3 rounded-xl border text-left transition-all cursor-pointer shadow-md max-w-[260px] ${
                  selectedId === 'root'
                    ? 'bg-[#485269] border-[#8391D8] text-white'
                    : 'bg-[#3D4454] border-[#4E576B] text-[#E6EAF2] hover:bg-[#464E61]'
                }`}
              >
                <span className="block text-sm font-semibold leading-snug ltr-academic">
                  {mindMap.rootLabel || subjectTitleFr}
                </span>
              </button>

              <button
                ref={rootAnchorRef}
                type="button"
                onClick={() => setRootExpanded((prev) => !prev)}
                aria-expanded={rootExpanded}
                aria-label={
                  rootExpanded
                    ? `Collapse ${mindMap.rootLabel || subjectTitleFr}`
                    : `Expand ${mindMap.rootLabel || subjectTitleFr}`
                }
                data-testid="mindmap-root-toggle"
                className="w-7 h-7 rounded-full bg-[#313745] hover:bg-[#444C5E] border border-white/10 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-sm"
              >
                {rootExpanded ? (
                  <ChevronLeft className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Level 1: First-level French branches (collapsed by default) */}
            <AnimatePresence>
              {rootExpanded && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="relative z-10 flex flex-col gap-3.5 ms-14 sm:ms-20"
                >
                  {mindMap.branches.map((branch) => {
                    const isBranchOpen = Boolean(expandedBranches[branch.id]);
                    const hasSubtopics = branch.subtopics.length > 0;

                    return (
                      <div key={branch.id} className="flex items-center">
                        <div
                          ref={(el) => {
                            branchCardRefs.current[branch.id] = el;
                          }}
                          className="flex items-center gap-2 shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(branch.id);
                              setSelectedNote({
                                title: branch.label,
                                note: branch.note,
                                sourceRef: branch.sourceRef,
                              });
                            }}
                            className={`px-4 py-2.5 rounded-xl border text-left transition-all cursor-pointer shadow-sm max-w-[250px] ${
                              selectedId === branch.id
                                ? 'bg-[#454E64] border-[#8391D8] text-white'
                                : 'bg-[#363D4D] border-[#464F63] text-[#E3E7F0] hover:bg-[#3F4759]'
                            }`}
                          >
                            <span className="block text-[13px] font-medium leading-snug ltr-academic">
                              {branch.label}
                            </span>
                          </button>

                          {hasSubtopics && (
                            <button
                              ref={(el) => {
                                branchToggleRefs.current[branch.id] = el;
                              }}
                              type="button"
                              onClick={() => toggleBranch(branch.id)}
                              aria-expanded={isBranchOpen}
                              aria-label={
                                isBranchOpen
                                  ? `Collapse ${branch.label}`
                                  : `Expand ${branch.label}`
                              }
                              data-testid={`mindmap-branch-toggle-${branch.id}`}
                              className="w-7 h-7 rounded-full bg-[#313745] hover:bg-[#444C5E] border border-white/10 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-sm"
                            >
                              {isBranchOpen ? (
                                <ChevronLeft className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>

                        {/* Level 2: French Subtopics */}
                        <AnimatePresence>
                          {isBranchOpen && hasSubtopics && (
                            <motion.div
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -8 }}
                              transition={{ duration: 0.18 }}
                              className="flex flex-col gap-2 ms-12 sm:ms-16"
                            >
                              {branch.subtopics.map((sub) => (
                                <button
                                  key={sub.id}
                                  ref={(el) => {
                                    subCardRefs.current[sub.id] = el;
                                  }}
                                  type="button"
                                  onClick={() => {
                                    setSelectedId(sub.id);
                                    setSelectedNote({
                                      title: sub.label,
                                      note: sub.note,
                                      sourceRef: branch.sourceRef,
                                      example: sub.example,
                                    });
                                  }}
                                  className={`px-4 py-2 rounded-xl border text-left transition-all cursor-pointer shadow-sm max-w-[260px] ${
                                    selectedId === sub.id
                                      ? 'bg-[#3E4960] border-[#8391D8] text-white'
                                      : 'bg-[#2B313F] border-[#3C4557] text-slate-200 hover:bg-[#343B4B]'
                                  }`}
                                >
                                  <span className="block text-xs font-medium leading-snug ltr-academic">
                                    {sub.label}
                                  </span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Floating Canvas Controls (horizontal bottom-right on mobile; vertical right-edge on desktop) */}
        <div className="absolute right-3 bottom-3 sm:right-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-20 flex flex-row sm:flex-col items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={handleToggleAll}
            title={rootExpanded ? dict.mindMapCollapseAll : dict.mindMapExpandAll}
            aria-label={rootExpanded ? dict.mindMapCollapseAll : dict.mindMapExpandAll}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#2A303C]/95 hover:bg-[#384050] border border-white/10 text-slate-200 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
          >
            <ChevronsUpDown className="w-4 h-4" />
          </button>

          <div className="flex flex-row sm:flex-col rounded-full bg-[#2A303C]/95 border border-white/10 overflow-hidden shadow-lg">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
              aria-label={dict.mindMapZoomIn}
              title={dict.mindMapZoomIn}
              className="w-9 h-9 sm:w-10 sm:h-10 hover:bg-[#384050] text-slate-200 flex items-center justify-center transition-colors cursor-pointer border-r sm:border-r-0 sm:border-b border-white/10"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              aria-label={dict.mindMapZoomOut}
              title={dict.mindMapZoomOut}
              className="w-9 h-9 sm:w-10 sm:h-10 hover:bg-[#384050] text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label={dict.mindMapResetView}
              title={dict.mindMapResetView}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#2A303C]/95 hover:bg-[#384050] border border-white/10 text-slate-200 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            aria-label={dict.mindMapDownload}
            title={dict.mindMapDownload}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#2A303C]/95 hover:bg-[#384050] border border-white/10 text-slate-200 flex items-center justify-center shadow-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Node Details Bar (appears cleanly when a node is clicked) */}
        <AnimatePresence>
          {selectedNote && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              className="border-t border-[#2E3647] bg-[#161A21]/95 px-5 py-4 flex flex-col sm:flex-row items-start justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-300">
                  <span className="font-bold text-white ltr-academic">{selectedNote.title}</span>
                  {selectedNote.sourceRef && (
                    <span className="text-[11px] bg-[#262D3B] border border-[#384154] px-2 py-0.5 rounded-md ltr-academic">
                      {selectedNote.sourceRef}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed" dir="auto">
                  {selectedNote.note}
                </p>
                {selectedNote.example && (
                  <pre className="mt-1 bg-[#101318] border border-[#2A3242] text-emerald-300 rounded-xl p-2.5 text-xs font-mono overflow-x-auto">
                    <code>{selectedNote.example}</code>
                  </pre>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setSelectedNote(null);
                }}
                aria-label={dict.closeReader}
                className="w-8 h-8 rounded-full bg-[#262C38] hover:bg-[#333B4B] text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
