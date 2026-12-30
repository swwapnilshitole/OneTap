// [FILE: src/features/recording/store/recordingSaga.ts]
import {
  call,
  put,
  takeLatest,
  takeEvery,
  all,
  fork,
  select,
} from 'typed-redux-saga';
import { NativeModules, Platform } from 'react-native';
// Native modules loaded lazily to prevent NativeEventEmitter crash before bridge is ready
function getRecorder(): (typeof import('react-native-audio-recorder-player'))['default'] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  return (require('react-native-audio-recorder-player') as any).default;
}
function getRNFS(): typeof import('react-native-fs') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}
import {
  startRequested,
  stopRequested,
  cancelRequested,
  pauseRequested,
  resumeRequested,
  deleteRequested,
  updateMetering,
  recordingCompleted,
  recordingFailed,
  recordingCancelled,
  removeRecording,
} from '@features/recording/store/recordingSlice';
import {
  removeRecordingFromLibrary,
  addRecording,
} from '@features/library/store/librarySlice';
import { compressAudio } from '@features/recording/utils/audioCompressor';
import { encryptAudio } from '@features/recording/utils/audioEncryption';
import { newRecordingId } from '@features/recording/utils/fileNaming';
import * as asyncStorage from '@services/storage/asyncStorageService';
import * as secureStorage from '@services/storage/secureStorageService';
import { normalizeError, createAppError } from '@shared/utils/errorHandler';
import { toISOString } from '@shared/utils/dateFormatter';
import { logger } from '@shared/utils/logger';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { IRecording } from '@features/recording/types/recording.types';
import type { RootState } from '@store/index';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let activeRecording: any = null;

function* handleStartRecording(): Generator {
  try {
    // Check / request microphone permission
    const { PermissionsAndroid } =
      require('react-native') as typeof import('react-native');
    const perm = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;

    let hasPermission: boolean = yield* call(PermissionsAndroid.check, perm);
    if (!hasPermission) {
      const result: string = yield* call(PermissionsAndroid.request, perm, {
        title: 'Microphone',
        message: 'OneTap needs microphone access to record audio',
        buttonPositive: 'Allow',
      });
      hasPermission = result === PermissionsAndroid.RESULTS.GRANTED;
    }
    if (!hasPermission) {
      yield* put(
        recordingFailed(
          createAppError(
            'RECORD_PERMISSION_DENIED',
            'Microphone permission denied',
          ),
        ),
      );
      return;
    }

    const AudioRecorderPlayer = getRecorder();
    const rnfsMod = require('react-native-fs') as {
      default?: { DocumentDirectoryPath?: string };
      DocumentDirectoryPath?: string;
    };
    const docDir =
      (rnfsMod.default ?? rnfsMod)?.DocumentDirectoryPath ??
      '/data/user/0/com.onetap/files';
    const outputPath = `${docDir}/rec_${Date.now()}.m4a`;
    activeRecording = new AudioRecorderPlayer();

    // Whisper-optimal recording quality — 44.1kHz 128kbps mono AAC.
    // Higher bitrate/sample-rate preserves phoneme clarity for all languages.
    // Compression for long-term storage happens separately after transcription.
    const audioSet = {
      AudioEncodingBitRateAndroid: 128000, // 128 kbps — preserves speech clarity
      AudioSamplingRateAndroid: 44100, // 44.1 kHz — full speech bandwidth
      AudioChannelsMono: true, // Mono is sufficient for voice
      AudioEncoderAndroid: 3, // AAC
      AVEncoderAudioQualityKeyIOS: 96, // AVAudioQuality.high
      AVFormatIDKeyIOS: 'aac',
      AVSampleRateKeyIOS: 44100,
      AVNumberOfChannelsKeyIOS: 1,
    };

    yield* call(
      [activeRecording, activeRecording.startRecorder],
      outputPath,
      audioSet,
    );
    // Acquire wake lock on Android so recording continues with screen off
    if (Platform.OS === 'android' && NativeModules.WakeLockModule) {
      try {
        yield* call([
          NativeModules.WakeLockModule,
          NativeModules.WakeLockModule.acquire,
        ]);
      } catch {
        /* non-fatal */
      }
    }
    // Wire up the progress listener so the timer and waveform update while recording
    activeRecording.addRecordBackListener(
      (e: { currentPosition: number; currentMetering?: number }) => {
        // Lazy-require the store to avoid a circular-dependency at module load time
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { store: appStore } = require('@store/index') as {
          store: import('@store/index').AppStore;
        };

        // Android returns amplitude 0–32767 (MediaRecorder.getMaxAmplitude), NOT dBFS.
        // Convert to dBFS so WaveformVisualizer (which expects -160..0) responds correctly.
        let meteringDb = -160;
        if (e.currentMetering != null && e.currentMetering > 0) {
          meteringDb = 20 * Math.log10(e.currentMetering / 32767);
        }

        appStore.dispatch(
          updateMetering({
            durationMs: Math.round(e.currentPosition),
            metering: meteringDb,
          }),
        );
      },
    );
    logger.debug('[recordingSaga] recording started', { outputPath });
  } catch (error) {
    yield* put(
      recordingFailed(normalizeError(error, 'RECORD_PERMISSION_DENIED')),
    );
  }
}

