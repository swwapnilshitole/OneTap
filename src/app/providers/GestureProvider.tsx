// [FILE: src/app/providers/GestureProvider.tsx]
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { StyleSheet } from 'react-native';

interface Props {
  children: React.ReactNode;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});

export function GestureProvider({ children }: Props): React.JSX.Element {
  return (
    <GestureHandlerRootView style={styles.root}>
      <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
// ─────────────────────────────────────────────────────────────────────────────
