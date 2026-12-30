// [FILE: src/features/auth/store/authSaga.ts]
import { call, put, takeLatest, takeEvery, all, fork } from 'typed-redux-saga';
import {
  bootstrapRequested,
  loginRequested,
  registerRequested,
  biometricRequested,
  logoutRequested,
  authSuccess,
  authLoggedOut,
  authFailed,
} from '@features/auth/store/authSlice';
import {
  resetLibrary,
  loadRecordingsSuccess,
} from '@features/library/store/librarySlice';
import { resetPlayer } from '@features/player/store/playerSlice';
import * as secureStorage from '@services/storage/secureStorageService';
import * as mockAuth from '@features/auth/services/mockAuthService';
import * as userStorage from '@services/storage/userStorageService';
import * as asyncStorage from '@services/storage/asyncStorageService';
import { normalizeError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';
import { ANONYMOUS_USER_ID } from '@shared/constants/storageKeys';
import type { PayloadAction } from '@reduxjs/toolkit';
import type {
  LoginPayload,
  RegisterPayload,
} from '@features/auth/types/auth.types';

/** After any successful auth, migrate anonymous recordings and reload the library. */
function* postAuthMigration(userId: string): Generator {
  try {
    const migrated = yield* call(
      asyncStorage.migrateAnonymousRecordings,
      userId,
    );
    logger.debug('[authSaga] Post-auth migration done', { userId, migrated });
    // Reload recordings so the library reflects migrated + existing user recordings
    const recordings = yield* call(asyncStorage.loadAllRecordings, userId);
    yield* put(loadRecordingsSuccess(recordings));
  } catch (err) {
    logger.warn('[authSaga] Migration failed (non-fatal)', {
      error: String(err),
    });
  }
}

function* handleBootstrap(): Generator {
  try {
    const token = yield* call(secureStorage.getAuthToken);
    if (!token) {
      yield* put(authLoggedOut());
      return;
    }
    const user = yield* call(mockAuth.verifyToken, token);
    if (user) {
      // Migrate anonymous recordings BEFORE broadcasting auth success so
      // LibraryScreen always sees the final migrated list on first load.
      yield* call(postAuthMigration, user.id);
      yield* put(authSuccess(user));
    } else {
      yield* call(secureStorage.deleteAuthToken);
      yield* put(authLoggedOut());
    }
  } catch (error) {
    logger.error('[authSaga] bootstrap error', { error: String(error) });
    yield* put(authLoggedOut());
  }
}

function* handleLogin(action: PayloadAction<LoginPayload>): Generator {
  try {
    const { email, password } = action.payload;

    // Validate format first
    if (!email.includes('@') || password.length < 8) {
      yield* put(
        authFailed(
          normalizeError(
            new Error(
              'Please enter a valid email and a password of at least 8 characters.',
            ),
            'AUTH_FAILED',
          ),
        ),
      );
      return;
    }

    // Check against local registry
    let registered = yield* call(userStorage.findUserByEmail, email);

    if (!registered) {
      // ── Backward-compat migration ─────────────────────────────────────────
      // Accounts created before the register flow existed were never stored in
      // the registry. Silently auto-register them on first login so they keep
      // access to their existing recordings without having to register again.
      const mockUser = mockAuth.buildMockUser(email);
      const nameParts = mockUser.name.split(' ');
      const firstName = nameParts[0] ?? 'User';
      const lastName = nameParts.slice(1).join(' ') || '';
      try {
        registered = yield* call(
          userStorage.createUser,
          firstName,
          lastName,
          email,
          password,
          null,
        );
        logger.info('[authSaga] Auto-migrated legacy account', { email });
      } catch {
        // createUser can throw EMAIL_ALREADY_REGISTERED in a race — re-fetch
        registered = yield* call(userStorage.findUserByEmail, email);
      }
    }

    if (!registered) {
      yield* put(
        authFailed(
          normalizeError(
            new Error(
              'No account found for this email. Please register first.',
            ),
            'AUTH_FAILED',
          ),
        ),
      );
      return;
    }

    if (registered.password !== password) {
      yield* put(
        authFailed(
          normalizeError(
            new Error('Incorrect password. Please try again.'),
            'AUTH_FAILED',
          ),
        ),
      );
      return;
    }

    const user = mockAuth.buildUserFromRegistered(registered);
    const token = yield* call(mockAuth.signToken, user);
    yield* call(secureStorage.setAuthToken, token);
    yield* call(secureStorage.saveBiometricEmail, email);
    yield* put(authSuccess(user));
    // Migrate any recordings made before this login
    yield* call(postAuthMigration, user.id);
  } catch (error) {
    logger.error('[authSaga] login error', { error: String(error) });
    yield* put(authFailed(normalizeError(error, 'AUTH_FAILED')));
  }
}

function* handleRegister(action: PayloadAction<RegisterPayload>): Generator {
  try {
    const { firstName, lastName, email, password, dob } = action.payload;

    // Create user in local registry — throws if email already taken
    let registered;
    try {
      registered = yield* call(
        userStorage.createUser,
        firstName,
        lastName,
        email,
        password,
        dob,
      );
    } catch (createErr) {
      const msg = createErr instanceof Error ? createErr.message : '';
      if (msg === 'EMAIL_ALREADY_REGISTERED') {
        yield* put(
          authFailed(
            normalizeError(
              new Error(
                'This email is already registered. Please sign in instead.',
              ),
              'AUTH_FAILED',
            ),
          ),
        );
      } else {
        yield* put(authFailed(normalizeError(createErr, 'AUTH_FAILED')));
      }
      return;
    }

    const user = mockAuth.buildUserFromRegistered(registered);
    const token = yield* call(mockAuth.signToken, user);
    yield* call(secureStorage.setAuthToken, token);
    yield* call(secureStorage.saveBiometricEmail, email);
    yield* put(authSuccess(user));
    // Migrate all anonymous recordings to this new user — preserves previous work
    yield* call(postAuthMigration, user.id);
  } catch (error) {
    logger.error('[authSaga] register error', { error: String(error) });
    yield* put(authFailed(normalizeError(error, 'AUTH_FAILED')));
  }
}

function* handleBiometric(): Generator {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    const ReactNativeBiometrics = (require('react-native-biometrics') as any)
      .default as (typeof import('react-native-biometrics'))['default'];
    const rnBiometrics = new ReactNativeBiometrics();
    const { available } = yield* call([
      rnBiometrics,
      rnBiometrics.isSensorAvailable,
    ]);
    if (!available) {
      yield* put(
        authFailed(
          normalizeError(
            new Error('Biometric not available'),
            'AUTH_BIOMETRIC_FAILED',
          ),
        ),
      );
      return;
    }
    const { success } = yield* call([rnBiometrics, rnBiometrics.simplePrompt], {
      promptMessage: 'Sign in to OneTap',
    });
    if (!success) {
      yield* put(
        authFailed(
          normalizeError(
            new Error('Biometric declined'),
            'AUTH_BIOMETRIC_FAILED',
          ),
        ),
      );
      return;
    }
    const email = yield* call(secureStorage.getBiometricEmail);
    if (!email) {
      yield* put(
        authFailed(
          normalizeError(
            new Error('Please sign in with email first to enable biometrics'),
            'AUTH_BIOMETRIC_FAILED',
          ),
        ),
      );
      return;
    }
    // Try registered user first, fall back to buildMockUser for backward compatibility
    const registered = yield* call(userStorage.findUserByEmail, String(email));
    const user = registered
      ? mockAuth.buildUserFromRegistered(registered)
      : mockAuth.buildMockUser(String(email));
    const token = yield* call(mockAuth.signToken, user);
    yield* call(secureStorage.setAuthToken, token);
    yield* put(authSuccess(user));
    yield* call(postAuthMigration, user.id);
  } catch (error) {
    yield* put(authFailed(normalizeError(error, 'AUTH_BIOMETRIC_FAILED')));
  }
}

