import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  FastForward,
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RectangleHorizontal,
  RotateCcw,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UiLang } from '../types';
import type { UiDictionary } from '../utils/i18n';
import type { SandboxLanguage } from '../utils/codeRunner';
import {
  PYTHON_ANIMATED_LESSONS,
  PYTHON_TRACKS,
  formatVideoClock,
  getPythonLessonsByTrack,
  type PythonAnimationFrame,
  type PythonMemoryRow,
  type PythonTileState,
  type PythonTrackId,
} from '../data/pythonCourseData';
import { PYTHON_COMPARE_LESSONS } from '../data/pythonCompareData';
import { PythonCompareStage } from './PythonCompareStage';
import { playPythonSfx, unlockPythonSfx, type PythonSfxKind } from '../utils/pythonSfx';

interface PythonCourseViewProps {
  uiLang: UiLang;
  dict: UiDictionary;
  onBackToSubject: () => void;
  onOpenTestMe: () => void;
  onOpenSandbox?: (code: string, language: SandboxLanguage, sourceLabel?: string) => void;
}

type CourseTabId = 'compare' | PythonTrackId;
type PlayerSizeMode = 'compact' | 'wide' | 'fullscreen';

const SPEED_OPTIONS = [0.75, 1, 1.5, 2] as const;

/**
 * Snappy, voice-free visual pacing so students learn quickly by watching
 * code highlight + memory boxes animate with crisp tactile SFX.
 */
function getVisualFrameDurationMs(frame: PythonAnimationFrame, isLast: boolean): number {
  if (isLast) return 1500;
  switch (frame.phase) {
    case 'intro':
      return 1150;
    case 'setup':
      return 1250;
    case 'output':
      return 1550;
    case 'tip':
      return 1750;
    case 'check':
      return 1850;
    default:
      return 1200;
  }
}

function inferSfxForFrame(
  frame: PythonAnimationFrame,
  isFirst: boolean,
  isLast: boolean,
): PythonSfxKind {
  if (isLast) return 'complete';
  if (isFirst) return 'whoosh';
  if (frame.output !== undefined || frame.phase === 'output') return 'output';
  if (frame.phase === 'tip') return 'stop';
  if (frame.phase === 'check') return 'summary';
  return 'step';
}

function renderPythonCodeLine(line: string, highlightToken?: string): React.ReactNode {
  const token = highlightToken?.trim();
  if (token && line.includes(token)) {
    const idx = line.indexOf(token);
    const before = line.slice(0, idx);
    const after = line.slice(idx + token.length);
    return (
      <>
        {renderSyntaxTokens(before)}
        <mark className="bg-amber-400/25 text-amber-200 ring-1 ring-amber-400/70 rounded px-1 py-0.5 font-semibold">
          {token}
        </mark>
        {renderSyntaxTokens(after)}
      </>
    );
  }
  return renderSyntaxTokens(line);
}

function renderSyntaxTokens(segment: string): React.ReactNode[] {
  const regex =
    /("[^"]*"|'[^']*'|#.*$|\b(?:def|return|for|in|while|if|elif|else|break|continue|pass|print|range|list)\b|\b\d+\b)/g;
  const parts = segment.split(regex);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('#')) {
      return (
        <span key={idx} className="text-slate-500 italic">
          {part}
        </span>
      );
    }
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'"))
    ) {
      return (
        <span key={idx} className="text-emerald-300">
          {part}
        </span>
      );
    }
    if (/^(def|return|for|in|while|if|elif|else|break|continue|pass)$/.test(part)) {
      return (
        <span key={idx} className="text-sky-300 font-semibold">
          {part}
        </span>
      );
    }
    if (/^(print|range|list)$/.test(part)) {
      return (
        <span key={idx} className="text-amber-300">
          {part}
        </span>
      );
    }
    if (/^\d+$/.test(part)) {
      return (
        <span key={idx} className="text-orange-300">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="text-slate-100">
        {part}
      </span>
    );
  });
}

function getTileStyleClasses(state: PythonTileState = 'default'): string {
  switch (state) {
    case 'active':
      return 'bg-amber-400/20 border-amber-400 text-amber-100 shadow-[0_0_0_1px_rgba(250,204,21,0.3)]';
    case 'added':
      return 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
    case 'removed':
      return 'bg-rose-500/20 border-rose-400/90 text-rose-100 line-through opacity-85';
    case 'match':
      return 'bg-amber-400 border-amber-300 text-slate-950 font-bold';
    case 'scan':
      return 'bg-sky-500/20 border-sky-400/80 text-sky-100';
    case 'swap':
      return 'bg-sky-500/25 border-sky-300 text-white';
    case 'return':
      return 'bg-emerald-400 border-emerald-300 text-slate-950 font-bold';
    default:
      return 'bg-[#263041] border-[#3C4B63] text-slate-100';
  }
}

