import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FilePlus2,
  FolderOpen,
  Headphones,
  Languages,
  MessageCircleQuestion,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Send,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  CohortMaterial,
  PodcastEngine,
  PodcastEpisode,
  PodcastLang,
  PodcastQaItem,
  UiLang,
} from '../types';
import type { UiDictionary } from '../utils/i18n';
import {
  computePodcastTurnWindows,
  findActivePodcastTurnIndex,
  resolvePodcastAudioForLang,
  resolveSelectedMaterials,
} from '../utils/studyLogic';
import { SourceMaterialSelector } from './SourceMaterialSelector';
import { ArchPresentationStage } from './ArchPresentationStage';

interface PodcastViewProps {
  moduleId?: string;
  episode: PodcastEpisode | null;
  sourceFiles: CohortMaterial[];
  subjectTitleFr: string;
  uiLang: UiLang;
  dict: UiDictionary;
  mistralConfigured: boolean;
  isGenerating: boolean;
  isGeneratingAudio: boolean;
  error: string | null;
  errorCode: string | null;
  onGeneratePodcast: (
    engine: PodcastEngine,
    focusPrompt: string,
    language: PodcastLang,
    selectedFiles: CohortMaterial[]
  ) => void;
  onGenerateAudio: (episode: PodcastEpisode, spokenLang: PodcastLang) => void;
  onAskPodcastQuestion: (
    episode: PodcastEpisode,
    question: string,
    spokenLang: PodcastLang,
    selectedFiles: CohortMaterial[]
  ) => Promise<PodcastQaItem | null>;
  onOpenUpload: () => void;
  onBackToSubject: () => void;
}

