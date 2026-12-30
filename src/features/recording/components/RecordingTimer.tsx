// [FILE: src/features/recording/components/RecordingTimer.tsx]
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { formatDuration } from '@shared/utils/durationFormatter';

interface Props {
  durationMs: number;
}

export const RecordingTimer = React.memo(function RecordingTimer({
  durationMs,
}: Props): React.JSX.Element {
  const dotOpacity = useSharedValue(1);

  React.useEffect(() => {
    dotOpacity.value = withRepeat(withTiming(0, { duration: 600 }), -1, true);
  }, [dotOpacity]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpacity.value }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.dot, dotStyle]} />
      <Text style={styles.timer}>{formatDuration(durationMs)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#ff4444' },
  timer: {
    fontSize: 42,
    fontWeight: '200',
    color: '#fff',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
});
// ─────────────────────────────────────────────────────────────────────────────
