// [FILE: src/features/transcript/store/transcriptSlice.ts]
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { ITranscript } from '@features/transcript/types/transcript.types';
import type { AppError } from '@shared/utils/errorHandler';
import type { SupportedLanguageCode } from '@i18n/types';

interface TranscriptSliceState {
  readonly status:
    | 'idle'
    | 'loading'
    | 'transcribing'
    | 'generating_story'
    | 'success'
    | 'error'
    | 'openai_not_configured';
  readonly transcripts: Record<string, ITranscript>;
  readonly currentRecordingId: string | null;
  readonly error: AppError | null;
}

const initialState: TranscriptSliceState = {
  status: 'idle',
  transcripts: {},
  currentRecordingId: null,
  error: null,
};

const transcriptSlice = createSlice({
  name: 'transcript',
  initialState,
  reducers: {
    transcribeRequested: (state, action: PayloadAction<string>) => {
      state.status = 'transcribing';
      state.currentRecordingId = action.payload;
      state.error = null;
    },
    /** Re-run transcription for an existing recording in a different language */
    retranscribeRequested: (
      state,
      action: PayloadAction<{
        recordingId: string;
        language: SupportedLanguageCode;
      }>,
    ) => {
      state.status = 'transcribing';
      state.currentRecordingId = action.payload.recordingId;
      state.error = null;
    },
    setTranscriptStage: (
      state,
      action: PayloadAction<'transcribing' | 'generating_story'>,
    ) => {
      state.status = action.payload;
    },
    transcriptSuccess: (state, action: PayloadAction<ITranscript>) => {
      state.status = 'success';
      state.transcripts[action.payload.recordingId] =
        action.payload as unknown as (typeof state.transcripts)[string];
      state.error = null;
    },
    transcriptFailed: (state, action: PayloadAction<AppError>) => {
      state.status = 'error';
      state.error = action.payload;
    },
    openaiNotConfigured: state => {
      state.status = 'openai_not_configured';
    },
    removeTranscript: (state, action: PayloadAction<string>) => {
      const newTranscripts = { ...state.transcripts };
      delete newTranscripts[action.payload];
      state.transcripts = newTranscripts;
    },
    updateStoryTranscript: (
      state,
      action: PayloadAction<{ recordingId: string; storyTranscript: string }>,
    ) => {
      const existing = state.transcripts[action.payload.recordingId];
      if (existing) {
        state.transcripts[action.payload.recordingId] = {
          ...existing,
          // Preserve the very first AI version — never overwrite it on subsequent saves
          originalStoryTranscript:
            existing.originalStoryTranscript ??
            existing.storyTranscript ??
            null,
          storyTranscript: action.payload.storyTranscript,
          editedAt: new Date().toISOString(),
        };
      }
    },
    revertStoryTranscript: (state, action: PayloadAction<string>) => {
      const existing = state.transcripts[action.payload];
      if (existing?.originalStoryTranscript) {
        state.transcripts[action.payload] = {
          ...existing,
          storyTranscript: existing.originalStoryTranscript,
          editedAt: null,
          originalStoryTranscript: null,
        };
      }
    },
    /** Bulk-populate the transcripts cache (e.g. on library load) without
     *  touching global status — avoids triggering loading overlays. */
    cacheTranscripts: (state, action: PayloadAction<ITranscript[]>) => {
      for (const t of action.payload) {
        // Only write if not already fresher in memory
        if (!state.transcripts[t.recordingId]) {
          state.transcripts[t.recordingId] =
            t as unknown as (typeof state.transcripts)[string];
        }
      }
    },
  },
});

export const {
  transcribeRequested,
  retranscribeRequested,
  setTranscriptStage,
  transcriptSuccess,
  transcriptFailed,
  openaiNotConfigured,
  removeTranscript,
  updateStoryTranscript,
  revertStoryTranscript,
  cacheTranscripts,
} = transcriptSlice.actions;

export default transcriptSlice.reducer;
// ─────────────────────────────────────────────────────────────────────────────
