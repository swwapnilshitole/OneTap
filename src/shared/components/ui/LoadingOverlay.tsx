// [FILE: src/shared/components/ui/LoadingOverlay.tsx]
import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Modal } from 'react-native';

interface Props {
  visible: boolean;
  message?: string;
}

export function LoadingOverlay({ visible, message }: Props): React.JSX.Element {
  // Use Modal so it stacks above everything (including Android navigation bar)
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.container}>
        <View style={styles.box}>
          <ActivityIndicator size="large" color="#6200ea" />
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    minWidth: 160,
  },
  message: { marginTop: 16, fontSize: 15, color: '#333', textAlign: 'center' },
});
// ─────────────────────────────────────────────────────────────────────────────
