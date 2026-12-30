// [FILE: src/features/player/components/SyncedTranscriptView.tsx]
import React, { useRef, useEffect } from 'react';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import type { ITranscript } from '@features/transcript/types/transcript.types';

interface Props {
  transcript: ITranscript | null;
}

export function SyncedTranscriptView({
  transcript,
}: Props): React.JSX.Element | null {
  const scrollRef = useRef<ScrollView>(null);
  const positionMs = useAppSelector(s => s.player.positionMs);
  const viewMode = useAppSelector(s => s.player.viewMode);

  if (!transcript) return null;

  const displayText =
    viewMode === 'story' && transcript.storyTranscript
      ? transcript.storyTranscript
      : transcript.rawTranscript;

  if (!transcript.wordTimestamps.length) {
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.plainText}>{displayText}</Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <View style={styles.words}>
        {transcript.wordTimestamps.map((wt, idx) => {
          const isActive = positionMs >= wt.startMs && positionMs <= wt.endMs;
          return (
            <Text
              key={idx}
              style={[styles.word, isActive && styles.wordActive]}
            >
              {wt.word}{' '}
            </Text>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 16 },
  words: { flexDirection: 'row', flexWrap: 'wrap' },
  word: { fontSize: 16, lineHeight: 26, color: '#444' },
  wordActive: { color: '#6200ea', fontWeight: '700' },
  plainText: { fontSize: 16, lineHeight: 26, color: '#333' },
});
// ─────────────────────────────────────────────────────────────────────────────
