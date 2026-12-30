// [FILE: src/features/auth/screens/SplashScreen.tsx]
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

/** Pure splash UI — bootstrap is triggered by AppNavigator on first mount. */
export function SplashScreen(): React.JSX.Element {
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 800 });
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, animStyle]}>
        <Text style={styles.logo}>⏺</Text>
        <Text style={styles.appName}>OneTap</Text>
        <Text style={styles.tagline}>Record. Transcribe. Story.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#6200ea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { alignItems: 'center' },
  logo: { fontSize: 64, marginBottom: 16 },
  appName: { fontSize: 42, fontWeight: '800', color: '#fff', letterSpacing: 2 },
  tagline: { fontSize: 16, color: 'rgba(255,255,255,0.75)', marginTop: 8 },
});
// ─────────────────────────────────────────────────────────────────────────────
