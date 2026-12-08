import { CheckCircle2, Home, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { getCategoryLabel, getModeLabel } from '../data/questions';
import type { AnsweredRecord, CategoryId, GameMode } from '../types/game';

interface GameOverSummaryProps {
  studentName: string;
  studentClass: string;
  mode: GameMode;
  category: CategoryId;
  score: number;
  bestStreak: number;
  isNewBest: boolean;
  entryRank: number;
  isCustomPractice: boolean;
  records: AnsweredRecord[];
  onPlayAgain: () => void;
  onViewLeaderboard: () => void;
  onMainMenu: () => void;
}

export function GameOverSummary({
  studentName,
  studentClass,
  mode,
  category,
  score,
  bestStreak,
  isNewBest,
  entryRank,
  isCustomPractice,
  records,
  onPlayAgain,
  onViewLeaderboard,
  onMainMenu,
}: GameOverSummaryProps) {
  const correctCount = records.filter((r) => r.isCorrect).length;
  const totalCount = records.length;
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const displayName = studentName.trim() || 'Guest Student';

  return (
    <div className="min-h-screen bg-[#091322] text-slate-100 py-10 px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Final Score Banner */}
        <section className="bg-[#101E33] border border-white/10 rounded-xl p-7 sm:p-9 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-amber-300">
                {displayName}
                {studentClass.trim() ? ` (${studentClass.trim()})` : ''} ·{' '}
                {isCustomPractice ? 'Custom Practice' : getModeLabel(mode)} ·{' '}
                {getCategoryLabel(category)}
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold text-slate-50"
                style={{ textWrap: 'balance' }}
              >
                {accuracy >= 80
                  ? 'Outstanding studio run.'
                  : accuracy >= 50
                  ? 'Solid performance at the podium.'
                  : 'Good warm-up round.'}
              </h1>
            </div>

            <div className="flex flex-col items-end gap-1">
              {entryRank > 0 && (
                <span className="font-mono text-sm font-semibold text-amber-300 tabular-nums">
                  Leaderboard Rank #{entryRank}
                </span>
              )}
              {isNewBest && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Trophy className="w-4 h-4" />
                  <span>New Personal Best</span>
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/10">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Final Score</p>
              <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums">
                {score.toLocaleString()}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Correct Answers</p>
              <p className="font-mono text-2xl font-bold text-slate-50 tabular-nums">
                {correctCount}/{totalCount}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Accuracy</p>
              <p className="font-mono text-2xl font-bold text-slate-50 tabular-nums">
                {accuracy}%
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Best Streak</p>
              <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {bestStreak}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onViewLeaderboard}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-100 bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Student Leaderboard</span>
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-300 hover:text-white bg-transparent hover:bg-white/5 border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Home className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </section>

        {/* Answer Review Breakdown */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-100">
            Question Review ({records.length})
          </h2>

          {records.length === 0 ? (
            <div className="bg-[#101E33] border border-white/10 rounded-xl p-6 text-sm text-slate-400">
              No questions were answered during this round.
            </div>
          ) : (
            <div className="divide-y divide-white/10 bg-[#101E33] border border-white/10 rounded-xl">
              {records.map((rec, idx) => {
                const chosenText =
                  rec.selectedIndex !== null
                    ? rec.question.options[rec.selectedIndex]
                    : 'Timed out';
                const correctText = rec.question.options[rec.question.correctIndex];

                return (
                  <div key={`${rec.question.id}-${idx}`} className="p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono tabular-nums">Q{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getCategoryLabel(rec.question.category)}</span>
                      </div>
                      {rec.isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 font-mono tabular-nums">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Correct · +{rec.pointsEarned} pts</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                          <XCircle className="w-4 h-4" />
                          <span>Wrong</span>
                        </span>
                      )}
                    </div>

                    <p className="text-base font-semibold text-slate-100">
                      {rec.question.prompt}
                    </p>

                    <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>
                        Your answer:{' '}
                        <strong className={rec.isCorrect ? 'text-emerald-300' : 'text-rose-300'}>
                          {chosenText}
                        </strong>
                      </span>
                      {!rec.isCorrect && (
                        <span>
                          Correct answer:{' '}
                          <strong className="text-emerald-300">{correctText}</strong>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {rec.question.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
