// [FILE: src/shared/components/ui/Avatar.tsx]
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  initials: string;
  size?: number;
  color?: string;
}

export function Avatar({
  initials,
  size = 40,
  color = '#6200ea',
}: Props): React.JSX.Element {
  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: size * 0.38 }]}>
        {initials.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontWeight: '700' },
});
// ─────────────────────────────────────────────────────────────────────────────
