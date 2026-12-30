// [FILE: src/shared/components/ui/Divider.tsx]
import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle, StyleProp } from 'react-native';

interface Props {
  style?: StyleProp<ViewStyle>;
}

export function Divider({ style }: Props): React.JSX.Element {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e0e0e0',
    width: '100%',
  },
});
// ─────────────────────────────────────────────────────────────────────────────
