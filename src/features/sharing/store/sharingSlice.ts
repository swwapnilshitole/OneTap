// [FILE: src/features/sharing/store/sharingSlice.ts]
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type {
  SharePayload,
  SharingState,
} from '@features/sharing/types/sharing.types';
import type { AppError } from '@shared/utils/errorHandler';

interface SharingSliceState {
  readonly state: SharingState;
  readonly activeRecordingId: string | null;
}

const initialState: SharingSliceState = {
  state: { status: 'idle' },
  activeRecordingId: null,
};

const sharingSlice = createSlice({
  name: 'sharing',
  initialState,
  reducers: {
    shareRequested: (state, action: PayloadAction<SharePayload>) => {
      state.state = { status: 'sharing' };
      state.activeRecordingId = action.payload.recordingId;
    },
    shareSuccess: (
      state,
      action: PayloadAction<{ destPath: string | null }>,
    ) => {
      state.state = { status: 'success', destPath: action.payload.destPath };
    },
    shareFailed: (state, action: PayloadAction<AppError>) => {
      state.state = { status: 'error', error: action.payload };
    },
    resetSharing: state => {
      state.state = { status: 'idle' };
      state.activeRecordingId = null;
    },
  },
});

export const { shareRequested, shareSuccess, shareFailed, resetSharing } =
  sharingSlice.actions;
export default sharingSlice.reducer;
// ─────────────────────────────────────────────────────────────────────────────
