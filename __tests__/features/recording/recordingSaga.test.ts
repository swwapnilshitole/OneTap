// [FILE: __tests__/features/recording/recordingSaga.test.ts]
import { expectSaga } from 'redux-saga-test-plan';
import * as matchers from 'redux-saga-test-plan/matchers';
import { recordingSaga } from '@features/recording/store/recordingSaga';
import {
  startRequested,
  stopRequested,
  recordingCompleted,
  recordingFailed,
} from '@features/recording/store/recordingSlice';
import * as encryptionUtils from '@features/recording/utils/audioEncryption';
import * as compressorUtils from '@features/recording/utils/audioCompressor';
import * as asyncStorage from '@services/storage/asyncStorageService';

const MOCK_RECORDING = {
  id: 'test-rec-001',
  title: 'Recording',
  filePath: 'file:///document/recordings/test-rec-001.onetap',
  durationMs: 5000,
  fileSizeBytes: 51200,
  language: 'en' as const,
  isTranscribed: false,
  hasAiStory: false,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('recordingSaga – handleStopRecording', () => {
  it('completes recording with encrypted .onetap path', () => {
    return expectSaga(recordingSaga)
      .provide([
        [
          matchers.call.fn(compressorUtils.compressAudio),
          'file:///cache/compressed.m4a',
        ],
        [
          matchers.call.fn(encryptionUtils.encryptAudio),
          MOCK_RECORDING.filePath,
        ],
        [matchers.call.fn(asyncStorage.saveRecording), undefined],
      ])
      .put(
        recordingCompleted(
          expect.objectContaining({ filePath: MOCK_RECORDING.filePath }),
        ),
      )
      .dispatch(stopRequested())
      .run(1000);
  });
});

describe('recordingSaga – handleStartRecording', () => {
  it('dispatches recordingFailed if permissions denied', () => {
    return expectSaga(recordingSaga)
      .provide([
        [
          matchers.call.fn(require('@expo/av').Audio.requestPermissionsAsync),
          { status: 'denied' },
        ],
      ])
      .put(
        recordingFailed(expect.objectContaining({ code: 'PERMISSION_DENIED' })),
      )
      .dispatch(startRequested())
      .run(500);
  });
});
// ─────────────────────────────────────────────────────────────────────────────
