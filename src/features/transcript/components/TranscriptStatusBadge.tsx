// [FILE: src/features/transcript/components/TranscriptStatusBadge.tsx]
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  status: string;
  source?: string;
  hasAiStory?: boolean;
}

export function TranscriptStatusBadge({
  status,
  source,
}: Props): React.JSX.Element | null {
  if (status === 'transcribing') {
    return (
      <Badge icon="🎙" label="Transcribing..." color="#1565c0" bg="#e3f2fd" />
    );
  }
  if (status === 'generating_story') {
    return (
      <Badge
        icon="✨"
        label="Generating story..."
        color="#4a148c"
        bg="#f3e5ff"
      />
    );
  }
  if (status === 'loading') {
    return (
      <Badge icon="⏳" label="Processing..." color="#1565c0" bg="#e3f2fd" />
    );
  }
  if (status === 'openai_not_configured') {
    return (
      <Badge icon="⚙️" label="Setup OpenAI" color="#b71c1c" bg="#ffebee" />
    );
  }
  if (status === 'success' && source === 'openai') {
    return <Badge icon="✨" label="AI Story" color="#1b5e20" bg="#e8f5e9" />;
  }
  if (status === 'success' && source === 'vosk') {
    return <Badge icon="📱" label="Offline" color="#e65100" bg="#fff3e0" />;
  }
  return null;
}

interface BadgeProps {
  icon: string;
  label: string;
  color: string;
  bg: string;
}

function Badge({ icon, label, color, bg }: BadgeProps): React.JSX.Element {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  icon: { fontSize: 12 },
  label: { fontSize: 12, fontWeight: '600' },
});
// ─────────────────────────────────────────────────────────────────────────────
