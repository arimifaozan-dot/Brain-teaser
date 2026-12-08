import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  Pause,
  Play,
  RefreshCw,
  Scissors,
  Snowflake,
  Volume2,
  VolumeX,
  XCircle,
  ArrowRight,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import {
  QUESTION_BANK,
  buildQuestionDeck,
  getCategoryLabel,
  getModeLabel,
} from '../data/questions';
import type {
  AnsweredRecord,
  CategoryId,
  DifficultyPreference,
  GameMode,
  LifelinesRemaining,
  Question,
  QuestionCount,
} from '../types/game';
import { soundEngine } from '../utils/sound';

interface GameArenaProps {
  mode: GameMode;
  category: CategoryId;
  questionCount: QuestionCount;
  difficultyPref: DifficultyPreference;
  studentName: string;
  customQuestions?: Question[];
  muted: boolean;
  onToggleMute: () => void;
  onQuitToMenu: () => void;
  onFinishGame: (result: {
    score: number;
    bestStreak: number;
    records: AnsweredRecord[];
  }) => void;
}

const CLASSIC_SECONDS = 15;
const SURVIVAL_SECONDS = 15;
const BLITZ_TOTAL_SECONDS = 45;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function getMultiplier(streak: number): number {
  if (streak >= 8) return 4;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  if (streak >= 2) return 1.5;
  return 1;
}

function getBasePoints(difficulty: Question['difficulty']): number {
  if (difficulty === 'hard') return 250;
  if (difficulty === 'medium') return 150;
  return 100;
}

function formatDifficulty(difficulty: Question['difficulty']): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

