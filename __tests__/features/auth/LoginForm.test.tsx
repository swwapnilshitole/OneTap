// [FILE: __tests__/features/auth/LoginForm.test.tsx]
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@features/auth/store/authSlice';
import { LoginForm } from '@features/auth/components/LoginForm';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}));

function makeStore(): ReturnType<typeof configureStore> {
  return configureStore({
    reducer: { auth: authReducer },
    middleware: g => g({ thunk: false }),
  });
}

function renderWithStore(ui: React.JSX.Element): ReturnType<typeof render> {
  const store = makeStore();
  return render(<Provider store={store}>{ui}</Provider>);
}

describe('LoginForm', () => {
  it('renders email and password inputs', () => {
    const { getByLabelText } = renderWithStore(<LoginForm />);
    expect(getByLabelText('auth.email')).toBeTruthy();
    expect(getByLabelText('auth.password')).toBeTruthy();
  });

  it('shows validation error for invalid email', async () => {
    const { getByText, getByLabelText } = renderWithStore(<LoginForm />);
    const emailInput = getByLabelText('auth.email');
    fireEvent.changeText(emailInput, 'notanemail');
    fireEvent.press(getByText('auth.loginButton'));
    await waitFor(() => {
      expect(getByText(/invalid_string|email/i)).toBeTruthy();
    });
  });
});
// ─────────────────────────────────────────────────────────────────────────────
