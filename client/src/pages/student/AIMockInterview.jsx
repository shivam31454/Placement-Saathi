import React, { Component, Suspense, lazy, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Square,
} from 'lucide-react';
import api from '../../services/api';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  ThemeToggle,
  Window,
  useConfirm,
  useToast,
} from '../../components/ui';
import useLipSync from '../../hooks/useLipSync';

const InterviewerAvatar = lazy(() =>
  import('../../components/interview/InterviewerAvatar').then((mod) => {
    if (import.meta.env.DEV) {
      console.info('[DIAG 1] Lazy chunk InterviewerAvatar resolved');
    }
    return mod;
  })
);

const VIEW_MODE_KEY = 'mock_view_mode';

const getInitialViewMode = () => {
  if (typeof window === 'undefined') return '3d';
  return localStorage.getItem(VIEW_MODE_KEY) === 'simple' ? 'simple' : '3d';
};

class LazyAvatarBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[AIMockInterview] Failed to load 3D avatar chunk:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
          <div
            className={`w-28 h-28 rounded-full border-2 bg-panel-2 flex items-center justify-center transition-colors ${this.props.ringClass}`}
          >
            <span className="font-mono text-3xl font-bold text-ink">
              {this.props.name.charAt(0)}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="font-mono text-[11px] text-muted">
              3d unavailable, using simple view
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onRetry?.();
              }}
            >
              Retry
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PERSONAS = [
  {
    id: 'male',
    name: 'David',
    role: 'Technical interviewer',
    focus: 'DSA, system fundamentals, and project architecture follow-ups.',
    filename: 'persona.david',
  },
  {
    id: 'female',
    name: 'Sarah',
    role: 'Senior HR manager',
    focus: 'Behavioral clarity, ownership stories, and situational judgment.',
    filename: 'persona.sarah',
  },
];

const WAVE_BAR_COUNT = 18;

