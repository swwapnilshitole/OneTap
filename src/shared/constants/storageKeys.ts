// [FILE: src/shared/constants/storageKeys.ts]

export const ANONYMOUS_USER_ID = 'anonymous';

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  ENC_KEY_PREFIX: 'enc_key_',
  PREFERRED_LANGUAGE: 'preferred_language',
  RECORDINGS_PREFIX: 'recording_',
  TRANSCRIPT_PREFIX: 'transcript_',
  OFFLINE_QUEUE: 'offline_transcription_queue',
  ALL_RECORDING_IDS: 'all_recording_ids',
  REGISTERED_USERS: 'registered_users',
  WAKE_WORD_ENABLED: 'wake_word_enabled',
} as const satisfies Record<string, string>;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
// ─────────────────────────────────────────────────────────────────────────────
