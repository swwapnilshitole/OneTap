// [FILE: __tests__/features/transcript/whisperService.test.ts]
import { transcribeWithWhisper } from '@features/transcript/services/whisperService';
import * as openAIClient from '@services/api/openAIClient';

jest.mock('@services/api/openAIClient');

const mockPost = jest.fn();
(
  openAIClient.openAIClient as jest.Mocked<typeof openAIClient.openAIClient>
).post = mockPost;

describe('whisperService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns transcript text and word timestamps', async () => {
    mockPost.mockResolvedValue({
      data: {
        text: 'Hello world',
        words: [
          { word: 'Hello', start: 0.0, end: 0.5 },
          { word: 'world', start: 0.6, end: 1.0 },
        ],
      },
    });

    const result = await transcribeWithWhisper('file:///cache/audio.m4a', 'en');
    expect(result.text).toBe('Hello world');
    expect(result.wordTimestamps).toHaveLength(2);
    expect(result.wordTimestamps[0]).toMatchObject({
      word: 'Hello',
      startMs: 0,
      endMs: 500,
    });
  });

  it('throws TRANSCRIPTION_FAILED on API error', async () => {
    mockPost.mockRejectedValue(new Error('Network error'));
    await expect(
      transcribeWithWhisper('file:///cache/audio.m4a', 'en'),
    ).rejects.toMatchObject({
      code: 'TRANSCRIPTION_FAILED',
    });
  });
});
// ─────────────────────────────────────────────────────────────────────────────
