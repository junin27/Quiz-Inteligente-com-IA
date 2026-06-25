import React, { useState } from 'react';
import type { DifficultyLevel } from '../../types/quiz.types';
import type { User } from '../../types/user.types';
import { getLeaderboard } from '../../services/leaderboardManager';
import { sessionStore } from '../../services/sessionStore';
import { Button } from '../Common/Button';
import { CONFIG } from '../../config';

interface ScoreBoardProps {
  currentUser: User;
  onBackToSetup: () => void;
  setView: (view: string) => void;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  currentUser,
  onBackToSetup,
  setView
}) => {
  const [historyTopicFilter, setHistoryTopicFilter] = useState('');
  const [historyDiffFilter, setHistoryDiffFilter] = useState<DifficultyLevel | ''>('');
  
  const [leaderboardTopicFilter, setLeaderboardTopicFilter] = useState('');
  const [leaderboardDiffFilter, setLeaderboardDiffFilter] = useState<DifficultyLevel | ''>('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleClearHistory = () => {
    if (!window.confirm('Tem certeza de que deseja limpar todo o seu histórico de pontuações? Suas pontuações também sumirão do ranking.')) return;
    sessionStore.clearUserScores(currentUser.id);
    setRefreshTrigger((prev) => prev + 1);
  };

  // Get user scores
  const userScores = sessionStore.getScores(currentUser.id)
    .filter((s) => !historyTopicFilter || s.topic.toLowerCase() === historyTopicFilter.toLowerCase())
    .filter((s) => !historyDiffFilter || s.difficulty === historyDiffFilter);

  // Stats
  const allUserScores = sessionStore.getScores(currentUser.id);
  const bestScore = allUserScores.length > 0 ? Math.max(...allUserScores.map(s => s.totalScore)) : 0;
  const avgScore = allUserScores.length > 0 ? Math.round(allUserScores.reduce((acc, s) => acc + s.totalScore, 0) / allUserScores.length) : 0;
  
  const getFavoriteTopic = () => {
    if (allUserScores.length === 0) return '-';
    const counts: Record<string, number> = {};
    for (const s of allUserScores) {
      counts[s.topic] = (counts[s.topic] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  };

  // Get Leaderboard entries
  const leaderboard = getLeaderboard(
    leaderboardTopicFilter || undefined,
    leaderboardDiffFilter || undefined
  );

  return (
    <div className="w-full max-w-4xl mx-auto my-6 space-y-8">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-5 rounded-2xl border border-slate-800/60 flex flex-col items-center justify-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Melhor Pontuação</span>
          <span className="text-3xl font-extrabold text-indigo-400 font-mono">{bestScore}</span>
        </div>
        <div className="glass-card p-5 rounded-2xl border border-slate-800/60 flex flex-col items-center justify-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Média de Pontos</span>
          <span className="text-3xl font-extrabold text-cyan-400 font-mono">{avgScore}</span>
        </div>
        <div className="glass-card p-5 rounded-2xl border border-slate-800/60 flex flex-col items-center justify-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Tópico Favorito</span>
          <span className="text-xl font-bold text-violet-400 truncate max-w-full text-center mt-1">{getFavoriteTopic()}</span>
        </div>
      </div>

      {/* Main Grid: Leaderboard vs History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Ranking Global (Leaderboard) */}
        <div className="glass-card p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white">Ranking Global (Top 5)</h3>
            <button
              onClick={() => setView('admin')}
              className="text-xs text-slate-500 hover:text-indigo-400 transition-colors font-semibold"
            >
              Painel Admin
            </button>
          </div>

          {/* Leaderboard Filters */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Tópico</label>
              <input
                type="text"
                placeholder="Filtrar tópico..."
                value={leaderboardTopicFilter}
                onChange={(e) => setLeaderboardTopicFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800/80 rounded-lg text-white outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Dificuldade</label>
              <select
                value={leaderboardDiffFilter}
                onChange={(e) => setLeaderboardDiffFilter(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800/80 rounded-lg text-slate-200 outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="">Todas</option>
                <option value="easy">Fácil</option>
                <option value="medium">Médio</option>
                <option value="hard">Difícil</option>
              </select>
            </div>
          </div>

          {/* Leaderboard Entries */}
          <div className="space-y-3">
            {leaderboard.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">Nenhuma pontuação registrada.</p>
            ) : (
              leaderboard.map((entry) => (
                <div
                  key={entry.position}
                  className={`flex items-center justify-between p-3.5 rounded-xl border ${
                    entry.userId === currentUser.id
                      ? 'bg-indigo-600/10 border-indigo-500/30'
                      : 'bg-slate-950/20 border-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className={`w-6 h-6 flex items-center justify-center rounded-lg text-xs font-bold ${
                      entry.position === 1 ? 'bg-amber-500/20 text-amber-400' :
                      entry.position === 2 ? 'bg-slate-300/20 text-slate-300' :
                      entry.position === 3 ? 'bg-amber-700/20 text-amber-600' :
                      'bg-slate-800/40 text-slate-400'
                    }`}>
                      {entry.position}
                    </span>
                    <div>
                      <span className="font-semibold text-sm text-slate-200">{entry.userName}</span>
                      {CONFIG.FAIR_MODE && (
                        <div className="text-[10px] text-indigo-300/80 font-mono">
                          {entry.userEmail}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500 font-medium">
                        {entry.topic} • {entry.difficulty}
                      </div>
                    </div>
                  </div>
                  <span className="font-bold text-sm font-mono text-indigo-300">{entry.score} pts</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Histórico Pessoal */}
        <div className="glass-card p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white">Seu Histórico (Últimos Quizzes)</h3>
            <button
              onClick={handleClearHistory}
              className="text-xs text-slate-500 hover:text-rose-400 transition-colors font-semibold"
            >
              Limpar Histórico
            </button>
          </div>

          {/* History Filters */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Tópico</label>
              <input
                type="text"
                placeholder="Filtrar tópico..."
                value={historyTopicFilter}
                onChange={(e) => setHistoryTopicFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800/80 rounded-lg text-white outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Dificuldade</label>
              <select
                value={historyDiffFilter}
                onChange={(e) => setHistoryDiffFilter(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800/80 rounded-lg text-slate-200 outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="">Todas</option>
                <option value="easy">Fácil</option>
                <option value="medium">Médio</option>
                <option value="hard">Difícil</option>
              </select>
            </div>
          </div>

          {/* History List */}
          <div className="space-y-3 max-h-[290px] overflow-y-auto pr-1 no-scrollbar">
            {userScores.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">Nenhum quiz encontrado.</p>
            ) : (
              userScores
                .slice(-10)
                .reverse()
                .map((score) => (
                  <div
                    key={score.id}
                    className="flex justify-between items-center p-3 rounded-xl bg-slate-950/20 border border-slate-900"
                  >
                    <div>
                      <span className="font-bold text-sm text-slate-200">{score.topic}</span>
                      <div className="text-[10px] text-slate-400 font-medium">
                        Dificuldade: <span className="font-bold">{score.difficulty}</span> • Acertos: <span className="font-bold">{score.questionsCorrect}/{score.questionsTotal}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-sm font-mono text-cyan-400">{score.totalScore} pts</span>
                      <div className="text-[9px] text-slate-500">{new Date(score.completedAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

      </div>

      <div className="flex justify-center pt-4">
        <Button onClick={onBackToSetup} className="w-full md:w-auto">
          Novo Quiz
        </Button>
      </div>
    </div>
  );
};
export default ScoreBoard;
