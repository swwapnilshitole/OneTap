// [FILE: src/features/transcript/store/transcriptSaga.ts]
import {
  call,
  put,
  takeEvery,
  all,
  fork,
  race,
  delay,
  select,
} from 'typed-redux-saga';
function getNetInfo(): (typeof import('@react-native-community/netinfo'))['default'] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  return (require('@react-native-community/netinfo') as any)
    .default as (typeof import('@react-native-community/netinfo'))['default'];
}
import {
  recordingCompleted,
  setLanguage,
} from '@features/recording/store/recordingSlice';
import {
  retranscribeRequested,
  transcribeRequested,
  setTranscriptStage,
  transcriptSuccess,
  transcriptFailed,
  openaiNotConfigured,
} from '@features/transcript/store/transcriptSlice';
import {
  updateRecordingTitleAction,
  updateRecordingLanguageAction,
} from '@features/library/store/librarySlice';
import { decryptAudio } from '@features/recording/utils/audioEncryption';
import * as whisperService from '@features/transcript/services/whisperService';
import { WHISPER_LANG_MAP } from '@features/transcript/services/whisperService';
import * as gptStoryService from '@features/transcript/services/gptStoryService';
import * as voskOfflineService from '@features/transcript/services/voskOfflineService';
import * as asyncStorage from '@services/storage/asyncStorageService';
import { isOpenAIConfigured } from '@services/api/openAIClient';
import { normalizeError, createAppError } from '@shared/utils/errorHandler';
import { toISOString } from '@shared/utils/dateFormatter';
import {
  WHISPER_TIMEOUT_MS,
  GPT_TIMEOUT_MS,
  STORY_TITLE_WORD_COUNT,
} from '@shared/constants/config';
import { logger } from '@shared/utils/logger';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { IRecording } from '@features/recording/types/recording.types';
import type {
  ITranscript,
  IWordTimestamp,
} from '@features/transcript/types/transcript.types';
import type { SupportedLanguageCode } from '@i18n/types';

