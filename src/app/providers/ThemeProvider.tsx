// [FILE: src/app/providers/ThemeProvider.tsx]
import React from 'react';
import { PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { useColorScheme } from 'react-native';

interface Props {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: Props): React.JSX.Element {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? MD3DarkTheme : MD3LightTheme;
  return <PaperProvider theme={theme}>{children}</PaperProvider>;
}
// ─────────────────────────────────────────────────────────────────────────────
