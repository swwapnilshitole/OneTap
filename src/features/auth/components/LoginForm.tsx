// [FILE: src/features/auth/components/LoginForm.tsx]
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, Button, HelperText } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { loginRequested } from '@features/auth/store/authSlice';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildResolver<T>(schema: {
  safeParse: (
    d: unknown,
  ) =>
    | { success: true; data: T }
    | {
        success: false;
        error: {
          issues: { path: PropertyKey[]; message: string; code?: unknown }[];
        };
      };
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data: unknown): any => {
    const result = schema.safeParse(data);
    if (result.success) return { values: result.data, errors: {} };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const errors: Record<string, any> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.map(String).join('.');
      if (key && !(key in errors)) {
        errors[key] = {
          type: String(issue.code ?? 'validation'),
          message: issue.message,
        };
      }
    }
    return { values: {}, errors };
  };
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm(): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector(s => s.auth);
  const [secure, setSecure] = React.useState(true);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: buildResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (data: LoginFormValues): void => {
    dispatch(loginRequested({ email: data.email, password: data.password }));
  };

  return (
    <View style={styles.container}>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <>
            <TextInput
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              mode="outlined"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              style={styles.input}
            />
            {errors.email ? (
              <HelperText type="error">{errors.email.message}</HelperText>
            ) : null}
          </>
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <>
            <TextInput
              label={t('auth.password')}
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry={secure}
              mode="outlined"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              style={styles.input}
              right={
                <TextInput.Icon
                  icon={secure ? 'eye' : 'eye-off'}
                  onPress={() => setSecure(s => !s)}
                />
              }
            />
            {errors.password ? (
              <HelperText type="error">{errors.password.message}</HelperText>
            ) : null}
          </>
        )}
      />

      {error ? (
        <HelperText type="error" style={styles.globalError}>
          {error.message || 'Sign in failed. Please try again.'}
        </HelperText>
      ) : null}

      <Button
        mode="contained"
        onPress={handleSubmit(onSubmit)}
        loading={isLoading}
        disabled={isLoading}
        style={styles.button}
        contentStyle={styles.buttonContent}
      >
        {isLoading ? t('auth.loggingIn') : t('auth.loginButton')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  input: { backgroundColor: '#fff' },
  globalError: { textAlign: 'center' },
  button: { marginTop: 12 },
  buttonContent: { paddingVertical: 6 },
});
// ─────────────────────────────────────────────────────────────────────────────
