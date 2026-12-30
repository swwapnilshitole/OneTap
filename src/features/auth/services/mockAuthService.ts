// [FILE: src/features/auth/services/mockAuthService.ts]
// POC mock JWT — base64url encoding only, no real crypto.
// Replace with a proper JWT library (e.g. react-native-pure-jwt) in production.
import { logger } from '@shared/utils/logger';
import { DEFAULT_LANGUAGE } from '@shared/constants/config';
import type { IUser } from '@features/auth/types/auth.types';
import type { RegisteredUser } from '@services/storage/userStorageService';

const MOCK_HEADER = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'; // {"alg":"HS256","typ":"JWT"}

function b64Encode(str: string): string {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function b64Decode(str: string): string {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad =
    padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  return decodeURIComponent(escape(atob(padded + pad)));
}

export async function signToken(user: IUser): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload = b64Encode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      iat: now,
      exp: now + 28800,
    }),
  );
  // Mock signature — not cryptographically secure, POC only
  const signature = b64Encode(`mock-sig-${user.id}`);
  return `${MOCK_HEADER}.${payload}.${signature}`;
}

export async function verifyToken(token: string): Promise<IUser | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payloadStr = b64Decode(parts[1] ?? '');
    const payload = JSON.parse(payloadStr) as {
      sub?: string;
      email?: string;
      name?: string;
      exp?: number;
      iat?: number;
    };
    if (!payload.sub || !payload.email) return null;
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      logger.warn('[mockAuth] Token expired');
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name ?? 'User',
      preferredLanguage: DEFAULT_LANGUAGE,
      createdAt: new Date((payload.iat ?? now) * 1000).toISOString(),
    };
  } catch (e) {
    logger.warn('[mockAuth] Token verification failed', { error: String(e) });
    return null;
  }
}

export function buildMockUser(email: string): IUser {
  // Derive a display name from the email local part (e.g. "john.doe@..." → "John Doe")
  const localPart = email.split('@')[0] ?? 'User';
  const name = localPart
    .replace(/[._-]+/g, ' ')
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  // Stable user ID derived from email so each login email gets its own data
  const userId = `user_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

  return {
    id: userId,
    name,
    email,
    preferredLanguage: DEFAULT_LANGUAGE,
    createdAt: new Date().toISOString(),
  };
}

/** Build an IUser from a locally registered user record. */
export function buildUserFromRegistered(registered: RegisteredUser): IUser {
  return {
    id: registered.id,
    name: `${registered.firstName} ${registered.lastName}`,
    email: registered.email,
    preferredLanguage: DEFAULT_LANGUAGE,
    createdAt: registered.createdAt,
  };
}
// ─────────────────────────────────────────────────────────────────────────────
