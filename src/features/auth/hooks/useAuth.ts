// [FILE: src/features/auth/hooks/useAuth.ts]
import { useCallback } from 'react';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  loginRequested,
  biometricRequested,
  logoutRequested,
} from '@features/auth/store/authSlice';
import type { LoginPayload } from '@features/auth/types/auth.types';

export function useAuth() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(s => s.auth);
  const isAuthenticated = 'user' in auth ? auth.isAuthenticated : false;
  const user = 'user' in auth ? auth.user : null;
  const isLoading = auth.isLoading;
  const error = 'error' in auth ? auth.error : null;

  const login = useCallback(
    (payload: LoginPayload) => dispatch(loginRequested(payload)),
    [dispatch],
  );

  const loginWithBiometric = useCallback(
    () => dispatch(biometricRequested()),
    [dispatch],
  );

  const logout = useCallback(() => dispatch(logoutRequested()), [dispatch]);

  return {
    isAuthenticated,
    user,
    isLoading,
    error,
    login,
    loginWithBiometric,
    logout,
  };
}
// ─────────────────────────────────────────────────────────────────────────────
