import { useState } from 'react';
import { GameArena } from './components/GameArena';
import { GameOverSummary } from './components/GameOverSummary';
import { TitleLobby } from './components/TitleLobby';
import type {
  AnsweredRecord,
  CategoryId,
  DifficultyPreference,
  GameMode,
  GameState,
  PlayerStats,
  Question,
  QuestionCount,
  StudentProfile,
} from './types/game';
import { soundEngine } from './utils/sound';
import {
  loadPlayerStats,
  loadStudentProfile,
  recordGameResult,
  resetPlayerStats,
  saveStudentProfile,
  updateCreatorDisplayName,
} from './utils/storage';

interface LastRunSummary {
  score: number;
  bestStreak: number;
  isNewBest: boolean;
  entryRank: number;
  isCustomPractice: boolean;
  records: AnsweredRecord[];
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [selectedMode, setSelectedMode] = useState<GameMode>('classic');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [questionCount, setQuestionCount] = useState<QuestionCount>(5);
  const [difficultyPref, setDifficultyPref] = useState<DifficultyPreference>('easy');
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(() =>
    loadStudentProfile(),
  );
  const [customQuestions, setCustomQuestions] = useState<Question[] | undefined>(
    undefined,
  );
  const [sessionId, setSessionId] = useState(1);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [stats, setStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [lastRun, setLastRun] = useState<LastRunSummary | null>(null);

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
    if (!next) {
      soundEngine.playClick();
    }
  };

  const handleUpdateProfile = (profile: StudentProfile) => {
    setStudentProfile(profile);
    saveStudentProfile(profile);
  };

  const handleStartGame = (modeOverride?: GameMode, categoryOverride?: CategoryId) => {
    soundEngine.playClick();
    if (modeOverride) setSelectedMode(modeOverride);
    if (categoryOverride) setSelectedCategory(categoryOverride);
    setCustomQuestions(undefined);
    setSessionId((prev) => prev + 1);
    setLastRun(null);
    setGameState('PLAYING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeCustom = (questions: Question[]) => {
    if (questions.length === 0) return;
    soundEngine.playClick();
    setCustomQuestions(questions);
    setSelectedMode('classic');
    setSessionId((prev) => prev + 1);
    setLastRun(null);
    setGameState('PLAYING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishGame = (result: {
    score: number;
    bestStreak: number;
    records: AnsweredRecord[];
  }) => {
    const correctCount = result.records.filter((r) => r.isCorrect).length;
    const isCustomPractice = Boolean(customQuestions && customQuestions.length > 0);
    const { updatedStats, isNewBest, entryRank } = recordGameResult({
      studentName: studentProfile.studentName,
      studentClass: studentProfile.studentClass,
      mode: selectedMode,
      category: selectedCategory,
      score: result.score,
      correctCount,
      totalCount: result.records.length,
      bestStreak: result.bestStreak,
    });

    setStats(updatedStats);
    setLastRun({
      score: result.score,
      bestStreak: result.bestStreak,
      isNewBest,
      entryRank,
      isCustomPractice,
      records: result.records,
    });
    setGameState('GAME_OVER');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetStats = () => {
    soundEngine.playClick();
    setStats(resetPlayerStats());
  };

  const handleUpdateCreatorName = (name: string) => {
    soundEngine.playClick();
    setStats(updateCreatorDisplayName(name));
  };

  const handleViewLeaderboard = () => {
    soundEngine.playClick();
    setGameState('TITLE_MENU');
    window.setTimeout(() => {
      document.getElementById('leaderboard')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  if (gameState === 'PLAYING') {
    return (
      <GameArena
        key={sessionId}
        mode={selectedMode}
        category={selectedCategory}
        questionCount={questionCount}
        difficultyPref={difficultyPref}
        studentName={studentProfile.studentName}
        customQuestions={customQuestions}
        muted={muted}
        onToggleMute={handleToggleMute}
        onQuitToMenu={() => {
          soundEngine.playClick();
          setCustomQuestions(undefined);
          setGameState('TITLE_MENU');
        }}
        onFinishGame={handleFinishGame}
      />
    );
  }

  if (gameState === 'GAME_OVER' && lastRun) {
    return (
      <GameOverSummary
        studentName={studentProfile.studentName}
        studentClass={studentProfile.studentClass}
        mode={selectedMode}
        category={selectedCategory}
        score={lastRun.score}
        bestStreak={lastRun.bestStreak}
        isNewBest={lastRun.isNewBest}
        entryRank={lastRun.entryRank}
        isCustomPractice={lastRun.isCustomPractice}
        records={lastRun.records}
        onPlayAgain={() => {
          if (lastRun.isCustomPractice && customQuestions) {
            handlePracticeCustom(customQuestions);
          } else {
            handleStartGame();
          }
        }}
        onViewLeaderboard={handleViewLeaderboard}
        onMainMenu={() => {
          soundEngine.playClick();
          setCustomQuestions(undefined);
          setGameState('TITLE_MENU');
        }}
      />
    );
  }

  return (
    <TitleLobby
      selectedMode={selectedMode}
      selectedCategory={selectedCategory}
      questionCount={questionCount}
      difficultyPref={difficultyPref}
      studentProfile={studentProfile}
      stats={stats}
      muted={muted}
      onSelectMode={(mode) => {
        soundEngine.playClick();
        setSelectedMode(mode);
      }}
      onSelectCategory={(cat) => {
        soundEngine.playClick();
        setSelectedCategory(cat);
      }}
      onSelectQuestionCount={(count) => {
        soundEngine.playClick();
        setQuestionCount(count);
      }}
      onSelectDifficulty={(diff) => {
        soundEngine.playClick();
        setDifficultyPref(diff);
      }}
      onUpdateProfile={handleUpdateProfile}
      onToggleMute={handleToggleMute}
      onStartGame={handleStartGame}
      onPracticeCustom={handlePracticeCustom}
      onResetStats={handleResetStats}
      onUpdateCreatorName={handleUpdateCreatorName}
    />
  );
}
