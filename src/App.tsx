/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {BookOpen, History, Sparkles, Calculator} from 'lucide-react';
import {FormEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {HistoryView} from './components/HistoryView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {QuizScreen} from './components/QuizScreen';
import {ResultsScreen} from './components/ResultsScreen';
import {SetupScreen} from './components/SetupScreen';
import {TricksView} from './components/TricksView';
import {TutorDrawer} from './components/TutorDrawer';
import {generateProblem, LEVELS, MODES, OPERATIONS, parseAnswer} from './lib/mathEngine';
import {
  clearHistory,
  computeAggregateStats,
  loadHistory,
  loadSettings,
  saveSessionToHistory,
  saveSettings,
} from './lib/storage';
import type {
  MistakeRecord,
  OperationId,
  Problem,
  SessionRecord,
  TabId,
  TrainerSettings,
} from './types';

type QuizPhase = 'setup' | 'quiz' | 'results';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('train');
  const [settings, setSettings] = useState<TrainerSettings>(() => loadSettings());
  const [history, setHistory] = useState<SessionRecord[]>(() => loadHistory());
  const [opsError, setOpsError] = useState(false);

  // Quiz state
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [currentProblem, setCurrentProblem] = useState<Problem | null>(null);
  const [answerValue, setAnswerValue] = useState('');
  const [acceptingInput, setAcceptingInput] = useState(false);
  const [waitingForNext, setWaitingForNext] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [lastMistake, setLastMistake] = useState<MistakeRecord | null>(null);
  const [lastSession, setLastSession] = useState<SessionRecord | null>(null);

  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [questionSec, setQuestionSec] = useState(0);
  const [blitzLeftSec, setBlitzLeftSec] = useState(60);

  // Tutor drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tutorContext, setTutorContext] = useState<MistakeRecord | null>(null);

  // Mutable refs for accurate timers without drift or stale closures
  const isRunningRef = useRef(false);
  const waitingForNextRef = useRef(false);
  const acceptingInputRef = useRef(false);
  const drawerOpenRef = useRef(false);
  const pausedByDrawerRef = useRef(false);
  const sessionStartRef = useRef(0);
  const questionStartRef = useRef(0);
  const pausedTotalRef = useRef(0);
  const pauseStartRef = useRef(0);
  const answeredRef = useRef(0);
  const correctRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const mistakesRef = useRef<MistakeRecord[]>([]);
  const advanceTimerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const activeMode = useMemo(
    () => MODES.find((m) => m.id === settings.modeId) ?? MODES[0],
    [settings.modeId],
  );

  const aggregateStats = useMemo(() => computeAggregateStats(history), [history]);

  // Persist settings whenever updated
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const clearTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const finishSession = useCallback(() => {
    isRunningRef.current = false;
    waitingForNextRef.current = false;
    acceptingInputRef.current = false;
    clearTimers();

    const s = settingsRef.current;
    const mode = MODES.find((m) => m.id === s.modeId) ?? MODES[0];
    const level = LEVELS.find((l) => l.id === s.levelId) ?? LEVELS[1];

    const totalTimeSec = Math.max(
      0,
      (performance.now() - sessionStartRef.current - pausedTotalRef.current) / 1000,
    );
    const totalAnswered = answeredRef.current;
    const totalCorrect = correctRef.current;
    const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const avgTimeSec = totalAnswered > 0 ? totalTimeSec / totalAnswered : 0;

    const record: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      levelId: level.id,
      levelName: level.name,
      modeId: mode.id,
      modeLabel: mode.label,
      ops: [...s.selectedOps],
      answered: totalAnswered,
      correct: totalCorrect,
      accuracy,
      bestStreak: bestStreakRef.current,
      totalTimeSec,
      avgTimeSec,
      mistakes: [...mistakesRef.current],
    };

    setLastSession(record);
    if (totalAnswered > 0) {
      setHistory(saveSessionToHistory(record));
    }
    setWaitingForNext(false);
    setAcceptingInput(false);
    setPhase('results');
  }, [clearTimers]);

  const nextQuestion = useCallback(() => {
    if (!isRunningRef.current) return;
    const s = settingsRef.current;
    const mode = MODES.find((m) => m.id === s.modeId) ?? MODES[0];

    if (mode.type === 'count' && answeredRef.current >= mode.value) {
      finishSession();
      return;
    }

    const prob = generateProblem(s.levelId, s.selectedOps);
    setCurrentProblem(prob);
    setAnswerValue('');
    setLastFeedback('none');
    setLastMistake(null);
    setWaitingForNext(false);
    setAcceptingInput(true);
    setQuestionSec(0);

    questionStartRef.current = performance.now();
    waitingForNextRef.current = false;
    acceptingInputRef.current = true;

    window.setTimeout(() => {
      if (!s.showNumpad) {
        inputRef.current?.focus();
      }
    }, 20);
  }, [finishSession]);

  const updateTimers = useCallback(() => {
    if (!isRunningRef.current) return;
    const s = settingsRef.current;
    const mode = MODES.find((m) => m.id === s.modeId) ?? MODES[0];
    const isPaused =
      drawerOpenRef.current ||
      (waitingForNextRef.current && mode.type === 'blitz' && s.pauseBlitzOnExplain);

    if (!waitingForNextRef.current && !drawerOpenRef.current) {
      setQuestionSec((performance.now() - questionStartRef.current) / 1000);
    }

    if (mode.type === 'blitz' && !isPaused) {
      const elapsed =
        (performance.now() - sessionStartRef.current - pausedTotalRef.current) / 1000;
      const left = Math.max(0, mode.value - elapsed);
      setBlitzLeftSec(left);
      if (left <= 0) {
        finishSession();
      }
    }
  }, [finishSession]);

  const startSession = useCallback(() => {
    const s = settingsRef.current;
    if (s.selectedOps.length === 0) {
      setOpsError(true);
      return;
    }
    setOpsError(false);
    clearTimers();

    const mode = MODES.find((m) => m.id === s.modeId) ?? MODES[0];
    isRunningRef.current = true;
    waitingForNextRef.current = false;
    acceptingInputRef.current = true;
    answeredRef.current = 0;
    correctRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    mistakesRef.current = [];
    sessionStartRef.current = performance.now();
    pausedTotalRef.current = 0;
    pauseStartRef.current = 0;

    setAnswered(0);
    setCorrect(0);
    setStreak(0);
    setBlitzLeftSec(mode.value);
    setActiveTab('train');
    setPhase('quiz');

    nextQuestion();
    intervalRef.current = window.setInterval(updateTimers, 100);
  }, [clearTimers, nextQuestion, updateTimers]);

  const proceedFromExplanation = useCallback(() => {
    if (!isRunningRef.current || !waitingForNextRef.current) return;
    const s = settingsRef.current;
    const mode = MODES.find((m) => m.id === s.modeId) ?? MODES[0];
    if (mode.type === 'blitz' && s.pauseBlitzOnExplain && !drawerOpenRef.current) {
      if (pauseStartRef.current > 0) {
        pausedTotalRef.current += performance.now() - pauseStartRef.current;
        pauseStartRef.current = 0;
      }
    }
    waitingForNextRef.current = false;
    setWaitingForNext(false);
    nextQuestion();
  }, [nextQuestion]);

  const handleAnswerSubmit = useCallback(
    (e?: FormEvent) => {
      if (e) e.preventDefault();
      if (!isRunningRef.current) return;

      if (waitingForNextRef.current) {
        proceedFromExplanation();
        return;
      }
      if (!acceptingInputRef.current || !currentProblem) return;

      const userVal = parseAnswer(answerValue);
      if (Number.isNaN(userVal)) {
        inputRef.current?.focus();
        return;
      }

      acceptingInputRef.current = false;
      setAcceptingInput(false);
      answeredRef.current += 1;
      setAnswered(answeredRef.current);

      const isCorrect = Math.abs(userVal - currentProblem.answer) < 1e-9;

      if (isCorrect) {
        correctRef.current += 1;
        streakRef.current += 1;
        bestStreakRef.current = Math.max(bestStreakRef.current, streakRef.current);
        setCorrect(correctRef.current);
        setStreak(streakRef.current);
        setLastFeedback('correct');

        advanceTimerRef.current = window.setTimeout(() => {
          if (isRunningRef.current) nextQuestion();
        }, 320);
      } else {
        streakRef.current = 0;
        setStreak(0);

        const mistake: MistakeRecord = {
          question: currentProblem.text,
          userAnswer: userVal,
          correctAnswer: currentProblem.answer,
          explanation: currentProblem.explanation,
          opId: currentProblem.opId,
          opLabel: currentProblem.opLabel,
        };
        mistakesRef.current.push(mistake);
        setLastMistake(mistake);
        setLastFeedback('wrong');

        const s = settingsRef.current;
        const mode = MODES.find((m) => m.id === s.modeId) ?? MODES[0];

        if (s.explainOnError) {
          waitingForNextRef.current = true;
          setWaitingForNext(true);
          if (mode.type === 'blitz' && s.pauseBlitzOnExplain && pauseStartRef.current === 0) {
            pauseStartRef.current = performance.now();
          }
          window.setTimeout(() => {
            nextBtnRef.current?.focus();
          }, 30);
        } else {
          advanceTimerRef.current = window.setTimeout(() => {
            if (isRunningRef.current) nextQuestion();
          }, 900);
        }
      }
    },
    [answerValue, currentProblem, nextQuestion, proceedFromExplanation],
  );

  // Global Enter shortcut after mistake explanation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (drawerOpenRef.current) return;
      if (e.key === 'Enter' && isRunningRef.current && waitingForNextRef.current) {
        e.preventDefault();
        proceedFromExplanation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [proceedFromExplanation]);

  const handleExitQuiz = useCallback(() => {
    isRunningRef.current = false;
    waitingForNextRef.current = false;
    acceptingInputRef.current = false;
    clearTimers();
    setPhase('setup');
  }, [clearTimers]);

  const openTutor = useCallback((ctx: MistakeRecord | null = null) => {
    if (ctx) setTutorContext(ctx);
    if (!drawerOpenRef.current) {
      drawerOpenRef.current = true;
      const mode = MODES.find((m) => m.id === settingsRef.current.modeId) ?? MODES[0];
      if (isRunningRef.current && mode.type === 'blitz' && pauseStartRef.current === 0) {
        pauseStartRef.current = performance.now();
        pausedByDrawerRef.current = true;
      }
    }
    setDrawerOpen(true);
  }, []);

  const closeTutor = useCallback(() => {
    if (!drawerOpenRef.current) return;
    drawerOpenRef.current = false;
    setDrawerOpen(false);

    if (pausedByDrawerRef.current) {
      pausedByDrawerRef.current = false;
      if (!waitingForNextRef.current && pauseStartRef.current > 0) {
        pausedTotalRef.current += performance.now() - pauseStartRef.current;
        pauseStartRef.current = 0;
      }
    }
  }, []);

  const handleSwitchTab = (tab: TabId) => {
    if (phase === 'quiz' && tab !== 'train') {
      handleExitQuiz();
    }
    setActiveTab(tab);
  };

  // Setup handlers
  const handleChangeLevel = (levelId: string) => {
    const lvl = LEVELS.find((l) => l.id === levelId);
    setOpsError(false);
    setSettings((prev) => ({
      ...prev,
      levelId,
      selectedOps: lvl ? [...lvl.defaultOps] : prev.selectedOps,
    }));
  };

  const handleToggleOp = (opId: OperationId) => {
    setOpsError(false);
    setSettings((prev) => {
      const exists = prev.selectedOps.includes(opId);
      return {
        ...prev,
        selectedOps: exists
          ? prev.selectedOps.filter((o) => o !== opId)
          : [...prev.selectedOps, opId],
      };
    });
  };

  const handleToggleAllOps = () => {
    setOpsError(false);
    setSettings((prev) => ({
      ...prev,
      selectedOps:
        prev.selectedOps.length === OPERATIONS.length
          ? ['add', 'sub', 'mul', 'div']
          : OPERATIONS.map((o) => o.id),
    }));
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
  };

  const progressText =
    activeMode.type === 'blitz'
      ? `${blitzLeftSec.toFixed(1)} с`
      : `${Math.min(answered + 1, activeMode.value)}/${activeMode.value}`;

  const progressPercent =
    activeMode.type === 'blitz'
      ? (blitzLeftSec / activeMode.value) * 100
      : (answered / activeMode.value) * 100;

  return (
    <div className="flex min-h-screen flex-col bg-[#0b1120] text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b1120]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => handleSwitchTab('train')}
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 sm:text-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 font-mono text-base font-bold text-indigo-300 ring-1 ring-indigo-500/40">
              ∑
            </span>
            <span>Устный счёт</span>
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Основная навигация">
            <button
              type="button"
              onClick={() => handleSwitchTab('train')}
              className={`py-1 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeTab === 'train'
                  ? 'border-b-2 border-indigo-400 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Тренировка
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('history')}
              className={`py-1 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'border-b-2 border-indigo-400 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              История
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('tricks')}
              className={`py-1 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                activeTab === 'tricks'
                  ? 'border-b-2 border-indigo-400 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Памятка
            </button>
          </nav>

          {/* Zone 3: Single primary header action */}
          <button
            type="button"
            onClick={() => openTutor(null)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-500/25 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
          >
            <Sparkles className="h-4 w-4 text-indigo-300 shrink-0" />
            <span>ИИ-репетитор</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-10">
        {activeTab === 'train' && phase === 'setup' && (
          <SetupScreen
            settings={settings}
            stats={aggregateStats}
            recentSessions={history}
            opsError={opsError}
            onChangeLevel={handleChangeLevel}
            onToggleOp={handleToggleOp}
            onToggleAllOps={handleToggleAllOps}
            onChangeMode={(modeId) => setSettings((prev) => ({...prev, modeId}))}
            onToggleExplain={() =>
              setSettings((prev) => ({...prev, explainOnError: !prev.explainOnError}))
            }
            onToggleBlitzPause={() =>
              setSettings((prev) => ({...prev, pauseBlitzOnExplain: !prev.pauseBlitzOnExplain}))
            }
            onToggleNumpad={() =>
              setSettings((prev) => ({...prev, showNumpad: !prev.showNumpad}))
            }
            onStart={startSession}
            onOpenHistory={() => setActiveTab('history')}
          />
        )}

        {activeTab === 'train' && phase === 'quiz' && currentProblem && (
          <QuizScreen
            mode={activeMode}
            problem={currentProblem}
            answered={answered}
            correct={correct}
            streak={streak}
            progressText={progressText}
            progressPercent={progressPercent}
            isBlitzLow={activeMode.type === 'blitz' && blitzLeftSec <= 10}
            questionSec={questionSec}
            answerValue={answerValue}
            acceptingInput={acceptingInput}
            waitingForNext={waitingForNext}
            lastFeedback={lastFeedback}
            lastMistake={lastMistake}
            explainOnError={settings.explainOnError}
            blitzPausedOnExplain={
              activeMode.type === 'blitz' && settings.pauseBlitzOnExplain && waitingForNext
            }
            showNumpad={settings.showNumpad}
            inputRef={inputRef}
            nextBtnRef={nextBtnRef}
            onChangeAnswer={setAnswerValue}
            onSubmit={handleAnswerSubmit}
            onNext={proceedFromExplanation}
            onExit={handleExitQuiz}
            onAskTutor={(mistake) => openTutor(mistake)}
            onToggleNumpad={() =>
              setSettings((prev) => ({...prev, showNumpad: !prev.showNumpad}))
            }
          />
        )}

        {activeTab === 'train' && phase === 'results' && lastSession && (
          <ResultsScreen
            session={lastSession}
            onRetry={startSession}
            onToMenu={() => setPhase('setup')}
            onAskTutor={(mistake) => openTutor(mistake)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            stats={aggregateStats}
            onClearHistory={handleClearHistory}
            onAskTutor={(mistake) => openTutor(mistake)}
          />
        )}

        {activeTab === 'tricks' && <TricksView />}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb-zone ergonomic navigation) */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-3 border-t border-slate-800 bg-[#0b1120]/95 backdrop-blur-md pb-safe md:hidden"
        aria-label="Мобильная навигация"
      >
        <button
          type="button"
          onClick={() => handleSwitchTab('train')}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 pt-1 text-[11px] font-medium transition ${
            activeTab === 'train' ? 'text-indigo-300' : 'text-slate-400'
          }`}
        >
          <Calculator className="h-5 w-5" />
          <span>Тренировка</span>
        </button>
        <button
          type="button"
          onClick={() => handleSwitchTab('history')}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 pt-1 text-[11px] font-medium transition ${
            activeTab === 'history' ? 'text-indigo-300' : 'text-slate-400'
          }`}
        >
          <History className="h-5 w-5" />
          <span>История</span>
        </button>
        <button
          type="button"
          onClick={() => handleSwitchTab('tricks')}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 pt-1 text-[11px] font-medium transition ${
            activeTab === 'tricks' ? 'text-indigo-300' : 'text-slate-400'
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span>Памятка</span>
        </button>
      </nav>

      {/* Slide-over AI Tutor */}
      <TutorDrawer
        open={drawerOpen}
        context={tutorContext}
        onClose={closeTutor}
        onClearContext={() => setTutorContext(null)}
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}
