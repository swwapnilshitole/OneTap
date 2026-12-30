// [FILE: src/features/recording/hooks/useAudioRecorder.ts]
import { useCallback } from 'react';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  startRequested,
  stopRequested,
  setLanguage,
} from '@features/recording/store/recordingSlice';
import type { SupportedLanguageCode } from '@i18n/types';

export function useAudioRecorder() {
  const dispatch = useAppDispatch();
  const recordingState = useAppSelector(s => s.recording);
  const isRecording = recordingState.status === 'recording';
  const isProcessing = recordingState.status === 'processing';
  const isIdle = recordingState.status === 'idle';
  const durationMs =
    'durationMs' in recordingState ? recordingState.durationMs : 0;
  const metering = 'metering' in recordingState ? recordingState.metering : [];

  const startRecording = useCallback(
    () => dispatch(startRequested()),
    [dispatch],
  );
  const stopRecording = useCallback(
    () => dispatch(stopRequested()),
    [dispatch],
  );
  const changeLanguage = useCallback(
    (lang: SupportedLanguageCode) => dispatch(setLanguage(lang)),
    [dispatch],
  );

  return {
    isRecording,
    isProcessing,
    isIdle,
    durationMs,
    metering,
    startRecording,
    stopRecording,
    changeLanguage,
    selectedLanguage: recordingState.selectedLanguage,
  };
}
// ─────────────────────────────────────────────────────────────────────────────
