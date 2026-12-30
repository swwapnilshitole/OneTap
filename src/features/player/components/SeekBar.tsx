// [FILE: src/features/player/components/SeekBar.tsx]
import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { seekRequested } from '@features/player/store/playerSlice';
import { formatDuration } from '@shared/utils/durationFormatter';

export function SeekBar(): React.JSX.Element {
  const dispatch = useAppDispatch();
  const { positionMs, durationMs } = useAppSelector(s => s.player);

  const progress =
    durationMs > 0 ? Math.min(1, Math.max(0, positionMs / durationMs)) : 0;

  const [barWidth, setBarWidth] = React.useState(1);

  const handlePress = useCallback(
    (event: { nativeEvent: { locationX: number } }): void => {
      if (barWidth <= 0 || durationMs <= 0) return;
      const ratio = Math.max(
        0,
        Math.min(1, event.nativeEvent.locationX / barWidth),
      );
      dispatch(seekRequested(Math.round(ratio * durationMs)));
    },
    [dispatch, durationMs, barWidth],
  );

  return (
    <View style={styles.container}>
      <Text style={styles.time}>{formatDuration(positionMs)}</Text>
      <Pressable
        onPress={handlePress}
        hitSlop={12}
        style={styles.track}
        onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
      >
        <View style={[styles.filled, { width: `${progress * 100}%` }]} />
        <View
          style={[
            styles.thumb,
            { left: `${progress * 100}%` as unknown as number },
          ]}
        />
      </Pressable>
      <Text style={styles.time}>{formatDuration(durationMs)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 8,
  },
  track: {
    flex: 1,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    justifyContent: 'center',
  },
  filled: { height: 4, backgroundColor: '#6200ea', borderRadius: 2 },
  thumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#6200ea',
    marginLeft: -8,
    top: -6,
  },
  time: { fontSize: 12, color: '#888', width: 38, textAlign: 'center' },
});
// ─────────────────────────────────────────────────────────────────────────────