export function GameArena({
  mode,
  category,
  questionCount,
  difficultyPref,
  studentName,
  customQuestions,
  muted,
  onToggleMute,
  onQuitToMenu,
  onFinishGame,
}: GameArenaProps) {
  const isCustomPractice = Boolean(customQuestions && customQuestions.length > 0);
  const [deck, setDeck] = useState<Question[]>(() =>
    buildQuestionDeck(category, mode, customQuestions, questionCount, difficultyPref),
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [isPaused, setIsPaused] = useState(false);

  const [questionTimeLeft, setQuestionTimeLeft] = useState<number>(
    mode === 'survival' ? SURVIVAL_SECONDS : CLASSIC_SECONDS,
  );
  const [blitzTimeLeft, setBlitzTimeLeft] = useState<number>(BLITZ_TOTAL_SECONDS);
  const [isTimeFrozen, setIsTimeFrozen] = useState(false);
  const [blitzFreezeSec, setBlitzFreezeSec] = useState(0);
  const [bonusTimeToast, setBonusTimeToast] = useState<string | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [lastPoints, setLastPoints] = useState(0);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);

  const [lifelines, setLifelines] = useState<LifelinesRemaining>({
    fiftyFifty: 1,
    freezeTime: 1,
    swapQuestion: 1,
  });

  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const questionStartTimeRef = useRef<number>(Date.now());
  const usedIdsRef = useRef<Set<string>>(new Set(deck.map((q) => q.id)));
  const blitzTimeoutRef = useRef<number | null>(null);
  const hasFinishedRef = useRef<boolean>(false);

  const currentQuestion = deck[questionIndex];
  const multiplier = useMemo(() => getMultiplier(streak), [streak]);

  const clearBlitzTimeout = useCallback(() => {
    if (blitzTimeoutRef.current !== null) {
      window.clearTimeout(blitzTimeoutRef.current);
      blitzTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearBlitzTimeout();
  }, [clearBlitzTimeout]);

  const triggerGameOver = useCallback(
    (finalScore: number, finalBestStreak: number, finalRecords: AnsweredRecord[]) => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;
      clearBlitzTimeout();
      soundEngine.playVictory();
      onFinishGame({
        score: finalScore,
        bestStreak: finalBestStreak,
        records: finalRecords,
      });
    },
    [clearBlitzTimeout, onFinishGame],
  );

  const handleRestartRound = useCallback(() => {
    clearBlitzTimeout();
    hasFinishedRef.current = false;
    const freshDeck = buildQuestionDeck(
      category,
      mode,
      customQuestions,
      questionCount,
      difficultyPref,
    );
    usedIdsRef.current = new Set(freshDeck.map((q) => q.id));
    setDeck(freshDeck);
    setQuestionIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setLives(3);
    setIsPaused(false);
    setQuestionTimeLeft(mode === 'survival' ? SURVIVAL_SECONDS : CLASSIC_SECONDS);
    setBlitzTimeLeft(BLITZ_TOTAL_SECONDS);
    setIsTimeFrozen(false);
    setBlitzFreezeSec(0);
    setBonusTimeToast(null);
    setSelectedIndex(null);
    setIsRevealed(false);
    setTimedOut(false);
    setLastPoints(0);
    setEliminatedIndices([]);
    setLifelines({ fiftyFifty: 1, freezeTime: 1, swapQuestion: 1 });
    setRecords([]);
    questionStartTimeRef.current = Date.now();
  }, [category, clearBlitzTimeout, customQuestions, difficultyPref, mode, questionCount]);

  const advanceQuestion = useCallback(
    (latestScore?: number, latestBestStreak?: number, latestRecords?: AnsweredRecord[]) => {
      const activeScore = latestScore ?? score;
      const activeBestStreak = latestBestStreak ?? bestStreak;
      const activeRecords = latestRecords ?? records;

      if ((mode === 'classic' || isCustomPractice) && questionIndex + 1 >= deck.length) {
        triggerGameOver(activeScore, activeBestStreak, activeRecords);
        return;
      }

      if (mode === 'survival' && lives <= 0) {
        triggerGameOver(activeScore, activeBestStreak, activeRecords);
        return;
      }

      // If we reach end of deck in Blitz or Survival, replenish seamlessly
      if (questionIndex + 1 >= deck.length) {
        const extra = buildQuestionDeck(category, mode).filter(
          (q) => !usedIdsRef.current.has(q.id),
        );
        const refill = extra.length > 0 ? extra : buildQuestionDeck(category, mode);
        refill.forEach((q) => usedIdsRef.current.add(q.id));
        setDeck((prev) => [...prev, ...refill]);
      }

      setQuestionIndex((prev) => prev + 1);
      setSelectedIndex(null);
      setIsRevealed(false);
      setTimedOut(false);
      setLastPoints(0);
      setEliminatedIndices([]);
      setIsTimeFrozen(false);
      setQuestionTimeLeft(mode === 'survival' ? SURVIVAL_SECONDS : CLASSIC_SECONDS);
      questionStartTimeRef.current = Date.now();
    },
    [
      bestStreak,
      category,
      deck.length,
      isCustomPractice,
      lives,
      mode,
      questionIndex,
      records,
      score,
      triggerGameOver,
    ],
  );

  const submitAnswer = useCallback(
    (optionIdx: number | null) => {
      if (isRevealed || isPaused || !currentQuestion) return;

      const isTimeout = optionIdx === null;
      const isCorrect = !isTimeout && optionIdx === currentQuestion.correctIndex;
      const elapsed = Math.max(
        1,
        Math.round((Date.now() - questionStartTimeRef.current) / 1000),
      );

      const newStreak = isCorrect ? streak + 1 : 0;
      const newBestStreak = Math.max(bestStreak, newStreak);
      let pointsEarned = 0;

      if (isCorrect) {
        const nextMult = getMultiplier(newStreak);
        const base = getBasePoints(currentQuestion.difficulty);
        const speedBonus =
          mode === 'blitz' ? 50 : Math.round(questionTimeLeft * 3);
        pointsEarned = Math.round((base + speedBonus) * nextMult);
        soundEngine.playCorrect(newStreak);

        if (mode === 'blitz' && newStreak > 0 && newStreak % 3 === 0) {
          setBlitzTimeLeft((t) => t + 2);
          setBonusTimeToast('+2s Streak Bonus');
          window.setTimeout(() => setBonusTimeToast(null), 1300);
        }
      } else {
        soundEngine.playWrong();
        if (mode === 'survival') {
          setLives((prev) => Math.max(0, prev - 1));
        }
      }

      const nextScore = score + pointsEarned;
      const record: AnsweredRecord = {
        question: currentQuestion,
        selectedIndex: optionIdx,
        isCorrect,
        pointsEarned,
        timeTakenSec: elapsed,
      };
      const nextRecords = [...records, record];

      setSelectedIndex(optionIdx);
      setTimedOut(isTimeout);
      setIsRevealed(true);
      setLastPoints(pointsEarned);
      setStreak(newStreak);
      setBestStreak(newBestStreak);
      setScore(nextScore);
      setRecords(nextRecords);

      if (mode === 'blitz') {
        clearBlitzTimeout();
        blitzTimeoutRef.current = window.setTimeout(() => {
          advanceQuestion(nextScore, newBestStreak, nextRecords);
        }, 850);
      }
    },
    [
      advanceQuestion,
      bestStreak,
      clearBlitzTimeout,
      currentQuestion,
      isPaused,
      isRevealed,
      mode,
      questionTimeLeft,
      records,
      score,
      streak,
    ],
  );

  // Per-question timer for Classic and Survival
  useEffect(() => {
    if (mode === 'blitz' || isPaused || isRevealed || isTimeFrozen || questionTimeLeft <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setQuestionTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next > 0 && next <= 5) {
          soundEngine.playTick();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPaused, isRevealed, isTimeFrozen, mode, questionTimeLeft]);

  // Handle Classic / Survival timeout cleanly
  useEffect(() => {
    if (mode !== 'blitz' && questionTimeLeft === 0 && !isRevealed && !isPaused) {
      submitAnswer(null);
    }
  }, [isPaused, isRevealed, mode, questionTimeLeft, submitAnswer]);

  // Master clock for Timed Blitz
  useEffect(() => {
    if (mode !== 'blitz' || isPaused || isRevealed || blitzTimeLeft <= 0) return;

    const timer = window.setInterval(() => {
      if (blitzFreezeSec > 0) {
        setBlitzFreezeSec((f) => Math.max(0, f - 1));
        return;
      }

      setBlitzTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next > 0 && next <= 5) {
          soundEngine.playTick();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [blitzFreezeSec, blitzTimeLeft, isPaused, isRevealed, mode]);

  // End Blitz cleanly when clock reaches 0
  useEffect(() => {
    if (mode === 'blitz' && blitzTimeLeft === 0) {
      triggerGameOver(score, bestStreak, records);
    }
  }, [bestStreak, blitzTimeLeft, mode, records, score, triggerGameOver]);

  // Keyboard shortcuts (1-4 / A-D to answer, Enter/Space for next, P/Escape to pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }

      if (isPaused) return;

      if (!isRevealed) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && !eliminatedIndices.includes(idx)) {
          e.preventDefault();
          submitAnswer(idx);
        }
      } else if (mode !== 'blitz' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        advanceQuestion();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceQuestion, eliminatedIndices, isPaused, isRevealed, mode, submitAnswer]);

  // Lifelines
  const handleFiftyFifty = () => {
    if (lifelines.fiftyFifty <= 0 || isRevealed || isPaused || !currentQuestion) return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5);
    setEliminatedIndices(shuffled.slice(0, 2));
    setLifelines((prev) => ({ ...prev, fiftyFifty: prev.fiftyFifty - 1 }));
    soundEngine.playLifeline();
  };

  const handleFreezeTimer = () => {
    if (lifelines.freezeTime <= 0 || isRevealed || isPaused) return;
    if (mode === 'blitz') {
      setBlitzFreezeSec(5);
    } else {
      setIsTimeFrozen(true);
    }
    setLifelines((prev) => ({ ...prev, freezeTime: prev.freezeTime - 1 }));
    soundEngine.playLifeline();
  };

  const handleSwapQuestion = () => {
    if (lifelines.swapQuestion <= 0 || isRevealed || isPaused) return;
    const pool =
      category === 'all'
        ? QUESTION_BANK
        : QUESTION_BANK.filter((q) => q.category === category);
    const fresh = pool.filter((q) => !usedIdsRef.current.has(q.id));
    const fallback = QUESTION_BANK.filter((q) => !usedIdsRef.current.has(q.id));
    const candidates = fresh.length > 0 ? fresh : fallback;
    if (candidates.length === 0) return;

    const replacement = candidates[Math.floor(Math.random() * candidates.length)];
    usedIdsRef.current.add(replacement.id);

    setDeck((prev) => {
      const next = [...prev];
      next[questionIndex] = replacement;
      return next;
    });
    setEliminatedIndices([]);
    setIsTimeFrozen(false);
    setQuestionTimeLeft(mode === 'survival' ? SURVIVAL_SECONDS : CLASSIC_SECONDS);
    setLifelines((prev) => ({ ...prev, swapQuestion: prev.swapQuestion - 1 }));
    questionStartTimeRef.current = Date.now();
    soundEngine.playLifeline();
  };

  if (!currentQuestion) {
    return null;
  }

  const maxQuestionTime = mode === 'survival' ? SURVIVAL_SECONDS : CLASSIC_SECONDS;
  const displayTime = mode === 'blitz' ? blitzTimeLeft : questionTimeLeft;
  const maxBarTime = mode === 'blitz' ? BLITZ_TOTAL_SECONDS : maxQuestionTime;
  const timerPercent = Math.min(100, Math.max(0, (displayTime / maxBarTime) * 100));
  const timerUrgent = displayTime <= 5 && !isTimeFrozen && blitzFreezeSec === 0;
  const isTimerFrozenActive =
    (mode === 'blitz' && blitzFreezeSec > 0) || (mode !== 'blitz' && isTimeFrozen);

  const isLastClassic =
    (mode === 'classic' || isCustomPractice) && questionIndex + 1 >= deck.length;
  const isSurvivalEliminated = mode === 'survival' && lives <= 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#091322] text-slate-100">
      {/* Compact Studio HUD */}
      <header className="border-b border-white/10 bg-[#0D1A2D]/95">
        <div className="max-w-5xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span className="font-semibold text-amber-300">
              {studentName.trim() || 'Guest Student'}
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-display font-bold text-slate-100">
              {isCustomPractice ? 'Custom Search Practice' : getModeLabel(mode)}
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-mono text-slate-300 tabular-nums">
              {mode === 'classic' || isCustomPractice
                ? `Question ${questionIndex + 1} of ${deck.length}`
                : `Question ${questionIndex + 1}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {/* Score & Multiplier */}
            <div className="flex items-baseline gap-2">
              <span className="text-xs text-slate-400">Score</span>
              <span className="font-mono text-lg font-semibold text-amber-300 tabular-nums">
                {score.toLocaleString()}
              </span>
              {streak >= 2 && (
                <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                  {multiplier}x streak
                </span>
              )}
            </div>

            {/* Survival Lives */}
            {mode === 'survival' && (
              <div className="flex items-center gap-1.5" aria-label={`Lives: ${lives} of 3`}>
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 transition-colors ${
                      i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-600'
                    }`}
                  />
                ))}
                <span className="font-mono text-xs text-slate-300 tabular-nums ml-1">
                  {lives}/3
                </span>
              </div>
            )}

            {/* Timer Readout */}
            <div className="flex items-center gap-2">
              <Clock
                className={`w-4 h-4 ${
                  isTimerFrozenActive
                    ? 'text-sky-400'
                    : timerUrgent
                    ? 'text-rose-400'
                    : 'text-slate-400'
                }`}
              />
              <span
                className={`font-mono text-base font-semibold tabular-nums ${
                  isTimerFrozenActive
                    ? 'text-sky-300'
                    : timerUrgent
                    ? 'text-rose-400'
                    : 'text-slate-100'
                }`}
              >
                {isTimerFrozenActive
                  ? mode === 'blitz'
                    ? `Frozen ${blitzFreezeSec}s`
                    : 'Frozen'
                  : `${String(displayTime).padStart(2, '0')}s`}
              </span>
              {bonusTimeToast && (
                <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                  {bonusTimeToast}
                </span>
              )}
            </div>

            {/* Audio & Pause Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsPaused(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </button>
            </div>
          </div>
        </div>

        {/* Smooth Timer Progress Bar */}
        <div className="h-1 w-full bg-white/5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ease-linear ${
              isTimerFrozenActive
                ? 'bg-sky-400'
                : timerUrgent
                ? 'bg-rose-500'
                : 'bg-amber-400'
            }`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>
      </header>

      {/* Main Question Stage */}
      <main className="flex-1 flex flex-col justify-center max-w-4xl w-full mx-auto px-6 py-8 space-y-6">
        <div className="bg-[#101E33] border border-white/10 rounded-xl p-6 sm:p-8 space-y-7">
          {/* Unboxed Question Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-2 font-medium">
              <span className="text-amber-300">
                {getCategoryLabel(currentQuestion.category)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatDifficulty(currentQuestion.difficulty)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {getBasePoints(currentQuestion.difficulty)} base pts
              </span>
            </div>
            <span className="font-mono text-slate-400 tabular-nums">
              Streak: {streak}
            </span>
          </div>

          {/* Question Prompt */}
          <h2
            className="font-display text-2xl sm:text-3xl font-bold text-slate-50 leading-snug"
            style={{ textWrap: 'balance' }}
          >
            {currentQuestion.prompt}
          </h2>

          {/* Four Answer Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {currentQuestion.options.map((option, idx) => {
              const isEliminated = eliminatedIndices.includes(idx);
              const isCorrectOption = idx === currentQuestion.correctIndex;
              const isSelected = selectedIndex === idx;

              let buttonClasses =
                'bg-[#091322] border-white/15 hover:border-amber-400/70 hover:bg-[#14253E] text-slate-100';
              let statusNode: React.ReactNode = (
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {idx + 1}
                </span>
              );

              if (isEliminated && !isRevealed) {
                buttonClasses =
                  'bg-[#091322]/40 border-white/5 text-slate-600 opacity-35 line-through cursor-not-allowed';
              } else if (isRevealed) {
                if (isCorrectOption) {
                  buttonClasses =
                    'bg-emerald-950/60 border-emerald-400 text-emerald-50';
                  statusNode = (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isSelected ? 'Correct' : 'Correct Answer'}</span>
                    </span>
                  );
                } else if (isSelected && !isCorrectOption) {
                  buttonClasses =
                    'bg-rose-950/60 border-rose-400 text-rose-50';
                  statusNode = (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 shrink-0">
                      <XCircle className="w-4 h-4" />
                      <span>Wrong</span>
                    </span>
                  );
                } else {
                  buttonClasses =
                    'bg-[#091322]/60 border-white/10 text-slate-400 opacity-65';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  disabled={isRevealed || isEliminated}
                  onClick={() => submitAnswer(idx)}
                  className={`min-h-[60px] px-4 py-3.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-all duration-150 ${
                    !isRevealed && !isEliminated
                      ? 'cursor-pointer active:scale-[0.99]'
                      : ''
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${buttonClasses}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center font-mono text-xs font-semibold shrink-0 ${
                        isRevealed && isCorrectOption
                          ? 'bg-emerald-400 text-slate-950'
                          : isRevealed && isSelected && !isCorrectOption
                          ? 'bg-rose-400 text-slate-950'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-snug">
                      {option}
                    </span>
                  </div>
                  {statusNode}
                </button>
              );
            })}
          </div>

          {/* Lifelines Dock or Reveal Feedback */}
          {!isRevealed ? (
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-400">
                Stage Lifelines
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={lifelines.fiftyFifty <= 0}
                  onClick={handleFiftyFifty}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-white/15 bg-[#091322] text-slate-200 hover:border-amber-400/60 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <Scissors className="w-3.5 h-3.5 text-amber-300" />
                  <span>50:50 ({lifelines.fiftyFifty})</span>
                </button>

                <button
                  type="button"
                  disabled={lifelines.freezeTime <= 0 || isTimerFrozenActive}
                  onClick={handleFreezeTimer}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-white/15 bg-[#091322] text-slate-200 hover:border-sky-400/60 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <Snowflake className="w-3.5 h-3.5 text-sky-300" />
                  <span>
                    {mode === 'blitz' ? 'Freeze 5s' : 'Freeze Timer'} ({lifelines.freezeTime})
                  </span>
                </button>

                <button
                  type="button"
                  disabled={lifelines.swapQuestion <= 0}
                  onClick={handleSwapQuestion}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-white/15 bg-[#091322] text-slate-200 hover:border-amber-400/60 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
                  <span>Swap Question ({lifelines.swapQuestion})</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-sm font-semibold flex items-center gap-2">
                  {selectedIndex === currentQuestion.correctIndex ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Marked Correct · +{lastPoints} points</span>
                    </span>
                  ) : timedOut ? (
                    <span className="inline-flex items-center gap-1.5 text-rose-300">
                      <XCircle className="w-4 h-4" />
                      <span>
                        Time Up · Correct answer: {OPTION_LETTERS[currentQuestion.correctIndex]}.{' '}
                        {currentQuestion.options[currentQuestion.correctIndex]}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-rose-300">
                      <XCircle className="w-4 h-4" />
                      <span>
                        Marked Wrong · Correct answer:{' '}
                        {OPTION_LETTERS[currentQuestion.correctIndex]}.{' '}
                        {currentQuestion.options[currentQuestion.correctIndex]}
                      </span>
                    </span>
                  )}
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              </div>

              {mode !== 'blitz' ? (
                <button
                  type="button"
                  onClick={() => advanceQuestion()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <span>
                    {isLastClassic || isSurvivalEliminated
                      ? 'View Final Score'
                      : 'Next Question'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">
                  Loading next...
                </span>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Pause Modal */}
      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="fixed inset-0 z-50 bg-[#091322]/85 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md bg-[#101E33] border border-white/15 rounded-xl p-7 space-y-6">
            <div className="space-y-1.5">
              <h2 id="pause-title" className="font-display text-2xl font-bold text-slate-50">
                Game Paused
              </h2>
              <p className="text-sm text-slate-300">
                {getModeLabel(mode)} · {getCategoryLabel(category)} · Current Score{' '}
                <span className="font-mono tabular-nums text-amber-300">
                  {score.toLocaleString()}
                </span>
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Game</span>
              </button>

              <button
                type="button"
                onClick={handleRestartRound}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-100 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Round</span>
              </button>

              <button
                type="button"
                onClick={onQuitToMenu}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-slate-300 hover:text-white bg-transparent hover:bg-white/5 border border-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Quit to Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
