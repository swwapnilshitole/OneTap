// [FILE: src/features/recording/hooks/useAudioPermissions.ts]
import { useState, useCallback } from 'react';
import { PermissionsAndroid } from 'react-native';
import { createAppError } from '@shared/utils/errorHandler';
import type { AppError } from '@shared/utils/errorHandler';

interface UseAudioPermissionsResult {
  hasPermission: boolean | null;
  requestPermission: () => Promise<boolean>;
  permissionError: AppError | null;
}

export function useAudioPermissions(): UseAudioPermissionsResult {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [permissionError, setPermissionError] = useState<AppError | null>(null);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone',
          message: 'OneTap needs microphone access to record audio.',
          buttonPositive: 'Allow',
        },
      );
      const granted = result === PermissionsAndroid.RESULTS.GRANTED;
      setHasPermission(granted);
      if (!granted)
        setPermissionError(
          createAppError(
            'RECORD_PERMISSION_DENIED',
            'Microphone permission denied',
          ),
        );
      return granted;
    } catch (e) {
      const err = createAppError('UNKNOWN', 'Permission request failed', {
        cause: String(e),
      });
      setPermissionError(err);
      return false;
    }
  }, []);

  return { hasPermission, requestPermission, permissionError };
}
// ─────────────────────────────────────────────────────────────────────────────
