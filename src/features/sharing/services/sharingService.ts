// [FILE: src/features/sharing/services/sharingService.ts]
import { Platform } from 'react-native';
import { logger } from '@shared/utils/logger';
import { createShareableOnetap } from '@features/recording/utils/audioEncryption';
import type { SharePayload } from '@features/sharing/types/sharing.types';

function getRNFS(): typeof import('react-native-fs') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}

export async function shareRecording(
  payload: SharePayload,
): Promise<{ destPath: string | null }> {
  const RNFS = getRNFS();
  const recordings = await (
    await import('@services/storage/asyncStorageService')
  ).loadAllRecordings();
  const recording = recordings.find(r => r.id === payload.recordingId);

  if (!recording?.filePath) return { destPath: null };

  try {
    const srcPath = recording.filePath.replace('file://', '');

    // Strip non-ASCII chars (handles Marathi/Hindi/Chinese titles).
    // Falls back to timestamp if nothing remains after stripping.
    const asciiPart = (recording.title ?? '')
      .replace(/[^a-zA-Z0-9 \-_]/g, '')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60);
    const baseName = asciiPart.length > 2 ? asciiPart : 'OneTap_' + Date.now();
    const fileName = baseName + '.onetap';

    // Create a v2 (self-decryptable) copy — key is embedded in the header
    // so any device with the OneTap app can open and play the shared file.
    const shareablePath = await createShareableOnetap(recording.id, srcPath);
    const destPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
    await RNFS.copyFile(shareablePath, destPath);
    // Clean up temp shareable file
    try {
      await RNFS.unlink(shareablePath);
    } catch {
      /* ok */
    }

    logger.info('[sharingService] v2 shareable file ready', {
      destPath,
      fileName,
    });

    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    const RNShare = (require('react-native-share') as any).default;
    await RNShare.open({
      url: Platform.OS === 'android' ? `file://${destPath}` : destPath,
      type: 'application/octet-stream',
      // Set filename, title AND subject to the sanitized name with extension
      // so every target app (Drive, Gmail, WhatsApp) receives the correct name.
      filename: fileName,
      title: fileName,
      subject: fileName,
      failOnCancel: false,
    });

    return { destPath };
  } catch (e) {
    logger.warn('[sharingService] share failed', { error: String(e) });
  }
  return { destPath: null };
}
