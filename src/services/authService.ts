import bcrypt from 'bcryptjs';
import { sessionStore } from './sessionStore';
import { generateAccessToken, verifyAccessToken } from '../utils/token';
import { generateUuid } from '../utils/uuidGenerator';
import { CONFIG } from '../config';
import { encryptApiKey } from '../utils/encryption';
import type { User } from '../types/user.types';
import type { RegisterInput, LoginInput } from '../utils/validation';

const RATE_LIMIT_KEY = 'quiz_app_login_attempts';
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 30 * 60 * 1000; // 30 minutes in ms

interface RateLimitData {
  attempts: number;
  blockedUntil: number | null;
}

function getRateLimitData(email: string): RateLimitData {
  const raw = localStorage.getItem(RATE_LIMIT_KEY);
  if (!raw) return { attempts: 0, blockedUntil: null };
  const records = JSON.parse(raw);
  return records[email] || { attempts: 0, blockedUntil: null };
}

function setRateLimitData(email: string, data: RateLimitData): void {
  const raw = localStorage.getItem(RATE_LIMIT_KEY);
  const records = raw ? JSON.parse(raw) : {};
  records[email] = data;
  localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(records));
}

export class AuthService {
  async register(input: RegisterInput): Promise<{ success: boolean; message: string; userId: string }> {
    const existing = sessionStore.findUserByEmail(input.email);
    if (existing) {
      throw new Error('Falha no cadastro com as informações fornecidas.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const newUser: User = {
      id: generateUuid(),
      email: input.email.toLowerCase().trim(),
      passwordHash,
      name: input.name,
      emailVerified: false,
      createdAt: new Date().toISOString(),
    };

    sessionStore.saveUser(newUser);
    return {
      success: true,
      message: 'Verifique seu email para ativar a conta',
      userId: newUser.id
    };
  }

  async login(input: LoginInput): Promise<{ success: boolean; token: string; user: { id: string; email: string; name: string; emailVerified: boolean } }> {
    const email = input.email.toLowerCase().trim();
    this.checkRateLimit(email);

    const user = sessionStore.findUserByEmail(email);
    if (!user) {
      this.handleFailedAttempt(email);
      throw new Error('Email ou senha inválidos');
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      this.handleFailedAttempt(email);
      throw new Error('Email ou senha inválidos');
    }

    this.resetRateLimit(email);
    const token = await generateAccessToken(user.id, user.email);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    sessionStore.setSession({
      currentUserId: user.id,
      token,
      tokenExpiresAt: expiresAt
    });

    return {
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: user.emailVerified
      }
    };
  }

  private checkRateLimit(email: string): void {
    const data = getRateLimitData(email);
    if (data.blockedUntil && data.blockedUntil > Date.now()) {
      const minutesLeft = Math.ceil((data.blockedUntil - Date.now()) / (60 * 1000));
      throw new Error(`Muitas tentativas de login. Tente novamente em ${minutesLeft} minutos.`);
    }
  }

  private handleFailedAttempt(email: string): void {
    const data = getRateLimitData(email);
    data.attempts += 1;
    if (data.attempts >= MAX_ATTEMPTS) {
      data.blockedUntil = Date.now() + LOCKOUT_DURATION;
      data.attempts = 0;
    }
    setRateLimitData(email, data);
  }

  private resetRateLimit(email: string): void {
    setRateLimitData(email, { attempts: 0, blockedUntil: null });
  }

  logout(): void {
    sessionStore.clearSession();
  }

  async verifyEmail(token: string): Promise<boolean> {
    try {
      const payload = await verifyAccessToken(token);
      const user = sessionStore.getUser(payload.userId);
      if (!user) return false;
      user.emailVerified = true;
      sessionStore.saveUser(user);
      return true;
    } catch {
      return false;
    }
  }

  async loginFair(name?: string, email?: string): Promise<{ success: boolean; token: string; user: { id: string; email: string; name: string; emailVerified: boolean } }> {
    const finalName = name?.trim() || 'Jogador não informado';
    const hasEmail = email && email.trim().length > 0;
    const finalEmail = hasEmail ? email!.trim().toLowerCase() : `guest_${generateUuid()}@feira.local`;
    const dummyPassword = 'FairModePassword123!';

    let user = sessionStore.findUserByEmail(finalEmail);
    if (!user) {
      user = await this.createFairUser(finalName, finalEmail, dummyPassword);
    }

    const token = await generateAccessToken(user.id, user.email);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    sessionStore.setSession({
      currentUserId: user.id,
      token,
      tokenExpiresAt: expiresAt
    });

    return {
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: user.emailVerified
      }
    };
  }

  private async createFairUser(name: string, email: string, passwordHashText: string): Promise<User> {
    const passwordHash = await bcrypt.hash(passwordHashText, 10);
    const keyToEncrypt = CONFIG.DEFAULT_API_KEY || 'mock-key-for-testing';
    const encryptedKey = await encryptApiKey(keyToEncrypt, passwordHashText);
    
    const newUser: User = {
      id: generateUuid(),
      email,
      passwordHash,
      name,
      emailVerified: true,
      createdAt: new Date().toISOString(),
      apiKey: {
        provider: 'gemini',
        encryptedKey,
        lastFourChars: CONFIG.DEFAULT_API_KEY ? CONFIG.DEFAULT_API_KEY.slice(-4) : 'MOCK',
        createdAt: new Date().toISOString(),
        lastUsedAt: new Date().toISOString(),
        isActive: true
      }
    };

    sessionStore.saveUser(newUser);
    return newUser;
  }

  async getCurrentUser(): Promise<User | null> {
    const session = sessionStore.getSession();
    if (!session.currentUserId || !session.token) return null;
    try {
      await verifyAccessToken(session.token);
      return sessionStore.getUser(session.currentUserId);
    } catch {
      sessionStore.clearSession();
      return null;
    }
  }
}

export const authService = new AuthService();
