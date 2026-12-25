import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  Download,
  FileText,
  Languages,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  BookOpen,
  Lightbulb,
  Tag,
} from 'lucide-react';
import type { PodcastEpisode, PodcastLang, PodcastTurn } from '../types';
import {
  ARCH_VISUAL_META,
  ArchVisualDiagrams,
  inferArchVisualType,
} from './ArchVisualDiagrams';
import { Arch3DStage, inferAnchorFromTerm, type ArchFocusRequest } from './Arch3DStage';

interface ArchPresentationStageProps {
  episode: PodcastEpisode;
  activeDisplayLang: PodcastLang;
  onSwitchLang: (lang: PodcastLang) => void;
  onActiveSlideChange?: (idx: number) => void;
}

interface CachedSlideAudio {
  audioUrl: string;
  audioModel: string;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function estimateSlideSeconds(turn: PodcastTurn, lang: PodcastLang): number {
  if (typeof turn.estimatedSeconds === 'number' && turn.estimatedSeconds >= 10) {
    return Math.round(turn.estimatedSeconds);
  }
  const text = (lang === 'ar' ? turn.textAr : turn.textFr) || turn.textFr || turn.textAr || '';
  return Math.max(18, Math.round(text.length / 15));
}

export const ArchPresentationStage: React.FC<ArchPresentationStageProps> = ({
  episode,
  activeDisplayLang,
  onSwitchLang,
  onActiveSlideChange,
}) => {
  const showArabic = activeDisplayLang === 'ar';
  const slides = episode.turns;

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [usingBrowserFallback, setUsingBrowserFallback] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [slideDuration, setSlideDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [focusRequest, setFocusRequest] = useState<ArchFocusRequest | null>(null);

  // Per-slide audio cache keyed by `${episode.id}:${lang}:${slide.id}`
  const audioCacheRef = useRef<Map<string, CachedSlideAudio>>(new Map());
  const inflightRef = useRef<Map<string, Promise<CachedSlideAudio | null>>>(new Map());
  const ttsCooldownUntilRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const isPlayingRef = useRef(false);
  const activeIdxRef = useRef(0);
  const autoAdvanceRef = useRef(true);
  const playbackRateRef = useRef<1 | 1.25 | 1.5>(1);
  const langRef = useRef<PodcastLang>(activeDisplayLang);
  const episodeIdRef = useRef(episode.id);

  isPlayingRef.current = isPlaying;
  activeIdxRef.current = activeIdx;
  autoAdvanceRef.current = autoAdvance;
  playbackRateRef.current = playbackRate;
  langRef.current = activeDisplayLang;
  episodeIdRef.current = episode.id;

  const activeSlide = slides[activeIdx] ?? slides[0];
  const activeVisual = useMemo(
    () => (activeSlide ? inferArchVisualType(activeSlide) : 'overview'),
    [activeSlide]
  );

  const totalEstimatedSec = useMemo(
    () => slides.reduce((sum, s) => sum + estimateSlideSeconds(s, activeDisplayLang), 0),
    [slides, activeDisplayLang]
  );

  const activeCacheKey = activeSlide
    ? `${episode.id}:${activeDisplayLang}:${activeSlide.id}`
    : '';
  const activeCachedAudio = activeCacheKey ? audioCacheRef.current.get(activeCacheKey) : undefined;

  useEffect(() => {
    onActiveSlideChange?.(activeIdx);
  }, [activeIdx, onActiveSlideChange]);

  const stopAllPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setUsingBrowserFallback(false);
    setCurrentTime(0);
  }, []);

