// [FILE: src/store/rootReducer.ts]
import { combineReducers } from '@reduxjs/toolkit';
import authReducer from '@features/auth/store/authSlice';
import recordingReducer from '@features/recording/store/recordingSlice';
import transcriptReducer from '@features/transcript/store/transcriptSlice';
import libraryReducer from '@features/library/store/librarySlice';
import playerReducer from '@features/player/store/playerSlice';
import sharingReducer from '@features/sharing/store/sharingSlice';

export const rootReducer = combineReducers({
  auth: authReducer,
  recording: recordingReducer,
  transcript: transcriptReducer,
  library: libraryReducer,
  player: playerReducer,
  sharing: sharingReducer,
});
// ─────────────────────────────────────────────────────────────────────────────
