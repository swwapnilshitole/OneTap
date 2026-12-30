// [FILE: src/features/recording/utils/fileNaming.ts]
import {
  RECORDINGS_DIR,
  ONETAP_EXTENSION,
  TEMP_AUDIO_EXTENSION,
} from '@shared/constants/config';

// Lazy — RNFS.DocumentDirectoryPath is only available after the native bridge is ready
function getDocumentDir(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    const mod = require('react-native-fs') as any;
    const rnfs = mod.default ?? mod;
    return rnfs?.DocumentDirectoryPath ?? '/data/user/0/com.onetap/files';
  } catch {
    return '/data/user/0/com.onetap/files';
  }
}

function getCacheDir(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    const mod = require('react-native-fs') as any;
    const rnfs = mod.default ?? mod;
    return rnfs?.CachesDirectoryPath ?? '/data/user/0/com.onetap/cache';
  } catch {
    return '/data/user/0/com.onetap/cache';
  }
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function newRecordingId(): string {
  return generateUUID();
}

export function recordingsDir(): string {
  return `${getDocumentDir()}/${RECORDINGS_DIR}`;
}

export function encryptedFilePath(recordingId: string): string {
  return `${recordingsDir()}${recordingId}${ONETAP_EXTENSION}`;
}

export function tempAudioPath(suffix: string = String(Date.now())): string {
  return `${getCacheDir()}/tmp_${suffix}${TEMP_AUDIO_EXTENSION}`;
}

export function rawRecordingPath(recordingId: string): string {
  return `${getCacheDir()}/raw_${recordingId}${TEMP_AUDIO_EXTENSION}`;
}
// ─────────────────────────────────────────────────────────────────────────────
