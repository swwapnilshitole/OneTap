// [FILE: src/features/recording/utils/importOnetapFile.ts]
// Shared logic for importing a .onetap file from a URI (content:// or file://).
// Used by both AppNavigator (intent-based open) and LibraryScreen (in-app picker).

import { Alert } from 'react-native';
import { newRecordingId, recordingsDir, encryptedFilePath } from './fileNaming';
import { toISOString } from '@shared/utils/dateFormatter';
import { ANONYMOUS_USER_ID } from '@shared/constants/storageKeys';

export interface ImportResult {
  recordingId: string;
}

/**
 * Copies the file at `url` into the recordings directory, saves a temp metadata
 * entry to AsyncStorage, and returns the new recordingId.
 * Returns null if the import failed (error alert is shown to the user).
 */
export async function importOnetapFile(
  url: string,
  userId: string = ANONYMOUS_USER_ID,
): Promise<ImportResult | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    const RNFS = require('react-native-fs') as typeof import('react-native-fs');

    const dir = recordingsDir();
    const id = newRecordingId();
    const destPath = encryptedFilePath(id);

    // Ensure recordings directory exists
    const dirExists: boolean = await RNFS.exists(dir);
    if (!dirExists) {
      await RNFS.mkdir(dir);
    }

    // Copy from source URI (strip file:// for RNFS on Android)
    const srcFsPath = url.replace(/^file:\/\//, '');
    await RNFS.copyFile(srcFsPath, destPath);

    // Detect v2 self-decryptable header (byte[4] === FILE_VERSION_SHAREABLE)
    const { FILE_VERSION_SHAREABLE } = await import('@shared/constants/config');
    const headerB64: string = await RNFS.read(destPath, 5, 0, 'base64');
    const headerBytes = Uint8Array.from(atob(headerB64), c => c.charCodeAt(0));
    const _isV2 = headerBytes[4] === FILE_VERSION_SHAREABLE; // future use

    // Derive a human title from the filename
    const filename =
      url
        .split('/')
        .pop()
        ?.replace(/\.onetap$/i, '') ?? 'Imported Recording';

    // Save temp metadata — NOT added to the library yet.
    // The user confirms (Save) or rejects (Discard) from the Player screen.
    const { saveRecording } =
      await import('@services/storage/asyncStorageService');
    await saveRecording({
      id,
      userId,
      title: filename,
      filePath: destPath,
      originalDurationMs: 0,
      compressedSizeBytes: 0,
      language: 'en',
      recordedAt: toISOString(),
      transcriptId: null,
      isImported: true,
    });

    return { recordingId: id };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    Alert.alert('Import Failed', `Could not import the recording:\n${msg}`);
    return null;
  }
}
// ─────────────────────────────────────────────────────────────────────────────