function formatTimeSec(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '00:00';
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PodcastView: React.FC<PodcastViewProps> = ({
  moduleId,
  episode,
  sourceFiles,
  subjectTitleFr,
  uiLang,
  dict,
  mistralConfigured,
  isGenerating,
  isGeneratingAudio,
  error,
  errorCode,
  onGeneratePodcast,
  onGenerateAudio,
  onAskPodcastQuestion,
  onOpenUpload,
  onBackToSubject,
}) => {
  const [selectedEngine, setSelectedEngine] = useState<PodcastEngine>(() =>
    mistralConfigured ? 'mistral' : 'gemini'
  );
  const [selectedLang, setSelectedLang] = useState<PodcastLang>(episode?.language ?? uiLang);
  const [focusPrompt, setFocusPrompt] = useState('');
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [isChoosingSources, setIsChoosingSources] = useState(false);
  const [activeDisplayLang, setActiveDisplayLang] = useState<PodcastLang>(episode?.language ?? uiLang);
  const [activeTurnIdx, setActiveTurnIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeechReading, setIsSpeechReading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1);
  const [askInput, setAskInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [qaList, setQaList] = useState<PodcastQaItem[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const showArabicText = activeDisplayLang === 'ar';
  const isArchMode = moduleId === 'arch' || episode?.moduleId === 'arch';
  const turns = episode?.turns ?? [];
  const activeAudio = useMemo(
    () => resolvePodcastAudioForLang(episode, activeDisplayLang),
    [episode, activeDisplayLang]
  );

  const timeWindows = useMemo(
    () =>
      computePodcastTurnWindows(
        turns,
        activeDisplayLang,
        duration > 0 ? duration : turns.length * 10
      ),
    [turns, activeDisplayLang, duration]
  );

  useEffect(() => {
    if (!episode) {
      setSelectedLang(uiLang);
      setActiveDisplayLang(uiLang);
    }
  }, [uiLang, episode]);

  useEffect(() => {
    setActiveTurnIdx(0);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setIsSpeechReading(false);
    setIsChoosingSources(false);
    setQaList([]);
    setAskError(null);
    if (episode?.language) {
      setActiveDisplayLang(episode.language);
      setSelectedLang(episode.language);
    }
    if (episode?.engine) {
      setSelectedEngine(episode.engine);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [episode?.id, episode?.language, episode?.engine]);

  useEffect(() => {
    const validIds = new Set(sourceFiles.map((f) => f.id));
    setSelectedFileIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [sourceFiles]);

  const activeSourceFiles = useMemo(
    () => resolveSelectedMaterials(sourceFiles, selectedFileIds, true),
    [sourceFiles, selectedFileIds]
  );

  const handleToggleFileId = (id: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, activeAudio.audioUrl]);

  const activeTurn = turns[activeTurnIdx] ?? turns[0] ?? null;

  const handleSwitchEpisodeLang = (nextLang: PodcastLang) => {
    if (nextLang === activeDisplayLang) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsSpeechReading(false);
    setCurrentTime(0);
    setDuration(0);
    setActiveDisplayLang(nextLang);
    setSelectedLang(nextLang);
  };

  const handleTogglePlayAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !activeAudio.audioUrl) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleJumpToTurn = async (idx: number) => {
    if (idx < 0 || idx >= turns.length) return;
    setActiveTurnIdx(idx);
    const audio = audioRef.current;
    if (audio && activeAudio.audioUrl && timeWindows[idx]) {
      audio.currentTime = timeWindows[idx].startSec;
      setCurrentTime(timeWindows[idx].startSec);
      if (!isPlaying) {
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          // Ignore autoplay restrictions
        }
      }
    }
  };

  const handleAudioTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const t = audio.currentTime;
    setCurrentTime(t);
    const nextIdx = findActivePodcastTurnIndex(timeWindows, t);
    if (nextIdx !== activeTurnIdx) {
      setActiveTurnIdx(nextIdx);
    }
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetSec = Number(e.target.value);
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = targetSec;
    setCurrentTime(targetSec);
    setActiveTurnIdx(findActivePodcastTurnIndex(timeWindows, targetSec));
  };

  const handleCycleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : 1));
  };

  const handleBrowserSpeakTurn = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !episode) {
      return;
    }
    if (isSpeechReading) {
      window.speechSynthesis.cancel();
      setIsSpeechReading(false);
      return;
    }
    window.speechSynthesis.cancel();
    setIsSpeechReading(true);

    const speakFrom = (idx: number) => {
      if (idx >= episode.turns.length) {
        setIsSpeechReading(false);
        return;
      }
      const turn = episode.turns[idx];
      setActiveTurnIdx(idx);
      const utterance = new SpeechSynthesisUtterance(
        showArabicText ? turn.textAr || turn.textFr : turn.textFr
      );
      utterance.lang = showArabicText ? 'ar-SA' : 'fr-FR';
      utterance.rate = playbackRate;
      utterance.onend = () => {
        speakFrom(idx + 1);
      };
      utterance.onerror = () => {
        setIsSpeechReading(false);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakFrom(activeTurnIdx);
  };

  const handleAskSubmit = async (e?: React.FormEvent, presetQuestion?: string) => {
    if (e) e.preventDefault();
    if (!episode) return;
    const questionText = (presetQuestion ?? askInput).trim();
    if (!questionText || isAsking) return;

    setIsAsking(true);
    setAskError(null);
    try {
      const answer = await onAskPodcastQuestion(
        episode,
        questionText,
        activeDisplayLang,
        activeSourceFiles
      );
      if (answer) {
        setQaList((prev) => [answer, ...prev]);
        if (!presetQuestion) setAskInput('');
      }
    } catch (err) {
      setAskError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsAsking(false);
    }
  };

  const handleSpeakReply = (item: PodcastQaItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      showArabicText ? item.answerAr || item.answerFr : item.answerFr || item.answerAr
    );
    utterance.lang = showArabicText ? 'ar-SA' : 'fr-FR';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 pb-20"
    >
      {/* Top Studio Header Card */}
      <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-ai-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToSubject}
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 px-4 py-2 rounded-full transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{dict.backToSubjectFiles}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 bg-violet-50 border border-violet-200/80 px-3 py-1.5 rounded-full">
            <Headphones className="w-3.5 h-3.5" />
            <span>{dict.navPodcast}</span>
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isArchMode
              ? uiLang === 'ar'
                ? 'المختبر الافتراضي 3D — بنية الحاسوب'
                : 'Laboratoire virtuel 3D — Architecture des ordinateurs'
              : dict.podcastTitle}
          </h1>
          <p className="text-sm text-slate-500">
            {isArchMode
              ? uiLang === 'ar'
                ? 'عرض جامعي واضح ومريح للعين مع مجسم ثلاثي الأبعاد تفاعلي، شرح صوتي مفصل (3–4+ دقائق بسرعة 1x)، ومصطلحات فرنسية مستخرجة حرفياً من ملفاتك المرفوعة.'
                : 'Présentation claire avec simulation 3D interactive, explication détaillée (3–4+ min à 1x) et terminologie française extraite mot pour mot de vos documents.'
              : dict.podcastSubtitle}
          </p>
          <p className="text-xs font-semibold text-blue-600 ltr-academic" dir="ltr">
            {subjectTitleFr}
          </p>
        </div>

        {sourceFiles.length > 0 && (
          <div className="space-y-3 pt-1">
            {/* Engine Selector (Mistral primary + Gemini built-in) */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-slate-600">{dict.podcastEngineLabel}</span>

              <button
                type="button"
                onClick={() => setSelectedEngine('mistral')}
                data-testid="podcast-engine-mistral"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedEngine === 'mistral'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{dict.podcastEngineMistral}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                    mistralConfigured
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : selectedEngine === 'mistral'
                      ? 'bg-amber-500/25 text-amber-200'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {mistralConfigured ? dict.podcastConnectedBadge : dict.podcastKeyNeededBadge}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedEngine('gemini')}
                data-testid="podcast-engine-gemini"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedEngine === 'gemini'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{dict.podcastEngineGemini}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                    selectedEngine === 'gemini'
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {dict.podcastConnectedBadge}
                </span>
              </button>
            </div>

            {/* Podcast Language Selector (Arabic or French) */}
            <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label={dict.podcastLangLabel}>
              <span className="text-xs font-bold text-slate-600">{dict.podcastLangLabel}</span>

              <button
                type="button"
                onClick={() => setSelectedLang('ar')}
                aria-pressed={selectedLang === 'ar'}
                data-testid="podcast-lang-ar"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedLang === 'ar'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{dict.podcastLangAr}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedLang('fr')}
                aria-pressed={selectedLang === 'fr'}
                data-testid="podcast-lang-fr"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedLang === 'fr'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{dict.podcastLangFr}</span>
              </button>
            </div>

            {/* Selected Files Summary + Toggle Picker */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-slate-700">
                  {activeSourceFiles.length} / {sourceFiles.length} {dict.sourceSelectedLabel}
                </span>
                <span className="text-slate-400">·</span>
                <span className="ltr-academic truncate max-w-[320px] text-slate-500" dir="ltr">
                  {activeSourceFiles.map((f) => f.title).join(', ')}
                </span>
              </div>
              <button
                type="button"
                data-testid="podcast-change-files-btn"
                onClick={() => setIsChoosingSources((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>{dict.podcastChangeFilesBtn}</span>
              </button>
            </div>

            {isChoosingSources && (
              <div className="pt-1">
                <SourceMaterialSelector
                  files={sourceFiles}
                  selectedIds={selectedFileIds}
                  title={dict.podcastSourcePickerLabel}
                  subtitle={dict.podcastReadyDesc}
                  confirmSelectedLabel={dict.podcastGenerateBtn}
                  confirmAllFallbackLabel={dict.podcastGenerateBtn}
                  generatingLabel={dict.podcastGenerating}
                  viewSavedLabel={episode ? dict.closeReader : undefined}
                  isGenerating={isGenerating}
                  uiLang={uiLang}
                  dict={dict}
                  testIdPrefix="podcast"
                  onToggleId={handleToggleFileId}
                  onSelectAll={() => setSelectedFileIds(sourceFiles.map((f) => f.id))}
                  onClearAll={() => setSelectedFileIds([])}
                  onConfirm={() => {
                    setIsChoosingSources(false);
                    onGeneratePodcast(selectedEngine, focusPrompt, selectedLang, activeSourceFiles);
                  }}
                  onViewSaved={episode ? () => setIsChoosingSources(false) : undefined}
                />
              </div>
            )}

            {/* Focus input + Generate trigger */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                value={focusPrompt}
                onChange={(e) => setFocusPrompt(e.target.value)}
                placeholder={dict.podcastFocusPlaceholder}
                aria-label={dict.podcastFocusLabel}
                className="flex-1 bg-slate-50/90 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  onGeneratePodcast(selectedEngine, focusPrompt, selectedLang, activeSourceFiles)
                }
                disabled={isGenerating}
                data-testid="podcast-generate-btn"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 disabled:opacity-60 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>
                  {isGenerating
                    ? isArchMode
                      ? uiLang === 'ar'
                        ? 'جاري إنشاء العرض...'
                        : 'Génération...'
                      : dict.podcastGenerating
                    : isArchMode
                    ? uiLang === 'ar'
                      ? 'إنشاء عرض تقديمي مفصل'
                      : 'Générer la présentation'
                    : dict.podcastGenerateBtn}
                </span>
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="text-xs sm:text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 break-words overflow-hidden"
          >
            <span className="leading-relaxed">{error}</span>
            {(errorCode === 'MISSING_MISTRAL_KEY' || errorCode === 'MISTRAL_TIER_ERROR') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEngine('gemini');
                  onGeneratePodcast('gemini', focusPrompt, selectedLang, activeSourceFiles);
                }}
                disabled={isGenerating}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {dict.podcastTryGeminiFallback}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Empty State: No module files */}
      {sourceFiles.length === 0 ? (
        <section className="bg-white/95 rounded-3xl border border-slate-200/80 p-10 text-center space-y-4 shadow-ai-card">
          <div className="w-14 h-14 rounded-2xl bg-violet-50 border border-violet-200/80 text-violet-600 flex items-center justify-center mx-auto">
            <Headphones className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{dict.podcastEmptyTitle}</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            {dict.podcastEmptyDesc}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{dict.podcastAddFileCta}</span>
            </button>
          </div>
        </section>
      ) : !episode ? (
        <section className="bg-[#111824] border border-[#243244] text-slate-100 rounded-3xl p-6 sm:p-8 shadow-xl">
          <SourceMaterialSelector
            files={sourceFiles}
            selectedIds={selectedFileIds}
            title={dict.podcastReadyTitle}
            subtitle={dict.podcastSourcePickerLabel}
            confirmSelectedLabel={dict.podcastGenerateBtn}
            confirmAllFallbackLabel={dict.podcastGenerateBtn}
            generatingLabel={dict.podcastGenerating}
            isGenerating={isGenerating}
            uiLang={uiLang}
            dict={dict}
            testIdPrefix="podcast-ready"
            onToggleId={handleToggleFileId}
            onSelectAll={() => setSelectedFileIds(sourceFiles.map((f) => f.id))}
            onClearAll={() => setSelectedFileIds([])}
            onConfirm={() =>
              onGeneratePodcast(selectedEngine, focusPrompt, selectedLang, activeSourceFiles)
            }
          />
        </section>
      ) : (
        <div className="space-y-6">
          {isArchMode ? (
            <ArchPresentationStage
              episode={episode}
              activeDisplayLang={activeDisplayLang}
              onSwitchLang={handleSwitchEpisodeLang}
              onActiveSlideChange={setActiveTurnIdx}
            />
          ) : (
          /* Interactive Dark Studio Video-Slide & Audio Player */
          <section className="bg-[#0F1622] border border-[#243244] text-slate-100 rounded-3xl p-5 sm:p-8 shadow-xl space-y-6">
            {activeAudio.audioUrl && (
              <audio
                key={`${episode.id}-${activeDisplayLang}-${activeAudio.audioUrl}`}
                ref={audioRef}
                src={activeAudio.audioUrl}
                onTimeUpdate={handleAudioTimeUpdate}
                onLoadedMetadata={() => {
                  if (audioRef.current) {
                    setDuration(audioRef.current.duration || 0);
                    audioRef.current.playbackRate = playbackRate;
                  }
                }}
                onEnded={() => setIsPlaying(false)}
                preload="metadata"
              />
            )}

            {/* Episode Metadata Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#223044] pb-4">
              <div className="space-y-1.5 flex-1 min-w-0 w-full">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2.5 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/40 text-violet-200 font-semibold uppercase">
                    {episode.engine === 'mistral' ? 'Mistral AI' : 'Gemini AI'} · {episode.modelUsed}
                  </span>
                  {activeAudio.audioModel && (
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                      Audio ({activeDisplayLang.toUpperCase()}): {activeAudio.audioModel}
                    </span>
                  )}
                </div>
                <h2
                  className="text-lg sm:text-xl font-bold text-white leading-snug"
                  dir={showArabicText ? 'rtl' : 'ltr'}
                >
                  {showArabicText ? episode.titleAr : episode.titleFr}
                </h2>
                <p
                  className="text-xs sm:text-sm text-slate-300 leading-relaxed"
                  dir={showArabicText ? 'rtl' : 'ltr'}
                >
                  {showArabicText ? episode.overviewAr : episode.overviewFr}
                </p>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#162030] border border-[#2B3B52] shrink-0"
                role="group"
                aria-label={dict.podcastLangLabel}
              >
                <button
                  type="button"
                  onClick={() => handleSwitchEpisodeLang('ar')}
                  aria-pressed={activeDisplayLang === 'ar'}
                  data-testid="podcast-episode-lang-ar"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeDisplayLang === 'ar'
                      ? 'bg-amber-500/25 border border-amber-400/60 text-amber-100'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>{dict.podcastLangAr}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchEpisodeLang('fr')}
                  aria-pressed={activeDisplayLang === 'fr'}
                  data-testid="podcast-episode-lang-fr"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeDisplayLang === 'fr'
                      ? 'bg-blue-500/30 border border-blue-400/60 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>{dict.podcastLangFr}</span>
                </button>
              </div>
            </div>

            {/* Active Visual Video Slide */}
            {activeTurn && (
              <motion.div
                key={activeTurn.id}
                initial={{ opacity: 0.4, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="bg-[#162030] border border-[#2B3B52] rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        activeTurn.speaker === 'Prof'
                          ? 'bg-blue-500/20 text-blue-200 border border-blue-400/40'
                          : 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
                      }`}
                    >
                      {showArabicText
                        ? activeTurn.speaker === 'Prof'
                          ? 'الأستاذ'
                          : 'الطالب'
                        : activeTurn.speaker === 'Prof'
                        ? 'Professeur'
                        : 'Étudiant'}
                    </span>
                    <span
                      className="text-xs sm:text-sm font-bold text-slate-200"
                      dir={showArabicText ? 'rtl' : 'ltr'}
                    >
                      {showArabicText ? activeTurn.chapterTitleAr : activeTurn.chapterTitleFr}
                    </span>
                  </div>

                  {/* Animated Waveform Bars */}
                  <div className="flex items-end gap-1 h-5" aria-hidden="true">
                    {[0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45].map((h, i) => (
                      <motion.span
                        key={i}
                        className="w-1 rounded-full bg-violet-400"
                        animate={
                          isPlaying || isSpeechReading
                            ? { height: ['4px', `${Math.round(h * 18)}px`, '5px'] }
                            : { height: `${Math.round(h * 10)}px` }
                        }
                        transition={{
                          duration: 0.55 + i * 0.08,
                          repeat: isPlaying || isSpeechReading ? Infinity : 0,
                          ease: 'easeInOut',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Highlighted Slide Point */}
                <div
                  className="bg-[#0E151F] border border-[#27364B] rounded-xl px-4 py-3 space-y-2"
                  dir={showArabicText ? 'rtl' : 'ltr'}
                >
                  <div className="text-xs font-semibold text-emerald-300">
                    {showArabicText ? activeTurn.slideBulletAr : activeTurn.slideBulletFr}
                  </div>
                  {activeTurn.codeOrFormula && (
                    <pre
                      className="text-xs font-mono text-amber-200 bg-[#0A1018] border border-[#1E2B3D] rounded-lg px-3 py-2 overflow-x-auto"
                      dir="ltr"
                    >
                      <code>{activeTurn.codeOrFormula}</code>
                    </pre>
                  )}
                </div>

                {/* Live Subtitle / Dialogue Line */}
                <p
                  data-testid="podcast-active-dialogue"
                  dir={showArabicText ? 'rtl' : 'ltr'}
                  className="text-sm sm:text-base text-slate-100 leading-relaxed"
                >
                  {showArabicText ? activeTurn.textAr : activeTurn.textFr}
                </p>
              </motion.div>
            )}

            {/* Playback Controls Bar */}
            <div className="bg-[#151F2E] border border-[#27364B] rounded-2xl p-4 space-y-3">
              {activeAudio.audioUrl ? (
                <>
                  <div className="flex items-center gap-3" dir="ltr">
                    <span className="text-xs font-mono text-slate-400 tabular-nums w-11">
                      {formatTimeSec(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={duration > 0 ? duration : 100}
                      step={0.25}
                      value={Math.min(currentTime, duration > 0 ? duration : 100)}
                      onChange={handleScrub}
                      aria-label="Podcast timeline"
                      className="flex-1 accent-violet-500 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-400 tabular-nums w-11 text-right">
                      {formatTimeSec(duration)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleJumpToTurn(Math.max(0, activeTurnIdx - 1))}
                        aria-label="Previous chapter"
                        className="p-2 rounded-xl bg-[#1D2A3D] hover:bg-[#283952] text-slate-200 transition-colors cursor-pointer"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleTogglePlayAudio()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        <span>{isPlaying ? dict.pomodoroPause : dict.pomodoroStart}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleJumpToTurn(Math.min(turns.length - 1, activeTurnIdx + 1))
                        }
                        aria-label="Next chapter"
                        className="p-2 rounded-xl bg-[#1D2A3D] hover:bg-[#283952] text-slate-200 transition-colors cursor-pointer"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCycleSpeed}
                        className="px-3 py-1.5 rounded-lg bg-[#1D2A3D] border border-[#2F415B] text-xs font-mono font-bold text-slate-200 hover:text-white cursor-pointer"
                      >
                        {playbackRate}x
                      </button>
                      <a
                        href={activeAudio.audioUrl}
                        download={`${episode.moduleId}-podcast-${activeDisplayLang}.wav`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D2A3D] border border-[#2F415B] text-xs font-semibold text-emerald-300 hover:bg-[#26374E] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{dict.podcastDownloadAudio}</span>
                      </a>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onGenerateAudio(episode, activeDisplayLang)}
                      disabled={isGeneratingAudio}
                      data-testid="podcast-synthesize-audio-btn"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Volume2 className={`w-4 h-4 ${isGeneratingAudio ? 'animate-pulse' : ''}`} />
                      <span>
                        {isGeneratingAudio
                          ? dict.podcastAudioGenerating
                          : activeDisplayLang === 'ar'
                          ? dict.podcastGenerateAudioArBtn
                          : dict.podcastGenerateAudioFrBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBrowserSpeakTurn}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1D2A3D] hover:bg-[#283952] border border-[#30425C] text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {isSpeechReading ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isSpeechReading ? dict.podcastStopBrowserReadBtn : dict.podcastBrowserReadBtn}
                      </span>
                    </button>
                  </div>

                  <span className="text-xs font-mono text-slate-400" dir="ltr">
                    {activeTurnIdx + 1} / {turns.length}
                  </span>
                </div>
              )}
            </div>
          </section>
          )}

          {/* Transcript Chapters + Exam Takeaways */}
          {isArchMode ? (
            <section className="bg-white/95 rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-3">
              <h3 className="text-base font-bold text-slate-900">{dict.podcastTakeawaysTitle}</h3>
              <ul
                className="grid grid-cols-1 md:grid-cols-2 gap-2.5"
                dir={showArabicText ? 'rtl' : 'ltr'}
              >
                {(showArabicText ? episode.keyTakeawaysAr : episode.keyTakeawaysFr).map(
                  (point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  )
                )}
              </ul>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className="lg:col-span-2 bg-white/95 rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-3">
                <h3 className="text-base font-bold text-slate-900">{dict.podcastTranscriptTitle}</h3>
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pe-1">
                  {turns.map((turn, idx) => {
                    const isActive = idx === activeTurnIdx;
                    return (
                      <button
                        key={turn.id}
                        type="button"
                        onClick={() => void handleJumpToTurn(idx)}
                        className={`w-full text-start p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1 ${
                          isActive
                            ? 'bg-violet-50/90 border-violet-300 shadow-xs'
                            : 'bg-slate-50/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-bold ${
                              turn.speaker === 'Prof' ? 'text-blue-700' : 'text-violet-700'
                            }`}
                          >
                            {showArabicText
                              ? turn.speaker === 'Prof'
                                ? 'الأستاذ'
                                : 'الطالب'
                              : turn.speaker === 'Prof'
                              ? 'Professeur'
                              : 'Étudiant'}{' '}
                            · {showArabicText ? turn.chapterTitleAr : turn.chapterTitleFr}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400" dir="ltr">
                            #{idx + 1}
                          </span>
                        </div>
                        <p
                          className="text-xs sm:text-sm text-slate-700 leading-relaxed"
                          dir={showArabicText ? 'rtl' : 'ltr'}
                        >
                          {showArabicText ? turn.textAr : turn.textFr}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white/95 rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-3 h-fit">
                <h3 className="text-base font-bold text-slate-900">{dict.podcastTakeawaysTitle}</h3>
                <ul className="space-y-2.5" dir={showArabicText ? 'rtl' : 'ltr'}>
                  {(showArabicText ? episode.keyTakeawaysAr : episode.keyTakeawaysFr).map(
                    (point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    )
                  )}
                </ul>
              </section>
            </div>
          )}
          {/* Interactive Quick Question Inside Podcast */}
          <section
            data-testid="podcast-ask-section"
            className="bg-white/95 rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageCircleQuestion className="w-5 h-5 text-violet-600 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">{dict.podcastAskTitle}</h3>
              </div>
              {activeTurn && (
                <button
                  type="button"
                  onClick={() =>
                    void handleAskSubmit(
                      undefined,
                      showArabicText
                        ? `اشرح لي بمثال مبسط نقطة: ${activeTurn.chapterTitleAr}`
                        : `Explique-moi avec un exemple simple : ${activeTurn.chapterTitleFr}`
                    )
                  }
                  disabled={isAsking}
                  className="text-xs font-semibold text-violet-700 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 border border-violet-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {showArabicText ? 'مثال على هذا المحور' : 'Exemple sur ce chapitre'}
                </button>
              )}
            </div>

            <form
              onSubmit={(e) => void handleAskSubmit(e)}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
            >
              <input
                type="text"
                data-testid="podcast-ask-input"
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder={dict.podcastAskPlaceholder}
                aria-label={dict.podcastAskTitle}
                className="flex-1 bg-slate-50 focus:bg-white border border-slate-200 focus:border-violet-500 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none"
              />
              <button
                type="submit"
                data-testid="podcast-ask-submit-btn"
                disabled={isAsking || !askInput.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isAsking ? dict.podcastAsking : dict.podcastAskBtn}</span>
              </button>
            </form>

            {askError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {askError}
              </div>
            )}

            {qaList.length === 0 ? (
              <p className="text-xs text-slate-500">{dict.podcastAskEmptyHint}</p>
            ) : (
              <div className="space-y-3">
                {qaList.map((item) => (
                  <div
                    key={item.id}
                    data-testid="podcast-qa-item"
                    className="rounded-2xl border border-violet-200/80 bg-violet-50/40 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-violet-900" dir="auto">
                        {item.question}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSpeakReply(item)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:text-violet-900 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{dict.podcastAskReadReply}</span>
                      </button>
                    </div>
                    <p
                      className="text-xs sm:text-sm text-slate-700 leading-relaxed"
                      dir={showArabicText ? 'rtl' : 'ltr'}
                    >
                      {showArabicText ? item.answerAr : item.answerFr}
                    </p>
                    {item.codeOrFormula && (
                      <pre
                        className="text-xs font-mono text-emerald-200 bg-[#0F1622] rounded-xl px-3 py-2 overflow-x-auto"
                        dir="ltr"
                      >
                        <code>{item.codeOrFormula}</code>
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </motion.div>
  );
};
