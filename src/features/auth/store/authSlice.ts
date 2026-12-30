// [FILE: src/features/auth/store/authSlice.ts]
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type {
  IUser,
  LoginPayload,
  RegisterPayload,
} from '@features/auth/types/auth.types';
import type { AppError } from '@shared/utils/errorHandler';

interface AuthSliceState {
  readonly isAuthenticated: boolean;
  readonly isBootstrapping: boolean; // only true during initial startup check
  readonly isLoading: boolean;
  readonly user: IUser | null;
  readonly error: AppError | null;
}

const initialState: AuthSliceState = {
  isAuthenticated: false,
  isBootstrapping: true, // starts true until first bootstrap resolves
  isLoading: true,
  user: null,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    bootstrapRequested: state => {
      state.isLoading = true;
    },
    loginRequested: (state, _action: PayloadAction<LoginPayload>) => {
      state.isLoading = true;
      state.error = null;
    },
    registerRequested: (state, _action: PayloadAction<RegisterPayload>) => {
      state.isLoading = true;
      state.error = null;
    },
    biometricRequested: state => {
      state.isLoading = true;
      state.error = null;
    },
    logoutRequested: state => {
      state.isLoading = true;
    },
    authSuccess: (state, action: PayloadAction<IUser>) => {
      state.isBootstrapping = false;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.user = action.payload;
      state.error = null;
    },
    authLoggedOut: state => {
      state.isBootstrapping = false;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.user = null;
      state.error = null;
    },
    authFailed: (state, action: PayloadAction<AppError>) => {
      state.isBootstrapping = false;
      // Only update isAuthenticated if currently NOT authenticated
      // (prevents a failed biometric/login from logging out an already-authenticated user)
      if (!state.isAuthenticated) {
        state.isAuthenticated = false;
      }
      state.isLoading = false;
      state.error = action.payload.message ? action.payload : null;
    },
    clearAuthError: state => {
      state.error = null;
    },
  },
});

export const {
  bootstrapRequested,
  loginRequested,
  registerRequested,
  biometricRequested,
  logoutRequested,
  authSuccess,
  authLoggedOut,
  authFailed,
  clearAuthError,
} = authSlice.actions;

export default authSlice.reducer;
// ─────────────────────────────────────────────────────────────────────────────
