// [FILE: __tests__/features/auth/authSaga.test.ts]
import { expectSaga } from 'redux-saga-test-plan';
import * as matchers from 'redux-saga-test-plan/matchers';
import { authSaga } from '@features/auth/store/authSaga';
import {
  bootstrapRequested,
  loginRequested,
  authSuccess,
  authLoggedOut,
  authFailed,
} from '@features/auth/store/authSlice';
import * as secureStorage from '@services/storage/secureStorageService';
import * as mockAuth from '@features/auth/services/mockAuthService';

const MOCK_USER = {
  id: 'poc_user_001',
  name: 'Developer',
  email: 'dev@test.com',
  preferredLanguage: 'en' as const,
  createdAt: '2024-01-01T00:00:00.000Z',
};

describe('authSaga', () => {
  describe('bootstrap', () => {
    it('dispatches authSuccess when a valid token exists', () => {
      return expectSaga(authSaga)
        .provide([
          [matchers.call.fn(secureStorage.getAuthToken), 'valid.jwt.token'],
          [matchers.call.fn(mockAuth.verifyToken), MOCK_USER],
        ])
        .put(authSuccess(MOCK_USER))
        .dispatch(bootstrapRequested())
        .run(500);
    });

    it('dispatches authLoggedOut when no token found', () => {
      return expectSaga(authSaga)
        .provide([[matchers.call.fn(secureStorage.getAuthToken), null]])
        .put(authLoggedOut())
        .dispatch(bootstrapRequested())
        .run(500);
    });

    it('dispatches authLoggedOut when token is invalid', () => {
      return expectSaga(authSaga)
        .provide([
          [matchers.call.fn(secureStorage.getAuthToken), 'expired.token'],
          [matchers.call.fn(mockAuth.verifyToken), null],
          [matchers.call.fn(secureStorage.deleteAuthToken), undefined],
        ])
        .put(authLoggedOut())
        .dispatch(bootstrapRequested())
        .run(500);
    });
  });

  describe('login', () => {
    it('dispatches authSuccess on valid credentials', () => {
      const user = { ...MOCK_USER, email: 'test@example.com' };
      return expectSaga(authSaga)
        .provide([
          [matchers.call.fn(mockAuth.signToken), 'signed.jwt.token'],
          [matchers.call.fn(secureStorage.setAuthToken), undefined],
        ])
        .put(
          authSuccess(
            expect.objectContaining({
              email: 'test@example.com',
            }) as typeof MOCK_USER,
          ),
        )
        .dispatch(
          loginRequested({
            email: 'test@example.com',
            password: 'password123',
          }),
        )
        .run(500);
    });

    it('dispatches authFailed on invalid email', () => {
      return expectSaga(authSaga)
        .put(authFailed(expect.objectContaining({ code: 'AUTH_FAILED' })))
        .dispatch(
          loginRequested({ email: 'notanemail', password: 'password123' }),
        )
        .run(500);
    });

    it('dispatches authFailed on short password', () => {
      return expectSaga(authSaga)
        .put(authFailed(expect.objectContaining({ code: 'AUTH_FAILED' })))
        .dispatch(
          loginRequested({ email: 'test@example.com', password: 'short' }),
        )
        .run(500);
    });
  });
});
// ─────────────────────────────────────────────────────────────────────────────
