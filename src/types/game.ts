export type CategoryId =
  | 'all'
  | 'science'
  | 'history'
  | 'geography'
  | 'arts'
  | 'technology'
  | 'cinema'
  | 'math'
  | 'english'
  | 'sports'
  | 'nature';

export type QuestionCategory = Exclude<CategoryId, 'all'>;

export type Difficulty = 'easy' | 'medium' | 'hard';

export type DifficultyPreference = 'easy' | 'balanced' | 'hard';

export type QuestionCount = 5 | 10 | 15 | 20;

export type GameMode = 'classic' | 'blitz' | 'survival';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface Question {
  id: string;
  category: QuestionCategory;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortDesc: string;
}

export interface ModeMeta {
  id: GameMode;
  label: string;
  summary: string;
  rules: string;
}

export type LifelineType = 'fiftyFifty' | 'freezeTime' | 'swapQuestion';

export interface LifelinesRemaining {
  fiftyFifty: number;
  freezeTime: number;
  swapQuestion: number;
}

export interface AnsweredRecord {
  question: Question;
  selectedIndex: number | null; // null when timed out
  isCorrect: boolean;
  pointsEarned: number;
  timeTakenSec: number;
}

export interface LeaderboardEntry {
  id: string;
  timestamp: number;
  studentName: string;
  studentClass: string;
  mode: GameMode;
  category: CategoryId;
  score: number;
  correctCount: number;
  totalCount: number;
  accuracy: number;
  bestStreak: number;
  isCreator?: boolean;
}

export interface StudentProfile {
  studentName: string;
  studentClass: string;
}

export interface PlayerStats {
  bestScores: Record<GameMode, number>;
  bestStreak: number;
  totalGamesPlayed: number;
  totalAnswered: number;
  totalCorrect: number;
  leaderboard: LeaderboardEntry[];
}

