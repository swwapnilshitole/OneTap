// [FILE: src/services/storage/asyncStorageService.ts]
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '@shared/utils/logger';
import { STORAGE_KEYS } from '@shared/constants/storageKeys';
import type { IRecording } from '@features/recording/types/recording.types';
import type { ITranscript } from '@features/transcript/types/transcript.types';

// ─── Recordings ───────────────────────────────────────────────────────────────

export async function saveRecording(recording: IRecording): Promise<void> {
  const key = `${STORAGE_KEYS.RECORDINGS_PREFIX}${recording.id}`;
  await AsyncStorage.setItem(key, JSON.stringify(recording));
  const idsRaw = await AsyncStorage.getItem(STORAGE_KEYS.ALL_RECORDING_IDS);
  const ids: string[] = idsRaw ? (JSON.parse(idsRaw) as string[]) : [];
  if (!ids.includes(recording.id)) {
    ids.push(recording.id);
    await AsyncStorage.setItem(
      STORAGE_KEYS.ALL_RECORDING_IDS,
      JSON.stringify(ids),
    );
  }
}

export async function loadAllRecordings(
  userId?: string,
): Promise<IRecording[]> {
  const idsRaw = await AsyncStorage.getItem(STORAGE_KEYS.ALL_RECORDING_IDS);
  if (!idsRaw) return [];
  const ids = JSON.parse(idsRaw) as string[];
  const results: IRecording[] = [];
  for (const id of ids) {
    const raw = await AsyncStorage.getItem(
      `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
    );
    if (raw) {
      const rec = JSON.parse(raw) as IRecording;
      // Filter by userId if provided — each user only sees their own recordings
      if (!userId || rec.userId === userId) {
        results.push(rec);
      }
    }
  }
  return results;
}

/**
 * Reassigns all recordings with userId === 'anonymous' to the given userId.
 * Called after login or register so pre-auth recordings are preserved for the user.
 * Returns the number of recordings migrated.
 */
export async function migrateAnonymousRecordings(
  userId: string,
): Promise<number> {
  const idsRaw = await AsyncStorage.getItem(STORAGE_KEYS.ALL_RECORDING_IDS);
  if (!idsRaw) return 0;
  const ids = JSON.parse(idsRaw) as string[];
  let migrated = 0;
  for (const id of ids) {
    const raw = await AsyncStorage.getItem(
      `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
    );
    if (raw) {
      const rec = JSON.parse(raw) as IRecording;
      if (rec.userId === 'anonymous') {
        await AsyncStorage.setItem(
          `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
          JSON.stringify({ ...rec, userId }),
        );
        migrated++;
      }
    }
  }
  logger.debug('[asyncStorage] Migrated anonymous recordings', {
    userId,
    migrated,
  });
  return migrated;
}

export async function deleteRecordingFromStorage(id: string): Promise<void> {
  await AsyncStorage.removeItem(`${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`);
  const idsRaw = await AsyncStorage.getItem(STORAGE_KEYS.ALL_RECORDING_IDS);
  if (!idsRaw) return;
  const ids = (JSON.parse(idsRaw) as string[]).filter(i => i !== id);
  await AsyncStorage.setItem(
    STORAGE_KEYS.ALL_RECORDING_IDS,
    JSON.stringify(ids),
  );
}

export async function updateRecordingTitle(
  id: string,
  title: string,
): Promise<void> {
  const raw = await AsyncStorage.getItem(
    `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
  );
  if (!raw) return;
  const rec = JSON.parse(raw) as IRecording;
  await AsyncStorage.setItem(
    `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
    JSON.stringify({ ...rec, title }),
  );
}

export async function updateRecordingDuration(
  id: string,
  durationMs: number,
): Promise<void> {
  const raw = await AsyncStorage.getItem(
    `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
  );
  if (!raw) return;
  const rec = JSON.parse(raw) as IRecording;
  await AsyncStorage.setItem(
    `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
    JSON.stringify({ ...rec, originalDurationMs: durationMs }),
  );
}

export async function updateRecordingLanguage(
  id: string,
  language: string,
): Promise<void> {
  const raw = await AsyncStorage.getItem(
    `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
  );
  if (!raw) return;
  const rec = JSON.parse(raw) as IRecording;
  await AsyncStorage.setItem(
    `${STORAGE_KEYS.RECORDINGS_PREFIX}${id}`,
    JSON.stringify({ ...rec, language }),
  );
}

// ─── Transcripts ─────────────────────────────────────────────────────────────

export async function saveTranscript(transcript: ITranscript): Promise<void> {
  const key = `${STORAGE_KEYS.TRANSCRIPT_PREFIX}${transcript.recordingId}`;
  await AsyncStorage.setItem(key, JSON.stringify(transcript));
}

export async function loadTranscript(
  recordingId: string,
): Promise<ITranscript | null> {
  const raw = await AsyncStorage.getItem(
    `${STORAGE_KEYS.TRANSCRIPT_PREFIX}${recordingId}`,
  );
  return raw ? (JSON.parse(raw) as ITranscript) : null;
}

/** Load transcripts for multiple recordings in parallel. Missing ones are silently skipped. */
export async function loadAllTranscripts(
  recordingIds: string[],
): Promise<ITranscript[]> {
  const results = await Promise.all(recordingIds.map(id => loadTranscript(id)));
  return results.filter((t): t is ITranscript => t !== null);
}

export async function deleteTranscript(recordingId: string): Promise<void> {
  await AsyncStorage.removeItem(
    `${STORAGE_KEYS.TRANSCRIPT_PREFIX}${recordingId}`,
  );
}

// ─── Preferred language ───────────────────────────────────────────────────────

export async function savePreferredLanguage(code: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.PREFERRED_LANGUAGE, code);
}

export async function loadPreferredLanguage(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.PREFERRED_LANGUAGE);
}

// ─── Wake word enabled ────────────────────────────────────────────────────────

export async function saveWakeWordEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.WAKE_WORD_ENABLED, enabled ? '1' : '0');
}

export async function loadWakeWordEnabled(): Promise<boolean> {
  const val = await AsyncStorage.getItem(STORAGE_KEYS.WAKE_WORD_ENABLED);
  return val === '1';
}

// ─── Offline Queue ────────────────────────────────────────────────────────────

export async function addToOfflineQueue(recordingId: string): Promise<void> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
  const queue: string[] = raw ? (JSON.parse(raw) as string[]) : [];
  if (!queue.includes(recordingId)) {
    queue.push(recordingId);
    await AsyncStorage.setItem(
      STORAGE_KEYS.OFFLINE_QUEUE,
      JSON.stringify(queue),
    );
  }
}

export async function getOfflineQueue(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
  return raw ? (JSON.parse(raw) as string[]) : [];
}

export async function removeFromOfflineQueue(
  recordingId: string,
): Promise<void> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
  if (!raw) return;
  const queue = (JSON.parse(raw) as string[]).filter(id => id !== recordingId);
  await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
  logger.debug('[asyncStorage] Removed from offline queue', { recordingId });
}
// ─────────────────────────────────────────────────────────────────────────────
