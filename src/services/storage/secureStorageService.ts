// [FILE: src/services/storage/secureStorageService.ts]
import EncryptedStorage from 'react-native-encrypted-storage';
import { logger } from '@shared/utils/logger';
import { STORAGE_KEYS } from '@shared/constants/storageKeys';

export async function getAuthToken(): Promise<string | null> {
  try {
    return await EncryptedStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}
export async function setAuthToken(token: string): Promise<void> {
  await EncryptedStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
}
export async function deleteAuthToken(): Promise<void> {
  try {
    await EncryptedStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    /* ok */
  }
}

// Biometric email — persists across logout so biometric can re-authenticate
export async function saveBiometricEmail(email: string): Promise<void> {
  await EncryptedStorage.setItem('biometric_email', email);
}
export async function getBiometricEmail(): Promise<string | null> {
  try {
    return await EncryptedStorage.getItem('biometric_email');
  } catch {
    return null;
  }
}
export async function getEncryptionKey(
  recordingId: string,
): Promise<string | null> {
  try {
    return await EncryptedStorage.getItem(
      `${STORAGE_KEYS.ENC_KEY_PREFIX}${recordingId}`,
    );
  } catch {
    return null;
  }
}
export async function setEncryptionKey(
  recordingId: string,
  key: string,
): Promise<void> {
  await EncryptedStorage.setItem(
    `${STORAGE_KEYS.ENC_KEY_PREFIX}${recordingId}`,
    key,
  );
}
export async function deleteEncryptionKey(recordingId: string): Promise<void> {
  try {
    await EncryptedStorage.removeItem(
      `${STORAGE_KEYS.ENC_KEY_PREFIX}${recordingId}`,
    );
  } catch {
    /* ok */
  }
}
// ─────────────────────────────────────────────────────────────────────────────
