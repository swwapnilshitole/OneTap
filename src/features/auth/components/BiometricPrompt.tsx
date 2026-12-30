// [FILE: src/features/auth/components/BiometricPrompt.tsx]
import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { biometricRequested } from '@features/auth/store/authSlice';
import Config from 'react-native-config';
import EncryptedStorage from 'react-native-encrypted-storage';

export function BiometricPrompt(): React.JSX.Element | null {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { isLoading } = useAppSelector(s => s.auth);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (Config.ENABLE_BIOMETRIC_LOGIN !== 'true') return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
      const ReactNativeBiometrics = (require('react-native-biometrics') as any)
        .default;
      const rnBio = new ReactNativeBiometrics();
      Promise.all([
        rnBio.isSensorAvailable(),
        EncryptedStorage.getItem('biometric_email'),
      ])
        .then(([{ available }, email]) => setAvailable(available && !!email))
        .catch(() => setAvailable(false));
    } catch {
      setAvailable(false);
    }
  }, []);

  if (!available) return null;

  return (
    <View style={styles.container}>
      <Button
        mode="outlined"
        icon="fingerprint"
        onPress={() => dispatch(biometricRequested())}
        disabled={isLoading}
        style={styles.button}
      >
        {t('auth.biometric')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 16, alignItems: 'center' },
  button: { width: '100%' },
});
// ─────────────────────────────────────────────────────────────────────────────
