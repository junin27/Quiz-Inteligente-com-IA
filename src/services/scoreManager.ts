import type { DifficultyLevel, Score } from '../types/quiz.types';
import { calculateQuestionScore } from './quizLogic';
import { sessionStore } from './sessionStore';
import { generateUuid } from '../utils/uuidGenerator';

/**
 * Cria e persiste um registro de pontuação completo de um quiz concluído no sessionStore.
 * 
 * Exemplo de uso:
 * ```typescript
 * const result = saveQuizResult('u-123', 'Python', 'easy', 5, 4, 60, {0:10, 1:8, 2:12, 3:20, 4:10}, {0:true, 1:true, 2:true, 3:false, 4:true});
 * ```
 */
export function saveQuizResult(
  userId: string,
  topic: string,
  difficulty: DifficultyLevel,
  questionsTotal: number,
  questionsCorrect: number,
  timeSpent: number,
  questionTimes: Record<number, number>,
  correctAnswersMap: Record<number, boolean>
): Score {
  let totalScore = 0;
  for (let i = 0; i < questionsTotal; i++) {
    const isCorrect = correctAnswersMap[i] || false;
    const timeUsed = questionTimes[i] || 0;
    totalScore += calculateQuestionScore(isCorrect, timeUsed, difficulty);
  }

  const percentageCorrect = Math.round((questionsCorrect / questionsTotal) * 100);
  const now = new Date().toISOString();

  const score: Score = {
    id: generateUuid(),
    userId,
    topic,
    difficulty,
    questionsTotal,
    questionsCorrect,
    percentageCorrect,
    totalScore,
    timeSpent,
    createdAt: now,
    completedAt: now
  };

  sessionStore.saveScore(score);
  return score;
}
