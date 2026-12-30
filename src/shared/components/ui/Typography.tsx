// [FILE: src/shared/components/ui/Typography.tsx]
import React from 'react';
import { Text, StyleSheet } from 'react-native';
import type { TextProps } from 'react-native';

type Variant = 'heading' | 'subheading' | 'body' | 'caption' | 'label';

interface Props extends TextProps {
  variant?: Variant;
}

export function Typography({
  variant = 'body',
  style,
  ...rest
}: Props): React.JSX.Element {
  return <Text style={[styles[variant], style]} {...rest} />;
}

const styles = StyleSheet.create({
  heading: { fontSize: 24, fontWeight: '700', color: '#111' },
  subheading: { fontSize: 18, fontWeight: '600', color: '#222' },
  body: { fontSize: 16, color: '#333', lineHeight: 24 },
  caption: { fontSize: 12, color: '#888' },
  label: { fontSize: 14, fontWeight: '500', color: '#555' },
});
// ─────────────────────────────────────────────────────────────────────────────
