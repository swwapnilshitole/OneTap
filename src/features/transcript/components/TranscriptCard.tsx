// [FILE: src/features/transcript/components/TranscriptCard.tsx]
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { useTranslation } from 'react-i18next';
import { TranscriptStatusBadge } from '@features/transcript/components/TranscriptStatusBadge';
import type { ITranscript } from '@features/transcript/types/transcript.types';
import type { TranscriptLoadState } from '@features/transcript/types/transcript.types';

interface Props {
  transcript: ITranscript | null;
  status: TranscriptLoadState;
  viewMode: 'story' | 'raw';
}

export function TranscriptCard({
  transcript,
  status,
  viewMode,
}: Props): React.JSX.Element {
  const { t } = useTranslation();

  const text = transcript
    ? viewMode === 'story' && transcript.storyTranscript
      ? transcript.storyTranscript
      : transcript.rawTranscript
    : '';

  const handleCopy = (): void => {
    if (text) Clipboard.setString(text);
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.badges}>
          <TranscriptStatusBadge
            status={status.status}
            hasAiStory={!!transcript?.storyTranscript}
          />
          {transcript?.editedAt ? (
            <View style={styles.editedBadge}>
              <Text style={styles.editedBadgeText}>✏ edited</Text>
            </View>
          ) : null}
        </View>
        {text ? (
          <TouchableOpacity onPress={handleCopy}>
            <Text style={styles.copyBtn}>{t('transcript.copy')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={styles.body} selectable>
        {text || t('transcript.empty')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f8f4ff',
    borderRadius: 16,
    padding: 16,
    margin: 16,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editedBadge: {
    backgroundColor: '#ede7f6',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  editedBadgeText: { fontSize: 11, fontWeight: '600', color: '#6200ea' },
  copyBtn: { fontSize: 13, color: '#6200ea', fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 26, color: '#333' },
});
// ─────────────────────────────────────────────────────────────────────────────
