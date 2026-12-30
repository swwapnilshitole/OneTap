// [FILE: src/features/player/store/playerSlice.ts]
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { PlayerSliceState } from '@features/player/types/player.types';
import type { AppError } from '@shared/utils/errorHandler';
import type { ITranscript } from '@features/transcript/types/transcript.types';

const initialState: PlayerSliceState = {
  playerState: { status: 'idle' },
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  speed: 1,
  viewMode: 'story',
  seekTarget: null,
};

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    openRecording: (state, action: PayloadAction<string>) => {
      state.playerState = { status: 'loading', recordingId: action.payload };
      state.isPlaying = false;
      state.positionMs = 0;
      state.durationMs = 0;
    },
    setAudioUri: (
      state,
      action: PayloadAction<{
        audioUri: string;
        transcript: ITranscript | null;
        knownDurationMs?: number;
      }>,
    ) => {
      if (state.playerState.status === 'loading') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        state.playerState = {
          status: 'ready',
          recordingId: state.playerState.recordingId,
          audioUri: action.payload.audioUri,
          transcript: action.payload.transcript,
        } as any;
        // Seed duration from recording metadata if available — more reliable than M4A header
        if (
          action.payload.knownDurationMs &&
          action.payload.knownDurationMs > 0
        ) {
          state.durationMs = action.payload.knownDurationMs;
        }
      }
    },
    playerFailed: (state, action: PayloadAction<AppError>) => {
      state.playerState = { status: 'error', error: action.payload };
    },
    setIsPlaying: (state, action: PayloadAction<boolean>) => {
      state.isPlaying = action.payload;
    },
    setPosition: (state, action: PayloadAction<number>) => {
      state.positionMs = action.payload;
    },
    /** User-initiated seek: updates positionMs AND signals AudioPlayer to seekToPlayer */
    seekRequested: (state, action: PayloadAction<number>) => {
      state.positionMs = action.payload;
      state.seekTarget = action.payload;
    },
    clearSeekTarget: state => {
      state.seekTarget = null;
    },
    setDuration: (state, action: PayloadAction<number>) => {
      state.durationMs = action.payload;
    },
    setSpeed: (state, action: PayloadAction<PlayerSliceState['speed']>) => {
      state.speed = action.payload;
    },
    setViewMode: (state, action: PayloadAction<'story' | 'raw'>) => {
      state.viewMode = action.payload;
    },
    closePlayer: state => {
      state.playerState = { status: 'idle' };
      state.isPlaying = false;
      state.positionMs = 0;
      state.durationMs = 0;
      state.seekTarget = null;
    },
    resetPlayer: () => initialState,
  },
});

export const {
  openRecording,
  setAudioUri,
  playerFailed,
  setIsPlaying,
  setPosition,
  seekRequested,
  clearSeekTarget,
  setDuration,
  setSpeed,
  setViewMode,
  closePlayer,
  resetPlayer,
} = playerSlice.actions;

export default playerSlice.reducer;
// ─────────────────────────────────────────────────────────────────────────────
