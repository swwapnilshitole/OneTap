// [FILE: src/shared/components/ui/Screen.tsx]
import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import type { ViewStyle, StyleProp } from 'react-native';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Screen({ children, style }: Props): React.JSX.Element {
  return <SafeAreaView style={[styles.root, style]}>{children}</SafeAreaView>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
});
// ─────────────────────────────────────────────────────────────────────────────
