import { useMemo, useState } from 'react';
import { Crown, Pencil, RotateCcw, Search, Trophy } from 'lucide-react';
import { getCategoryLabel, getModeLabel } from '../data/questions';
import type { GameMode, LeaderboardEntry } from '../types/game';

interface StudentLeaderboardProps {
  entries: LeaderboardEntry[];
  onResetStats: () => void;
  onUpdateCreatorName: (name: string) => void;
}

interface GroupedStudentRow {
  key: string;
  studentName: string;
  studentClass: string;
  bestScore: number;
  bestAccuracy: number;
  bestStreak: number;
  gamesPlayed: number;
  lastMode: GameMode;
  lastTimestamp: number;
  isCreator: boolean;
}

export function StudentLeaderboard({
  entries,
  onResetStats,
  onUpdateCreatorName,
}: StudentLeaderboardProps) {
  const [viewType, setViewType] = useState<'students' | 'attempts'>('students');
  const [modeFilter, setModeFilter] = useState<'all' | GameMode>('all');
  const [studentQuery, setStudentQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const creatorEntry = entries.find((e) => e.isCreator);
  const [editingCreator, setEditingCreator] = useState(false);
  const [creatorDraft, setCreatorDraft] = useState(
    creatorEntry?.studentName ?? 'Arimi Faozan & ALAUSA ABDUL QUADRI',
  );

  const hasStudentRuns = entries.some((e) => !e.isCreator);

  const filteredEntries = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (!entry.isCreator && modeFilter !== 'all' && entry.mode !== modeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.studentName.toLowerCase().includes(q) ||
        entry.studentClass.toLowerCase().includes(q)
      );
    });
  }, [entries, modeFilter, studentQuery]);

  const groupedStudents = useMemo<GroupedStudentRow[]>(() => {
    const map = new Map<string, GroupedStudentRow>();
    for (const entry of filteredEntries) {
      const key = entry.isCreator
        ? 'creator-founder-1'
        : `${entry.studentName.toLowerCase()}::${entry.studentClass.toLowerCase()}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          studentName: entry.studentName,
          studentClass: entry.studentClass,
          bestScore: entry.score,
          bestAccuracy: entry.accuracy,
          bestStreak: entry.bestStreak,
          gamesPlayed: 1,
          lastMode: entry.mode,
          lastTimestamp: entry.timestamp,
          isCreator: Boolean(entry.isCreator),
        });
      } else {
        existing.gamesPlayed += 1;
        if (entry.score > existing.bestScore) {
          existing.bestScore = entry.score;
          existing.lastMode = entry.mode;
        }
        existing.bestAccuracy = Math.max(existing.bestAccuracy, entry.accuracy);
        existing.bestStreak = Math.max(existing.bestStreak, entry.bestStreak);
        existing.lastTimestamp = Math.max(existing.lastTimestamp, entry.timestamp);
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.isCreator !== b.isCreator) return a.isCreator ? -1 : 1;
      return (
        b.bestScore - a.bestScore ||
        b.bestAccuracy - a.bestAccuracy ||
        b.lastTimestamp - a.lastTimestamp
      );
    });
  }, [filteredEntries]);

  const studentRunCount = entries.filter((e) => !e.isCreator).length;

  const handleSaveCreatorName = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCreatorName(creatorDraft);
    setEditingCreator(false);
  };

  return (
    <section id="leaderboard" className="space-y-6 pt-4 border-t border-white/10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-slate-50">
            Student Leaderboard
          </h2>
          <p className="text-sm text-slate-400">
            Game Creator holds Rank #1 alongside {studentRunCount}{' '}
            {studentRunCount === 1 ? 'student round' : 'student rounds'} saved on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!editingCreator ? (
            <button
              type="button"
              onClick={() => {
                setCreatorDraft(
                  creatorEntry?.studentName ?? 'Arimi Faozan & ALAUSA ABDUL QUADRI',
                );
                setEditingCreator(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Pencil className="w-3.5 h-3.5 text-amber-300" />
              <span>Edit Creator Name</span>
            </button>
          ) : (
            <form onSubmit={handleSaveCreatorName} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={64}
                value={creatorDraft}
                onChange={(e) => setCreatorDraft(e.target.value)}
                aria-label="Creator display name"
                placeholder="Creator name"
                className="px-3 py-1.5 text-xs bg-[#091322] text-slate-100 border border-white/20 rounded-md focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingCreator(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          {hasStudentRuns && (
            <div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Student Runs</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetStats();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#101E33] border border-white/10 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#091322] border border-white/15 rounded-lg">
            <button
              type="button"
              onClick={() => setViewType('students')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewType === 'students'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Top Students
            </button>
            <button
              type="button"
              onClick={() => setViewType('attempts')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewType === 'attempts'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All Rounds
            </button>
          </div>

          <select
            aria-label="Filter leaderboard by mode"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as 'all' | GameMode)}
            className="px-3 py-2 text-xs font-medium bg-[#091322] text-slate-100 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="all">All Modes</option>
            <option value="classic">Classic Quiz</option>
            <option value="blitz">Timed Blitz</option>
            <option value="survival">Survival Ladder</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={studentQuery}
            onChange={(e) => setStudentQuery(e.target.value)}
            placeholder="Filter by student or class..."
            aria-label="Filter leaderboard by student or class"
            className="w-full pl-8 pr-3 py-2 text-xs bg-[#091322] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Leaderboard Table */}
      {filteredEntries.length === 0 ? (
        <div className="bg-[#101E33] border border-white/10 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-300">
            No matching student entries for the current filter.
          </p>
        </div>
      ) : viewType === 'students' ? (
        <div className="overflow-x-auto bg-[#101E33] border border-white/10 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3.5 px-5">Rank</th>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-5">Role / Class</th>
                <th className="py-3.5 px-5">Top Mode</th>
                <th className="py-3.5 px-5 text-right">Best Score</th>
                <th className="py-3.5 px-5 text-right">Best Accuracy</th>
                <th className="py-3.5 px-5 text-right">Streak</th>
                <th className="py-3.5 px-5 text-right">Rounds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {groupedStudents.map((row, idx) => (
                <tr
                  key={row.key}
                  className={
                    row.isCreator
                      ? 'bg-amber-400/[0.06] hover:bg-amber-400/[0.09] transition-colors'
                      : 'hover:bg-white/[0.02] transition-colors'
                  }
                >
                  <td className="py-3.5 px-5 font-mono font-semibold tabular-nums whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        idx === 0 ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {row.isCreator ? (
                        <Crown className="w-4 h-4 text-amber-300" />
                      ) : idx === 0 ? (
                        <Trophy className="w-4 h-4 text-amber-300" />
                      ) : null}
                      <span>#{idx + 1}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-slate-100 whitespace-nowrap">
                    {row.studentName}
                  </td>
                  <td
                    className={`py-3.5 px-5 whitespace-nowrap ${
                      row.isCreator ? 'text-amber-300 font-medium' : 'text-slate-300'
                    }`}
                  >
                    {row.studentClass || '—'}
                  </td>
                  <td className="py-3.5 px-5 text-slate-300 whitespace-nowrap">
                    {getModeLabel(row.lastMode)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">
                    {row.bestScore.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                    {row.bestAccuracy}%
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-emerald-300 tabular-nums whitespace-nowrap">
                    {row.bestStreak}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                    {row.gamesPlayed}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto bg-[#101E33] border border-white/10 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3.5 px-5">Rank</th>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-5">Role / Class</th>
                <th className="py-3.5 px-5">Mode</th>
                <th className="py-3.5 px-5">Category</th>
                <th className="py-3.5 px-5 text-right">Score</th>
                <th className="py-3.5 px-5 text-right">Accuracy</th>
                <th className="py-3.5 px-5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {filteredEntries.map((item, idx) => {
                const dateLabel = new Date(item.timestamp).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });
                return (
                  <tr
                    key={item.id}
                    className={
                      item.isCreator
                        ? 'bg-amber-400/[0.06] hover:bg-amber-400/[0.09] transition-colors'
                        : 'hover:bg-white/[0.02] transition-colors'
                    }
                  >
                    <td className="py-3.5 px-5 font-mono font-semibold tabular-nums whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          idx === 0 ? 'text-amber-300' : 'text-slate-300'
                        }`}
                      >
                        {item.isCreator ? (
                          <Crown className="w-4 h-4 text-amber-300" />
                        ) : idx === 0 ? (
                          <Trophy className="w-4 h-4 text-amber-300" />
                        ) : null}
                        <span>#{idx + 1}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-100 whitespace-nowrap">
                      {item.studentName}
                    </td>
                    <td
                      className={`py-3.5 px-5 whitespace-nowrap ${
                        item.isCreator ? 'text-amber-300 font-medium' : 'text-slate-300'
                      }`}
                    >
                      {item.studentClass || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-slate-300 whitespace-nowrap">
                      {getModeLabel(item.mode)}
                    </td>
                    <td className="py-3.5 px-5 text-slate-300 whitespace-nowrap">
                      {getCategoryLabel(item.category)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">
                      {item.score.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                      {item.correctCount}/{item.totalCount} ({item.accuracy}%)
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {dateLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