function* handleStopRecording(): Generator {
  try {
    if (!activeRecording) {
      yield* put(
        recordingFailed(
          createAppError('FILE_NOT_FOUND', 'No active recording'),
        ),
      );
      return;
    }

    // Step 1: Stop recording — remove listener first to stop timer ticks
    try {
      activeRecording.removeRecordBackListener();
    } catch {
      /* ok */
    }
    // Release wake lock
    if (Platform.OS === 'android' && NativeModules.WakeLockModule) {
      try {
        yield* call([
          NativeModules.WakeLockModule,
          NativeModules.WakeLockModule.release,
        ]);
      } catch {
        /* non-fatal */
      }
    }
    const uri = String(
      yield* call([activeRecording, activeRecording.stopRecorder]),
    );
    activeRecording = null;

    if (!uri) {
      yield* put(
        recordingFailed(
          createAppError('FILE_NOT_FOUND', 'Recording URI is null'),
        ),
      );
      return;
    }

    const recordingId = newRecordingId();
    const language: string = yield* select(
      (state: RootState) => state.recording.selectedLanguage,
    );
    const userId: string = yield* select(
      (state: RootState) => state.auth.user?.id ?? 'anonymous',
    );
    const finalDurationMs: number = yield* select(
      (state: RootState) => state.recording.durationMs,
    );

    // Step 2: Compress
    logger.debug('[recordingSaga] compressing');
    const compressedUri = yield* call(compressAudio, uri);

    // Get compressed file size
    let sizeBytes = 0;
    try {
      const stat = yield* call(getRNFS().stat, uri.replace('file://', ''));
      sizeBytes =
        typeof stat === 'object' && stat && 'size' in stat
          ? Number(stat.size)
          : 0;
    } catch {
      /* non-fatal */
    }

    // Step 3: Encrypt → .onetap
    logger.debug('[recordingSaga] encrypting');
    const encryptedPath = yield* call(encryptAudio, compressedUri, recordingId);

    // Delete raw recording
    try {
      yield* call(getRNFS().unlink, uri.replace('file://', ''));
    } catch {
      /* ok */
    }

    // Step 4: Build metadata
    const now = new Date();
    const defaultTitle = `Recording - ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

    const recording: IRecording = {
      id: recordingId,
      userId: String(userId),
      title: defaultTitle,
      filePath: encryptedPath,
      originalDurationMs: finalDurationMs,
      compressedSizeBytes: sizeBytes,
      language: language as IRecording['language'],
      recordedAt: toISOString(),
      transcriptId: null,
    };

    // Step 5: Persist
    yield* call(asyncStorage.saveRecording, recording);

    // Step 6: Add to library Redux state immediately (so list updates without tab re-mount)
    yield* put(addRecording(recording));

    // Step 7: Dispatch
    yield* put(recordingCompleted(recording));
    logger.debug('[recordingSaga] recording completed', { id: recordingId });
  } catch (error) {
    const appErr = normalizeError(error, 'ENCRYPTION_FAILED');
    logger.error('[recordingSaga] stop error', {
      code: appErr.code,
      message: appErr.message,
    });
    yield* put(recordingFailed(appErr));
  }
}

function* handleDeleteRecording(action: PayloadAction<string>): Generator {
  try {
    const recordingId = action.payload;
    const recordings: IRecording[] = yield* call(
      asyncStorage.loadAllRecordings,
    );
    const rec = recordings.find(r => r.id === recordingId);

    if (rec) {
      try {
        yield* call(getRNFS().unlink, rec.filePath.replace('file://', ''));
      } catch {
        /* ok */
      }
    }

    yield* call(secureStorage.deleteEncryptionKey, recordingId);
    yield* call(asyncStorage.deleteRecordingFromStorage, recordingId);
    yield* call(asyncStorage.deleteTranscript, recordingId);
    // Update both slices so the library list refreshes immediately
    yield* put(removeRecording(recordingId));
    yield* put(removeRecordingFromLibrary(recordingId));

    logger.debug('[recordingSaga] deleted', { recordingId });
  } catch (error) {
    logger.error('[recordingSaga] delete error', { error: String(error) });
  }
}

function* watchStartRecording(): Generator {
  yield* takeLatest(startRequested.type, handleStartRecording);
}

function* watchStopRecording(): Generator {
  yield* takeLatest(stopRequested.type, handleStopRecording);
}

function* watchDeleteRecording(): Generator {
  yield* takeEvery(deleteRequested.type, handleDeleteRecording);
}

function* handlePauseRecording(): Generator {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec: any = activeRecording ?? getRecorder();
    yield* call([rec, rec.pauseRecorder]);
    logger.debug('[recordingSaga] paused');
  } catch (error) {
    logger.warn('[recordingSaga] pause error', { error: String(error) });
  }
}

function* handleResumeRecording(): Generator {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec: any = activeRecording ?? getRecorder();
    yield* call([rec, rec.resumeRecorder]);
    logger.debug('[recordingSaga] resumed');
  } catch (error) {
    logger.warn('[recordingSaga] resume error', { error: String(error) });
  }
}

function* handleCancelRecording(): Generator {
  // Stop the recorder and discard — no save, no encryption, no transcription.
  try {
    if (activeRecording) {
      try {
        activeRecording.removeRecordBackListener();
      } catch {
        /* ok */
      }
    }
    // Release wake lock
    if (Platform.OS === 'android' && NativeModules.WakeLockModule) {
      try {
        yield* call([
          NativeModules.WakeLockModule,
          NativeModules.WakeLockModule.release,
        ]);
      } catch {
        /* non-fatal */
      }
    }
    if (activeRecording) {
      const uri = String(
        yield* call([activeRecording, activeRecording.stopRecorder]),
      );
      activeRecording = null;
      // Delete the raw audio file — nothing to keep
      if (uri) {
        try {
          yield* call(getRNFS().unlink, uri.replace('file://', ''));
        } catch {
          /* ok if already gone */
        }
      }
    }
    // Reset to idle — as if no recording happened
    yield* put(recordingCancelled());
    logger.debug('[recordingSaga] recording cancelled and discarded');
  } catch (error) {
    logger.warn('[recordingSaga] cancel error', { error: String(error) });
    yield* put(recordingFailed(normalizeError(error, 'UNKNOWN')));
  }
}

function* watchCancelRecording(): Generator {
  yield* takeLatest(cancelRequested.type, handleCancelRecording);
}

function* watchPauseRecording(): Generator {
  yield* takeLatest(pauseRequested.type, handlePauseRecording);
}

function* watchResumeRecording(): Generator {
  yield* takeLatest(resumeRequested.type, handleResumeRecording);
}

export function* recordingSaga(): Generator {
  yield* all([
    fork(watchStartRecording),
    fork(watchStopRecording),
    fork(watchCancelRecording),
    fork(watchDeleteRecording),
    fork(watchPauseRecording),
    fork(watchResumeRecording),
  ]);
}
// ─────────────────────────────────────────────────────────────────────────────
