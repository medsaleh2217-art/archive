import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UiLang } from '../types';
import type { Td2Exercise, Td2MethodSolution, Td2MethodStep } from '../data/pythonTd2Data';
import { pickBestArabicVoice, prepareArabicTextForSpeech } from '../utils/arabicNarration';

interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  textAr: string;
  textFr?: string;
  viaVoice?: boolean;
  changedCodeSnippet?: string;
  predictedOutput?: string;
  followUpWhatIfs?: string[];
  lineRef?: number;
}

interface PythonTd2TutorChatProps {
  exercise: Td2Exercise;
  method: Td2MethodSolution;
  activeStep: Td2MethodStep;
  uiLang: UiLang;
  onPauseVideo?: () => void;
  className?: string;
}

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const ERROR_OUTPUT_RE =
  /\b(NameError|SyntaxError|TypeError|ValueError|ZeroDivisionError|AttributeError|IndexError|KeyError|IndentationError)\b/i;

export const PythonTd2TutorChat: React.FC<PythonTd2TutorChatProps> = ({
  exercise,
  method,
  activeStep,
  uiLang,
  onPauseVideo,
  className = '',
}) => {
  const isAr = uiLang === 'ar';
  const [messagesByMethod, setMessagesByMethod] = useState<Record<string, TutorMessage[]>>({});
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceRepliesEnabled, setVoiceRepliesEnabled] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const userWantsListeningRef = useRef<boolean>(false);
  const accumulatedTranscriptRef = useRef<string>('');
  const liveTranscriptRef = useRef<string>('');
  const restartTimerRef = useRef<number | null>(null);
  const composedViaVoiceRef = useRef<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const speechSessionRef = useRef<number>(0);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const ttsServerFallbackRef = useRef<boolean>(false);
  const sendQuestionRef = useRef<(q: string, viaVoice?: boolean) => Promise<void>>(async () => {});

  const messages = messagesByMethod[method.id] ?? [];
  const micSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const stopSpeech = () => {
    speechSessionRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setSpeakingId(null);
  };

  const stopListening = (clearDraft = false) => {
    userWantsListeningRef.current = false;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setLiveTranscript('');
    liveTranscriptRef.current = '';
    if (clearDraft) {
      accumulatedTranscriptRef.current = '';
      composedViaVoiceRef.current = false;
      setInput('');
    }
  };

  useEffect(
    () => () => {
      stopSpeech();
      stopListening();
    },
    [],
  );

  useEffect(() => {
    setErrorMsg(null);
    stopSpeech();
    stopListening();
  }, [method.id]);

  useEffect(() => {
    if (messages.length > 0) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, loading]);

  const quickChips = useMemo(() => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    if (lastAssistant?.followUpWhatIfs && lastAssistant.followUpWhatIfs.length > 0) {
      return lastAssistant.followUpWhatIfs.slice(0, 4);
    }
    const stepQuestions = (activeStep.whatIfsAr ?? []).map((w) => w.question);
    const methodQuestions = method.suggestedQuestionsAr ?? [];
    const seen = new Set<string>();
    const combined: string[] = [];
    for (const q of [...stepQuestions, ...methodQuestions]) {
      const trimmed = q.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      combined.push(trimmed);
      if (combined.length >= 4) break;
    }
    return combined;
  }, [messages, activeStep.whatIfsAr, method.suggestedQuestionsAr]);

  const speakReply = (msg: TutorMessage) => {
    stopSpeech();
    stopListening();
    onPauseVideo?.();

    const rawText = isAr ? msg.textAr : msg.textFr || msg.textAr;
    const textToSpeak = isAr ? prepareArabicTextForSpeech(rawText) : rawText;
    if (!textToSpeak.trim()) return;

    const mySession = speechSessionRef.current;
    const cacheKey = `${msg.id}:${isAr ? 'ar' : 'fr'}`;

    const playWithBrowserSpeech = () => {
      if (mySession !== speechSessionRef.current) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeakingId(null);
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(textToSpeak);
        utter.lang = isAr ? 'ar-SA' : 'fr-FR';
        utter.rate = isAr ? 0.94 : 1.0;
        if (isAr) {
          const best = pickBestArabicVoice(window.speechSynthesis.getVoices());
          if (best) utter.voice = best;
        }
        utter.onstart = () => {
          if (mySession !== speechSessionRef.current) return;
          setSpeakingId(msg.id);
        };
        utter.onend = () => {
          if (mySession !== speechSessionRef.current) return;
          setSpeakingId(null);
        };
        utter.onerror = () => {
          if (mySession !== speechSessionRef.current) return;
          setSpeakingId(null);
        };
        setSpeakingId(msg.id);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeakingId(null);
      }
    };

    const playAudioUrl = (url: string) => {
      if (mySession !== speechSessionRef.current) return;
      const audio = new Audio(url);
      audioRef.current = audio;
      setSpeakingId(msg.id);
      audio.onended = () => {
        if (mySession !== speechSessionRef.current) return;
        setSpeakingId(null);
      };
      audio.onerror = () => {
        if (mySession !== speechSessionRef.current) return;
        playWithBrowserSpeech();
      };
      audio.play().catch(() => {
        if (mySession !== speechSessionRef.current) return;
        playWithBrowserSpeech();
      });
    };

    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) {
      playAudioUrl(cached);
      return;
    }

    if (ttsServerFallbackRef.current) {
      playWithBrowserSpeech();
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setSpeakingId(msg.id);

    fetch('/api/ai/python-narration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: textToSpeak, lang: isAr ? 'ar' : 'fr' }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mySession !== speechSessionRef.current) return;
        if (data && typeof data.audioUrl === 'string' && data.audioUrl) {
          audioCacheRef.current.set(cacheKey, data.audioUrl);
          playAudioUrl(data.audioUrl);
          return;
        }
        if (data && data.fallback === 'speech_synthesis') {
          ttsServerFallbackRef.current = true;
        }
        playWithBrowserSpeech();
      })
      .catch((err) => {
        if (err && err.name === 'AbortError') return;
        if (mySession !== speechSessionRef.current) return;
        playWithBrowserSpeech();
      });
  };

  const toggleSpeakMessage = (msg: TutorMessage) => {
    if (speakingId === msg.id) {
      stopSpeech();
      return;
    }
    speakReply(msg);
  };

  const sendQuestion = async (rawQuestion: string, viaVoice = false) => {
    const clean = rawQuestion.trim();
    if (!clean || loading) return;

    setErrorMsg(null);
    stopSpeech();
    stopListening(false);
    accumulatedTranscriptRef.current = '';
    composedViaVoiceRef.current = false;
    onPauseVideo?.();
    setInput('');

    const userMsg: TutorMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      textAr: clean,
      viaVoice,
      lineRef: activeStep.activeLine,
    };

    const currentHistory = [...messages, userMsg];
    setMessagesByMethod((prev) => ({
      ...prev,
      [method.id]: currentHistory,
    }));
    setLoading(true);

    try {
      const res = await fetch('/api/ai/td2-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exercise: {
            number: exercise.number,
            titleAr: exercise.titleAr,
            statementAr: exercise.statementAr,
            exampleInput: exercise.exampleInput,
            exampleOutput: exercise.exampleOutput,
          },
          method: {
            titleAr: method.titleAr,
            codeLines: method.codeLines,
          },
          activeStep: {
            phase: activeStep.phase,
            activeLine: activeStep.activeLine,
            headlineAr: activeStep.headlineAr,
            whyAr: activeStep.whyAr,
          },
          question: clean,
          history: currentHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.textAr,
          })),
          uiLang,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.reply) {
        throw new Error(
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : isAr
              ? 'تعذر الحصول على إجابة الأستاذ الآن، حاول مرة أخرى.'
              : 'Impossible de contacter le professeur IA pour le moment.',
        );
      }

      const replyMsg: TutorMessage = {
        id: data.reply.id || `a_${Date.now()}`,
        role: 'assistant',
        textAr: String(data.reply.answerAr || ''),
        textFr: String(data.reply.answerFr || ''),
        changedCodeSnippet: data.reply.changedCodeSnippet,
        predictedOutput: data.reply.predictedOutput,
        followUpWhatIfs: Array.isArray(data.reply.followUpWhatIfs)
          ? data.reply.followUpWhatIfs
          : [],
      };

      setMessagesByMethod((prev) => ({
        ...prev,
        [method.id]: [...(prev[method.id] ?? []), replyMsg],
      }));

      // Match ChatGPT behavior strictly:
      // - If student SPOKE via mic (viaVoice = true) -> respond with BOTH live voice + written transcript
      // - If student TYPED or clicked a text chip (viaVoice = false) -> respond with TEXT ONLY
      if (viaVoice && voiceRepliesEnabled) {
        window.setTimeout(() => speakReply(replyMsg), 60);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isAr
            ? 'حدث خطأ أثناء الاتصال بالأستاذ الذكي.'
            : 'Erreur de connexion avec le professeur IA.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Always point ref to the latest sendQuestion for SpeechRecognition callbacks
  useEffect(() => {
    sendQuestionRef.current = sendQuestion;
  });

  const startRecognitionInstance = () => {
    if (!userWantsListeningRef.current) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = isAr ? 'ar-SA' : 'fr-FR';
    // Continuous mode: NEVER cut off or auto-send when the student pauses to think or breathe!
    rec.continuous = true;
    rec.interimResults = true;

    let sessionFinal = '';

    rec.onstart = () => {
      if (!userWantsListeningRef.current) {
        try {
          rec.abort();
        } catch {
          // ignore
        }
        return;
      }
      setIsListening(true);
    };

    rec.onresult = (event: BrowserSpeechRecognitionEvent) => {
      if (!userWantsListeningRef.current) return;
      let interim = '';
      let finalSinceStart = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        const piece = res[0]?.transcript || '';
        if (res.isFinal) {
          finalSinceStart += `${piece} `;
        } else {
          interim += piece;
        }
      }
      sessionFinal = finalSinceStart.trim();
      const base = accumulatedTranscriptRef.current.trim();
      const combined = [base, sessionFinal, interim.trim()].filter(Boolean).join(' ');
      liveTranscriptRef.current = combined;
      setLiveTranscript(combined);
      setInput(combined);
      composedViaVoiceRef.current = true;
    };

    rec.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        userWantsListeningRef.current = false;
        setErrorMsg(
          isAr
            ? 'يرجى السماح بالوصول إلى الميكروفون للتحدث مع الأستاذ بالصوت.'
            : 'Veuillez autoriser le microphone pour parler au professeur.',
        );
        setIsListening(false);
        setLiveTranscript('');
        recognitionRef.current = null;
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        // Keep accumulated text intact and let user continue or send manually
        setErrorMsg(
          isAr
            ? 'تعذر التقاط جزء من الصوت، يمكنك إكمال الحديث أو الضغط لإرسال ما كُتب.'
            : 'Audio partiel non reconnu, continuez ou envoyez le texte.',
        );
      }
    };

    rec.onend = () => {
      if (sessionFinal) {
        accumulatedTranscriptRef.current = [
          accumulatedTranscriptRef.current.trim(),
          sessionFinal,
        ]
          .filter(Boolean)
          .join(' ');
        sessionFinal = '';
      }
      recognitionRef.current = null;

      // If user has NOT clicked Stop/Send or Cancel, silently keep listening after silence!
      if (userWantsListeningRef.current) {
        if (restartTimerRef.current !== null) {
          window.clearTimeout(restartTimerRef.current);
        }
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null;
          if (userWantsListeningRef.current) {
            startRecognitionInstance();
          }
        }, 180);
        return;
      }

      setIsListening(false);
      setLiveTranscript('');
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      userWantsListeningRef.current = false;
      setIsListening(false);
      setErrorMsg(
        isAr
          ? 'تعذر تشغيل الميكروفون حالياً، يمكنك الكتابة مباشرةً.'
          : 'Impossible de démarrer le microphone.',
      );
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      // Explicit user click to stop recording AND send their complete message!
      const captured = (
        liveTranscriptRef.current ||
        input ||
        accumulatedTranscriptRef.current
      ).trim();
      stopListening(false);
      if (captured) {
        void sendQuestionRef.current(captured, true);
      } else {
        composedViaVoiceRef.current = false;
      }
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMsg(
        isAr
          ? 'متصفحك لا يدعم الإدخال الصوتي المباشر، يمكنك الكتابة هنا مباشرةً.'
          : 'La dictée vocale n’est pas prise en charge par ce navigateur.',
      );
      return;
    }

    setErrorMsg(null);
    stopSpeech();
    onPauseVideo?.();
    accumulatedTranscriptRef.current = input.trim();
    liveTranscriptRef.current = input.trim();
    setLiveTranscript(input.trim());
    composedViaVoiceRef.current = true;
    userWantsListeningRef.current = true;
    startRecognitionInstance();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const shouldReplyByVoice = isListening || composedViaVoiceRef.current;
    const textToSend = (isListening ? liveTranscriptRef.current || input : input).trim();
    if (!textToSend) return;
    stopListening(false);
    void sendQuestion(textToSend, shouldReplyByVoice);
  };

  const handleReset = () => {
    stopSpeech();
    stopListening(true);
    setErrorMsg(null);
    setMessagesByMethod((prev) => ({
      ...prev,
      [method.id]: [],
    }));
  };

  const handleToggleVoiceReplies = () => {
    setVoiceRepliesEnabled((prev) => {
      const next = !prev;
      if (!next) stopSpeech();
      return next;
    });
  };

  return (
    <section
      data-testid="python-td2-tutor-chat"
      dir={isAr ? 'rtl' : 'ltr'}
      className={`bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition-all ${className}`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-white truncate flex items-center gap-1.5">
              <span>
                {isAr
                  ? 'ناقش الأستاذ الذكي · بالصوت والكتابة معاً'
                  : 'Discuter avec le Professeur IA · Voix & Texte'}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            </h3>
            <p className="text-[11px] text-slate-300 truncate flex items-center gap-1.5">
              <span>
                {isAr
                  ? `التمرين ${exercise.number} · ${method.labelAr}${activeStep.activeLine ? ` · السطر ${activeStep.activeLine}` : ''}`
                  : `Exercice ${exercise.number} · ${method.labelFr}${activeStep.activeLine ? ` · Ligne ${activeStep.activeLine}` : ''}`}
              </span>
              {speakingId && (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {isAr ? 'يتحدث الآن' : 'En cours...'}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Voice Replies Toggle (only affects spoken questions — typed questions always get text replies) */}
          <button
            type="button"
            data-testid="python-td2-tutor-autospeak"
            aria-pressed={voiceRepliesEnabled}
            onClick={handleToggleVoiceReplies}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
              voiceRepliesEnabled
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title={
              isAr
                ? 'تكتب ← يردّ كتابياً · تتكلم ← يردّ بالصوت والكتابة معاً'
                : 'Écrit → texte · Voix → voix + texte'
            }
          >
            {voiceRepliesEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>
              {isAr
                ? voiceRepliesEnabled
                  ? 'الرد مطابق للوضع'
                  : 'كتابة فقط'
                : voiceRepliesEnabled
                  ? 'Mode auto (Voix/Texte)'
                  : 'Texte seul'}
            </span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isAr ? 'محادثة جديدة' : 'Nouveau'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Conversation Area */}
      <div className="p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 px-4 py-3.5 flex items-start gap-3">
            <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed text-slate-700">
              <p className="font-bold text-slate-900">
                {isAr
                  ? 'إذا كتبت يردّ عليك الأستاذ كتابياً، وإذا تحدّثت يردّ عليك بالكلام والكتابة معاً!'
                  : 'Écrivez → réponse texte · Parlez → réponse vocale + texte !'}
              </p>
              <p>
                {isAr
                  ? 'عند الضغط على «تحدّث» لن يقاطعك ولن يُرسل عند السكوت — تكلّم على راحتك ثم اضغط الزر نفسه أو «إرسال» عندما تنتهي.'
                  : 'En mode micro, il ne vous coupe jamais pendant une pause — cliquez à nouveau pour envoyer quand vous avez terminé.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto px-0.5">
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl rounded-ts-sm bg-slate-900 text-white px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300 mb-0.5">
                        {msg.viaVoice && <Mic className="w-3 h-3 text-emerald-300" />}
                        <span>
                          {isAr ? 'أنت' : 'Vous'}
                          {msg.lineRef ? ` · ${isAr ? `السطر ${msg.lineRef}` : `Ligne ${msg.lineRef}`}` : ''}
                        </span>
                      </span>
                      {msg.textAr}
                    </div>
                  </div>
                );
              }

              const isErrorOutput = Boolean(
                msg.predictedOutput && ERROR_OUTPUT_RE.test(msg.predictedOutput),
              );
              const isSpeaking = speakingId === msg.id;

              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[92%] rounded-2xl rounded-te-sm bg-emerald-50/70 border border-emerald-200 px-3.5 py-3 space-y-2.5 text-xs sm:text-[13px] text-slate-800 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-800">
                        <Bot className="w-3.5 h-3.5" />
                        <span>{isAr ? 'الأستاذ' : 'Professeur'}</span>
                        {isSpeaking && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSpeakMessage(msg)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                          isSpeaking
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                        <span>{isSpeaking ? (isAr ? 'إيقاف الصوت' : 'Stop') : (isAr ? 'أعد الاستماع' : 'Écouter')}</span>
                      </button>
                    </div>

                    <p className="leading-relaxed whitespace-pre-wrap">
                      {isAr ? msg.textAr : msg.textFr || msg.textAr}
                    </p>

                    {msg.changedCodeSnippet && (
                      <pre
                        dir="ltr"
                        className="rounded-lg bg-slate-900 text-slate-100 px-3 py-2 font-mono text-[11px] sm:text-xs overflow-x-auto leading-relaxed"
                      >
                        {msg.changedCodeSnippet}
                      </pre>
                    )}

                    {msg.predictedOutput && (
                      <div
                        dir="ltr"
                        className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] sm:text-xs ${
                          isErrorOutput
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : 'bg-white border-emerald-300 text-emerald-900'
                        }`}
                      >
                        <span className="block text-[9px] uppercase font-bold opacity-75 mb-0.5">
                          {isErrorOutput
                            ? isAr
                              ? 'النتيجة / الخطأ المتوقع'
                              : 'Erreur attendue'
                            : isAr
                              ? 'الناتج المتوقع'
                              : 'Sortie attendue'}
                        </span>
                        <span className="font-bold whitespace-pre-wrap break-words">
                          {msg.predictedOutput}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-end">
                <div className="rounded-2xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  <span>
                    {isAr
                      ? 'الأستاذ يجهّز لك الشرح الصوتي والمكتوب...'
                      : 'Le professeur prépare sa réponse audio et texte...'}
                  </span>
                </div>
              </div>
            )}
            <div ref={listEndRef} />
          </div>
        )}

        {/* Live Voice Listening Banner */}
        {isListening && (
          <div
            data-testid="python-td2-tutor-listening"
            className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs text-rose-800 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
              <span className="font-bold truncate">
                {liveTranscript
                  ? liveTranscript
                  : isAr
                    ? 'يسجّل الآن دون مقاطعة... اضغط «أوقف وأرسل» عند الانتهاء'
                    : 'Enregistrement continu... cliquez sur Stop & Envoyer'}
              </span>
            </div>
            <button
              type="button"
              data-testid="python-td2-tutor-cancel-mic"
              onClick={() => stopListening(true)}
              className="text-[11px] font-extrabold text-rose-700 hover:underline shrink-0 cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Annuler'}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Quick 1-click "What if?" suggestion chips */}
        {quickChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => void sendQuestion(chip, false)}
                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Input Form: Simultaneous Voice Mic + Text Input + Send */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <button
            type="button"
            data-testid="python-td2-tutor-mic"
            aria-pressed={isListening}
            aria-label={isAr ? (isListening ? 'إيقاف التسجيل وإرسال الرسالة' : 'بدء التحدث بالصوت مع الأستاذ') : 'Parler au professeur'}
            title={
              micSupported
                ? isAr
                  ? isListening
                    ? 'اضغط هنا لإيقاف التسجيل وإرسال سؤالك للأستاذ'
                    : 'ابدأ التحدث بالصوت (لا يرسل حتى تضغط مجدداً)'
                  : 'Parler au micro'
                : isAr
                  ? 'الميكروفون غير مدعوم في هذا المتصفح'
                  : 'Micro non disponible'
            }
            disabled={loading}
            onClick={handleToggleMic}
            className={`inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl border text-xs font-extrabold transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
              isListening
                ? 'bg-rose-600 border-rose-600 text-white shadow-sm animate-pulse'
                : micSupported
                  ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white'
                  : 'bg-slate-200 border-slate-300 text-slate-500'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {isListening ? (isAr ? 'أوقف وأرسل' : 'Envoyer') : (isAr ? 'تحدّث' : 'Parler')}
            </span>
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => {
              const nextVal = e.target.value;
              setInput(nextVal);
              if (!isListening) {
                composedViaVoiceRef.current = false;
              }
            }}
            data-testid="python-td2-tutor-input"
            disabled={loading}
            placeholder={
              isAr
                ? 'اكتب سؤالك (يردّ كتابياً) أو اضغط «تحدّث» (يردّ بالصوت والكتابة)...'
                : 'Écrivez (réponse texte) ou cliquez sur « Parler » (voix + texte)...'
            }
            className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-slate-900 focus:outline-none text-xs sm:text-sm text-slate-900 placeholder:text-slate-400"
          />

          <button
            type="submit"
            data-testid="python-td2-tutor-send"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-amber-300 disabled:text-slate-500 text-xs font-extrabold transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isAr ? 'اسأل' : 'Envoyer'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
