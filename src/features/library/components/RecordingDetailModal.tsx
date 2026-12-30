// [FILE: src/features/library/components/RecordingDetailModal.tsx]
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Modal, Portal, Button, Divider } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { formatRecordingDate } from '@shared/utils/dateFormatter';
import { formatDurationLong } from '@shared/utils/durationFormatter';
import { formatFileSize } from '@shared/utils/fileSizeFormatter';
import type { IRecording } from '@features/recording/types/recording.types';

interface Props {
  recording: IRecording | null;
  visible: boolean;
  onDismiss: () => void;
  onDelete: (id: string) => void;
  onPlay: (id: string) => void;
}

export function RecordingDetailModal({
  recording,
  visible,
  onDismiss,
  onDelete,
  onPlay,
}: Props): React.JSX.Element | null {
  const { t } = useTranslation();

  if (!recording) return null;

  const handleDelete = (): void => {
    onDelete(recording.id);
    onDismiss();
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.container}
      >
        <Text style={styles.title} numberOfLines={2}>
          {recording.title}
        </Text>
        <Divider style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>{t('library.createdAt')}</Text>
          <Text style={styles.value}>
            {formatRecordingDate(recording.recordedAt)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('library.duration')}</Text>
          <Text style={styles.value}>
            {formatDurationLong(recording.originalDurationMs)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('library.fileSize')}</Text>
          <Text style={styles.value}>
            {formatFileSize(recording.compressedSizeBytes)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('library.language')}</Text>
          <Text style={styles.value}>{recording.language.toUpperCase()}</Text>
        </View>
        <View style={styles.actions}>
          <Button
            mode="contained"
            onPress={() => {
              onDismiss();
              onPlay(recording.id);
            }}
          >
            {t('player.play')}
          </Button>
          <Button mode="outlined" textColor="#e53935" onPress={handleDelete}>
            {t('library.delete')}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    margin: 24,
    borderRadius: 16,
    padding: 20,
  },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  divider: { marginBottom: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  label: { color: '#888', fontSize: 14 },
  value: { fontSize: 14, fontWeight: '500' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 12,
  },
});
// ─────────────────────────────────────────────────────────────────────────────
