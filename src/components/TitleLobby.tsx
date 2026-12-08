import { useState } from 'react';
import { Volume2, VolumeX, Play, Sparkles } from 'lucide-react';
import { CATEGORIES, MODES, QUESTION_BANK, getCategoryLabel } from '../data/questions';
import type {
  CategoryId,
  DifficultyPreference,
  GameMode,
  PlayerStats,
  Question,
  QuestionCount,
  StudentProfile,
} from '../types/game';
import { QuestionSearch } from './QuestionSearch';
import { StudentLeaderboard } from './StudentLeaderboard';
import { TopBar } from './TopBar';

interface TitleLobbyProps {
  selectedMode: GameMode;
  selectedCategory: CategoryId;
  questionCount: QuestionCount;
  difficultyPref: DifficultyPreference;
  studentProfile: StudentProfile;
  stats: PlayerStats;
  muted: boolean;
  onSelectMode: (mode: GameMode) => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectQuestionCount: (count: QuestionCount) => void;
  onSelectDifficulty: (diff: DifficultyPreference) => void;
  onUpdateProfile: (profile: StudentProfile) => void;
  onToggleMute: () => void;
  onStartGame: (mode?: GameMode, category?: CategoryId) => void;
  onPracticeCustom: (questions: Question[]) => void;
  onResetStats: () => void;
  onUpdateCreatorName: (name: string) => void;
}

const STAGE_IMAGE_URL = '/src/assets/images/quiz_studio_stage_1796726128858.jpg';
const QUESTION_COUNTS: QuestionCount[] = [5, 10, 15, 20];
const DIFFICULTY_OPTIONS: { id: DifficultyPreference; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'hard', label: 'Challenge' },
];

