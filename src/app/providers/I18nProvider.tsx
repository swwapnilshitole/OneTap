// [FILE: src/app/providers/I18nProvider.tsx]
import React, { useState, useEffect } from 'react';
import i18n from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { initI18n } from '@i18n/index';

interface Props {
  children: React.ReactNode;
}

export function I18nProvider({ children }: Props): React.JSX.Element | null {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initI18n()
      .then(() => setReady(true))
      .catch(() => setReady(true)); // fallback to English on error
  }, []);

  if (!ready) return null;

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
// ─────────────────────────────────────────────────────────────────────────────
