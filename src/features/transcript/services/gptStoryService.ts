// [FILE: src/features/transcript/services/gptStoryService.ts]
// ─────────────────────────────────────────────────────────────────────────────
// TODO: Requires OPENAI_API_KEY in .env
// Model: gpt-4o | temp: 0.7 | max_tokens: 2000 | ~$0.005/recording
// ─────────────────────────────────────────────────────────────────────────────
import Config from 'react-native-config';
import openAIClient from '@services/api/openAIClient';
import { OPENAI_ENDPOINTS } from '@services/api/endpoints';
import { createAppError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';
import { getLanguageOption } from '@i18n/types';
import type { SupportedLanguageCode } from '@i18n/types';
import type { StoryRewriteResult } from '@features/transcript/types/transcript.types';

const SYSTEM_PROMPT = `You are a professional multilingual storyteller and narrative editor.
Your task has TWO parts:
1. TRANSLATE the transcript to {LANGUAGE_NAME} if it is not already in {LANGUAGE_NAME}.
2. REWRITE the translated text into a polished, engaging, first-person narrative story.

Rules:
- Remove filler words (uh, um, like, you know, aur, woh, matlab, arre).
- Preserve ALL facts, names, places, and emotions — do not invent or omit anything.
- Use natural paragraph breaks. Be vivid and concise.
- The ENTIRE output MUST be written in {LANGUAGE_NAME} using the correct script (e.g. Devanagari for Hindi/Marathi, Arabic script for Urdu).
- Output ONLY the final story — no preamble, no translation notes, no explanation.`;

interface ChatCompletionResponse {
  choices: Array<{
    message: { content: string };
  }>;
  usage?: { total_tokens: number };
}

export async function rewrite(
  rawTranscript: string,
  language: SupportedLanguageCode,
): Promise<StoryRewriteResult> {
  // TODO: Add OPENAI_API_KEY to .env to enable GPT-4o story rewriting
  logger.debug('[gptStoryService] rewriting transcript', {
    language,
    length: rawTranscript.length,
  });

  const langOption = getLanguageOption(language);
  const systemPrompt = SYSTEM_PROMPT.replace(
    '{LANGUAGE_NAME}',
    langOption.name,
  );

  const maxTokens = parseInt(Config.OPENAI_MAX_TOKENS ?? '3000', 10);
  const temperature = parseFloat(Config.OPENAI_TEMPERATURE ?? '0.7');
  const model = Config.OPENAI_CHAT_MODEL ?? 'gpt-4o';

  const response = await openAIClient.post<ChatCompletionResponse>(
    OPENAI_ENDPOINTS.CHAT_COMPLETIONS,
    {
      model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: rawTranscript },
      ],
    },
  );

  const content = response.data.choices[0]?.message?.content;
  if (!content) {
    throw createAppError('TRANSCRIPTION_FAILED', 'GPT-4o returned empty story');
  }

  return {
    storyText: content.trim(),
    tokensUsed: response.data.usage?.total_tokens ?? 0,
  };
}
// ─────────────────────────────────────────────────────────────────────────────
