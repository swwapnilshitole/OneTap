// ─────────────────────────────────────────────────────────────────────────────
// TODO: Requires OPENAI_API_KEY in .env
// Model: whisper (Azure deployment) | response_format: verbose_json | ~$0.006/minute
// ─────────────────────────────────────────────────────────────────────────────
import Config from 'react-native-config';
import openAIClient, { IS_AZURE } from '@services/api/openAIClient';
import { OPENAI_ENDPOINTS } from '@services/api/endpoints';
import { createAppError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';
import { getLanguageOption } from '@i18n/types';
import type { SupportedLanguageCode } from '@i18n/types';
import type { WhisperTranscribeResult } from '@features/transcript/types/transcript.types';

interface WhisperVerboseResponse {
  text: string;
  language: string;
  words?: Array<{ word: string; start: number; end: number }>;
  segments?: Array<{ text: string; start: number; end: number }>;
}

// ─── Language-specific primer prompts ────────────────────────────────────────
// Whisper's `prompt` field primes the model with native-script vocabulary.
// This significantly improves accuracy for non-Latin scripts by anchoring
// the model to the correct writing system before it starts transcribing.
const LANGUAGE_PRIMERS: Partial<Record<SupportedLanguageCode, string>> = {
  // Marathi primer — extended with phonetically distinctive vocabulary to
  // prevent Whisper from falling back to Hindi for shared Devanagari words.
  // Includes verbs, particles, and pronouns that are unique to Marathi.
  mr: 'हे मराठी भाषेतील संभाषण आहे. मराठी शब्द: नमस्कार, धन्यवाद, होय, नाही, आहे, आहेत, करतो, करते, सांगतो, येतो, जातो, बघतो, मला, तुला, आम्हाला, तुम्हाला, घर, पाणी, जेवण, वेळ, काम, मुलगा, मुलगी, शाळा, दवाखाना, बाजार, कुठे, कसे, किती, केव्हा.',
  // Hindi primer — phonetically anchored to prevent confusion with Marathi.
  hi: 'यह हिंदी भाषा में बातचीत है। हिंदी शब्द: नमस्ते, धन्यवाद, हाँ, नहीं, है, हैं, करता, करती, बताता, आता, जाता, देखता, मुझे, तुम्हें, हमें, आपको, घर, पानी, खाना, समय, काम, लड़का, लड़की, स्कूल, अस्पताल, बाजार, कहाँ, कैसे, कितना, कब.',
  ar: 'هذا حديث باللغة العربية. كلمات: نعم، لا، شكراً، من فضلك، مرحباً، اليوم، غداً، بيت، ماء، طعام، عمل، مدرسة.',
  zh: '这是普通话对话。词汇：你好、谢谢、请、是、不是、今天、明天、家、水、吃饭、工作、学校、在哪里。',
  ja: 'これは日本語の会話です。単語：こんにちは、ありがとう、はい、いいえ、今日、明日、家、水、食べる、仕事、学校、どこ。',
};
// Languages that share a script with another supported language, making
// auto-detection unreliable without a primer (Devanagari, Arabic, CJK).
// When auto-detect resolves to one of these, a second Whisper call is made
// with the detected language + primer to produce an accurate raw transcript.
const PRIMER_LANGUAGES = new Set<SupportedLanguageCode>([
  'hi',
  'mr',
  'ar',
  'zh',
  'ja',
]);

// Map Whisper's verbose_json language names to SupportedLanguageCode.
// Whisper returns full lowercase names (e.g. "marathi", "hindi", "english").
export const WHISPER_LANG_MAP: Readonly<Record<string, SupportedLanguageCode>> =
  {
    english: 'en',
    french: 'fr',
    hindi: 'hi',
    marathi: 'mr',
    spanish: 'es',
    german: 'de',
    portuguese: 'pt',
    arabic: 'ar',
    chinese: 'zh',
    japanese: 'ja',
  };

// ─── Internal: single Whisper API call ───────────────────────────────────────
async function callWhisper(
  audioUri: string,
  explicitLanguage: SupportedLanguageCode | null, // null = auto-detect
  modelName: string,
): Promise<WhisperVerboseResponse> {
  const isKnown = explicitLanguage !== null && explicitLanguage !== 'auto';
  const requestWordTimestamps =
    !IS_AZURE &&
    isKnown &&
    !['hi', 'mr', 'ar', 'zh', 'ja'].includes(explicitLanguage ?? '');

  const formData = new FormData();
  formData.append('file', {
    uri: audioUri,
    type: 'audio/m4a',
    name: 'audio.m4a',
  } as unknown as Blob);
  formData.append('model', modelName);
  formData.append('response_format', 'verbose_json');
  // temperature=0 forces deterministic output — no random word substitutions
  formData.append('temperature', '0');

  if (requestWordTimestamps) {
    formData.append('timestamp_granularities[]', 'word');
  }
  if (isKnown && explicitLanguage) {
    formData.append(
      'language',
      getLanguageOption(explicitLanguage).whisperCode,
    );
    const primer = LANGUAGE_PRIMERS[explicitLanguage];
    if (primer) {
      formData.append('prompt', primer);
    }
  }
  // When explicitLanguage is null, no language/prompt — Whisper auto-detects.

  const response = await openAIClient.post<WhisperVerboseResponse>(
    OPENAI_ENDPOINTS.TRANSCRIPTIONS,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return response.data;
}

// ─── Public API ───────────────────────────────────────────────────────────────
export async function transcribe(
  audioUri: string,
  language: SupportedLanguageCode,
): Promise<WhisperTranscribeResult> {
  const isAutoDetect = language === 'auto';
  const modelName = IS_AZURE
    ? (Config.OPENAI_DEPLOYMENT_WHISPER ?? 'whisper')
    : 'whisper-1';

  logger.debug('[whisperService] transcribing', { audioUri, language });

  // ── Pass 1 ────────────────────────────────────────────────────────────────
  // For manual selection: single call with language + primer (no pass 2 needed).
  // For auto-detect: call without language to let Whisper identify the language.
  const firstData = await callWhisper(
    audioUri,
    isAutoDetect ? null : language,
    modelName,
  );

  if (!firstData.text) {
    throw createAppError(
      'TRANSCRIPTION_FAILED',
      'Whisper returned empty transcript',
    );
  }

  // ── Pass 2 (auto-detect + script-ambiguous language only) ─────────────────
  // Marathi/Hindi share Devanagari; Arabic/Chinese/Japanese share non-Latin
  // scripts. Without a primer, Whisper detects the language correctly but
  // outputs text in the "dominant" dialect of the shared script (usually Hindi).
  // A second call with the detected language + primer fixes the raw transcript.
  let finalData = firstData;
  if (isAutoDetect && firstData.language) {
    const detectedCode = WHISPER_LANG_MAP[firstData.language.toLowerCase()];
    if (
      detectedCode &&
      PRIMER_LANGUAGES.has(detectedCode) &&
      LANGUAGE_PRIMERS[detectedCode]
    ) {
      logger.debug(
        '[whisperService] re-transcribing with detected language + primer',
        {
          detected: firstData.language,
          code: detectedCode,
        },
      );
      const secondData = await callWhisper(audioUri, detectedCode, modelName);
      if (secondData.text) {
        finalData = { ...secondData, language: firstData.language }; // keep original detected name
      }
    }
  }

  const words: Array<{ word: string; start: number; end: number }> =
    finalData.words && finalData.words.length > 0
      ? finalData.words
      : (finalData.segments ?? []).map(s => ({
          word: s.text.trim(),
          start: s.start,
          end: s.end,
        }));

  return { text: finalData.text, words, language: finalData.language };
}
// ─────────────────────────────────────────────────────────────────────────────
