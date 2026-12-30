// [FILE: src/app/App.tsx]
import React from 'react';
import { StatusBar } from 'react-native';
import { ReduxProvider } from '@app/providers/ReduxProvider';
import { I18nProvider } from '@app/providers/I18nProvider';
import { ThemeProvider } from '@app/providers/ThemeProvider';
import { GestureProvider } from '@app/providers/GestureProvider';
import { AppNavigator } from '@app/AppNavigator';
import { ErrorBoundary } from '@shared/components/feedback/ErrorBoundary';

function App(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <ReduxProvider>
        <I18nProvider>
          <ThemeProvider>
            <GestureProvider>
              <StatusBar barStyle="dark-content" />
              <AppNavigator />
            </GestureProvider>
          </ThemeProvider>
        </I18nProvider>
      </ReduxProvider>
    </ErrorBoundary>
  );
}

export default App;
// ─────────────────────────────────────────────────────────────────────────────
