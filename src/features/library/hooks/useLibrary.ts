// [FILE: src/features/library/hooks/useLibrary.ts]
import { useCallback } from 'react';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  loadRecordingsRequested,
  removeRecordingFromLibrary,
  setFilter,
  setSearchQuery,
} from '@features/library/store/librarySlice';
import { deleteRequested } from '@features/recording/store/recordingSlice';
import type { LibraryFilter } from '@features/library/types/library.types';

export function useLibrary() {
  const dispatch = useAppDispatch();
  const recordings = useAppSelector(s => s.library.recordings);
  const filter = useAppSelector(s => s.library.filter);
  const searchQuery = useAppSelector(s => s.library.searchQuery);
  const isLoaded = useAppSelector(s => s.library.isLoaded);

  const filteredRecordings = recordings.filter(r => {
    const matchesFilter =
      filter === 'all' || filter === 'ai_story' || filter === 'offline';
    const matchesSearch = r.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const load = useCallback(() => {
    dispatch(loadRecordingsRequested());
  }, [dispatch]);

  const deleteRecording = useCallback(
    (id: string) => {
      dispatch(deleteRequested(id));
      dispatch(removeRecordingFromLibrary(id));
    },
    [dispatch],
  );

  const changeFilter = useCallback(
    (f: LibraryFilter) => dispatch(setFilter(f)),
    [dispatch],
  );

  const search = useCallback(
    (q: string) => dispatch(setSearchQuery(q)),
    [dispatch],
  );

  return {
    filteredRecordings,
    filter,
    searchQuery,
    isLoaded,
    load,
    deleteRecording,
    changeFilter,
    search,
  };
}
// ─────────────────────────────────────────────────────────────────────────────
