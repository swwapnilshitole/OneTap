// [FILE: src/features/sharing/types/sharing.types.ts]
import type { AppError } from '@shared/utils/errorHandler';

export interface SharePayload {
  readonly recordingId: string;
  readonly senderId: string;
  readonly recipientId: string;
  readonly transcriptSnippet: string;
  readonly sharedAt: string;
  readonly appPlatform: 'android';
}

export interface MockContact {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
}

export type SharingState =
  | { readonly status: 'idle' }
  | { readonly status: 'sharing' }
  | { readonly status: 'success'; readonly destPath: string | null }
  | { readonly status: 'error'; readonly error: AppError };
// ─────────────────────────────────────────────────────────────────────────────
