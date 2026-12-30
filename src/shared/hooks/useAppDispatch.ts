// [FILE: src/shared/hooks/useAppDispatch.ts]
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '@store/index';

export const useAppDispatch = (): AppDispatch => useDispatch<AppDispatch>();
// ─────────────────────────────────────────────────────────────────────────────
