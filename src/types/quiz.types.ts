export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  questionText: string;
  options: string[]; // precisely 4 alternatives (A, B, C, D)
  correctOptionIndex: number; // 0 to 3
  explanation: string;
}

export interface Score {
  id: string;
  userId: string;
  topic: string;
  difficulty: DifficultyLevel;
  questionsTotal: number;
  questionsCorrect: number;
  percentageCorrect: number;
  totalScore: number;
  timeSpent: number; // in seconds
  createdAt: string;
  completedAt: string;
  archived?: boolean;
  archivedAt?: string;
}

export interface LeaderboardEntry {
  position: number;
  userId: string;
  userName: string;
  userEmail: string;
  score: number;
  topic: string;
  difficulty: DifficultyLevel;
  completedAt: string;
}
