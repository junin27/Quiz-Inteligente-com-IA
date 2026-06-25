export interface EncryptedData {
  ciphertext: string; // base64
  iv: string; // base64
  salt: string; // base64
}

export interface ApiKeyInfo {
  provider: 'gemini';
  encryptedKey: EncryptedData;
  lastFourChars: string;
  createdAt: string;
  lastUsedAt: string;
  isActive: boolean;
}
