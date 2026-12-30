// [FILE: src/features/auth/types/auth.types.ts]
import type { SupportedLanguageCode } from '@i18n/types';
import type { AppError } from '@shared/utils/errorHandler';

export interface IUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly preferredLanguage: SupportedLanguageCode;
  readonly createdAt: string;
}

export interface LoginPayload {
  readonly email: string;
  readonly password: string;
}

export interface RegisterPayload {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly password: string;
  readonly dob: string | null;
}

export type AuthState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'authenticated'; readonly user: IUser }
  | { readonly status: 'error'; readonly error: AppError }
  | { readonly status: 'unauthenticated' };
// ─────────────────────────────────────────────────────────────────────────────
