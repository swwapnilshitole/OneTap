// [FILE: src/features/recording/components/TapButton.tsx]
import React, { useEffect } from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { TAP_BUTTON_RADIUS } from '@shared/constants/config';

interface Props {
  isRecording: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export const TapButton = React.memo(function TapButton({
  isRecording,
  isDisabled,
  onPress,
}: Props): React.JSX.Element {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!isRecording && !isDisabled) {
      scale.value = withRepeat(withTiming(1.05, { duration: 900 }), -1, true);
    } else {
      cancelAnimation(scale);
      scale.value = withTiming(1, { duration: 150 });
    }
    return () => cancelAnimation(scale);
  }, [isRecording, isDisabled, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgColor = isRecording ? '#c0392b' : isDisabled ? '#555' : '#7c3aed';
  const glowColor = isRecording ? '#ff444440' : '#9b59ff30';
  const shadowColor = isRecording ? '#ff4444' : '#9b59ff';

  return (
    <Animated.View style={animStyle}>
      {/* Glow halo */}
      <View
        style={[styles.glow, { backgroundColor: glowColor, shadowColor }]}
      />
      <TouchableOpacity
        style={[styles.button, { backgroundColor: bgColor, shadowColor }]}
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={isRecording ? 'Stop recording' : 'Start recording'}
      >
        <Icon
          name={
            isRecording
              ? 'square'
              : isDisabled
                ? 'dots-horizontal'
                : 'microphone'
          }
          size={52}
          color="#fff"
        />
      </TouchableOpacity>
    </Animated.View>
  );
});

const BTN = 100;

const styles = StyleSheet.create({
  button: {
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 24,
  },
  glow: {
    position: 'absolute',
    width: BTN + 40,
    height: BTN + 40,
    borderRadius: (BTN + 40) / 2,
    left: -20, // (BTN+40 - BTN) / 2 = center behind button
    top: -20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 0,
  },
});
// ─────────────────────────────────────────────────────────────────────────────
