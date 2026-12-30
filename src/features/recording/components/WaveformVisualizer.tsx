// [FILE: src/features/recording/components/WaveformVisualizer.tsx]
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { WAVEFORM_BAR_COUNT } from '@shared/constants/config';

interface Props {
  metering: number; // dBFS -160..0 (may be 0 on Android AAC — pulse wave shown instead)
}

const BAR_MIN = 4;
const BAR_MAX = 56;
const DB_MIN = -60;
const DB_MAX = 0;
// How tall bars go when metering is unavailable (gentle pulse)
const PULSE_HEIGHT = 18;
// Duration of one pulse cycle half (ms)
const PULSE_HALF_MS = 400;

function dbToHeight(db: number): number {
  const clamped = Math.max(DB_MIN, Math.min(DB_MAX, db));
  const ratio = (clamped - DB_MIN) / (DB_MAX - DB_MIN);
  return BAR_MIN + ratio * (BAR_MAX - BAR_MIN);
}

interface BarProps {
  index: number;
  targetHeight: number;
  usePulse: boolean;
}

const Bar = React.memo(function Bar({
  index,
  targetHeight,
  usePulse,
}: BarProps): React.JSX.Element {
  const height = useSharedValue(BAR_MIN);

  useEffect(() => {
    if (usePulse) {
      // Staggered sine-like pulse — each bar offset by its position in the row
      const phaseDelay = (index / WAVEFORM_BAR_COUNT) * PULSE_HALF_MS;
      const peakH = PULSE_HEIGHT + (index % 3) * 4; // slight variety in peak heights
      height.value = withRepeat(
        withSequence(
          withTiming(BAR_MIN, { duration: phaseDelay, easing: Easing.linear }),
          withTiming(peakH, {
            duration: PULSE_HALF_MS,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(BAR_MIN, {
            duration: PULSE_HALF_MS,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      );
    } else {
      // Real metering — snap to measured height with spring
      height.value = withTiming(targetHeight, {
        duration: 120,
        easing: Easing.out(Easing.quad),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usePulse, targetHeight]);

  const animStyle = useAnimatedStyle(() => ({ height: height.value }));
  const opacity = 0.45 + (index / WAVEFORM_BAR_COUNT) * 0.55;

  return <Animated.View style={[styles.bar, animStyle, { opacity }]} />;
});

export const WaveformVisualizer = React.memo(function WaveformVisualizer({
  metering,
}: Props): React.JSX.Element {
  // Use real metering only when it's above the noise floor (-150 dBFS)
  const hasMeter = metering > -150;
  const targetHeight = hasMeter ? dbToHeight(metering) : BAR_MIN;

  return (
    <View style={styles.container}>
      {Array.from({ length: WAVEFORM_BAR_COUNT }, (_, i) => (
        <Bar
          key={i}
          index={i}
          targetHeight={targetHeight}
          usePulse={!hasMeter}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: BAR_MAX + 8,
  },
  bar: { width: 4, backgroundColor: '#d32f2f', borderRadius: 2 },
});
// ─────────────────────────────────────────────────────────────────────────────
