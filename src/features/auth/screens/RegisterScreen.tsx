// [FILE: src/features/auth/screens/RegisterScreen.tsx]
import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { clearAuthError } from '@features/auth/store/authSlice';
import { RegisterForm } from '@features/auth/components/RegisterForm';
import { ErrorBoundary } from '@shared/components/feedback/ErrorBoundary';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@typings/navigation.types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function RegisterScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(s => s.auth.isAuthenticated);

  // Navigate back as soon as registration succeeds
  useEffect(() => {
    if (isAuthenticated) {
      navigation.goBack();
    }
  }, [isAuthenticated, navigation]);

  // Clear stale errors when screen mounts
  useEffect(() => {
    dispatch(clearAuthError());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.flex} edges={['bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Text style={styles.logo}>⏺</Text>
              <Text variant="headlineMedium" style={styles.title}>
                Create your account
              </Text>
              <Text variant="bodyMedium" style={styles.subtitle}>
                Sign up to save and share your recordings
              </Text>
            </View>

            <RegisterForm />

            {/* Link to Login */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => navigation.replace('Login')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.link}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#fff' },
  container: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 48, marginBottom: 10 },
  title: { fontWeight: '800', color: '#6200ea', textAlign: 'center' },
  subtitle: { color: '#666', marginTop: 4, textAlign: 'center' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    paddingBottom: 8,
  },
  footerText: { color: '#666', fontSize: 14 },
  link: { color: '#6200ea', fontSize: 14, fontWeight: '700' },
});
// ─────────────────────────────────────────────────────────────────────────────
