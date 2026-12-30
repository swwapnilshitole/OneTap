// [FILE: src/features/library/store/librarySlice.ts]
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { IRecording } from '@features/recording/types/recording.types';
import type { LibraryFilter } from '@features/library/types/library.types';

interface LibrarySliceState {
  readonly recordings: IRecording[];
  readonly filter: LibraryFilter;
  readonly searchQuery: string;
  readonly isLoaded: boolean;
}

const initialState: LibrarySliceState = {
  recordings: [],
  filter: 'all',
  searchQuery: '',
  isLoaded: false,
};

const librarySlice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    loadRecordingsRequested: state => {
      state.isLoaded = false;
    },
    loadRecordingsSuccess: (state, action: PayloadAction<IRecording[]>) => {
      state.recordings = [...action.payload].sort(
        (a, b) =>
          new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
      );
      state.isLoaded = true;
    },
    addRecording: (state, action: PayloadAction<IRecording>) => {
      state.recordings = [action.payload, ...state.recordings];
    },
    removeRecordingFromLibrary: (state, action: PayloadAction<string>) => {
      state.recordings = state.recordings.filter(r => r.id !== action.payload);
    },
    updateRecordingTitleAction: (
      state,
      action: PayloadAction<{ id: string; title: string }>,
    ) => {
      state.recordings = state.recordings.map(r =>
        r.id === action.payload.id ? { ...r, title: action.payload.title } : r,
      );
    },
    updateRecordingDuration: (
      state,
      action: PayloadAction<{ id: string; durationMs: number }>,
    ) => {
      state.recordings = state.recordings.map(r =>
        r.id === action.payload.id
          ? { ...r, originalDurationMs: action.payload.durationMs }
          : r,
      );
    },
    updateRecordingLanguageAction: (
      state,
      action: PayloadAction<{ id: string; language: string }>,
    ) => {
      state.recordings = state.recordings.map(r =>
        r.id === action.payload.id
          ? {
              ...r,
              language: action.payload
                .language as import('@i18n/types').SupportedLanguageCode,
            }
          : r,
      );
    },
    setFilter: (state, action: PayloadAction<LibraryFilter>) => {
      state.filter = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    resetLibrary: () => initialState,
  },
});

export const {
  loadRecordingsRequested,
  loadRecordingsSuccess,
  addRecording,
  removeRecordingFromLibrary,
  updateRecordingTitleAction,
  updateRecordingDuration,
  updateRecordingLanguageAction,
  setFilter,
  setSearchQuery,
  resetLibrary,
} = librarySlice.actions;

export default librarySlice.reducer;
// ─────────────────────────────────────────────────────────────────────────────
