// [FILE: src/features/player/types/player.types.ts]
import type { AppError } from '@shared/utils/errorHandler';
import type { ITranscript } from '@features/transcript/types/transcript.types';
import type { PlaybackSpeedValue } from '@shared/constants/config';

export type PlayerState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading'; readonly recordingId: string }
  | {
      readonly status: 'ready';
      readonly recordingId: string;
      readonly audioUri: string;
      readonly transcript: ITranscript | null;
    }
  | { readonly status: 'error'; readonly error: AppError };

export interface PlayerSliceState {
  readonly playerState: PlayerState;
  readonly isPlaying: boolean;
  readonly positionMs: number;
  readonly durationMs: number;
  readonly speed: PlaybackSpeedValue;
  readonly viewMode: 'story' | 'raw';
  /** Non-null when the user tapped the seek bar — AudioPlayer consumes this */
  readonly seekTarget: number | null;
}
// ─────────────────────────────────────────────────────────────────────────────
