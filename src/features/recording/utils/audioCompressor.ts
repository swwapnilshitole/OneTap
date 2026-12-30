// [FILE: src/features/recording/utils/audioCompressor.ts]
// Compression is applied at recording time via AudioSet (32kbps mono AAC, 22kHz).
// This module validates the file and passes through — no post-processing needed.
// Storage estimate: ~240 KB/min (vs ~960 KB/min at default 128kbps stereo).
import { createAppError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';

function getRNFS(): typeof import('react-native-fs') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}

export async function compressAudio(inputUri: string): Promise<string> {
  logger.debug('[audioCompressor] validating recorded file', { inputUri });

  const exists = await getRNFS().exists(inputUri.replace('file://', ''));
  if (!exists) {
    throw createAppError('COMPRESSION_FAILED', 'Recorded audio file not found');
  }

  logger.debug('[audioCompressor] file validated, passing through', {
    inputUri,
  });
  return inputUri;
}
// ─────────────────────────────────────────────────────────────────────────────
