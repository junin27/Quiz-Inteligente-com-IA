import React, { useState } from 'react';
import { validateApiKey } from '../../services/llmService';
import { encryptApiKey } from '../../utils/encryption';
import { sessionStore } from '../../services/sessionStore';
import type { User } from '../../types/user.types';
import { Button } from '../Common/Button';

interface ApiKeySetupProps {
  currentUser: User;
  currentUserPassword: string;
  onSetupSuccess: (updatedUser: User) => void;
  showToastMessage: (msg: string, type: 'success' | 'error') => void;
}

export const ApiKeySetup: React.FC<ApiKeySetupProps> = ({
  currentUser,
  currentUserPassword,
  onSetupSuccess,
  showToastMessage
}) => {
  const [apiKey, setApiKey] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [provider] = useState<'gemini'>('gemini');

  const handleSetup = async (keyToUse: string, isMock: boolean) => {
    setIsValidating(true);
    try {
      const validation = await validateApiKey(keyToUse);
      if (!validation.valid) {
        showToastMessage(validation.error || 'Chave de API inválida.', 'error');
        setIsValidating(false);
        return;
      }

      // Salva a chave de forma global no localStorage
      localStorage.setItem('quiz_app_global_api_key', keyToUse);

      // Encripta a chave usando a senha do usuário
      const encrypted = await encryptApiKey(keyToUse, currentUserPassword);
      
      const updatedUser: User = {
        ...currentUser,
        apiKey: {
          provider,
          encryptedKey: encrypted,
          lastFourChars: isMock ? 'MOCK' : keyToUse.slice(-4),
          createdAt: new Date().toISOString(),
          lastUsedAt: new Date().toISOString(),
          isActive: true
        }
      };

      sessionStore.saveUser(updatedUser);
      showToastMessage('Chave de API configurada com sucesso!', 'success');
      onSetupSuccess(updatedUser);
    } catch {
      showToastMessage('Erro ao salvar a chave de API.', 'error');
    } finally {
      setIsValidating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      showToastMessage('Por favor, digite a chave de API.', 'error');
      return;
    }
    handleSetup(apiKey.trim(), false);
  };

  return (
    <div className="glass-card w-full max-w-md p-8 rounded-2xl mx-auto my-10 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <h2 className="text-2xl font-extrabold text-white text-center mb-2">Configurar Chave Gemini</h2>
      <p className="text-slate-400 text-xs text-center mb-6 leading-relaxed">
        Insira sua chave do Google AI Studio para que a IA gere perguntas personalizadas em tempo real.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Provedor</label>
          <select
            disabled
            className="w-full px-4 py-3 bg-slate-950/50 border border-slate-800 rounded-xl text-white outline-none cursor-not-allowed"
          >
            <option value="gemini">Google Gemini (gemini-2.5-flash)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Chave de API (Gemini API Key)</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full px-4 py-3 bg-slate-950/50 border border-slate-800 rounded-xl text-white outline-none placeholder-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
          />
        </div>

        <Button type="submit" isLoading={isValidating} className="w-full">
          Validar e Salvar
        </Button>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-slate-800/60"></div>
          <span className="flex-shrink mx-4 text-xs text-slate-500 font-semibold uppercase">ou</span>
          <div className="flex-grow border-t border-slate-800/60"></div>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => handleSetup('mock-key-for-testing', true)}
          disabled={isValidating}
          className="w-full text-xs font-bold"
        >
          Usar Simulador Offline (Sem Chave)
        </Button>
      </form>
    </div>
  );
};
export default ApiKeySetup;