function getBadgeStyleClasses(state: PythonTileState = 'default'): string {
  switch (state) {
    case 'match':
    case 'active':
      return 'bg-slate-950 text-amber-300 border border-amber-300';
    case 'added':
    case 'return':
      return 'bg-emerald-950 text-emerald-300 border border-emerald-400';
    case 'removed':
      return 'bg-rose-950 text-rose-200 border border-rose-400';
    default:
      return 'bg-sky-950 text-sky-200 border border-sky-400/80';
  }
}

const PythonLogoMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path
      d="M15.8 3C11 3 11.4 5.1 11.4 5.1V7.6H16V8.6H8.6S5 8.2 5 13.1s3.1 4.7 3.1 4.7h1.9v-2.4s-.1-3.1 3.1-3.1h5.3s3-.1 3-2.9V5.9S21.8 3 15.8 3zm-2.9 1.7a1 1 0 110 2 1 1 0 010-2z"
      fill="#38BDF8"
    />
    <path
      d="M16.2 29c4.8 0 4.4-2.1 4.4-2.1v-2.5H16v-1h7.4S27 23.8 27 18.9s-3.1-4.7-3.1-4.7H22v2.4s.1 3.1-3.1 3.1h-5.3s-3 .1-3 2.9v3.5S10.2 29 16.2 29zm2.9-1.7a1 1 0 110-2 1 1 0 010 2z"
      fill="#FACC15"
    />
  </svg>
);