function* handleLogout(): Generator {
  try {
    yield* call(secureStorage.deleteAuthToken);
    yield* put(resetLibrary());
    yield* put(resetPlayer());
    // Load anonymous recordings so the library shows pre-auth content
    const anonRecordings = yield* call(
      asyncStorage.loadAllRecordings,
      ANONYMOUS_USER_ID,
    );
    yield* put(loadRecordingsSuccess(anonRecordings));
    yield* put(authLoggedOut());
  } catch (error) {
    logger.error('[authSaga] logout error', { error: String(error) });
    yield* put(authLoggedOut());
  }
}

function* watchBootstrap(): Generator {
  yield* takeLatest(bootstrapRequested.type, handleBootstrap);
}
function* watchLogin(): Generator {
  yield* takeLatest(loginRequested.type, handleLogin);
}
function* watchRegister(): Generator {
  yield* takeLatest(registerRequested.type, handleRegister);
}
function* watchBiometricLogin(): Generator {
  yield* takeLatest(biometricRequested.type, handleBiometric);
}
function* watchLogout(): Generator {
  yield* takeEvery(logoutRequested.type, handleLogout);
}

export function* authSaga(): Generator {
  yield* all([
    fork(watchBootstrap),
    fork(watchLogin),
    fork(watchRegister),
    fork(watchBiometricLogin),
    fork(watchLogout),
  ]);
}
// ─────────────────────────────────────────────────────────────────────────────
