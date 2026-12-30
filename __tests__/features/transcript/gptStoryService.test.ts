// [FILE: __tests__/features/transcript/gptStoryService.test.ts]
import { rewriteAsStory } from '@features/transcript/services/gptStoryService';
import * as openAIClient from '@services/api/openAIClient';

jest.mock('@services/api/openAIClient');

const mockPost = jest.fn();
(
  openAIClient.openAIClient as jest.Mocked<typeof openAIClient.openAIClient>
).post = mockPost;

describe('gptStoryService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns story text and tokens used', async () => {
    mockPost.mockResolvedValue({
      data: {
        choices: [{ message: { content: 'Once upon a time...' } }],
        usage: { total_tokens: 42 },
      },
    });

    const result = await rewriteAsStory('Raw transcript here.', 'English');
    expect(result.storyText).toBe('Once upon a time...');
    expect(result.tokensUsed).toBe(42);
  });

  it('throws STORY_REWRITE_FAILED on empty choices', async () => {
    mockPost.mockResolvedValue({
      data: { choices: [], usage: { total_tokens: 0 } },
    });
    await expect(rewriteAsStory('text', 'English')).rejects.toMatchObject({
      code: 'STORY_REWRITE_FAILED',
    });
  });
});
// ─────────────────────────────────────────────────────────────────────────────
