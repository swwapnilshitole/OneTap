// [FILE: src/features/player/components/PlaybackSpeed.tsx]
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { setSpeed } from '@features/player/store/playerSlice';
import { PLAYBACK_SPEEDS } from '@shared/constants/config';
import type { PlaybackSpeedValue } from '@shared/constants/config';

export function PlaybackSpeed(): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const speed = useAppSelector(s => s.player.speed);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('player.speedLabel')}</Text>
      <View style={styles.options}>
        {PLAYBACK_SPEEDS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.chip, speed === s && styles.chipActive]}
            onPress={() => dispatch(setSpeed(s as PlaybackSpeedValue))}
          >
            <Text
              style={[styles.chipText, speed === s && styles.chipTextActive]}
            >
              {s}×
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  label: { fontSize: 13, color: '#888', width: 44 },
  options: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  chipActive: { backgroundColor: '#6200ea' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#666' },
  chipTextActive: { color: '#fff' },
});
// ─────────────────────────────────────────────────────────────────────────────