const formatElapsed = (timestamp, sessionStart) => {
  if (!timestamp || !sessionStart) return '00:00';
  const diffSec = Math.max(0, Math.floor((new Date(timestamp).getTime() - sessionStart) / 1000));
  const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

const AIMockInterview = () => {
  const { toast } = useToast();
  const confirm = useConfirm();

  const [isStarted, setIsStarted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [micError, setMicError] = useState('');
  const [aiError, setAiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedGender, setSelectedGender] = useState(null); // 'male' or 'female'
  const [sessionStartMs, setSessionStartMs] = useState(null);
  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [isGreeting, setIsGreeting] = useState(false);
  const [avatarRetryKey, setAvatarRetryKey] = useState(0);

  const lipSync = useLipSync();
  const lipSyncDriveUtterance = lipSync.driveFromUtterance;
  const lipSyncStop = lipSync.stop;
  const greetingTimerRef = useRef(null);
  const micDeniedRef = useRef(false);

  const isStartedRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const isLoadingRef = useRef(false);
  const latestInputTextRef = useRef('');
  const silenceTimerRef = useRef(null);
  const handleSendMessageRef = useRef(null);
  const selectedGenderRef = useRef(null);

  useEffect(() => { isStartedRef.current = isStarted; }, [isStarted]);
  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
  useEffect(() => { isLoadingRef.current = isLoading; }, [isLoading]);
  useEffect(() => { latestInputTextRef.current = inputText; }, [inputText]);
  useEffect(() => { selectedGenderRef.current = selectedGender; }, [selectedGender]);

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [videoBlob, setVideoBlob] = useState(null);
  const [showPlayback, setShowPlayback] = useState(false);
  const [permissionError, setPermissionError] = useState(null);

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const streamRef = useRef(null);

  const videoUrl = useMemo(() => {
    if (!videoBlob) return '';
    return URL.createObjectURL(videoBlob);
  }, [videoBlob]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const stopMediaStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    const synth = synthRef.current;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          finalTranscript += event.results[i][0].transcript;
        }
        setInputText(finalTranscript);
        setMicError('');

        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          if (latestInputTextRef.current.trim() && isStartedRef.current && !isLoadingRef.current) {
            handleSendMessageRef.current?.(null, latestInputTextRef.current);
          }
        }, 5000);
      };

      recognitionRef.current.onend = () => {
        if (
          isStartedRef.current &&
          !isSpeakingRef.current &&
          !isLoadingRef.current &&
          !micDeniedRef.current
        ) {
          try {
            recognitionRef.current.start();
          } catch {
            // Recognition already active
          }
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          micDeniedRef.current = true;
          setMicError('Microphone permission denied.');
          setIsListening(false);
        }
      };
    } else {
      setMicError('Speech recognition not supported in this browser.');
    }

    return () => {
      stopMediaStream();
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (greetingTimerRef.current) clearTimeout(greetingTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors during cleanup
        }
      }
      lipSyncStop();
      if (synth) synth.cancel();
    };
  }, [stopMediaStream, lipSyncStop]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        setVideoBlob(blob);
        setShowPlayback(true);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setPermissionError(null);
    } catch (err) {
      console.error('Error accessing media devices:', err);
      setPermissionError('Camera/microphone access denied. Session recording is disabled.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopMediaStream();
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speak = useCallback((text, genderOverride) => {
    const synth = synthRef.current;
    if (!synth) return;

    const activeGender = genderOverride || selectedGenderRef.current;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();

    let preferredVoice;
    if (activeGender === 'male') {
      preferredVoice = voices.find(
        (voice) =>
          voice.name.includes('Google US English') ||
          voice.name.includes('David') ||
          voice.name.includes('Male')
      );
    } else {
      preferredVoice = voices.find(
        (voice) =>
          voice.name.includes('Google US English') ||
          voice.name.includes('Samantha') ||
          voice.name.includes('Zira') ||
          voice.name.includes('Female')
      );
    }

    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.onstart = () => {
      setIsSpeaking(true);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore if already stopped
        }
      }
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      if (isStartedRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch {
          // Ignore if already started
        }
      }
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      if (isStartedRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch {
          // Ignore if already started
        }
      }
    };

    lipSyncDriveUtterance(utterance, text);
    synth.speak(utterance);
  }, [lipSyncDriveUtterance]);

  const addMessage = useCallback((sender, text) => {
    setMessages((prev) => [...prev, { sender, text, timestamp: new Date() }]);
  }, []);

  const startInterview = async (gender) => {
    const chosenGender = gender || selectedGender || 'male';
    setSelectedGender(chosenGender);
    selectedGenderRef.current = chosenGender;
    setMessages([]);
    setSessionStartMs(Date.now());
    setIsStarted(true);
    isStartedRef.current = true;
    setIsGreeting(true);
    if (greetingTimerRef.current) clearTimeout(greetingTimerRef.current);
    greetingTimerRef.current = setTimeout(() => setIsGreeting(false), 2200);

    startRecording();

    const greeting =
      "Hello! I'm your AI Interviewer. I'm ready when you are. Please introduce yourself.";
    addMessage('ai', greeting);
    speak(greeting, chosenGender);
  };

  const endInterview = () => {
    setIsStarted(false);
    isStartedRef.current = false;
    setIsListening(false);
    setIsSpeaking(false);
    setIsGreeting(false);
    if (greetingTimerRef.current) clearTimeout(greetingTimerRef.current);
    stopRecording();
    setSelectedGender(null);
    setAiError('');
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    lipSyncStop();
    if (synthRef.current) synthRef.current.cancel();
    toast({
      title: 'Interview session ended',
      description: isRecording ? 'Preparing video playback.' : 'Transcript retained below.',
      variant: 'info',
    });
  };

  const handleConfirmEnd = async () => {
    const ok = await confirm({
      title: 'End interview session',
      description: 'Stop recording and close the current AI interview session?',
      confirmLabel: 'End session',
      cancelLabel: 'Continue',
      variant: 'danger',
    });
    if (ok) endInterview();
  };

  const handleSendMessage = useCallback(
    async (e, forceText = null) => {
      e?.preventDefault();
      const msgToSend = forceText || inputText;
      if (!msgToSend.trim()) return;

      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

      addMessage('user', msgToSend);
      setInputText('');
      setIsListening(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }

      setAiError('');
      setIsLoading(true);

      try {
        const response = await api.post('/ai/interview', {
          history: messages,
          message: msgToSend,
        });

        const aiResponse = response.data.response;
        addMessage('ai', aiResponse);
        speak(aiResponse);
      } catch (error) {
        console.error('AI API Error:', error);
        const status = error.response?.status;
        const retryAfter = error.response?.data?.retryAfter;
        let errorMsg =
          error.response?.data?.error ||
          "I'm having trouble connecting right now. You can keep typing your answer and retry shortly.";

        if (status === 429) {
          errorMsg = retryAfter
            ? `AI rate limit reached. Please retry in ${retryAfter} seconds.`
            : error.response?.data?.error || 'Too many requests right now. Please wait a moment before sending your next reply.';
        } else if (status === 503) {
          errorMsg =
            error.response?.data?.error ||
            'AI is temporarily unavailable. You can still type notes in the transcript and try again shortly.';
        }

        setAiError(errorMsg);
        addMessage('ai', errorMsg);
        toast({
          title: status === 429 ? 'AI rate limit reached' : 'AI temporarily unavailable',
          description: errorMsg,
          variant: status === 429 ? 'warn' : 'danger',
        });
      } finally {
        setIsLoading(false);
      }
    },
    [addMessage, inputText, messages, speak, toast]
  );

  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  const toggleMic = () => {
    if (!recognitionRef.current) {
      setMicError('Speech recognition initialization failed.');
      return;
    }

    if (!isListening) {
      try {
        micDeniedRef.current = false;
        if (!inputText) setInputText('');
        recognitionRef.current.start();
        setIsListening(true);
        setMicError('');
      } catch (e) {
        console.error('Failed to start recording', e);
        if (e.message?.includes('already started')) {
          setIsListening(true);
        }
      }
    } else {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleViewMode = () => {
    setViewMode((prev) => {
      const next = prev === '3d' ? 'simple' : '3d';
      localStorage.setItem(VIEW_MODE_KEY, next);
      return next;
    });
  };

  const activePersona = PERSONAS.find((p) => p.id === selectedGender) || PERSONAS[0];

  const stageState = isSpeaking
    ? { mode: 'speaking', label: 'speaking', ring: 'border-accent ring-2 ring-accent/40', badge: 'accent', waveClass: 'is-speaking' }
    : isLoading
    ? { mode: 'thinking', label: 'thinking', ring: 'border-warn ring-2 ring-warn/40', badge: 'warn', waveClass: 'is-thinking' }
    : isListening
    ? { mode: 'listening', label: 'listening to you', ring: 'border-good ring-2 ring-good/40', badge: 'good', waveClass: 'is-listening' }
    : { mode: 'ready', label: 'ready', ring: 'border-line', badge: 'neutral', waveClass: '' };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Minimal Studio Top Row */}
      <header aria-label="Studio topbar" className="sticky top-0 z-40 min-h-[48px] bg-[var(--bg)] border-b border-line px-4 sm:px-6 pt-[env(safe-area-inset-top,0px)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-line bg-panel-2 font-mono text-xs text-muted hover:text-ink hover:border-accent transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>&lt; dashboard</span>
          </Link>
          <h1 className="font-sans text-base sm:text-lg font-bold text-ink truncate">
            AI Mock Interview
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isRecording && (
            <Badge variant="bad">
              <span className="w-2 h-2 rounded-full bg-bad" aria-hidden="true" />
              recording on
            </Badge>
          )}
          <ThemeToggle variant="inline" />
        </div>
      </header>

      <main className="flex-1 max-w-content w-full mx-auto px-4 sm:px-6 py-4 lg:py-2.5 flex flex-col gap-3">
        {permissionError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-bad-soft border border-bad text-bad font-mono text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{permissionError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Left Stage / Persona Selection */}
          <div className="lg:col-span-7 flex flex-col">
            {!isStarted ? (
              <Window filename="interviewer.select" className="flex-1">
                <div className="mb-6">
                  <p className="font-mono text-xs text-accent mb-1">// studio setup</p>
                  <h2 className="font-sans text-xl font-bold text-ink">
                    Choose your interviewer
                  </h2>
                  <p className="font-sans text-sm text-muted mt-1">
                    Select an interviewer to start voice recognition and session recording.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PERSONAS.map((persona) => (
                    <Window
                      key={persona.id}
                      filename={persona.filename}
                      className="shadow-none"
                    >
                      <div className="flex flex-col h-full gap-4">
                        <div className="flex items-center gap-3.5">
                          <Avatar name={persona.name} size="lg" />
                          <div>
                            <h3 className="font-sans text-lg font-bold text-ink">
                              {persona.name}
                            </h3>
                            <p className="font-mono text-xs text-accent">{persona.role}</p>
                          </div>
                        </div>
                        <p className="font-sans text-sm text-muted flex-1">
                          {persona.focus}
                        </p>
                        <Button
                          onClick={() => startInterview(persona.id)}
                          icon={Play}
                          className="w-full"
                        >
                          Start interview
                        </Button>
                      </div>
                    </Window>
                  ))}
                </div>
              </Window>
            ) : (
              <Window
                filename="interview.stage"
                className="flex-1 flex flex-col"
                bodyClassName="flex-1 flex flex-col items-center justify-between py-2.5 px-4 sm:px-5 text-center gap-2"
                headerRight={
                  <Badge variant={stageState.badge}>{stageState.label}</Badge>
                }
              >
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-line bg-panel-2 p-0.5" role="group" aria-label="Switch interviewer persona">
                    {PERSONAS.map((persona) => {
                      const isActive = activePersona.id === persona.id;
                      return (
                        <button
                          key={persona.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => {
                            setSelectedGender(persona.id);
                            selectedGenderRef.current = persona.id;
                          }}
                          className={`px-2.5 py-1 rounded-md font-mono text-xs transition-colors ${
                            isActive
                              ? 'bg-panel text-accent font-bold border border-accent/50'
                              : 'text-muted hover:text-ink border border-transparent'
                          }`}
                        >
                          {persona.name}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={toggleViewMode}
                    aria-pressed={viewMode === '3d'}
                    aria-label={viewMode === '3d' ? 'Switch to simple avatar view' : 'Switch to 3D avatar view'}
                    className="px-2.5 py-1 rounded-lg border border-line bg-panel-2 font-mono text-xs text-ink hover:border-accent transition-colors"
                  >
                    view: {viewMode === '3d' ? '3D' : 'simple'}
                  </button>
                </div>

                <div className="w-full flex-1 flex flex-col items-center justify-center">
                  {viewMode === '3d' ? (
                    <div className="relative w-full aspect-[4/5] max-h-[70vh] lg:aspect-auto lg:max-h-none lg:h-[526px]">
                      <div className="absolute inset-0">
                        <LazyAvatarBoundary
                          name={activePersona.name}
                          ringClass={stageState.ring}
                          onRetry={() => setAvatarRetryKey((k) => k + 1)}
                        >
                          <Suspense
                            fallback={
                              <div
                                data-avatar-skeleton="true"
                                className={`w-full h-full rounded-xl border-2 bg-panel-2 p-4 flex flex-col items-center justify-center gap-3 ${stageState.ring}`}
                              >
                                <Skeleton className="w-32 h-32 rounded-full" />
                                <Skeleton className="w-40 h-4" />
                              </div>
                            }
                          >
                            <InterviewerAvatar
                              key={avatarRetryKey}
                              personaId={activePersona.id}
                              name={activePersona.name}
                              stateMode={stageState.mode}
                              isGreeting={isGreeting}
                              lipSync={lipSync}
                              ringClass={stageState.ring}
                            />
                          </Suspense>
                        </LazyAvatarBoundary>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`w-28 h-28 rounded-full border-2 bg-panel-2 flex items-center justify-center my-6 transition-colors ${stageState.ring}`}
                    >
                      <span className="font-mono text-3xl font-bold text-ink">
                        {activePersona.name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="w-full flex flex-col items-center lg:flex-row lg:items-center lg:justify-between gap-2 text-center lg:text-left">
                  <div className="flex flex-col lg:flex-row lg:items-baseline lg:gap-2.5">
                    <h2 className="font-sans text-lg sm:text-xl font-bold text-ink">
                      {activePersona.name}
                    </h2>
                    <p className="font-mono text-xs text-muted">
                      {activePersona.role} · {stageState.label}
                    </p>
                  </div>

                  <div
                    className={`ide-stage-wave ${stageState.waveClass} shrink-0`}
                    aria-hidden="true"
                  >
                    {Array.from({ length: WAVE_BAR_COUNT }).map((_, i) => (
                      <span key={i} />
                    ))}
                  </div>
                </div>
                <p className="font-mono text-[11px] text-muted max-w-sm lg:hidden">
                  Speak naturally or type in the transcript panel. Five seconds of silence submits your spoken answer automatically.
                </p>
              </Window>
            )}
          </div>

          {/* Right Transcript Window */}
          <div className="lg:col-span-5 flex flex-col min-h-[480px] lg:min-h-[560px]">
            <Window
              filename="transcript.log"
              padding="none"
              className="flex-1 flex flex-col"
              bodyClassName="flex-1 flex flex-col min-h-0"
              headerRight={
                isStarted && (
                  <Button
                    variant="danger"
                    size="sm"
                    icon={Square}
                    onClick={handleConfirmEnd}
                  >
                    End session
                  </Button>
                )
              }
            >
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-canvas min-h-[280px] max-h-[420px]">
                {messages.length === 0 ? (
                  <EmptyState
                    eyebrow="// standby"
                    title="Transcript ready"
                    description="Start an interview on the left to record voice responses and AI follow-ups."
                    className="py-8"
                  />
                ) : (
                  messages.map((msg, idx) => {
                    const isUser = msg.sender === 'user';
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-2 mb-1 font-mono text-[11px] text-muted">
                          <span>{isUser ? 'you' : activePersona.name.toLowerCase()}</span>
                          <span>{formatElapsed(msg.timestamp, sessionStartMs)}</span>
                        </div>
                        <div
                          className={`max-w-[85%] px-3.5 py-2.5 rounded-lg border font-sans text-sm leading-relaxed ${
                            isUser
                              ? 'bg-panel-2 border-accent text-ink'
                              : 'bg-panel border-line text-ink'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="p-3.5 bg-panel-2 border-t border-line space-y-2">
                {aiError && (
                  <div
                    role="alert"
                    className="p-2 rounded-lg bg-warn-soft border border-warn text-warn font-mono text-xs flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{aiError}</span>
                  </div>
                )}

                {micError && (
                  <div
                    role="alert"
                    className="p-2 rounded-lg bg-bad-soft border border-bad text-bad font-mono text-xs flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{micError}</span>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="icon"
                    variant={isListening ? 'danger' : 'secondary'}
                    onClick={toggleMic}
                    disabled={!isStarted || isLoading}
                    aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
                    title={isListening ? 'Stop microphone' : 'Start microphone'}
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    )}
                  </Button>

                  <div className="flex-1">
                    <Input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder={isLoading ? 'AI is thinking...' : 'Type your answer...'}
                      aria-label="Interview answer"
                      disabled={!isStarted || isLoading}
                    />
                  </div>

                  <Button
                    type="submit"
                    size="icon"
                    variant="primary"
                    disabled={!inputText.trim() || !isStarted || isLoading}
                    aria-label="Send answer"
                    title="Send answer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </form>
              </div>
            </Window>
          </div>
        </div>
      </main>

      {/* Playback Modal */}
      <Modal
        isOpen={showPlayback && Boolean(videoBlob)}
        onClose={() => setShowPlayback(false)}
        filename="session.playback"
        title="Session playback"
        size="xl"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowPlayback(false)}>
              Close
            </Button>
            {videoUrl && (
              <a
                href={videoUrl}
                download={`interview-session-${new Date().toISOString()}.webm`}
              >
                <Button variant="primary" size="sm" icon={Download}>
                  Download recording
                </Button>
              </a>
            )}
          </>
        }
      >
        <div className="aspect-video bg-canvas border border-line rounded-lg overflow-hidden">
          {videoUrl && (
            <video src={videoUrl} controls className="w-full h-full" />
          )}
        </div>
      </Modal>
    </div>
  );
};

export default AIMockInterview;
