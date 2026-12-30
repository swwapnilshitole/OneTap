// [FILE: src/features/transcript/components/StoryTranscriptView.tsx]
import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import type { ITranscript } from '@features/transcript/types/transcript.types';

interface Props {
  transcript: ITranscript;
  mode: 'story' | 'raw';
}

export function StoryTranscriptView({
  transcript,
  mode,
}: Props): React.JSX.Element {
  const text =
    mode === 'story' && transcript.storyTranscript
      ? transcript.storyTranscript
      : transcript.rawTranscript;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.text} selectable>
        {text}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  text: { fontSize: 17, lineHeight: 28, color: '#222', letterSpacing: 0.2 },
});
// ─────────────────────────────────────────────────────────────────────────────
