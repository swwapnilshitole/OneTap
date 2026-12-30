// [FILE: src/features/transcript/types/transcript.types.ts]
import type { SupportedLanguageCode } from '@i18n/types';
import type { AppError } from '@shared/utils/errorHandler';

export interface IWordTimestamp {
  readonly word: string;
  readonly startMs: number;
  readonly endMs: number;
}

export interface ITranscript {
  readonly id: string;
  readonly recordingId: string;
  readonly rawTranscript: string;
  readonly storyTranscript: string | null;
  readonly wordTimestamps: ReadonlyArray<IWordTimestamp>;
  readonly language: SupportedLanguageCode;
  readonly source: 'openai' | 'vosk';
  readonly createdAt: string;
  readonly tokensUsed: number | null;
  readonly editedAt: string | null;
  readonly originalStoryTranscript: string | null;
}

export interface WhisperWord {
  readonly word: string;
  readonly start: number;
  readonly end: number;
}

export interface WhisperTranscribeResult {
  readonly text: string;
  readonly words: ReadonlyArray<WhisperWord>;
  readonly language: string;
}

export interface StoryRewriteResult {
  readonly storyText: string;
  readonly tokensUsed: number;
}

export type TranscriptLoadState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly data: ITranscript }
  | { readonly status: 'openai_not_configured' }
  | { readonly status: 'error'; readonly error: AppError };
// ─────────────────────────────────────────────────────────────────────────────
