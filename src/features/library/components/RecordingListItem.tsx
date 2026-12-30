// [FILE: src/features/library/components/RecordingListItem.tsx]
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { formatShortDate } from '@shared/utils/dateFormatter';
import { formatDuration } from '@shared/utils/durationFormatter';
import { getLanguageOption } from '@i18n/types';
import type { IRecording } from '@features/recording/types/recording.types';
import type { ITranscript } from '@features/transcript/types/transcript.types';

interface Props {
  recording: IRecording;
  transcript: ITranscript | undefined;
  onPress: (recording: IRecording) => void;
  onDelete: (recording: IRecording) => void;
}

export const RecordingListItem = React.memo(function RecordingListItem({
  recording,
  transcript,
  onPress,
  onDelete,
}: Props): React.JSX.Element {
  const lang = getLanguageOption(recording.language);
  const source = transcript?.source;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress(recording)}
      activeOpacity={0.7}
    >
      <View style={styles.left}>
        <View style={styles.titleRow}>
          <Text style={styles.flag}>{lang.flag}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {recording.title}
          </Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.metaText}>
            {formatShortDate(recording.recordedAt)}
          </Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.metaText}>
            {formatDuration(recording.originalDurationMs)}
          </Text>
          {source === 'openai' && <Text style={styles.aiTag}>✨ AI</Text>}
          {source === 'vosk' && <Text style={styles.offTag}>📱 Offline</Text>}
          {recording.isImported && (
            <Text style={styles.importedTag}>📥 Uploaded</Text>
          )}
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => onDelete(recording)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Icon name="trash-can-outline" size={22} color="#aaa" />
        </TouchableOpacity>
        <Icon name="chevron-right" size={22} color="#ccc" />
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginVertical: 4,
    borderRadius: 12,
    padding: 14,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  left: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flag: { fontSize: 16 },
  title: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { fontSize: 12, color: '#888' },
  dot: { color: '#ccc', fontSize: 12 },
  aiTag: {
    fontSize: 11,
    color: '#2e7d32',
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  offTag: {
    fontSize: 11,
    color: '#e65100',
    backgroundColor: '#fff3e0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  importedTag: {
    fontSize: 11,
    color: '#1565c0',
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
// ─────────────────────────────────────────────────────────────────────────────
