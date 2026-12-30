// [FILE: src/features/library/types/library.types.ts]
import type { SupportedLanguageCode } from '@i18n/types';
import type { IRecording } from '@features/recording/types/recording.types';

export type LibraryFilter =
  'all' | 'ai_story' | 'offline' | SupportedLanguageCode;

export interface LibrarySliceState {
  readonly recordings: ReadonlyArray<IRecording>;
  readonly filter: LibraryFilter;
  readonly searchQuery: string;
  readonly isLoaded: boolean;
}
// ─────────────────────────────────────────────────────────────────────────────
