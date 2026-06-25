import React, { useState } from 'react';
import type { DifficultyLevel } from '../../types/quiz.types';
import { Button } from '../Common/Button';

interface QuizSetupProps {
  onStartQuiz: (topic: string, difficulty: DifficultyLevel, count: number) => void;
  isLoading: boolean;
}

export const QuizSetup: React.FC<QuizSetupProps> = ({ onStartQuiz, isLoading }) => {
  const [topicMode, setTopicMode] = useState<'preset' | 'custom'>('preset');
  const [presetTopic, setPresetTopic] = useState('Python');
  const [customTopic, setCustomTopic] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [count, setCount] = useState<number>(5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTopic = topicMode === 'preset' ? presetTopic : customTopic.trim();
    if (!finalTopic) return;
    onStartQuiz(finalTopic, difficulty, count);
  };

  const presetTopics = ['Python', 'História', 'Biologia'];

  return (
    <div className="glass-card w-full max-w-lg p-8 rounded-2xl mx-auto my-6 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <h2 className="text-2xl font-extrabold text-white text-center mb-6">Iniciar Novo Quiz</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Tópico */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Tópico</label>
          <div className="flex gap-2 mb-3 bg-slate-950/40 p-1 rounded-xl border border-slate-900">
            <button
              type="button"
              onClick={() => setTopicMode('preset')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                topicMode === 'preset' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Temas Prontos
            </button>
            <button
              type="button"
              onClick={() => setTopicMode('custom')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                topicMode === 'custom' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Criar Tema Livre (IA)
            </button>
          </div>

          {topicMode === 'preset' ? (
            <div className="grid grid-cols-3 gap-3">
              {presetTopics.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPresetTopic(t)}
                  className={`py-3 rounded-xl border font-bold text-sm transition-all ${
                    presetTopic === t
                      ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg'
                      : 'border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          ) : (
            <input
              type="text"
              required
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Ex: Astrofísica, Marvel, Mitologia Nórdica..."
              className="w-full px-4 py-3 bg-slate-950/50 border border-slate-800 rounded-xl text-white outline-none placeholder-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          )}
        </div>

        {/* Dificuldade */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Dificuldade</label>
          <div className="grid grid-cols-3 gap-3">
            {(['easy', 'medium', 'hard'] as const).map((diff) => {
              const labels = { easy: 'Fácil (x1)', medium: 'Médio (x1.5)', hard: 'Difícil (x2)' };
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`py-3 rounded-xl border font-bold text-xs transition-all ${
                    difficulty === diff
                      ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg'
                      : 'border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {labels[diff]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quantidade */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Perguntas</label>
          <div className="grid grid-cols-3 gap-3">
            {[5, 10, 20].map((qCount) => (
              <button
                key={qCount}
                type="button"
                onClick={() => setCount(qCount)}
                className={`py-3 rounded-xl border font-bold text-sm transition-all ${
                  count === qCount
                    ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg'
                    : 'border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                }`}
              >
                {qCount} Questões
              </button>
            ))}
          </div>
        </div>

        <Button type="submit" isLoading={isLoading} className="w-full mt-4">
          Iniciar Quiz
        </Button>
      </form>
    </div>
  );
};
export default QuizSetup;
