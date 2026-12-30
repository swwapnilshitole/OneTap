// [FILE: src/features/player/store/playerSaga.ts]
import { call, put, takeLatest, takeEvery, all, fork } from 'typed-redux-saga';
function getFileSystem(): typeof import('react-native-fs') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}
import {
  openRecording,
  setAudioUri,
  setIsPlaying,
  playerFailed,
  closePlayer,
} from '@features/player/store/playerSlice';
import { decryptAudio } from '@features/recording/utils/audioEncryption';
import * as asyncStorage from '@services/storage/asyncStorageService';
import { normalizeError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';
import type { PayloadAction } from '@reduxjs/toolkit';

let lastTempUri: string | null = null;

function* handleOpenRecording(action: PayloadAction<string>): Generator {
  const recordingId = action.payload;
  try {
    logger.debug('[playerSaga] opening', { recordingId });

    // Load recording metadata
    const recordings = yield* call(asyncStorage.loadAllRecordings);
    const recording = recordings.find(r => r.id === recordingId);
    if (!recording) {
      yield* put(
        playerFailed(
          normalizeError(new Error('Recording not found'), 'FILE_NOT_FOUND'),
        ),
      );
      return;
    }

    // Decrypt → temp .m4a
    const tempUri = yield* call(decryptAudio, recording.filePath, recordingId);
    lastTempUri = String(tempUri);

    // Load transcript
    const transcript = yield* call(asyncStorage.loadTranscript, recordingId);

    // Ensure file:// URI so react-native-audio-recorder-player can locate the file
    const audioUri = String(tempUri).startsWith('file://')
      ? String(tempUri)
      : `file://${String(tempUri)}`;
    yield* put(
      setAudioUri({
        audioUri,
        transcript,
        knownDurationMs: recording.originalDurationMs,
      }),
    );
    // Auto-play as soon as audio is ready — user can pause/seek freely after
    yield* put(setIsPlaying(true));
    logger.debug('[playerSaga] ready', { tempUri });
  } catch (error) {
    logger.error('[playerSaga] open error', {
      error: String(error),
      recordingId,
    });
    yield* put(playerFailed(normalizeError(error, 'DECRYPTION_FAILED')));
  }
}

function* handleClosePlayer(): Generator {
  if (lastTempUri) {
    try {
      yield* call(getFileSystem().unlink, lastTempUri.replace('file://', ''));
      logger.debug('[playerSaga] deleted temp file', { uri: lastTempUri });
    } catch (e) {
      logger.warn('[playerSaga] failed to delete temp file', {
        error: String(e),
      });
    }
    lastTempUri = null;
  }
}

function* watchOpenPlayer(): Generator {
  yield* takeLatest(openRecording.type, handleOpenRecording);
}

function* watchClosePlayer(): Generator {
  yield* takeEvery(closePlayer.type, handleClosePlayer);
}

export function* playerSaga(): Generator {
  yield* all([fork(watchOpenPlayer), fork(watchClosePlayer)]);
}
// ─────────────────────────────────────────────────────────────────────────────
