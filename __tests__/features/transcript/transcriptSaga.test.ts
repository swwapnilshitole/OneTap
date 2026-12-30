// [FILE: __tests__/features/transcript/transcriptSaga.test.ts]
import { expectSaga } from 'redux-saga-test-plan';
import * as matchers from 'redux-saga-test-plan/matchers';
import { transcriptSaga } from '@features/transcript/store/transcriptSaga';
import {
  transcriptSuccess,
  transcriptFailed,
  transcriptNotConfigured,
} from '@features/transcript/store/transcriptSlice';
import { recordingCompleted } from '@features/recording/store/recordingSlice';
import * as whisperSvc from '@features/transcript/services/whisperService';
import * as gptSvc from '@features/transcript/services/gptStoryService';
import * as openAI from '@services/api/openAIClient';

jest.mock('@services/api/openAIClient');

const MOCK_RECORDING = {
  id: 'rec-001',
  title: 'Test',
  filePath: 'file:///document/recordings/rec-001.onetap',
  durationMs: 5000,
  fileSizeBytes: 51200,
  language: 'en' as const,
  isTranscribed: false,
  hasAiStory: false,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('transcriptSaga', () => {
  it('dispatches transcriptNotConfigured when OpenAI not configured', () => {
    (openAI.isOpenAIConfigured as jest.Mock).mockReturnValue(false);
    return expectSaga(transcriptSaga)
      .put(transcriptNotConfigured('rec-001'))
      .dispatch(recordingCompleted(MOCK_RECORDING))
      .run(500);
  });

  it('dispatches transcriptSuccess with whisper + gpt result when configured', () => {
    (openAI.isOpenAIConfigured as jest.Mock).mockReturnValue(true);
    return expectSaga(transcriptSaga)
      .provide([
        [
          matchers.call.fn(whisperSvc.transcribeWithWhisper),
          { text: 'raw text', wordTimestamps: [] },
        ],
        [
          matchers.call.fn(gptSvc.rewriteAsStory),
          { storyText: 'Story version', tokensUsed: 50 },
        ],
      ])
      .put(
        transcriptSuccess(
          expect.objectContaining({
            rawTranscript: 'raw text',
            storyTranscript: 'Story version',
          }),
        ),
      )
      .dispatch(recordingCompleted(MOCK_RECORDING))
      .run(2000);
  });
});
// ─────────────────────────────────────────────────────────────────────────────
