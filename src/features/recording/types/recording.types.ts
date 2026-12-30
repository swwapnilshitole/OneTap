// [FILE: src/features/recording/types/recording.types.ts]
import type { SupportedLanguageCode } from '@i18n/types';
import type { AppError } from '@shared/utils/errorHandler';

export interface IRecording {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly filePath: string;
  readonly originalDurationMs: number;
  readonly compressedSizeBytes: number;
  readonly language: SupportedLanguageCode;
  readonly recordedAt: string;
  readonly transcriptId: string | null;
  readonly isImported?: boolean;
}

export type RecordingStatus = 'idle' | 'recording' | 'processing';

export type RecordingState =
  | { readonly status: 'idle' }
  | {
      readonly status: 'recording';
      readonly durationMs: number;
      readonly metering: number;
    }
  | { readonly status: 'processing' }
  | { readonly status: 'error'; readonly error: AppError };
// ─────────────────────────────────────────────────────────────────────────────
