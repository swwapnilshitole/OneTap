// [FILE: src/features/transcript/services/voskOfflineService.ts]
// Vosk is loaded lazily to prevent NativeEventEmitter crash if the native module
// is not initialized when the module is first evaluated.
import { logger } from '@shared/utils/logger';
import type { SupportedLanguageCode } from '@i18n/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getVosk(): any {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    return (require('react-native-vosk') as any).default;
  } catch {
    return null as unknown as any;
  }
}

/**
 * On-device offline transcription via Vosk.
 * For the POC, this returns a placeholder when model files are not present.
 * Production: download per-language Vosk models to the device's document directory.
 */
export async function transcribeOffline(
  _audioUri: string,
  language: SupportedLanguageCode,
): Promise<string> {
  logger.info('[voskOffline] attempting offline transcription', { language });

  const Vosk = getVosk();
  if (!Vosk) {
    return '[Offline transcription unavailable — Vosk module not loaded]';
  }

  return new Promise(resolve => {
    let finalText = '';
    let resultSub: { remove(): void } | null = null;
    let errorSub: { remove(): void } | null = null;

    const cleanup = (): void => {
      resultSub?.remove();
      errorSub?.remove();
    };

    const timeout = setTimeout(() => {
      cleanup();
      logger.warn('[voskOffline] timeout — returning empty transcript');
      resolve(
        finalText ||
          '[Offline transcription unavailable — add Vosk model for your language]',
      );
    }, 10_000);

    try {
      resultSub = Vosk.onFinalResult((result: any) => {
        finalText = result.text ?? '';
        clearTimeout(timeout);
        cleanup();
        void Vosk.stop();
        resolve(finalText || '[Offline transcription unavailable]');
      });

      errorSub = Vosk.onError((err: any) => {
        logger.warn('[voskOffline] error', { err });
        clearTimeout(timeout);
        cleanup();
        resolve(
          '[Offline transcription unavailable — see Vosk setup instructions]',
        );
      });

      Vosk.start();
    } catch (e) {
      clearTimeout(timeout);
      cleanup();
      logger.warn('[voskOffline] start failed', { error: String(e) });
      resolve('[Offline transcription unavailable — Vosk model not loaded]');
    }
  });
}
// ─────────────────────────────────────────────────────────────────────────────