const MemoryRowView: React.FC<{
  row: PythonMemoryRow;
  captionLang: 'ar' | 'fr';
}> = ({ row, captionLang }) => {
  const isStack = row.kind === 'stack';
  const note = captionLang === 'ar' ? row.noteAr : row.noteFr;

  return (
    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5" dir="ltr">
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="inline-flex items-center justify-center min-w-[3rem] px-2.5 py-1.5 rounded-md bg-[#2563EB] text-white font-mono text-xs sm:text-sm font-bold shadow-sm">
          {row.varName}
        </span>
        <span className="text-slate-400 font-mono text-xs sm:text-sm select-none" aria-hidden="true">
          →
        </span>
      </div>

      <div
        className={`flex-1 flex flex-wrap items-center gap-2 min-h-[2.6rem] ${
          isStack ? 'flex-col items-stretch sm:items-start' : ''
        }`}
      >
        <AnimatePresence mode="popLayout">
          {row.tiles.length === 0 ? (
            <motion.span
              key="empty"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center px-3 py-1.5 rounded-md border border-dashed border-slate-500 text-slate-300 font-mono text-xs sm:text-sm"
            >
              [ ]
            </motion.span>
          ) : (
            row.tiles.map((tile) => {
              const state = tile.state ?? 'default';
              return (
                <motion.div
                  key={tile.id}
                  layout
                  initial={{ opacity: 0, y: -10, scale: 0.9 }}
                  animate={{
                    opacity: state === 'removed' ? 0.8 : 1,
                    y: 0,
                    scale: state === 'match' || state === 'added' ? 1.03 : 1,
                  }}
                  exit={{ opacity: 0, scale: 0.78, y: 10 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                  className="relative flex flex-col items-center"
                >
                  {tile.badge && (
                    <span
                      className={`absolute -top-2 -right-1.5 z-10 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold leading-none shadow-sm ${getBadgeStyleClasses(
                        state,
                      )}`}
                    >
                      {tile.badge}
                    </span>
                  )}
                  <div
                    className={`border rounded-md px-3 py-1.5 font-mono text-xs sm:text-sm transition-colors flex items-center gap-1 ${
                      isStack ? 'w-full sm:w-auto sm:min-w-[13.5rem] justify-between' : ''
                    } ${getTileStyleClasses(state)}`}
                  >
                    {tile.keyLabel !== undefined && (
                      <>
                        <span className="text-sky-300 font-semibold">"{tile.keyLabel}"</span>
                        <span className="text-slate-400">:</span>
                      </>
                    )}
                    <span className="whitespace-nowrap">{tile.value}</span>
                  </div>
                  {tile.indexLabel !== undefined && (
                    <span className="mt-0.5 text-[10px] font-mono text-slate-400 leading-none">
                      [{tile.indexLabel}]
                    </span>
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>

        {note && (
          <span className="text-[11px] font-medium text-slate-300 bg-slate-800/90 border border-slate-600/70 rounded px-2 py-0.5">
            {note}
          </span>
        )}
      </div>
    </div>
  );
};

export const PythonCourseView: React.FC<PythonCourseViewProps> = ({
  uiLang,
  dict,
  onBackToSubject,
  onOpenTestMe,
  onOpenSandbox,
}) => {
  // Default tab is the star side-by-side visual comparison track (`break vs continue vs pass`)
  const [activeTab, setActiveTab] = useState<CourseTabId>('compare');
  const [activeCompareId, setActiveCompareId] = useState<string>(PYTHON_COMPARE_LESSONS[0].id);
  const [activeLessonId, setActiveLessonId] = useState<string>('list-copy');
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(false);
  const [speed, setSpeed] = useState<(typeof SPEED_OPTIONS)[number]>(1);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  // Default to full-width YouTube-style player (`wide`), toggleable to `compact` or `fullscreen`
  const [playerSize, setPlayerSize] = useState<PlayerSizeMode>('wide');
  const [captionLang, setCaptionLang] = useState<'ar' | 'fr'>('ar');
  const [tapPulseKey, setTapPulseKey] = useState<number>(0);
  const [showTapPulse, setShowTapPulse] = useState<boolean>(false);

  const playerShellRef = useRef<HTMLDivElement | null>(null);
  const lastPlayedKeyRef = useRef<string>('');
  const pulseTimerRef = useRef<number | null>(null);

  const isCompareMode = activeTab === 'compare';
  const isFullscreen = playerSize === 'fullscreen';
  const isCompact = playerSize === 'compact';

  // Comparison track memoized state
  const activeCompareIndex = useMemo(() => {
    const idx = PYTHON_COMPARE_LESSONS.findIndex((l) => l.id === activeCompareId);
    return idx >= 0 ? idx : 0;
  }, [activeCompareId]);
  const activeCompareLesson = PYTHON_COMPARE_LESSONS[activeCompareIndex];

  const compareOffsets = useMemo(() => {
    const offsets: number[] = [];
    let acc = 0;
    for (const s of activeCompareLesson.steps) {
      offsets.push(acc);
      acc += s.durationMs;
    }
    return offsets;
  }, [activeCompareLesson]);

  const compareTotalMs = useMemo(
    () => activeCompareLesson.steps.reduce((sum, s) => sum + s.durationMs, 0),
    [activeCompareLesson],
  );

  // Single-concept visual lesson track memoized state
  const activeTrackId: PythonTrackId = isCompareMode ? 'lists' : activeTab;
  const trackLessons = useMemo(() => getPythonLessonsByTrack(activeTrackId), [activeTrackId]);
  const activeLesson = useMemo(() => {
    const found = trackLessons.find((l) => l.id === activeLessonId);
    return found ?? trackLessons[0] ?? PYTHON_ANIMATED_LESSONS[0];
  }, [trackLessons, activeLessonId]);

  const activeLessonOrder = useMemo(() => {
    if (isCompareMode) return activeCompareIndex + 1;
    const idx = trackLessons.findIndex((l) => l.id === activeLesson.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [isCompareMode, activeCompareIndex, trackLessons, activeLesson.id]);

  const globalLessonIndex = useMemo(
    () => PYTHON_ANIMATED_LESSONS.findIndex((l) => l.id === activeLesson.id),
    [activeLesson.id],
  );

  const visualFrameDurations = useMemo(
    () =>
      activeLesson.frames.map((frame, idx) =>
        getVisualFrameDurationMs(frame, idx === activeLesson.frames.length - 1),
      ),
    [activeLesson],
  );

  const lessonOffsets = useMemo(() => {
    const offsets: number[] = [];
    let acc = 0;
    for (const d of visualFrameDurations) {
      offsets.push(acc);
      acc += d;
    }
    return offsets;
  }, [visualFrameDurations]);

  const lessonTotalMs = useMemo(
    () => visualFrameDurations.reduce((sum, d) => sum + d, 0),
    [visualFrameDurations],
  );

  const totalDurationMs = isCompareMode ? compareTotalMs : lessonTotalMs;
  const stepOffsets = isCompareMode ? compareOffsets : lessonOffsets;

  const safeStepIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < stepOffsets.length; i++) {
      if (elapsedMs >= stepOffsets[i]) idx = i;
      else break;
    }
    return idx;
  }, [elapsedMs, stepOffsets]);

  const currentFrame = activeLesson.frames[Math.min(safeStepIndex, activeLesson.frames.length - 1)];
  const currentCompareStep =
    activeCompareLesson.steps[Math.min(safeStepIndex, activeCompareLesson.steps.length - 1)];
  const progressPct = Math.min(100, Math.max(0, (elapsedMs / Math.max(1, totalDurationMs)) * 100));

  const totalCourseCount = PYTHON_COMPARE_LESSONS.length + PYTHON_ANIMATED_LESSONS.length;

  const triggerPlayPulse = () => {
    setTapPulseKey((k) => k + 1);
    setShowTapPulse(true);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setShowTapPulse(false), 520);
  };

  useEffect(
    () => () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    },
    [],
  );

  const selectTab = (tabId: CourseTabId) => {
    unlockPythonSfx();
    playPythonSfx('whoosh', sfxEnabled);
    lastPlayedKeyRef.current = '';
    setActiveTab(tabId);
    if (tabId === 'compare') {
      if (!PYTHON_COMPARE_LESSONS.some((l) => l.id === activeCompareId)) {
        setActiveCompareId(PYTHON_COMPARE_LESSONS[0].id);
      }
    } else {
      const list = getPythonLessonsByTrack(tabId);
      if (list[0]) setActiveLessonId(list[0].id);
    }
    setElapsedMs(0);
    setIsPlaying(true);
  };

  const selectCompareLesson = (id: string) => {
    unlockPythonSfx();
    lastPlayedKeyRef.current = '';
    setActiveTab('compare');
    setActiveCompareId(id);
    setElapsedMs(0);
    setIsPlaying(true);
  };

  const selectLesson = (lessonId: string) => {
    unlockPythonSfx();
    const found = PYTHON_ANIMATED_LESSONS.find((l) => l.id === lessonId);
    if (!found) return;
    lastPlayedKeyRef.current = '';
    setActiveTab(found.track);
    setActiveLessonId(found.id);
    setElapsedMs(0);
    setIsPlaying(true);
  };

  const goPrev = () => {
    unlockPythonSfx();
    if (isCompareMode) {
      const prevIdx =
        (activeCompareIndex - 1 + PYTHON_COMPARE_LESSONS.length) % PYTHON_COMPARE_LESSONS.length;
      selectCompareLesson(PYTHON_COMPARE_LESSONS[prevIdx].id);
    } else {
      const prevIdx =
        (globalLessonIndex - 1 + PYTHON_ANIMATED_LESSONS.length) %
        PYTHON_ANIMATED_LESSONS.length;
      selectLesson(PYTHON_ANIMATED_LESSONS[prevIdx].id);
    }
  };

  const goNext = () => {
    unlockPythonSfx();
    if (isCompareMode) {
      const nextIdx = (activeCompareIndex + 1) % PYTHON_COMPARE_LESSONS.length;
      selectCompareLesson(PYTHON_COMPARE_LESSONS[nextIdx].id);
    } else {
      const nextIdx = (globalLessonIndex + 1) % PYTHON_ANIMATED_LESSONS.length;
      selectLesson(PYTHON_ANIMATED_LESSONS[nextIdx].id);
    }
  };

  const handleReplay = () => {
    unlockPythonSfx();
    lastPlayedKeyRef.current = '';
    setElapsedMs(0);
    setIsPlaying(true);
    triggerPlayPulse();
  };

  const handleTogglePlay = (withPulse = false) => {
    unlockPythonSfx();
    if (!isPlaying && elapsedMs >= totalDurationMs - 150) {
      lastPlayedKeyRef.current = '';
      setElapsedMs(0);
      setIsPlaying(true);
      if (withPulse) triggerPlayPulse();
      return;
    }
    setIsPlaying((prev) => !prev);
    if (withPulse) triggerPlayPulse();
  };

  const handleToggleSfx = () => {
    unlockPythonSfx();
    setSfxEnabled((prev) => {
      const next = !prev;
      if (next) playPythonSfx('condTrue', true);
      return next;
    });
  };

  const handleSeek = (nextMs: number) => {
    unlockPythonSfx();
    const clamped = Math.max(0, Math.min(totalDurationMs, nextMs));
    setElapsedMs(clamped);
  };

  const handleScrubBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    handleSeek(Math.round(ratio * totalDurationMs));
  };

  const handleToggleSizeMode = async () => {
    // If currently fullscreen, step back to wide (and exit native fullscreen)
    if (playerSize === 'fullscreen') {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      setPlayerSize('wide');
      return;
    }
    setPlayerSize((prev) => (prev === 'wide' ? 'compact' : 'wide'));
  };

  const handleToggleFullscreen = async () => {
    const el = playerShellRef.current;
    if (!el) return;

    if (playerSize === 'fullscreen') {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      setPlayerSize('wide');
      return;
    }

    setPlayerSize('fullscreen');
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Seamless CSS fixed-inset fullscreen stays active inside iframes
    }
  };

  // Sync native fullscreen exit (Esc)
  useEffect(() => {
    const onFsChange = () => {
      if (typeof document !== 'undefined' && !document.fullscreenElement) {
        setPlayerSize((prev) => (prev === 'fullscreen' ? 'wide' : prev));
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && playerSize === 'fullscreen') {
        setPlayerSize('wide');
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [playerSize]);

  // Smooth visual clock ticker synced with speed (60ms tick for crisp animation)
  useEffect(() => {
    if (!isPlaying) return;
    let lastTick = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - lastTick) * speed;
      lastTick = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= totalDurationMs) {
          if (autoAdvance) {
            window.setTimeout(() => goNext(), 0);
          } else {
            window.setTimeout(() => setIsPlaying(false), 0);
          }
          return totalDurationMs;
        }
        return next;
      });
    }, 60);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, speed, totalDurationMs, autoAdvance, isCompareMode, activeCompareIndex, globalLessonIndex]);

  // Crisp pure Web Audio API SFX on every step advance — zero voice TTS, zero API calls!
  useEffect(() => {
    if (!isPlaying || !sfxEnabled) return;
    const stepKey = isCompareMode
      ? `cmp:${activeCompareLesson.id}:${safeStepIndex}`
      : `les:${activeLesson.id}:${safeStepIndex}`;
    if (lastPlayedKeyRef.current === stepKey) return;
    lastPlayedKeyRef.current = stepKey;

    if (isCompareMode) {
      playPythonSfx(currentCompareStep.sfx, true);
    } else {
      const sfxKind = inferSfxForFrame(
        currentFrame,
        safeStepIndex === 0,
        safeStepIndex === activeLesson.frames.length - 1,
      );
      playPythonSfx(sfxKind, true);
    }
  }, [
    isPlaying,
    sfxEnabled,
    isCompareMode,
    activeCompareLesson.id,
    activeLesson.id,
    activeLesson.frames.length,
    safeStepIndex,
    currentCompareStep.sfx,
    currentFrame,
  ]);

  const BackIcon = uiLang === 'ar' ? ArrowRight : ArrowLeft;
  const PrevIcon = uiLang === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = uiLang === 'ar' ? ChevronLeft : ChevronRight;
  const activePhaseLabel =
    captionLang === 'ar' ? currentFrame.phaseLabelAr : currentFrame.phaseLabelFr;
  const conciseCue =
    captionLang === 'ar'
      ? currentFrame.cardHeadlineAr || activeLesson.summaryAr
      : currentFrame.cardHeadlineFr || activeLesson.summaryFr;

  const currentVideoTitle = isCompareMode
    ? activeCompareLesson.titleEn
    : captionLang === 'ar'
      ? activeLesson.titleAr
      : activeLesson.titleFr;

  const currentVideoSubtitle = isCompareMode
    ? captionLang === 'ar'
      ? activeCompareLesson.subtitleAr
      : activeCompareLesson.subtitleEn
    : `${activeLesson.signature} · ${activePhaseLabel} (${safeStepIndex + 1}/${activeLesson.frames.length})`;

  const sandboxCode = isCompareMode
    ? activeCompareLesson.cards
        .map((c) => `# ${c.label}\n${c.codeLines.join('\n')}`)
        .join('\n\n')
    : activeLesson.codeLines.join('\n');
  const sandboxLabel = isCompareMode
    ? `Python · ${activeCompareLesson.chipLabel}`
    : `Python · ${activeLesson.signature}`;

  // Uniform fixed YouTube-style frame sizing across ALL 43 lessons!
  const playerContainerClass = isFullscreen
    ? 'fixed inset-0 z-50 w-full max-w-none h-full rounded-none'
    : isCompact
      ? 'w-full max-w-4xl mx-auto h-[440px] sm:h-[48vh] sm:min-h-[380px] sm:max-h-[460px] rounded-2xl transition-[max-width,height] duration-200'
      : 'w-full max-w-none h-[500px] sm:h-[64vh] sm:min-h-[460px] sm:max-h-[640px] rounded-2xl transition-[max-width,height] duration-200';

  return (
    <div
      className="space-y-3 pb-8"
      data-testid="python-course-view"
      dir={uiLang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToSubject}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
          >
            <BackIcon className="w-3.5 h-3.5" />
            <span>{dict.backToSubjectFiles}</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <PythonLogoMark className="w-4 h-4 shrink-0" />
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
              {dict.pythonCourseTitle}
            </h1>
            <span className="hidden sm:inline text-xs font-mono text-slate-500">
              · {totalCourseCount} {uiLang === 'ar' ? 'فيديو بصري' : 'vidéos'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenSandbox && (
            <button
              type="button"
              onClick={() => onOpenSandbox(sandboxCode, 'python', sandboxLabel)}
              data-testid="python-course-open-sandbox-btn"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 px-3 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>{dict.pythonCourseTrySandboxBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTestMe}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap"
          >
            <Terminal className="w-3.5 h-3.5 text-amber-300" />
            <span>{dict.navTestMe}</span>
          </button>
        </div>
      </div>

      {/* UNIFORM FULL-WIDTH YOUTUBE-STYLE VIDEO PLAYER (identical dimensions across ALL videos!) */}
      <div
        ref={playerShellRef}
        data-testid="python-video-player"
        data-size-mode={playerSize}
        className={`flex flex-col bg-[#0B1018] border border-slate-800 shadow-2xl overflow-hidden ${playerContainerClass}`}
      >
        {/* Slim Video Top Overlay Bar (YouTube title header) */}
        <div className="bg-gradient-to-b from-[#070B11] to-[#0B1018] border-b border-slate-800/80 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-mono text-[11px] font-extrabold shrink-0">
              {activeLessonOrder}
            </span>
            <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h2
                dir={isCompareMode ? 'ltr' : captionLang === 'ar' ? 'rtl' : 'ltr'}
                className="font-mono text-xs sm:text-sm font-extrabold text-white truncate"
              >
                {currentVideoTitle}
              </h2>
              <span className="hidden sm:inline text-[11px] text-slate-400 truncate">
                {currentVideoSubtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              dir="ltr"
              className="font-mono text-[11px] font-bold text-slate-400"
              data-testid={
                isCompareMode ? 'python-course-step-counter' : 'python-course-duration-badge'
              }
            >
              {isCompareMode
                ? `${safeStepIndex + 1}/${activeCompareLesson.steps.length} · ${formatVideoClock(totalDurationMs)}`
                : formatVideoClock(totalDurationMs)}
            </span>

            <button
              type="button"
              onClick={() => setCaptionLang((prev) => (prev === 'ar' ? 'fr' : 'ar'))}
              data-testid="python-course-lang-toggle"
              className="px-2 py-0.5 rounded bg-[#141B26] border border-slate-700 text-[10px] font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
              title={uiLang === 'ar' ? 'تبديل لغة العناوين' : 'Langue'}
            >
              {captionLang === 'ar' ? 'AR' : 'FR'}
            </button>
          </div>
        </div>

        {/* Fixed-Height Video Canvas — Click to Play/Pause, Double-click for Fullscreen! */}
        <div
          className="relative flex-1 flex flex-col justify-between gap-2 px-3 sm:px-5 lg:px-7 py-3 overflow-y-auto select-none cursor-pointer"
          onClick={() => handleTogglePlay(true)}
          onDoubleClick={() => void handleToggleFullscreen()}
          title={uiLang === 'ar' ? 'انقر للتشغيل/الإيقاف · انقر مرتين لملء الشاشة' : 'Click to play/pause · Double-click for fullscreen'}
        >
          {/* YouTube-style brief center Play/Pause feedback badge */}
          <AnimatePresence>
            {showTapPulse && (
              <motion.div
                key={tapPulseKey}
                initial={{ opacity: 0.9, scale: 0.72 }}
                animate={{ opacity: 0, scale: 1.35 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.48, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
              >
                <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-950/75 border border-white/20 text-white shadow-xl">
                  {isPlaying ? (
                    <Play className="w-7 h-7 fill-white" />
                  ) : (
                    <Pause className="w-7 h-7 fill-white" />
                  )}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {isCompareMode ? (
            <PythonCompareStage
              lesson={activeCompareLesson}
              stepIndex={safeStepIndex}
              uiLang={uiLang}
              captionLang={captionLang}
            />
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
              {/* Code + Animated Memory Side-by-Side */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch flex-1 min-h-0">
                <div
                  className="lg:col-span-5 rounded-xl bg-[#0E141E] border border-slate-800 flex flex-col overflow-hidden"
                  dir="ltr"
                >
                  <div className="px-3.5 py-2 bg-[#121822] border-b border-slate-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span className="text-[11px] font-mono text-slate-300">main.py</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      {activeLesson.signature}
                    </span>
                  </div>

                  <div className="p-3.5 font-mono text-xs sm:text-[13.5px] leading-6 lg:leading-7 space-y-0.5 overflow-x-auto flex-1">
                    {activeLesson.codeLines.map((line, idx) => {
                      const lineNum = idx + 1;
                      const visible = lineNum <= currentFrame.visibleLines;
                      const isActiveLine = lineNum === currentFrame.activeLine;
                      return (
                        <div
                          key={lineNum}
                          className={`flex items-start gap-2.5 px-1.5 py-0.5 rounded transition-all duration-200 ${
                            !visible
                              ? 'opacity-20'
                              : isActiveLine
                                ? 'bg-amber-400/15 ring-1 ring-amber-400/50'
                                : 'opacity-85'
                          }`}
                        >
                          <span className="w-3.5 text-right text-slate-500 select-none shrink-0">
                            {lineNum}
                          </span>
                          <code className="whitespace-pre">
                            {renderPythonCodeLine(
                              line,
                              isActiveLine ? currentFrame.highlightToken : undefined,
                            )}
                          </code>
                        </div>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {currentFrame.output !== undefined && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        data-testid="python-course-output"
                        className="border-t border-emerald-500/50 bg-[#0A1813] px-3.5 py-2.5 flex items-start justify-between gap-2 shrink-0"
                      >
                        <div className="min-w-0">
                          <span className="block text-[10px] font-mono uppercase tracking-wider text-emerald-400/90">
                            Output
                          </span>
                          <pre className="font-mono text-xs sm:text-sm font-bold text-emerald-200 whitespace-pre-wrap break-words">
                            {currentFrame.output}
                          </pre>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live Memory Visualizer */}
                <div className="lg:col-span-7 rounded-xl bg-[#131A26] border border-slate-700/80 p-4 sm:p-5 flex flex-col justify-center gap-3.5 overflow-y-auto">
                  <div className="space-y-3.5">
                    {currentFrame.rows.map((row) => (
                      <MemoryRowView key={row.varName} row={row} captionLang={captionLang} />
                    ))}
                  </div>

                  {currentFrame.phase === 'tip' && (
                    <div className="rounded-lg bg-amber-400/10 border border-amber-400/50 px-3.5 py-2.5 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                      <div className="text-xs sm:text-sm text-amber-100 font-semibold leading-relaxed">
                        {captionLang === 'ar'
                          ? currentFrame.cardHeadlineAr
                          : currentFrame.cardHeadlineFr}
                      </div>
                    </div>
                  )}

                  {currentFrame.phase === 'check' && (
                    <div className="rounded-lg bg-sky-500/10 border border-sky-400/50 px-3.5 py-2.5 flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                      <div className="space-y-0.5 text-xs sm:text-sm leading-relaxed">
                        <p className="text-sky-100 font-bold">
                          {captionLang === 'ar'
                            ? currentFrame.cardHeadlineAr
                            : currentFrame.cardHeadlineFr}
                        </p>
                        <p className="text-emerald-300 font-semibold">
                          {captionLang === 'ar'
                            ? currentFrame.checkAnswerAr
                            : currentFrame.checkAnswerFr}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Minimal One-Line Visual Takeaway Bar */}
              <div
                dir={captionLang === 'ar' ? 'rtl' : 'ltr'}
                data-testid="python-course-cue"
                className="rounded-xl bg-[#0E141E] border border-slate-800 px-3.5 py-2 shrink-0 flex items-center gap-2.5"
              >
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" aria-hidden="true" />
                <p className="text-xs sm:text-sm font-semibold text-slate-200 truncate flex-1">
                  {conciseCue}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* YouTube-Style Bottom Progress Scrubber + Unified Controls */}
        <div
          className="px-3 sm:px-5 pt-1.5 pb-2.5 bg-[#0A0E15] border-t border-slate-800/90 space-y-2 shrink-0"
          dir="ltr"
        >
          {/* Scrubber Bar */}
          <div
            className="relative h-1.5 hover:h-2.5 transition-[height] rounded-full bg-slate-800 cursor-pointer group"
            onClick={handleScrubBarClick}
            role="slider"
            aria-label={uiLang === 'ar' ? 'توقيت الفيديو' : 'Timeline'}
            aria-valuemin={0}
            aria-valuemax={Math.round(totalDurationMs / 1000)}
            aria-valuenow={Math.round(elapsedMs / 1000)}
          >
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-amber-400 transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-amber-300 shadow opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `${progressPct}%` }}
              aria-hidden="true"
            />
          </div>

          {/* YouTube Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Left Group: Transport + Volume + Time */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                data-testid="python-course-prev-btn"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#141B26] hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                aria-label={uiLang === 'ar' ? 'السابق' : 'Précédent'}
                title={uiLang === 'ar' ? 'السابق' : 'Précédent'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleTogglePlay(false)}
                data-testid="python-course-play-btn"
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{dict.pythonCoursePause}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{dict.pythonCoursePlay}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={goNext}
                data-testid="python-course-next-btn"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#141B26] hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                aria-label={uiLang === 'ar' ? 'التالي' : 'Suivant'}
                title={uiLang === 'ar' ? 'التالي' : 'Suivant'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleReplay}
                data-testid="python-course-replay-btn"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#141B26] hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
                aria-label={dict.pythonCourseReplay}
                title={dict.pythonCourseReplay}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleToggleSfx}
                data-testid="python-course-sfx-toggle"
                className={`inline-flex items-center justify-center gap-1 px-2 h-8 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                  sfxEnabled
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#141B26] border-slate-700 text-slate-400 hover:text-white'
                }`}
                title={uiLang === 'ar' ? 'المؤثرات الصوتية' : 'Effets sonores'}
                aria-label={uiLang === 'ar' ? 'المؤثرات الصوتية' : 'Effets sonores'}
              >
                {sfxEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>

              <span
                data-testid="python-course-clock"
                className="font-mono text-[11px] font-semibold text-slate-300 px-1.5 whitespace-nowrap"
              >
                {formatVideoClock(elapsedMs)} / {formatVideoClock(totalDurationMs)}
              </span>
            </div>

            {/* Right Group: Autoplay + Speed + Shrink/Enlarge + Fullscreen */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoAdvance((prev) => !prev)}
                data-testid="python-course-auto-btn"
                className={`hidden md:inline-flex items-center gap-1 px-2 h-8 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  autoAdvance
                    ? 'bg-emerald-500/15 border-emerald-400/70 text-emerald-300'
                    : 'bg-[#141B26] border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <FastForward className="w-3 h-3" />
                <span>{dict.pythonCourseAutoAdvance}</span>
              </button>

              <div
                className="inline-flex items-center rounded-lg bg-[#141B26] border border-slate-700 p-0.5"
                role="group"
                aria-label={dict.pythonCourseSpeed}
              >
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSpeed(opt)}
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                      speed === opt
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt}×
                  </button>
                ))}
              </div>

              {/* YouTube-style Enlarge / Shrink (Wide ↔ Compact) */}
              <button
                type="button"
                onClick={() => void handleToggleSizeMode()}
                data-testid="python-course-size-toggle-btn"
                className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
                  isCompact
                    ? 'bg-amber-400/15 border-amber-400/70 text-amber-300'
                    : 'bg-[#141B26] border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
                aria-label={isCompact ? 'تكبير المشغّل' : 'تصغير المشغّل'}
                title={isCompact ? 'تكبير المشغّل' : 'تصغير المشغّل'}
              >
                <RectangleHorizontal className={`w-4 h-4 ${isCompact ? 'scale-75' : ''}`} />
              </button>

              {/* Fullscreen */}
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                data-testid="python-course-fullscreen-btn"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#141B26] border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label={isFullscreen ? 'تصغير الشاشة' : 'ملء الشاشة'}
                title={isFullscreen ? 'تصغير الشاشة' : 'ملء الشاشة'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-amber-300" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Playlist / Track Selector Bar BELOW the video (just like YouTube!) */}
      <div
        className={`bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-xs space-y-2.5 transition-all ${
          isCompact ? 'max-w-4xl mx-auto' : 'w-full'
        }`}
      >
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Python course tracks"
        >
          {/* Star Default Tab: Side-by-Side Visual Comparisons */}
          <button
            type="button"
            role="tab"
            aria-selected={isCompareMode}
            data-testid="python-track-tab-compare"
            onClick={() => selectTab('compare')}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              isCompareMode
                ? 'bg-slate-900 text-amber-300'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: isCompareMode ? '#FACC15' : '#FB7185' }}
              aria-hidden="true"
            />
            <span>{uiLang === 'ar' ? 'المقارنات' : 'Comparer'}</span>
            <span className={`text-[10px] font-mono ${isCompareMode ? 'text-slate-300' : 'text-slate-500'}`}>
              {PYTHON_COMPARE_LESSONS.length}
            </span>
          </button>

          {PYTHON_TRACKS.map((track) => {
            const count = getPythonLessonsByTrack(track.id).length;
            const active = activeTab === track.id;
            return (
              <button
                key={track.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`python-track-tab-${track.id}`}
                onClick={() => selectTab(track.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-slate-900 text-amber-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FACC15' : track.accentHex }}
                  aria-hidden="true"
                />
                <span>{uiLang === 'ar' ? track.shortAr : track.shortFr}</span>
                <span className={`text-[10px] font-mono ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Lesson Chips inside the Active Playlist Track */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5"
          dir="ltr"
        >
          {isCompareMode
            ? PYTHON_COMPARE_LESSONS.map((cmp) => {
                const selected = cmp.id === activeCompareLesson.id;
                return (
                  <button
                    key={cmp.id}
                    type="button"
                    data-testid={`python-compare-chip-${cmp.id}`}
                    onClick={() => selectCompareLesson(cmp.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-amber-400 border-amber-400 text-slate-950 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cmp.chipLabel}
                  </button>
                );
              })
            : trackLessons.map((lesson) => {
                const selected = lesson.id === activeLesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    data-testid={`python-chip-${lesson.id}`}
                    onClick={() => selectLesson(lesson.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-amber-400 border-amber-400 text-slate-950 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lesson.chipLabel}
                  </button>
                );
              })}
        </div>
      </div>
    </div>
  );
};
