// [FILE: src/i18n/types.ts]

// Explicit union defined first — avoids circular reference with LanguageOption
export type SupportedLanguageCode =
  'auto' | 'en' | 'fr' | 'hi' | 'mr' | 'es' | 'de' | 'pt' | 'ar' | 'zh' | 'ja';

export interface LanguageOption {
  readonly code: SupportedLanguageCode;
  readonly name: string;
  readonly whisperCode: string;
  readonly flag: string;
}

export const SUPPORTED_LANGUAGES: ReadonlyArray<LanguageOption> = [
  { code: 'auto', name: 'Auto-detect', whisperCode: '', flag: '🌐' },
  { code: 'en', name: 'English', whisperCode: 'en', flag: '🇺🇸' },
  { code: 'fr', name: 'French', whisperCode: 'fr', flag: '🇫🇷' },
  { code: 'hi', name: 'Hindi', whisperCode: 'hi', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', whisperCode: 'mr', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', whisperCode: 'es', flag: '🇪🇸' },
  { code: 'de', name: 'German', whisperCode: 'de', flag: '🇩🇪' },
  { code: 'pt', name: 'Portuguese', whisperCode: 'pt', flag: '🇧🇷' },
  { code: 'ar', name: 'Arabic', whisperCode: 'ar', flag: '🇸🇦' },
  { code: 'zh', name: 'Chinese', whisperCode: 'zh', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', whisperCode: 'ja', flag: '🇯🇵' },
];

export const DEFAULT_LANGUAGE: SupportedLanguageCode = 'en';

export function getLanguageOption(code: SupportedLanguageCode): LanguageOption {
  const found = SUPPORTED_LANGUAGES.find(l => l.code === code);
  return (found ?? SUPPORTED_LANGUAGES[0]) as LanguageOption;
}

export function isSupported(code: string): code is SupportedLanguageCode {
  return SUPPORTED_LANGUAGES.some(l => l.code === code);
}
// ─────────────────────────────────────────────────────────────────────────────
