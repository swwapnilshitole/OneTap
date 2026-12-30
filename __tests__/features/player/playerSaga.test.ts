// [FILE: __tests__/features/player/playerSaga.test.ts]
import { expectSaga } from 'redux-saga-test-plan';
import * as matchers from 'redux-saga-test-plan/matchers';
import { playerSaga } from '@features/player/store/playerSaga';
import {
  openRecording,
  setAudioUri,
  playerFailed,
  closePlayer,
} from '@features/player/store/playerSlice';
import * as encryptionUtils from '@features/recording/utils/audioEncryption';
import * as asyncStorage from '@services/storage/asyncStorageService';

describe('playerSaga – handleOpenRecording', () => {
  it('dispatches setAudioUri with decrypted temp path', () => {
    return expectSaga(playerSaga)
      .provide([
        [
          matchers.call.fn(encryptionUtils.decryptAudio),
          'file:///cache/tmp_rec-001.m4a',
        ],
        [matchers.call.fn(asyncStorage.loadTranscript), null],
      ])
      .put(
        setAudioUri({
          audioUri: 'file:///cache/tmp_rec-001.m4a',
          transcript: null,
        }),
      )
      .dispatch(openRecording('rec-001'))
      .run(500);
  });

  it('dispatches playerFailed when decryption fails', () => {
    return expectSaga(playerSaga)
      .provide([
        [
          matchers.call.fn(encryptionUtils.decryptAudio),
          matchers.throwError(new Error('Bad key')),
        ],
      ])
      .put(playerFailed(expect.objectContaining({ code: 'DECRYPTION_FAILED' })))
      .dispatch(openRecording('rec-001'))
      .run(500);
  });
});
// ─────────────────────────────────────────────────────────────────────────────
