// [FILE: src/shared/components/feedback/Toast.tsx]
import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';

interface Props {
  visible: boolean;
  message: string;
  type?: 'info' | 'success' | 'error';
  duration?: number;
  onHide?: () => void;
}

export function Toast({
  visible,
  message,
  type = 'info',
  duration = 2500,
  onHide,
}: Props): React.JSX.Element {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.delay(duration),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => onHide?.());
    }
  }, [visible, duration, onHide, opacity]);

  const bgColor =
    type === 'success' ? '#388e3c' : type === 'error' ? '#d32f2f' : '#323232';

  return (
    <Animated.View
      style={[styles.container, { opacity, backgroundColor: bgColor }]}
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

interface ToastState {
  visible: boolean;
  message: string;
  type: 'info' | 'success' | 'error';
}

export function useToast(): [
  ToastState,
  (msg: string, t?: 'info' | 'success' | 'error') => void,
  () => void,
] {
  const [state, setState] = React.useState<ToastState>({
    visible: false,
    message: '',
    type: 'info',
  });

  const show = React.useCallback(
    (msg: string, t: 'info' | 'success' | 'error' = 'info'): void => {
      setState({ visible: true, message: msg, type: t });
    },
    [],
  );

  const hide = React.useCallback((): void => {
    setState(prev => ({ ...prev, visible: false }));
  }, []);

  return [state, show, hide];
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    maxWidth: '80%',
    zIndex: 9999,
  },
  text: { color: '#fff', fontSize: 14, textAlign: 'center' },
});
// ─────────────────────────────────────────────────────────────────────────────