  // Reset when episode or language switches
  useEffect(() => {
    stopAllPlayback();
    setActiveIdx(0);
    setSlideDuration(0);
    setAudioError(null);
  }, [episode.id, activeDisplayLang, stopAllPlayback]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      stopAllPlayback();
    };
  }, [stopAllPlayback]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const fetchSlideAudio = useCallback(
    async (slide: PodcastTurn, lang: PodcastLang): Promise<CachedSlideAudio | null> => {
      if (Date.now() < ttsCooldownUntilRef.current) {
        return null;
      }

      const key = `${episode.id}:${lang}:${slide.id}`;
      const cached = audioCacheRef.current.get(key);
      if (cached) return cached;

      const existingPromise = inflightRef.current.get(key);
      if (existingPromise) return existingPromise;

      const promise = (async (): Promise<CachedSlideAudio | null> => {
        try {
          const response = await fetch('/api/ai/podcast-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              turns: [slide],
              spokenLang: lang,
              singleSlide: true,
            }),
          });
          const data = await response.json().catch(() => ({}));
          if (response.status === 429 || data?.quotaExceeded) {
            const retrySec = Number(data?.retryAfterSec);
            const waitMs = (Number.isFinite(retrySec) && retrySec > 0 ? Math.min(retrySec, 3600) : 900) * 1000;
            ttsCooldownUntilRef.current = Date.now() + waitMs;
            return null;
          }
          if (!response.ok || !data?.audioUrl) {
            throw new Error(data?.error || 'Audio synthesis unavailable');
          }
          const entry: CachedSlideAudio = {
            audioUrl: data.audioUrl,
            audioModel: data.audioModel || 'gemini-3.8-flash-lite-tts',
          };
          audioCacheRef.current.set(key, entry);
          return entry;
        } catch (err) {
          console.warn('Slide TTS synthesis failed:', err);
          return null;
        } finally {
          inflightRef.current.delete(key);
        }
      })();

      inflightRef.current.set(key, promise);
      return promise;
    },
    [episode.id]
  );

  const speakWithBrowserFallback = useCallback(
    (idx: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsPlaying(false);
        return;
      }
      const slide = slides[idx];
      if (!slide) {
        setIsPlaying(false);
        return;
      }
      window.speechSynthesis.cancel();
      const lang = langRef.current;
      const text = (lang === 'ar' ? slide.textAr : slide.textFr) || slide.textFr || slide.textAr;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'ar' ? 'ar-SA' : 'fr-FR';
      utterance.rate = playbackRateRef.current;
      setUsingBrowserFallback(true);
      setIsPlaying(true);

      utterance.onend = () => {
        if (episodeIdRef.current !== episode.id) return;
        if (autoAdvanceRef.current && idx + 1 < slides.length) {
          setActiveIdx(idx + 1);
          void playSlideRef.current(idx + 1);
        } else {
          setIsPlaying(false);
          setUsingBrowserFallback(false);
        }
      };
      utterance.onerror = () => {
        setIsPlaying(false);
        setUsingBrowserFallback(false);
      };
      window.speechSynthesis.speak(utterance);
    },
    [episode.id, slides]
  );

  const playSlideRef = useRef<(idx: number) => Promise<void>>(async () => {});

  const playSlide = useCallback(
    async (idx: number) => {
      const slide = slides[idx];
      if (!slide) return;
      const targetLang = langRef.current;
      const targetEpId = episode.id;

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setUsingBrowserFallback(false);
      setAudioError(null);
      setCurrentTime(0);
      setIsLoadingAudio(true);

      const entry = await fetchSlideAudio(slide, targetLang);
      if (episodeIdRef.current !== targetEpId || langRef.current !== targetLang) {
        setIsLoadingAudio(false);
        return;
      }
      if (activeIdxRef.current !== idx) {
        setIsLoadingAudio(false);
        return;
      }

      setIsLoadingAudio(false);

      if (!entry) {
        setAudioError(
          targetLang === 'ar'
            ? 'تعذّر توليد صوت الاستوديو مؤقتاً — تم التبديل إلى قراءة المتصفح الطبيعية.'
            : 'Audio studio temporairement indisponible — lecture vocale du navigateur activée.'
        );
        speakWithBrowserFallback(idx);
        return;
      }

      // Prefetch next slide quietly while current plays
      if (idx + 1 < slides.length) {
        void fetchSlideAudio(slides[idx + 1], targetLang);
      }

      const audioEl = audioRef.current;
      if (audioEl) {
        if (audioEl.src !== entry.audioUrl) {
          audioEl.src = entry.audioUrl;
        }
        audioEl.playbackRate = playbackRateRef.current;
        try {
          await audioEl.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    },
    [episode.id, fetchSlideAudio, slides, speakWithBrowserFallback]
  );

  playSlideRef.current = playSlide;

  const handleTogglePlay = () => {
    if (isLoadingAudio) return;
    if (isPlaying) {
      if (usingBrowserFallback && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      } else if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      return;
    }

    const cached = activeCacheKey ? audioCacheRef.current.get(activeCacheKey) : undefined;
    if (cached && audioRef.current && audioRef.current.src === cached.audioUrl && currentTime > 0.2) {
      audioRef.current.playbackRate = playbackRate;
      void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      return;
    }

    void playSlide(activeIdx);
  };

  const handleSelectSlide = (idx: number, shouldPlay = isPlayingRef.current) => {
    if (idx < 0 || idx >= slides.length) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setCurrentTime(0);
    setSlideDuration(0);
    setActiveIdx(idx);
    if (shouldPlay) {
      activeIdxRef.current = idx;
      void playSlide(idx);
    } else {
      setIsPlaying(false);
      setUsingBrowserFallback(false);
    }
  };

  const handleAudioEnded = () => {
    if (autoAdvanceRef.current && activeIdxRef.current + 1 < slides.length) {
      const nextIdx = activeIdxRef.current + 1;
      setActiveIdx(nextIdx);
      activeIdxRef.current = nextIdx;
      void playSlide(nextIdx);
    } else {
      setIsPlaying(false);
    }
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handleToggleFullscreen = () => {
    if (!stageRef.current) return;
    if (!document.fullscreenElement) {
      void stageRef.current.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const cycleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : 1));
  };

  if (!activeSlide) return null;

  const functionsList = showArabic
    ? activeSlide.functionsAr && activeSlide.functionsAr.length > 0
      ? activeSlide.functionsAr
      : activeSlide.slideBulletAr
      ? [activeSlide.slideBulletAr]
      : []
    : activeSlide.functionsFr && activeSlide.functionsFr.length > 0
    ? activeSlide.functionsFr
    : activeSlide.slideBulletFr
    ? [activeSlide.slideBulletFr]
    : [];

  const rulesList = showArabic ? activeSlide.rulesAr ?? [] : activeSlide.rulesFr ?? [];
  const exampleText = showArabic ? activeSlide.exampleAr : activeSlide.exampleFr;
  const narrationText = showArabic
    ? activeSlide.textAr || activeSlide.textFr
    : activeSlide.textFr || activeSlide.textAr;

  const docTerms = activeSlide.termsFromDoc ?? [];
  const effectiveDuration =
    slideDuration > 0 ? slideDuration : estimateSlideSeconds(activeSlide, activeDisplayLang);

  return (
    <section
      ref={stageRef}
      data-testid="arch-presentation-stage"
      className={`bg-white border border-slate-200/90 text-slate-900 rounded-3xl p-5 sm:p-7 lg:p-8 shadow-sm space-y-6 ${
        isFullscreen ? 'overflow-y-auto h-screen rounded-none border-none bg-slate-50' : ''
      }`}
    >
      {/* Hidden per-slide audio element */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setSlideDuration(audioRef.current.duration || 0);
            audioRef.current.playbackRate = playbackRateRef.current;
          }
        }}
        onEnded={handleAudioEnded}
        preload="auto"
      />

      {/* Calm, Scannable Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div className="space-y-2 min-w-0 flex-1" dir={showArabic ? 'rtl' : 'ltr'}>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="font-mono font-bold text-blue-600">
              {String(activeIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span dir="ltr" className="font-mono">
              ~{formatDuration(totalEstimatedSec)}
            </span>
            {activeSlide.sourceFileRef && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className="inline-flex items-center gap-1 text-slate-600 font-medium"
                  dir="ltr"
                  title={activeSlide.sourceFileRef}
                >
                  <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span className="truncate max-w-[260px]">{activeSlide.sourceFileRef}</span>
                </span>
              </>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug tracking-tight">
            {showArabic ? episode.titleAr : episode.titleFr}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            {showArabic ? episode.overviewAr : episode.overviewFr}
          </p>
        </div>

        {/* Compact Segmented Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
            role="group"
            aria-label={showArabic ? 'وضع العرض' : 'Mode d’affichage'}
          >
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              data-testid="arch-mode-3d-btn"
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap ${
                viewMode === '3d'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3D Lab
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              aria-pressed={viewMode === '2d'}
              data-testid="arch-mode-2d-btn"
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap ${
                viewMode === '2d'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2D
            </button>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
            role="group"
            aria-label={showArabic ? 'لغة العرض' : 'Langue de la présentation'}
          >
            <button
              type="button"
              onClick={() => onSwitchLang('ar')}
              aria-pressed={activeDisplayLang === 'ar'}
              data-testid="podcast-episode-lang-ar"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeDisplayLang === 'ar'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>العربية</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchLang('fr')}
              aria-pressed={activeDisplayLang === 'fr'}
              data-testid="podcast-episode-lang-fr"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeDisplayLang === 'fr'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Français</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen presentation'}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Focused Slide Heading + Persistent 3D Virtual Lab Viewport */}
      <div className="space-y-3">
        <div
          className="flex flex-wrap items-baseline justify-between gap-2"
          dir={showArabic ? 'rtl' : 'ltr'}
        >
          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              <span className="font-mono text-blue-600 me-2">
                {String(activeIdx + 1).padStart(2, '0')}.
              </span>
              {showArabic ? activeSlide.chapterTitleAr : activeSlide.chapterTitleFr}
            </h3>
            <p className="text-sm text-slate-600 font-medium">
              {showArabic ? activeSlide.slideBulletAr : activeSlide.slideBulletFr}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums" dir="ltr">
            ~{estimateSlideSeconds(activeSlide, activeDisplayLang)}s
          </span>
        </div>

        {/* Keep Arch3DStage OUTSIDE AnimatePresence so WebGL persists across slides! */}
        {viewMode === '3d' ? (
          <Arch3DStage
            visualType={activeVisual}
            isPlaying={isPlaying}
            showArabic={showArabic}
            dynamicTerms={docTerms}
            focusRequest={focusRequest}
            slideLabel={
              showArabic
                ? activeSlide.chapterTitleAr
                : activeSlide.chapterTitleFr
            }
          />
        ) : (
          <div className="rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-950 min-h-[340px]">
            <ArchVisualDiagrams
              visualType={activeVisual}
              isPlaying={isPlaying}
              showArabic={showArabic}
            />
          </div>
        )}
      </div>

      {/* Calm Light-Mode Audio & Slide Playback Bar */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-3">
        <div className="flex items-center gap-3" dir="ltr">
          <span className="text-xs font-mono text-slate-500 tabular-nums w-11">
            {formatDuration(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.25}
            value={Math.min(currentTime, effectiveDuration)}
            onChange={handleScrub}
            disabled={!activeCachedAudio}
            aria-label="Slide audio progress"
            className="flex-1 accent-blue-600 cursor-pointer disabled:opacity-45"
          />
          <span className="text-xs font-mono text-slate-500 tabular-nums w-11 text-right">
            {formatDuration(effectiveDuration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectSlide(Math.max(0, activeIdx - 1))}
              disabled={activeIdx === 0}
              aria-label={showArabic ? 'الشريحة السابقة' : 'Diapositive précédente'}
              className="p-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={isLoadingAudio}
              data-testid="arch-play-slide-btn"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {isLoadingAudio
                  ? showArabic
                    ? 'جاري تجهيز الصوت...'
                    : 'Préparation...'
                  : isPlaying
                  ? showArabic
                    ? 'إيقاف مؤقت'
                    : 'Pause'
                  : showArabic
                  ? 'تشغيل الشرح'
                  : 'Lancer le cours'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSlide(Math.min(slides.length - 1, activeIdx + 1))}
              disabled={activeIdx >= slides.length - 1}
              aria-label={showArabic ? 'الشريحة التالية' : 'Diapositive suivante'}
              className="p-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoAdvance((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                autoAdvance
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
              }`}
            >
              {showArabic
                ? autoAdvance
                  ? 'انتقال تلقائي: مفعل'
                  : 'انتقال تلقائي: متوقف'
                : autoAdvance
                ? 'Auto : Activé'
                : 'Auto : Désactivé'}
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              aria-label="Playback speed"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {playbackRate}x
            </button>

            {activeCachedAudio && (
              <a
                href={activeCachedAudio.audioUrl}
                download={`arch-slide-${activeIdx + 1}-${activeDisplayLang}.wav`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{showArabic ? 'تنزيل الشريحة' : 'WAV'}</span>
              </a>
            )}
          </div>
        </div>

        {audioError && (
          <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}
      </div>

      {/* Animated Slide Details: Verbatim File Terms · 3-Column Concepts · Narration */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${episode.id}-${activeSlide.id}-${activeDisplayLang}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          {/* Verbatim French Terminology Extracted from Uploaded Files */}
          <div
            className="rounded-2xl bg-blue-50/55 border border-blue-200/70 p-4 sm:p-5 space-y-3"
            dir={showArabic ? 'rtl' : 'ltr'}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-900">
                <Tag className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  {showArabic
                    ? 'المصطلحات الفرنسية من الملف المرفوع'
                    : 'Terminologie exacte extraite du document'}
                </span>
              </div>
              {docTerms.length > 0 && viewMode === '3d' && (
                <span className="text-[11px] text-blue-700/80">
                  {showArabic
                    ? 'اضغط على أي مصطلح لتوجيه الكاميرا نحو مكوّنه'
                    : 'Cliquez sur un terme pour zoomer sur la pièce 3D'}
                </span>
              )}
            </div>

            {docTerms.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {docTerms.map((term, idx) => {
                  const targetAnchor = inferAnchorFromTerm(term, activeVisual);
                  return (
                    <button
                      key={`${term.fr}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (viewMode !== '3d') setViewMode('3d');
                        setFocusRequest((prev) => ({
                          anchor: targetAnchor,
                          seq: (prev?.seq ?? 0) + 1,
                        }));
                      }}
                      className="text-start rounded-xl bg-white hover:bg-blue-50/80 border border-blue-200/75 hover:border-blue-400 px-3.5 py-2.5 transition-all cursor-pointer space-y-0.5"
                    >
                      <div
                        className="text-xs font-mono font-bold text-blue-700 leading-snug"
                        dir="ltr"
                      >
                        {term.fr}
                      </div>
                      <div className="text-xs text-slate-600 leading-snug" dir="rtl">
                        {term.ar}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                {showArabic
                  ? 'هذا العرض محفوظ من نسخة سابقة. اضغط على «إعادة إنشاء العرض» لاستخراج المصطلحات الفرنسية حرفياً من ملفاتك المرفوعة.'
                  : 'Cette présentation provient d’une version antérieure. Régénérez-la pour extraire la terminologie exacte de vos documents.'}
              </p>
            )}
          </div>

          {/* Balanced 3-Column Concept Deck (calm light cards, zero heavy left borders) */}
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
            dir={showArabic ? 'rtl' : 'ltr'}
          >
            {/* Functions */}
            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
                <Layers className="w-4 h-4 text-sky-600 shrink-0" />
                <span>{showArabic ? 'الوظائف الأساسية' : 'Rôles & Fonctions'}</span>
              </div>
              {functionsList.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  {functionsList.map((fn, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0 mt-1" />
                      <span>{fn}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  {showArabic ? activeSlide.slideBulletAr : activeSlide.slideBulletFr}
                </p>
              )}
            </div>

            {/* Rules & Formula */}
            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{showArabic ? 'القواعد والمعادلات' : 'Règles & Formules'}</span>
              </div>
              {rulesList.length > 0 && (
                <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  {rulesList.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-600 font-mono text-xs font-bold mt-1 shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              )}
              {activeSlide.codeOrFormula && (
                <pre
                  className="text-xs font-mono text-slate-900 bg-white border border-amber-200/90 rounded-xl px-3.5 py-2.5 overflow-x-auto"
                  dir="ltr"
                >
                  <code>{activeSlide.codeOrFormula}</code>
                </pre>
              )}
            </div>

            {/* Worked Example / Exam Trap */}
            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <Lightbulb className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{showArabic ? 'مثال تطبيقي / تنبيه' : 'Exemple & Piège'}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {exampleText ||
                  (showArabic
                    ? activeSlide.chapterTitleFr
                    : activeSlide.chapterTitleAr)}
              </p>
            </div>
          </div>

          {/* Spacious, Eye-Friendly Professor Narration Card */}
          <div
            className="rounded-2xl bg-white border border-slate-200/90 px-5 sm:px-6 py-4 sm:py-5 space-y-2.5"
            dir={showArabic ? 'rtl' : 'ltr'}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900">
                {showArabic ? 'شرح الأستاذ المفصل' : 'Explication détaillée du professeur'}
              </span>
              <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
                {[0.4, 0.9, 0.55, 1, 0.65, 0.85, 0.4].map((h, i) => (
                  <motion.span
                    key={i}
                    className="w-1 rounded-full bg-blue-500"
                    animate={
                      isPlaying
                        ? { height: ['4px', `${Math.round(h * 15)}px`, '4px'] }
                        : { height: `${Math.round(h * 7)}px` }
                    }
                    transition={{
                      duration: 0.55 + i * 0.07,
                      repeat: isPlaying ? Infinity : 0,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </div>
            </div>
            <p
              data-testid="podcast-active-dialogue"
              className="text-sm sm:text-[15.5px] text-slate-800 leading-8"
            >
              {narrationText}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Clean Light Chapter Filmstrip */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200/80">
        <div
          className="flex items-center justify-between text-xs text-slate-500"
          dir={showArabic ? 'rtl' : 'ltr'}
        >
          <span className="font-bold text-slate-700">
            {showArabic ? 'شرائح العرض' : 'Diapositives du cours'}
          </span>
          <span className="tabular-nums">
            {slides.length} {showArabic ? 'شريحة' : 'diapos'} · ~{formatDuration(totalEstimatedSec)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIdx;
            const visual = inferArchVisualType(slide);
            const meta = ARCH_VISUAL_META[visual];
            const isCached = audioCacheRef.current.has(
              `${episode.id}:${activeDisplayLang}:${slide.id}`
            );

            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => handleSelectSlide(idx, isPlaying)}
                data-testid={`arch-slide-thumb-${idx}`}
                className={`text-start rounded-xl p-3 border transition-all cursor-pointer space-y-1.5 ${
                  isActive
                    ? 'bg-blue-50/90 border-blue-400 text-slate-900 shadow-sm'
                    : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300 hover:bg-white text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                  <span className={isActive ? 'text-blue-700 font-bold' : 'text-slate-500'}>
                    {String(idx + 1).padStart(2, '0')} · {meta.shortTag}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    {isCached ? '✓' : `${estimateSlideSeconds(slide, activeDisplayLang)}s`}
                  </span>
                </div>
                <p
                  className="text-xs font-semibold line-clamp-2 leading-snug"
                  dir={showArabic ? 'rtl' : 'ltr'}
                >
                  {showArabic ? slide.chapterTitleAr : slide.chapterTitleFr}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
