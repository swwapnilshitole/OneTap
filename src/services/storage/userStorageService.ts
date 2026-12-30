// [FILE: src/services/storage/userStorageService.ts]
// Local user registry — stores registered users in EncryptedStorage.
// POC only: passwords are stored as plain text. In production, use bcrypt/Argon2.
import EncryptedStorage from 'react-native-encrypted-storage';
import { STORAGE_KEYS } from '@shared/constants/storageKeys';

export interface RegisteredUser {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly password: string; // plain text — POC only
  readonly dob: string | null; // DD/MM/YYYY or null
  readonly createdAt: string;
}

async function getAllUsers(): Promise<Record<string, RegisteredUser>> {
  try {
    const raw = await EncryptedStorage.getItem(STORAGE_KEYS.REGISTERED_USERS);
    return raw ? (JSON.parse(raw) as Record<string, RegisteredUser>) : {};
  } catch {
    return {};
  }
}

/** Returns the registered user for this email, or null if not found. */
export async function findUserByEmail(
  email: string,
): Promise<RegisteredUser | null> {
  const users = await getAllUsers();
  return users[email.toLowerCase()] ?? null;
}

/**
 * Creates a new user in the local registry.
 * Throws 'EMAIL_ALREADY_REGISTERED' if the email is taken.
 */
export async function createUser(
  firstName: string,
  lastName: string,
  email: string,
  password: string,
  dob: string | null,
): Promise<RegisteredUser> {
  const users = await getAllUsers();
  const key = email.toLowerCase().trim();
  if (users[key]) {
    throw new Error('EMAIL_ALREADY_REGISTERED');
  }
  const user: RegisteredUser = {
    id: `user_${key.replace(/[^a-z0-9]/g, '_')}`,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: key,
    password,
    dob: dob || null,
    createdAt: new Date().toISOString(),
  };
  users[key] = user;
  await EncryptedStorage.setItem(
    STORAGE_KEYS.REGISTERED_USERS,
    JSON.stringify(users),
  );
  return user;
}
// ─────────────────────────────────────────────────────────────────────────────