export function TitleLobby({
  selectedMode,
  selectedCategory,
  questionCount,
  difficultyPref,
  studentProfile,
  stats,
  muted,
  onSelectMode,
  onSelectCategory,
  onSelectQuestionCount,
  onSelectDifficulty,
  onUpdateProfile,
  onToggleMute,
  onStartGame,
  onPracticeCustom,
  onResetStats,
  onUpdateCreatorName,
}: TitleLobbyProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const accuracy =
    stats.totalAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
      : 0;

  const activeModeMeta = MODES.find((m) => m.id === selectedMode) ?? MODES[0];

  const categoryQuestionCount =
    selectedCategory === 'all'
      ? QUESTION_BANK.length
      : QUESTION_BANK.filter((q) => q.category === selectedCategory).length;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#091322] text-slate-100">
      <TopBar onQuickStart={() => onStartGame()} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-16">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-8 bg-[#101E33] border border-white/10 rounded-xl p-6 sm:p-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-amber-300 tracking-wide">
                  Studio Trivia Challenge · {QUESTION_BANK.length} Verified Questions
                </p>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{muted ? 'Sound Off' : 'Sound On'}</span>
                </button>
              </div>

              <h1
                className="font-display font-bold text-slate-50 leading-[1.08] tracking-tight"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.25rem)', textWrap: 'balance' }}
              >
                Step up to the podium and test what you know.
              </h1>

              <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
                Choose a game format and knowledge domain, build answer streaks for score multipliers, and use strategic lifelines before the stage clock hits zero.
              </p>
            </div>

            {/* Interactive Setup Controls */}
            <div className="space-y-6 pt-4 border-t border-white/10">
              {/* Student Profile Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="student-name" className="block text-xs font-medium text-slate-300">
                    Student Name
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    maxLength={40}
                    value={studentProfile.studentName}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...studentProfile,
                        studentName: e.target.value,
                      })
                    }
                    placeholder="Enter name for leaderboard"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#091322] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="student-class" className="block text-xs font-medium text-slate-300">
                    Class / Grade (optional)
                  </label>
                  <input
                    id="student-class"
                    type="text"
                    maxLength={24}
                    value={studentProfile.studentClass}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...studentProfile,
                        studentClass: e.target.value,
                      })
                    }
                    placeholder="e.g., Grade 10 or 8B"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#091322] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <span className="block text-sm font-medium text-slate-200">
                  Game Format
                </span>
                <div
                  role="tablist"
                  aria-label="Game format"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-[#091322] rounded-lg border border-white/10"
                >
                  {MODES.map((mode) => {
                    const active = selectedMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectMode(mode.id)}
                        className={`px-3 py-2.5 text-sm font-semibold rounded-md transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          active
                            ? 'bg-amber-400 text-slate-950 shadow-sm'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {activeModeMeta.summary}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-slate-200">
                    Pick a Subject
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {categoryQuestionCount} questions available
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => onSelectCategory(cat.id)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          active
                            ? 'bg-slate-100 text-slate-950 border-slate-100 font-semibold'
                            : 'bg-[#091322] text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question Count & Difficulty */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedMode === 'classic' && (
                  <div className="space-y-2">
                    <span className="block text-sm font-medium text-slate-200">
                      Number of Questions
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#091322] rounded-lg border border-white/10">
                      {QUESTION_COUNTS.map((count) => {
                        const active = questionCount === count;
                        return (
                          <button
                            key={count}
                            type="button"
                            onClick={() => onSelectQuestionCount(count)}
                            className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                              active
                                ? 'bg-amber-400 text-slate-950'
                                : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            {count}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={`space-y-2 ${selectedMode !== 'classic' ? 'sm:col-span-2' : ''}`}>
                  <span className="block text-sm font-medium text-slate-200">
                    Question Difficulty
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#091322] rounded-lg border border-white/10">
                    {DIFFICULTY_OPTIONS.map((opt) => {
                      const active = difficultyPref === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectDifficulty(opt.id)}
                          className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            active
                              ? 'bg-slate-100 text-slate-950'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onStartGame()}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 active:scale-[0.99] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101E33]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {selectedMode === 'classic'
                      ? `Start ${questionCount}-Question Quiz`
                      : `Start ${activeModeMeta.label}`}
                  </span>
                </button>
                <span className="text-xs text-slate-400">
                  15s per question · Keys 1–4 to answer
                </span>
              </div>
            </div>
          </div>

          {/* Right Stage Visual */}
          <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-white/10 bg-[#101E33] min-h-[280px]">
            {!imageFailed ? (
              <img
                src={STAGE_IMAGE_URL}
                alt="Grandstage Q&A studio podium illuminated under overhead spotlights"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#101E33] via-[#0D1A2D] to-[#091322] text-center">
                <Sparkles className="w-10 h-10 text-amber-400 mb-3" />
                <p className="font-display text-lg font-semibold text-slate-100">
                  Grandstage Studio Arena
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#091322]/95 via-[#091322]/30 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 inset-x-0 p-6 space-y-1.5">
              <p className="text-xs font-medium text-amber-300">
                Active Selection · {getCategoryLabel(selectedCategory)}
              </p>
              <p className="font-display text-xl font-bold text-white">
                {activeModeMeta.label}
              </p>
              <p className="text-sm text-slate-300 leading-snug">
                {activeModeMeta.rules}
              </p>
            </div>
          </div>
        </section>

        {/* 4-Column Personal Records KPI Strip */}
        <section aria-label="Personal best summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#101E33] border border-white/10 rounded-xl p-5 space-y-1">
            <p className="text-xs font-medium text-slate-400">Classic Quiz Best</p>
            <p className="font-mono text-2xl font-semibold text-slate-50 tabular-nums">
              {stats.bestScores.classic.toLocaleString()} pts
            </p>
          </div>
          <div className="bg-[#101E33] border border-white/10 rounded-xl p-5 space-y-1">
            <p className="text-xs font-medium text-slate-400">Timed Blitz Best</p>
            <p className="font-mono text-2xl font-semibold text-slate-50 tabular-nums">
              {stats.bestScores.blitz.toLocaleString()} pts
            </p>
          </div>
          <div className="bg-[#101E33] border border-white/10 rounded-xl p-5 space-y-1">
            <p className="text-xs font-medium text-slate-400">Survival Best</p>
            <p className="font-mono text-2xl font-semibold text-slate-50 tabular-nums">
              {stats.bestScores.survival.toLocaleString()} pts
            </p>
          </div>
          <div className="bg-[#101E33] border border-white/10 rounded-xl p-5 space-y-1">
            <p className="text-xs font-medium text-slate-400">Overall Accuracy</p>
            <p className="font-mono text-2xl font-semibold text-amber-300 tabular-nums">
              {accuracy}% · {stats.bestStreak} max streak
            </p>
          </div>
        </section>

        {/* Game Modes Breakdown */}
        <section id="modes" className="space-y-6 pt-4 border-t border-white/10">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-slate-50">
              Three ways to compete
            </h2>
            <p className="text-sm text-slate-400">
              Pick a pace that fits your mood, from quick 5-question rounds to timed sprints.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MODES.map((mode) => (
              <div
                key={mode.id}
                className="bg-[#101E33] border border-white/10 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-bold text-slate-100">
                    {mode.label}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {mode.summary}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {mode.rules}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartGame(mode.id, selectedCategory)}
                  className="self-start px-4 py-2 text-xs font-semibold text-slate-100 bg-white/10 hover:bg-amber-400 hover:text-slate-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  Play {mode.label}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Subjects Showcase */}
        <section id="categories" className="space-y-6 pt-4 border-t border-white/10">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-slate-50">
              Ten curated subjects
            </h2>
            <p className="text-sm text-slate-400">
              Click any subject to launch a focused round, or keep All Subjects selected for variety.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
              const count = QUESTION_BANK.filter((q) => q.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onStartGame(selectedMode, cat.id)}
                  className="text-left bg-[#101E33] hover:bg-[#152640] border border-white/10 hover:border-amber-400/50 rounded-xl p-5 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <div className="flex items-baseline justify-between gap-4 mb-1.5">
                    <h3 className="font-display text-base font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                      {cat.label}
                    </h3>
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {count} Qs
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {cat.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Rules & Lifelines */}
        <section id="rules" className="space-y-6 pt-4 border-t border-white/10">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-slate-50">
              Scoring and stage lifelines
            </h2>
            <p className="text-sm text-slate-400">
              Every round starts with three one-time lifelines and streak-based score multipliers.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <h3 className="font-display text-base font-bold text-amber-300">
                50:50 Elimination
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Removes two incorrect choices from the active question, leaving one distractor and the right answer.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-base font-bold text-amber-300">
                Freeze Timer
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Stops the question clock for the rest of the current turn (or pauses the Blitz clock for 5 seconds).
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-base font-bold text-amber-300">
                Swap Question
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Replaces the current prompt with a fresh reserve question while keeping your active streak intact.
              </p>
            </div>
          </div>
        </section>

        <QuestionSearch onPracticeQuestions={onPracticeCustom} />

        <StudentLeaderboard
          entries={stats.leaderboard}
          onResetStats={onResetStats}
          onUpdateCreatorName={onUpdateCreatorName}
        />
      </main>

      <footer className="border-t border-white/10 mt-12">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <span>Grandstage Q&amp;A · Curated Trivia &amp; Knowledge Arena</span>
          <a
            href="#top"
            className="hover:text-slate-200 transition-colors whitespace-nowrap"
          >
            Back to top
          </a>
        </div>
      </footer>
    </div>
  );
}
