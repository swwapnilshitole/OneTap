// [FILE: __tests__/shared/utils/errorHandler.test.ts]
import {
  createAppError,
  normalizeError,
  isAppError,
} from '@shared/utils/errorHandler';

describe('createAppError', () => {
  it('creates an AppError with correct code and message', () => {
    const err = createAppError('ENCRYPTION_FAILED', 'Could not encrypt');
    expect(isAppError(err)).toBe(true);
    expect(err.code).toBe('ENCRYPTION_FAILED');
    expect(err.message).toBe('Could not encrypt');
  });

  it('wraps an original error', () => {
    const original = new Error('original');
    const err = createAppError(
      'COMPRESSION_FAILED',
      'Compression failed',
      original,
    );
    expect(err.originalError).toBe(original);
  });
});

describe('normalizeError', () => {
  it('returns AppError unchanged', () => {
    const err = createAppError('NETWORK_ERROR', 'net');
    expect(normalizeError(err)).toBe(err);
  });

  it('normalizes a plain Error into UNKNOWN_ERROR AppError', () => {
    const plain = new Error('something went wrong');
    const result = normalizeError(plain);
    expect(isAppError(result)).toBe(true);
    expect(result.code).toBe('UNKNOWN_ERROR');
    expect(result.originalError).toBe(plain);
  });

  it('normalizes a string into UNKNOWN_ERROR AppError', () => {
    const result = normalizeError('raw string error');
    expect(result.code).toBe('UNKNOWN_ERROR');
  });
});

describe('isAppError', () => {
  it('returns true for AppError objects', () => {
    expect(isAppError(createAppError('AUTH_FAILED', 'failed'))).toBe(true);
  });
  it('returns false for plain objects', () => {
    expect(isAppError({ message: 'err' })).toBe(false);
    expect(isAppError(null)).toBe(false);
    expect(isAppError('string')).toBe(false);
  });
});
// ─────────────────────────────────────────────────────────────────────────────
