import type {
  CategoryId,
  GameMode,
  LeaderboardEntry,
  PlayerStats,
  StudentProfile,
} from '../types/game';

const STATS_KEY = 'grandstage_qa_stats_v2';
const PROFILE_KEY = 'grandstage_qa_student_profile_v1';
const CREATOR_NAME_KEY = 'grandstage_qa_creator_name_v1';

const DEFAULT_CREATOR_NAME = 'Arimi Faozan & ALAUSA ABDUL QUADRI';

function getStoredCreatorName(): string {
  try {
    const saved = localStorage.getItem(CREATOR_NAME_KEY);
    if (saved && saved.trim()) {
      if (saved.trim() === 'Arimi Faozan') {
        localStorage.setItem(CREATOR_NAME_KEY, DEFAULT_CREATOR_NAME);
        return DEFAULT_CREATOR_NAME;
      }
      return saved.trim();
    }
  } catch {
    // Ignore storage failures
  }
  return DEFAULT_CREATOR_NAME;
}

export function createCreatorEntry(name?: string): LeaderboardEntry {
  return {
    id: 'creator-founder-1',
    timestamp: Date.now(),
    studentName: (name ?? getStoredCreatorName()).trim() || DEFAULT_CREATOR_NAME,
    studentClass: 'Game Creator',
    mode: 'classic',
    category: 'all',
    score: 5000,
    correctCount: 10,
    totalCount: 10,
    accuracy: 100,
    bestStreak: 10,
    isCreator: true,
  };
}

function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (Boolean(a.isCreator) !== Boolean(b.isCreator)) {
      return a.isCreator ? -1 : 1;
    }
    return b.score - a.score || b.accuracy - a.accuracy || b.timestamp - a.timestamp;
  });
}

function ensureCreatorFirst(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const hasCreator = entries.some((e) => e.isCreator);
  const normalized = entries.map((e) =>
    e.isCreator && e.studentName.trim() === 'Arimi Faozan'
      ? { ...e, studentName: DEFAULT_CREATOR_NAME }
      : e,
  );
  const withCreator = hasCreator ? normalized : [createCreatorEntry(), ...normalized];
  return sortLeaderboardEntries(withCreator).slice(0, 100);
}

function buildDefaultStats(): PlayerStats {
  return {
    bestScores: {
      classic: 0,
      blitz: 0,
      survival: 0,
    },
    bestStreak: 0,
    totalGamesPlayed: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    leaderboard: [createCreatorEntry()],
  };
}

export function loadStudentProfile(): StudentProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { studentName: '', studentClass: '' };
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return {
      studentName: typeof parsed.studentName === 'string' ? parsed.studentName : '',
      studentClass: typeof parsed.studentClass === 'string' ? parsed.studentClass : '',
    };
  } catch {
    return { studentName: '', studentClass: '' };
  }
}

export function saveStudentProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage failures
  }
}

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return buildDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    const rawBoard = Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [];
    return {
      bestScores: {
        classic: parsed.bestScores?.classic ?? 0,
        blitz: parsed.bestScores?.blitz ?? 0,
        survival: parsed.bestScores?.survival ?? 0,
      },
      bestStreak: parsed.bestStreak ?? 0,
      totalGamesPlayed: parsed.totalGamesPlayed ?? 0,
      totalAnswered: parsed.totalAnswered ?? 0,
      totalCorrect: parsed.totalCorrect ?? 0,
      leaderboard: ensureCreatorFirst(rawBoard),
    };
  } catch {
    return buildDefaultStats();
  }
}

export function updateCreatorDisplayName(newName: string): PlayerStats {
  const cleanName = newName.trim() || DEFAULT_CREATOR_NAME;
  try {
    localStorage.setItem(CREATOR_NAME_KEY, cleanName);
  } catch {
    // Ignore
  }
  const current = loadPlayerStats();
  const updatedBoard = ensureCreatorFirst(
    current.leaderboard.map((entry) =>
      entry.isCreator ? { ...entry, studentName: cleanName } : entry,
    ),
  );
  const updatedStats: PlayerStats = {
    ...current,
    leaderboard: updatedBoard,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(updatedStats));
  } catch {
    // Ignore
  }
  return updatedStats;
}

export function recordGameResult(params: {
  studentName: string;
  studentClass: string;
  mode: GameMode;
  category: CategoryId;
  score: number;
  correctCount: number;
  totalCount: number;
  bestStreak: number;
}): {
  updatedStats: PlayerStats;
  isNewBest: boolean;
  entryRank: number;
} {
  const current = loadPlayerStats();
  const prevBest = current.bestScores[params.mode] ?? 0;
  const isNewBest = params.score > prevBest && params.score > 0;
  const accuracy =
    params.totalCount > 0
      ? Math.round((params.correctCount / params.totalCount) * 100)
      : 0;

  const cleanName = params.studentName.trim() || 'Guest Student';
  const cleanClass = params.studentClass.trim();

  const entry: LeaderboardEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    studentName: cleanName,
    studentClass: cleanClass,
    mode: params.mode,
    category: params.category,
    score: params.score,
    correctCount: params.correctCount,
    totalCount: params.totalCount,
    accuracy,
    bestStreak: params.bestStreak,
  };

  const sortedBoard = ensureCreatorFirst([entry, ...current.leaderboard]);
  const entryRank = sortedBoard.findIndex((item) => item.id === entry.id) + 1;

  const updatedStats: PlayerStats = {
    bestScores: {
      ...current.bestScores,
      [params.mode]: Math.max(prevBest, params.score),
    },
    bestStreak: Math.max(current.bestStreak, params.bestStreak),
    totalGamesPlayed: current.totalGamesPlayed + 1,
    totalAnswered: current.totalAnswered + params.totalCount,
    totalCorrect: current.totalCorrect + params.correctCount,
    leaderboard: sortedBoard,
  };

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(updatedStats));
  } catch {
    // Ignore storage quota errors
  }

  return { updatedStats, isNewBest, entryRank };
}

export function resetPlayerStats(): PlayerStats {
  const fresh = buildDefaultStats();
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore
  }
  return fresh;
}
