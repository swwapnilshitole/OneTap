// [FILE: src/shared/utils/errorHandler.ts]
import { logger } from '@shared/utils/logger';

export type ErrorCode =
  | 'AUTH_FAILED'
  | 'AUTH_BIOMETRIC_FAILED'
  | 'TOKEN_EXPIRED'
  | 'RECORD_PERMISSION_DENIED'
  | 'COMPRESSION_FAILED'
  | 'ENCRYPTION_FAILED'
  | 'DECRYPTION_FAILED'
  | 'FILE_NOT_FOUND'
  | 'TRANSCRIPTION_FAILED'
  | 'OPENAI_NOT_CONFIGURED'
  | 'OPENAI_RATE_LIMIT'
  | 'OPENAI_CONTENT_FILTER'
  | 'OPENAI_TIMEOUT'
  | 'OPENAI_AUTH_FAILED'
  | 'NETWORK_UNAVAILABLE'
  | 'STORAGE_FULL'
  | 'UNKNOWN';

export interface AppError {
  readonly code: ErrorCode;
  readonly message: string;
  readonly context?: Record<string, unknown>;
}

export function createAppError(
  code: ErrorCode,
  message: string,
  context?: Record<string, unknown>,
): AppError {
  return { code, message, context };
}

export function normalizeError(
  error: unknown,
  defaultCode: ErrorCode = 'UNKNOWN',
): AppError {
  if (isAppError(error)) return error;

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();

    if (msg.includes('401') || msg.includes('unauthorized')) {
      return createAppError('OPENAI_AUTH_FAILED', error.message);
    }
    if (msg.includes('429') || msg.includes('rate limit')) {
      return createAppError('OPENAI_RATE_LIMIT', error.message);
    }
    if (msg.includes('timeout') || msg.includes('econnaborted')) {
      return createAppError('OPENAI_TIMEOUT', error.message);
    }
    if (msg.includes('network') || msg.includes('enotfound')) {
      return createAppError('NETWORK_UNAVAILABLE', error.message);
    }

    logger.error('[errorHandler] Unhandled error', {
      message: error.message,
      code: defaultCode,
    });
    return createAppError(defaultCode, error.message);
  }

  logger.error('[errorHandler] Unknown error type', { error: String(error) });
  return createAppError('UNKNOWN', 'An unexpected error occurred');
}

export function isAppError(value: unknown): value is AppError {
  return (
    typeof value === 'object' &&
    value !== null &&
    !(value instanceof Error) && // native Error objects are never AppError
    'code' in value &&
    'message' in value &&
    typeof (value as AppError).code === 'string' &&
    typeof (value as AppError).message === 'string'
  );
}
// ─────────────────────────────────────────────────────────────────────────────
