import React, { useState, useEffect } from 'react';
import type { User } from './types/user.types';
import type { QuizQuestion, DifficultyLevel } from './types/quiz.types';
import { authService } from './services/authService';
import { decryptApiKey } from './utils/encryption';
import { generateQuizQuestions } from './services/llmService';
import { saveQuizResult } from './services/scoreManager';

import { ParticleBackground } from './components/Common/ParticleBackground';
import { Toast } from './components/Common/Toast';
import type { ToastType } from './components/Common/Toast';
import { CONFIG } from './config';
import { LoginForm } from './components/Auth/LoginForm';
import { FairLoginForm } from './components/Auth/FairLoginForm';
import { RegisterForm } from './components/Auth/RegisterForm';
import { EmailVerification } from './components/Auth/EmailVerification';
import { ApiKeySetup } from './components/ApiKey/ApiKeySetup';
import { ApiKeyManager } from './components/ApiKey/ApiKeyManager';
import { QuizSetup } from './components/Quiz/QuizSetup';
import { QuestionCard } from './components/Quiz/QuestionCard';
import { ScoreBoard } from './components/Quiz/ScoreBoard';
import { AdminPanel } from './components/Admin/AdminPanel';
import { Loading } from './components/Common/Loading';

export const App: React.FC = () => {
  const [view, setView] = useState<string>('login');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentUserPassword, setCurrentUserPassword] = useState<string>('');
  
  // Registration Verification Temporary State
  const [verifyData, setVerifyData] = useState<{ userId: string; email: string } | null>(null);

  // Quiz Playing State
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [questionTimes, setQuestionTimes] = useState<Record<number, number>>({});
  const [correctAnswersMap, setCorrectAnswersMap] = useState<Record<number, boolean>>({});
  const [questionsCorrectCount, setQuestionsCorrectCount] = useState<number>(0);
  const [quizTopic, setQuizTopic] = useState<string>('');
  const [quizDifficulty, setQuizDifficulty] = useState<DifficultyLevel>('medium');

  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMsg, setLoadingMsg] = useState<string>('');
  const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
    message: '',
    type: 'info',
    isVisible: false
  });

  const showToast = (message: string, type: ToastType = 'info') => {
    setToast({ message, type, isVisible: true });
  };

  const closeToast = () => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  };

  // Attempt auto-login on mount
  useEffect(() => {
    const tryAutoLogin = async () => {
      const user = await authService.getCurrentUser();
      if (user) {
        setCurrentUser(user);
        if (CONFIG.FAIR_MODE) {
          setCurrentUserPassword('FairModePassword123!');
        }
        setView((user.apiKey || localStorage.getItem('quiz_app_global_api_key')) ? 'quiz-setup' : 'api-key-setup');
      }
    };
    tryAutoLogin();
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    // Grab user password from inputs at login time to decrypt keys in-memory
    const passInput = (document.querySelector('input[type="password"]') as HTMLInputElement)?.value || '';
    setCurrentUserPassword(CONFIG.FAIR_MODE ? 'FairModePassword123!' : passInput);
    setView((user.apiKey || localStorage.getItem('quiz_app_global_api_key')) ? 'quiz-setup' : 'api-key-setup');
  };

  const handleRegisterSuccess = (userId: string, email: string) => {
    setVerifyData({ userId, email });
    setView('verify-email');
  };

  const handleVerificationSuccess = () => {
    setView('login');
    setVerifyData(null);
  };

  const handleApiKeySetupSuccess = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    setView('quiz-setup');
  };

  const handleStartQuiz = async (topic: string, difficulty: DifficultyLevel, count: number) => {
    if (!currentUser) return;
    setIsLoading(true);
    setLoadingMsg(`Consultando o Gemini para gerar questões sobre ${topic}...`);
    
    try {
      let apiKeyPlain = localStorage.getItem('quiz_app_global_api_key') || '';
      if (!apiKeyPlain && currentUser.apiKey) {
        apiKeyPlain = await decryptApiKey(currentUser.apiKey.encryptedKey, currentUserPassword);
      }
      
      const questions = await generateQuizQuestions(apiKeyPlain, topic, difficulty, count);
      setQuizQuestions(questions);
      setCurrentQuestionIndex(0);
      setQuestionTimes({});
      setCorrectAnswersMap({});
      setQuestionsCorrectCount(0);
      setQuizTopic(topic);
      setQuizDifficulty(difficulty);
      setView('quiz');
    } catch {
      showToast('Erro ao obter perguntas do Gemini. Tente novamente.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelected = (_selectedIndex: number, timeSpent: number, isCorrect: boolean) => {
    setQuestionTimes((prev) => ({ ...prev, [currentQuestionIndex]: timeSpent }));
    setCorrectAnswersMap((prev) => ({ ...prev, [currentQuestionIndex]: isCorrect }));
    if (isCorrect) {
      setQuestionsCorrectCount((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex + 1 < quizQuestions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      // Save results
      if (!currentUser) return;
      const totalTime = Object.values(questionTimes).reduce((acc, t) => acc + t, 0);
      saveQuizResult(
        currentUser.id,
        quizTopic,
        quizDifficulty,
        quizQuestions.length,
        questionsCorrectCount,
        totalTime,
        questionTimes,
        correctAnswersMap
      );
      setView('scores');
    }
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setCurrentUserPassword('');
    setView('login');
    showToast('Sessão encerrada.', 'info');
  };

  const handleTitleClick = () => {
    if (view === 'quiz') {
      if (!window.confirm('Deseja realmente cancelar o quiz e voltar para a tela inicial?')) {
        return;
      }
    }
    
    // Reset quiz playing states
    setQuizQuestions([]);
    setCurrentQuestionIndex(0);
    setQuestionTimes({});
    setCorrectAnswersMap({});
    setQuestionsCorrectCount(0);
    setQuizTopic('');

    if (currentUser) {
      setView((currentUser.apiKey || localStorage.getItem('quiz_app_global_api_key')) ? 'quiz-setup' : 'api-key-setup');
    } else {
      setView('login');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col z-10">
      <ParticleBackground />

      {/* Header Layout */}
      <header className="glass-panel w-full px-6 py-4 flex justify-between items-center shadow-lg border-b border-slate-800/50">
        <h1 
          onClick={handleTitleClick}
          className="text-xl font-extrabold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-wide cursor-pointer m-0 flex items-center gap-2"
        >
          ⚡ Quiz Inteligente com IA
        </h1>
        {currentUser && (
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="text-slate-300">Olá, <strong className="text-indigo-300">{currentUser.name}</strong></span>
            {(currentUser.apiKey || (localStorage.getItem('quiz_app_global_api_key') && localStorage.getItem('quiz_app_global_api_key') !== 'mock-key-for-testing')) && (
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                Gemini Ativo
              </span>
            )}
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              Sair
            </button>
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 flex flex-col justify-center">
        {isLoading ? (
          <Loading message={loadingMsg} />
        ) : (
          <>
            {view === 'login' && (
              CONFIG.FAIR_MODE ? (
                <FairLoginForm
                  onLoginSuccess={handleLoginSuccess}
                  showToastMessage={showToast}
                />
              ) : (
                <LoginForm
                  onLoginSuccess={handleLoginSuccess}
                  setView={setView}
                  showToastMessage={showToast}
                />
              )
            )}
            {view === 'register' && (
              <RegisterForm
                onRegisterSuccess={handleRegisterSuccess}
                setView={setView}
                showToastMessage={showToast}
              />
            )}
            {view === 'verify-email' && verifyData && (
              <EmailVerification
                userId={verifyData.userId}
                email={verifyData.email}
                onVerificationSuccess={handleVerificationSuccess}
                setView={setView}
                showToastMessage={showToast}
              />
            )}
            {view === 'api-key-setup' && currentUser && (
              <ApiKeySetup
                currentUser={currentUser}
                currentUserPassword={currentUserPassword}
                onSetupSuccess={handleApiKeySetupSuccess}
                showToastMessage={showToast}
              />
            )}
            {view === 'quiz-setup' && currentUser && (
              <div className="space-y-8">
                <QuizSetup onStartQuiz={handleStartQuiz} isLoading={isLoading} />
                <div className="max-w-md mx-auto">
                  <ApiKeyManager
                    currentUser={currentUser}
                    currentUserPassword={currentUserPassword}
                    onUpdateSuccess={(updatedUser) => {
                      setCurrentUser(updatedUser);
                      if (!updatedUser.apiKey && !localStorage.getItem('quiz_app_global_api_key')) {
                        setView('api-key-setup');
                      }
                    }}
                    showToastMessage={showToast}
                  />
                </div>
                <div className="text-center pt-2">
                  <button
                    onClick={() => setView('scores')}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold underline"
                  >
                    Ver Placar Geral & Ranking
                  </button>
                </div>
              </div>
            )}
            {view === 'quiz' && quizQuestions.length > 0 && (
              <QuestionCard
                question={quizQuestions[currentQuestionIndex]}
                questionNumber={currentQuestionIndex + 1}
                totalQuestions={quizQuestions.length}
                difficulty={quizDifficulty}
                onAnswerSelected={handleAnswerSelected}
                onNextQuestion={handleNextQuestion}
                isLastQuestion={currentQuestionIndex + 1 === quizQuestions.length}
              />
            )}
            {view === 'scores' && currentUser && (
              <ScoreBoard
                currentUser={currentUser}
                onBackToSetup={() => setView('quiz-setup')}
                setView={setView}
              />
            )}
            {view === 'admin' && (
              <AdminPanel
                onBack={() => setView('scores')}
                showToastMessage={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={closeToast}
      />
    </div>
  );
};
export default App;
