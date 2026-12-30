// [FILE: src/features/player/components/PlayerControls.tsx]
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  setIsPlaying,
  seekRequested,
} from '@features/player/store/playerSlice';
import { SEEK_INTERVAL_MS } from '@shared/constants/config';

export function PlayerControls(): React.JSX.Element {
  const dispatch = useAppDispatch();
  const { isPlaying, positionMs, durationMs } = useAppSelector(s => s.player);

  const seek = (deltaMs: number): void => {
    const newPos = Math.max(0, Math.min(durationMs, positionMs + deltaMs));
    dispatch(seekRequested(newPos));
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => seek(-SEEK_INTERVAL_MS)}
        style={styles.btn}
      >
        <Icon name="rewind-15" size={36} color="#555" />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => dispatch(setIsPlaying(!isPlaying))}
        style={styles.playBtn}
      >
        <Icon name={isPlaying ? 'pause' : 'play'} size={44} color="#fff" />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => seek(SEEK_INTERVAL_MS)}
        style={styles.btn}
      >
        <Icon name="fast-forward-15" size={36} color="#555" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    padding: 16,
  },
  btn: { padding: 8 },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#6200ea',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
// ─────────────────────────────────────────────────────────────────────────────
