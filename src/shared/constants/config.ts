// [FILE: src/shared/constants/config.ts]

export const RECORDINGS_DIR = 'recordings/';
export const ONETAP_EXTENSION = '.onetap';
export const TEMP_AUDIO_EXTENSION = '.m4a';

export const COMPRESSION_BITRATE = '128k';
export const COMPRESSION_CHANNELS = '1';
export const COMPRESSION_SAMPLE_RATE = '44100';
export const ENCRYPTION_ALGORITHM = 'aes-256-cbc'; // OpenSSL format for react-native-aes-crypto

// Binary file format constants
export const HEADER_MAGIC_BYTES = [0x4f, 0x4e, 0x54, 0x50] as const; // ONTP
export const FILE_VERSION = 0x01;
// v2 = shareable: key embedded in header so any OneTap device can decrypt
export const FILE_VERSION_SHAREABLE = 0x02;
export const IV_SIZE_BYTES = 16; // AES-CBC requires 128-bit (16-byte) IV
export const IV_SIZE_BITS = 128; // kept for header-size calculation only
export const KEY_SIZE_BITS = 256; // kept for documentation only
export const KEY_SIZE_BYTES = 32; // 256-bit AES key = 32 bytes (passed to randomKey)
export const AUTH_TAG_SIZE_BYTES = 0; // CBC has no auth tag
export const ORIGINAL_SIZE_FIELD_BYTES = 4;
export const HEADER_SIZE_BYTES = 4 + 1 + 16; // magic(4) + version(1) + iv(16) = 21
// v2: magic(4) + version(1) + iv(16) + key(32) = 53
export const SHAREABLE_HEADER_SIZE_BYTES = 4 + 1 + 16 + 32;

// OpenAI
export const WHISPER_TIMEOUT_MS = 180_000; // 3 min — supports long recordings (Azure can be slow on large files)
export const GPT_TIMEOUT_MS = 90_000; // 1.5 min — increased for non-Latin languages (Hindi, Arabic)
export const OPENAI_PLACEHOLDER = 'sk-replace-with-your-key-here';

// Transcription
export const STORY_TITLE_WORD_COUNT = 8;
export const TRANSCRIPT_SNIPPET_LENGTH = 120;

// Player
export const SEEK_INTERVAL_MS = 15_000;
export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
export type PlaybackSpeedValue = (typeof PLAYBACK_SPEEDS)[number];

// UI
export const DEBOUNCE_SEARCH_MS = 300;
export const RECORDING_MAX_DURATION_MS = 60 * 60 * 1000; // 1 hour
export const TAP_BUTTON_RADIUS = 80;
export const WAVEFORM_BAR_COUNT = 20;
export const MOCK_CONTACT_COUNT = 3;

// Auth
export const JWT_SECRET_MIN_LENGTH = 32;
export const DEFAULT_LANGUAGE = 'en' as const;

// Storage keys are in storageKeys.ts
// ─────────────────────────────────────────────────────────────────────────────