function transcriptId(): string {
  return `t_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function buildTitle(text: string): string {
  const words = text.trim().split(/\s+/).slice(0, STORY_TITLE_WORD_COUNT);
  return words.join(' ');
}

// ─── Shared transcription logic ───────────────────────────────────────────────

function getRNFS(): typeof import('react-native-fs') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}

function* runTranscription(
  recordingId: string,
  encryptedFilePath: string,
  language: SupportedLanguageCode,
): Generator {
  // Step 1: Decrypt .onetap → temp .m4a so Whisper/Vosk receive a real audio file
  const tempAudioPath: string = yield* call(
    decryptAudio,
    encryptedFilePath,
    recordingId,
  );
  // Ensure file:// URI for Whisper multipart upload
  const audioUri = tempAudioPath.startsWith('file://')
    ? tempAudioPath
    : `file://${tempAudioPath}`;

  try {
    // Step 2: Check OpenAI config
    const isConfigured = isOpenAIConfigured();
    if (!isConfigured) {
      yield* put(openaiNotConfigured());
    }

    // Step 3: Check network — treat null/undefined as online to avoid Vosk fallback on capable devices
    let isOnline = true;
    try {
      const NetInfo = getNetInfo();
      const netState = yield* call(NetInfo.fetch);
      // Only mark offline if explicitly false — null means unknown, assume online
      isOnline = netState.isConnected !== false;
    } catch {
      logger.warn('[transcriptSaga] NetInfo unavailable, assuming online');
    }
    logger.debug('[transcriptSaga] network + config check', {
      isOnline,
      isConfigured,
    });

    let transcript: ITranscript;

    if (isOnline && isConfigured) {
      // ── ONLINE + KEY CONFIGURED ────────────────────────────────────────────
      logger.info('[transcriptSaga] using OpenAI', { recordingId, language });

      const whisperRace = yield* race({
        result: call(whisperService.transcribe, audioUri, language),
        timeout: delay(WHISPER_TIMEOUT_MS),
      });

      if (!whisperRace.result || whisperRace.timeout) {
        throw createAppError('OPENAI_TIMEOUT', 'Whisper API timed out');
      }

      const whisperResult = whisperRace.result;
      const rawTranscript = whisperResult.text;

      // ── Resolve auto-detected language ────────────────────────────────────
      // WHISPER_LANG_MAP is imported from whisperService (single source of truth).
      // The app UI language is NOT changed — detection is for transcript only.
      let resolvedLanguage: SupportedLanguageCode = language;
      if (language === 'auto' && whisperResult.language) {
        const detected = WHISPER_LANG_MAP[whisperResult.language.toLowerCase()];
        if (detected) {
          resolvedLanguage = detected;
          // Update Redux so the recording-screen button shows the detected language
          // instead of staying on ‘auto’.
          yield* put(setLanguage(detected)); // Update the library Redux state so recordings list shows correct language.
          yield* put(
            updateRecordingLanguageAction({
              id: recordingId,
              language: detected,
            }),
          ); // Persist as preferred transcription language so the next session
          // opens with the correct language pre-selected (with primer).
          yield* call(asyncStorage.savePreferredLanguage, detected);
          // Persist the detected language against this recording so that
          // retranscription and library display show the correct language.
          yield* call(
            asyncStorage.updateRecordingLanguage,
            recordingId,
            detected,
          );
        }
      }

      // Update stage: Whisper done → now generating story
      yield* put(setTranscriptStage('generating_story'));

      const gptRace = yield* race({
        result: call(gptStoryService.rewrite, rawTranscript, resolvedLanguage),
        timeout: delay(GPT_TIMEOUT_MS),
      });

      const storyText = gptRace.result?.storyText ?? null;
      const tokensUsed = gptRace.result?.tokensUsed ?? null;

      const wordTimestamps: IWordTimestamp[] = whisperResult.words.map(w => ({
        word: w.word,
        startMs: Math.round(w.start * 1000),
        endMs: Math.round(w.end * 1000),
      }));

      transcript = {
        id: transcriptId(),
        recordingId,
        rawTranscript,
        storyTranscript: storyText,
        wordTimestamps,
        language: resolvedLanguage,
        source: 'openai',
        createdAt: toISOString(),
        tokensUsed,
        editedAt: null,
        originalStoryTranscript: null,
      };
    } else {
      // ── OFFLINE or KEY MISSING ─────────────────────────────────────────────
      logger.info('[transcriptSaga] using Vosk offline', {
        recordingId,
        isOnline,
        isConfigured,
      });

      const rawTranscript = yield* call(
        voskOfflineService.transcribeOffline,
        audioUri,
        language,
      );

      transcript = {
        id: transcriptId(),
        recordingId,
        rawTranscript: String(rawTranscript),
        storyTranscript: null,
        wordTimestamps: [],
        language,
        source: 'vosk',
        createdAt: toISOString(),
        tokensUsed: null,
        editedAt: null,
        originalStoryTranscript: null,
      };

      yield* call(asyncStorage.addToOfflineQueue, recordingId);
    }

    yield* call(asyncStorage.saveTranscript, transcript);

    const title = buildTitle(
      transcript.storyTranscript ?? transcript.rawTranscript,
    );
    yield* call(asyncStorage.updateRecordingTitle, recordingId, title);
    yield* put(updateRecordingTitleAction({ id: recordingId, title }));

    yield* put(transcriptSuccess(transcript));
  } finally {
    // Always clean up the decrypted temp file
    try {
      yield* call(getRNFS().unlink, tempAudioPath.replace('file://', ''));
    } catch {
      /* ok if already gone */
    }
  }
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

function* handleTranscribe(action: PayloadAction<IRecording>): Generator {
  const { id: recordingId, filePath, language } = action.payload;
  try {
    // Reset status to 'loading' so RecordingScreen doesn't navigate with stale 'success'
    yield* put(transcribeRequested(recordingId));
    yield* runTranscription(
      recordingId,
      filePath,
      language as SupportedLanguageCode,
    );
  } catch (error) {
    logger.error('[transcriptSaga] error', {
      error: String(error),
      recordingId,
    });
    yield* put(transcriptFailed(normalizeError(error, 'TRANSCRIPTION_FAILED')));
  }
}

function* handleRetranscribe(
  action: PayloadAction<{
    recordingId: string;
    language: SupportedLanguageCode;
  }>,
): Generator {
  const { recordingId, language } = action.payload;
  try {
    logger.info('[transcriptSaga] retranscribing', { recordingId, language });

    // Load the recording (no userId filter — retranscribe uses recordingId directly)
    const recordings = yield* call(asyncStorage.loadAllRecordings);
    const recording = recordings.find(r => r.id === recordingId);
    if (!recording) {
      yield* put(
        transcriptFailed(
          createAppError(
            'FILE_NOT_FOUND',
            'Recording not found for retranscription',
          ),
        ),
      );
      return;
    }

    // Update recording language in storage so future loads use the new language
    yield* call(asyncStorage.updateRecordingLanguage, recordingId, language);

    yield* runTranscription(recordingId, recording.filePath, language);
  } catch (error) {
    logger.error('[transcriptSaga] retranscribe error', {
      error: String(error),
      recordingId,
    });
    yield* put(transcriptFailed(normalizeError(error, 'TRANSCRIPTION_FAILED')));
  }
}

function* watchTranscribe(): Generator {
  yield* takeEvery(recordingCompleted.type, handleTranscribe);
}

function* watchRetranscribe(): Generator {
  yield* takeEvery(retranscribeRequested.type, handleRetranscribe);
}

export function* transcriptSaga(): Generator {
  yield* all([fork(watchTranscribe), fork(watchRetranscribe)]);
}
