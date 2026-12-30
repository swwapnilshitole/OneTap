// [FILE: src/features/auth/components/RegisterForm.tsx]
import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { TextInput, Button, HelperText } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { registerRequested } from '@features/auth/store/authSlice';

// @hookform/resolvers 3.x uses parseAsync which creates unhandled rejections with
// Zod v4. Use safeParse directly — it never throws.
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

// Auto-formats raw digit input into DD/MM/YYYY as the user types.
// Strips any non-digits then inserts slashes at positions 2 and 4.
function formatDOB(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

const dobRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;

const registerSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Please enter a valid email address'),
    dob: z
      .string()
      .optional()
      .refine(val => {
        if (!val || val.trim() === '') return true;
        const m = val.match(dobRegex);
        if (!m) return false;
        const day = parseInt(m[1] ?? '0', 10);
        const month = parseInt(m[2] ?? '0', 10);
        const year = parseInt(m[3] ?? '0', 10);
        const now = new Date().getFullYear();
        return (
          day >= 1 &&
          day <= 31 &&
          month >= 1 &&
          month <= 12 &&
          year >= 1900 &&
          year <= now
        );
      }, 'Enter a valid date (e.g. 15/08/1990)'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must include at least one uppercase letter')
      .regex(/[0-9]/, 'Must include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterForm(): React.JSX.Element {
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector(s => s.auth);
  const [securePass, setSecurePass] = React.useState(true);
  const [secureConfirm, setSecureConfirm] = React.useState(true);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: buildResolver(registerSchema),
    // Show errors as soon as the user leaves a field, not just on submit
    mode: 'onTouched',
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      dob: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = (data: RegisterFormValues): void => {
    dispatch(
      registerRequested({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim().toLowerCase(),
        password: data.password,
        dob: data.dob?.trim() || null,
      }),
    );
  };

  return (
    <View style={styles.container}>
      {/* First Name + Last Name side by side */}
      <View style={styles.nameRow}>
        <View style={styles.nameField}>
          <Controller
            control={control}
            name="firstName"
            render={({ field: { onChange, onBlur, value } }) => (
              <>
                <TextInput
                  label="First Name *"
                  mode="outlined"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  autoCapitalize="words"
                  style={styles.input}
                  error={!!errors.firstName}
                />
                <HelperText type="error" visible={!!errors.firstName}>
                  {errors.firstName?.message ?? ' '}
                </HelperText>
              </>
            )}
          />
        </View>
        <View style={styles.nameField}>
          <Controller
            control={control}
            name="lastName"
            render={({ field: { onChange, onBlur, value } }) => (
              <>
                <TextInput
                  label="Last Name *"
                  mode="outlined"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  autoCapitalize="words"
                  style={styles.input}
                  error={!!errors.lastName}
                />
                <HelperText type="error" visible={!!errors.lastName}>
                  {errors.lastName?.message ?? ' '}
                </HelperText>
              </>
            )}
          />
        </View>
      </View>

      {/* Email */}
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <>
            <TextInput
              label="Email *"
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              mode="outlined"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              style={styles.input}
              error={!!errors.email}
            />
            <HelperText type="error" visible={!!errors.email}>
              {errors.email?.message ?? ' '}
            </HelperText>
          </>
        )}
      />

      {/* Date of Birth — numeric keyboard, slashes auto-inserted */}
      <Controller
        control={control}
        name="dob"
        render={({ field: { onChange, onBlur, value } }) => (
          <>
            <TextInput
              label="Date of Birth (optional)"
              placeholder="DD/MM/YYYY"
              keyboardType="numeric"
              mode="outlined"
              value={value}
              onBlur={onBlur}
              onChangeText={val => onChange(formatDOB(val))}
              maxLength={10}
              left={<TextInput.Icon icon="cake-variant-outline" />}
              style={styles.input}
              error={!!errors.dob}
            />
            <HelperText type="error" visible={!!errors.dob}>
              {errors.dob?.message ?? ' '}
            </HelperText>
          </>
        )}
      />

      {/* Password */}
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <>
            <TextInput
              label="Password *"
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              secureTextEntry={securePass}
              mode="outlined"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              style={styles.input}
              error={!!errors.password}
              right={
                <TextInput.Icon
                  icon={securePass ? 'eye' : 'eye-off'}
                  onPress={() => setSecurePass(s => !s)}
                />
              }
            />
            <HelperText type="error" visible={!!errors.password}>
              {errors.password?.message ?? ' '}
            </HelperText>
          </>
        )}
      />

      {/* Confirm Password */}
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <>
            <TextInput
              label="Confirm Password *"
              placeholder="Re-enter your password"
              secureTextEntry={secureConfirm}
              mode="outlined"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              style={styles.input}
              error={!!errors.confirmPassword}
              right={
                <TextInput.Icon
                  icon={secureConfirm ? 'eye' : 'eye-off'}
                  onPress={() => setSecureConfirm(s => !s)}
                />
              }
            />
            <HelperText type="error" visible={!!errors.confirmPassword}>
              {errors.confirmPassword?.message ?? ' '}
            </HelperText>
          </>
        )}
      />

      {/* Password requirements hint */}
      <Text style={styles.hint}>
        Password: 8+ characters, at least one uppercase letter and one number.
      </Text>

      {/* Server-side / saga error (e.g. email already registered) */}
      {error ? (
        <HelperText type="error" style={styles.globalError}>
          {error.message}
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
        {isLoading ? 'Creating account…' : 'Create Account'}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 2 },
  nameRow: { flexDirection: 'row', gap: 10 },
  nameField: { flex: 1 },
  input: { backgroundColor: '#fff' },
  hint: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
    marginBottom: 4,
    lineHeight: 17,
  },
  globalError: { textAlign: 'center', fontSize: 14 },
  button: { marginTop: 8 },
  buttonContent: { paddingVertical: 6 },
});
// ─────────────────────────────────────────────────────────────────────────────
