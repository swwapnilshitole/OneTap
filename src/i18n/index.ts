// [FILE: src/i18n/index.ts]
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import { STORAGE_KEYS } from '@shared/constants/storageKeys';
import {
  DEFAULT_LANGUAGE,
  isSupported,
  type SupportedLanguageCode,
} from '@i18n/types';

// Lazy getters — avoids top-level native module access before bridge is ready
function getEncryptedStorage(): (typeof import('react-native-encrypted-storage'))['default'] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  return (require('react-native-encrypted-storage') as any).default;
}
function getLocalization(): typeof import('react-native-localize') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-localize') as typeof import('react-native-localize');
}

import en from './locales/en.json';
import fr from './locales/fr.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';
import es from './locales/es.json';
import de from './locales/de.json';
import pt from './locales/pt.json';
import ar from './locales/ar.json';
import zh from './locales/zh.json';
import ja from './locales/ja.json';

export async function detectLanguage(): Promise<SupportedLanguageCode> {
  try {
    const stored = await getEncryptedStorage().getItem(
      STORAGE_KEYS.PREFERRED_LANGUAGE,
    );
    if (stored && isSupported(stored)) return stored;
  } catch {
    // fall through
  }
  try {
    const locales = getLocalization().getLocales();
    const first = locales[0];
    const deviceCode = first?.languageCode ?? DEFAULT_LANGUAGE;
    if (isSupported(deviceCode)) return deviceCode;
  } catch {
    // fall through
  }
  return DEFAULT_LANGUAGE;
}

export async function changeLanguage(
  code: SupportedLanguageCode,
): Promise<void> {
  await i18n.changeLanguage(code);
  try {
    await getEncryptedStorage().setItem(STORAGE_KEYS.PREFERRED_LANGUAGE, code);
  } catch {
    /* non-fatal */
  }
  I18nManager.forceRTL(code === 'ar');
}

export async function initI18n(): Promise<void> {
  const lng = await detectLanguage();
  I18nManager.forceRTL(lng === 'ar');

  await i18n.use(initReactI18next).init({
    lng,
    fallbackLng: DEFAULT_LANGUAGE,
    resources: {
      en: { translation: en },
      fr: { translation: fr },
      hi: { translation: hi },
      mr: { translation: mr },
      es: { translation: es },
      de: { translation: de },
      pt: { translation: pt },
      ar: { translation: ar },
      zh: { translation: zh },
      ja: { translation: ja },
    },
    interpolation: { escapeValue: false },
    compatibilityJSON: 'v4',
  });
}

export default i18n;
// ─────────────────────────────────────────────────────────────────────────────
