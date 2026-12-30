// [FILE: src/features/recording/store/recordingSlice.ts]
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { IRecording } from '@features/recording/types/recording.types';
import type { AppError } from '@shared/utils/errorHandler';
import type { SupportedLanguageCode } from '@i18n/types';

interface RecordingSliceState {
  readonly status: 'idle' | 'recording' | 'paused' | 'processing' | 'error';
  readonly durationMs: number;
  readonly metering: number;
  readonly selectedLanguage: SupportedLanguageCode;
  readonly lastRecording: IRecording | null;
  readonly error: AppError | null;
}

const initialState: RecordingSliceState = {
  status: 'idle',
  durationMs: 0,
  metering: -160,
  selectedLanguage: 'auto',
  lastRecording: null,
  error: null,
};

const recordingSlice = createSlice({
  name: 'recording',
  initialState,
  reducers: {
    startRequested: state => {
      state.status = 'recording';
      state.durationMs = 0;
      state.error = null;
    },
    stopRequested: state => {
      state.status = 'processing';
    },
    cancelRequested: state => {
      // Signals the saga to stop recording and discard — no save, no transcription
      state.status = 'processing';
    },
    pauseRequested: state => {
      if (state.status === 'recording') state.status = 'paused';
    },
    resumeRequested: state => {
      if (state.status === 'paused') state.status = 'recording';
    },
    deleteRequested: (_state, _action: PayloadAction<string>) => {},
    updateMetering: (
      state,
      action: PayloadAction<{ durationMs: number; metering: number }>,
    ) => {
      state.durationMs = action.payload.durationMs;
      state.metering = action.payload.metering;
    },
    recordingCompleted: (state, action: PayloadAction<IRecording>) => {
      state.status = 'idle';
      state.lastRecording = action.payload;
      state.error = null;
    },
    recordingFailed: (state, action: PayloadAction<AppError>) => {
      state.status = 'error';
      state.error = action.payload;
    },
    recordingCancelled: state => {
      // Discard in progress — wipe transient state and return to idle cleanly
      state.status = 'idle';
      state.durationMs = 0;
      state.metering = 0;
      state.error = null;
    },
    setLanguage: (state, action: PayloadAction<SupportedLanguageCode>) => {
      state.selectedLanguage = action.payload;
    },
    removeRecording: (_state, _action: PayloadAction<string>) => {},
    clearLastRecording: state => {
      state.lastRecording = null;
    },
  },
});

export const {
  startRequested,
  stopRequested,
  cancelRequested,
  pauseRequested,
  resumeRequested,
  deleteRequested,
  updateMetering,
  recordingCompleted,
  recordingFailed,
  recordingCancelled,
  setLanguage,
  removeRecording,
  clearLastRecording,
} = recordingSlice.actions;

export default recordingSlice.reducer;
// ─────────────────────────────────────────────────────────────────────────────
