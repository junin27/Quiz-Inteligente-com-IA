import React, { useState } from 'react';
import { validateApiKey } from '../../services/llmService';
import { encryptApiKey } from '../../utils/encryption';
import { sessionStore } from '../../services/sessionStore';
import type { User } from '../../types/user.types';
import { Button } from '../Common/Button';

interface ApiKeyManagerProps {
  currentUser: User;
  currentUserPassword: string;
  onUpdateSuccess: (updatedUser: User) => void;
  showToastMessage: (msg: string, type: 'success' | 'error') => void;
}

export const ApiKeyManager: React.FC<ApiKeyManagerProps> = ({
  currentUser,
  currentUserPassword,
  onUpdateSuccess,
  showToastMessage
}) => {
  const [apiKey, setApiKey] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const globalKey = localStorage.getItem('quiz_app_global_api_key');
  const keyRecord = currentUser.apiKey || (globalKey ? {
    provider: 'gemini',
    encryptedKey: { cipherText: '', iv: '', salt: '' },
    lastFourChars: globalKey === 'mock-key-for-testing' ? 'MOCK' : globalKey.slice(-4),
    createdAt: new Date().toISOString(),
    lastUsedAt: new Date().toISOString(),
    isActive: true
  } : undefined);

  const handleDelete = () => {
    if (!window.confirm('Tem certeza de que deseja excluir sua chave de API?')) return;
    
    const updatedUser: User = {
      ...currentUser,
      apiKey: undefined
    };
    
    localStorage.removeItem('quiz_app_global_api_key');
    sessionStore.saveUser(updatedUser);
    showToastMessage('Chave de API excluída com sucesso.', 'success');
    onUpdateSuccess(updatedUser);
    setIsEditing(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      showToastMessage('Por favor, informe a nova chave.', 'error');
      return;
    }

    setIsUpdating(true);
    try {
      const validation = await validateApiKey(apiKey.trim());
      if (!validation.valid) {
        showToastMessage(validation.error || 'Chave inválida.', 'error');
        setIsUpdating(false);
        return;
      }

      // Salva a chave de forma global no localStorage
      localStorage.setItem('quiz_app_global_api_key', apiKey.trim());

      const encrypted = await encryptApiKey(apiKey.trim(), currentUserPassword);
      const updatedUser: User = {
        ...currentUser,
        apiKey: {
          provider: 'gemini',
          encryptedKey: encrypted,
          lastFourChars: apiKey.trim().slice(-4),
          createdAt: new Date().toISOString(),
          lastUsedAt: new Date().toISOString(),
          isActive: true
        }
      };

      sessionStore.saveUser(updatedUser);
      showToastMessage('Chave de API atualizada com sucesso!', 'success');
      onUpdateSuccess(updatedUser);
      setIsEditing(false);
      setApiKey('');
    } catch {
      showToastMessage('Erro ao atualizar a chave de API.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="glass-card p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-6">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <h3 className="text-lg font-bold text-white">Gerenciamento de API Key</h3>
        <span className="text-xs bg-indigo-500/20 text-indigo-400 font-semibold px-2.5 py-1 rounded-full">
          Google Gemini
        </span>
      </div>

      {keyRecord && !isEditing ? (
        <div className="space-y-4">
          <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-900 space-y-3">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400">STATUS</span>
              <span className="text-emerald-400">Ativa e Criptografada (AES-256)</span>
            </div>
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400">CHAVE</span>
              <span className="text-slate-200 font-mono">•••••••••••••{keyRecord.lastFourChars}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-400">CRIADA EM</span>
              <span className="text-slate-400">{new Date(keyRecord.createdAt).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="flex gap-4">
            <Button
              variant="secondary"
              onClick={() => setIsEditing(true)}
              className="flex-1 text-xs font-bold"
            >
              Alterar Chave
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              className="flex-1 text-xs font-bold"
            >
              Excluir Chave
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Nova Chave de API
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white outline-none placeholder-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
            />
          </div>

          <div className="flex gap-4">
            <Button
              type="submit"
              isLoading={isUpdating}
              className="flex-1 text-xs font-bold"
            >
              Salvar Chave
            </Button>
            {keyRecord && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsEditing(false)}
                className="flex-1 text-xs font-bold"
              >
                Cancelar
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  );
};
export default ApiKeyManager;
