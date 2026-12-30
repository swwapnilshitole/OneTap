// [FILE: src/features/player/screens/PlayerScreen.tsx]
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  openRecording,
  closePlayer,
  setViewMode,
} from '@features/player/store/playerSlice';
import { addRecording } from '@features/library/store/librarySlice';
import { retranscribeRequested } from '@features/transcript/store/transcriptSlice';
import { AudioPlayer } from '@features/player/components/AudioPlayer';
import { PlayerControls } from '@features/player/components/PlayerControls';
import { SeekBar } from '@features/player/components/SeekBar';
import { PlaybackSpeed } from '@features/player/components/PlaybackSpeed';
import { SyncedTranscriptView } from '@features/player/components/SyncedTranscriptView';
import { LoadingOverlay } from '@shared/components/ui/LoadingOverlay';
import { ErrorBoundary } from '@shared/components/feedback/ErrorBoundary';
import { SUPPORTED_LANGUAGES } from '@i18n/types';
import { ROUTES } from '@shared/constants/routes';
import type { SupportedLanguageCode } from '@i18n/types';
import type { PlayerScreenProps } from '@typings/navigation.types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@typings/navigation.types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function PlayerScreen({ route }: PlayerScreenProps): React.JSX.Element {
  const { recordingId, isImported } = route.params;
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const playerState = useAppSelector(s => s.player.playerState);
  const durationMs = useAppSelector(s => s.player.durationMs);
  const viewMode = useAppSelector(s => s.player.viewMode);

  // Language selection for imported audio transcription only
  const [transcriptLang, setTranscriptLang] =
    useState<SupportedLanguageCode>('en');
  const [showLangPicker, setShowLangPicker] = useState(false);

  useEffect(() => {
    dispatch(openRecording(recordingId));
    return () => {
      dispatch(closePlayer());
    };
  }, [dispatch, recordingId]);

  const isLoading = playerState.status === 'loading';
  const audioUri = playerState.status === 'ready' ? playerState.audioUri : null;
  const transcript =
    playerState.status === 'ready' ? playerState.transcript : null;

  const selectedLangOption = SUPPORTED_LANGUAGES.find(
    (l: (typeof SUPPORTED_LANGUAGES)[number]) => l.code === transcriptLang,
  )!;

  /** Save: add to library + auto-trigger transcription in chosen language */
  const handleSave = useCallback(async () => {
    const { loadAllRecordings, saveRecording } =
      await import('@services/storage/asyncStorageService');
    const all = await loadAllRecordings();
    const rec = all.find(r => r.id === recordingId);
    if (!rec) return;

    const saved = {
      ...rec,
      language: transcriptLang,
      originalDurationMs: durationMs > 0 ? durationMs : rec.originalDurationMs,
      isImported: false,
    };
    await saveRecording(saved);
    dispatch(addRecording(saved));
    // Trigger transcription — same saga path as "Retranscribe" from transcript screen
    dispatch(retranscribeRequested({ recordingId, language: transcriptLang }));
    // Reset stack so back-from-Transcript lands on Library tab (not Recording tab)
    navigation.reset({
      index: 1,
      routes: [
        {
          name: 'MainTabs',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          state: {
            routes: [
              { name: 'Recording' },
              { name: 'Library' },
              { name: 'Profile' },
            ],
            index: 1,
          },
        } as any,
        { name: 'Transcript', params: { recordingId } },
      ],
    });
  }, [recordingId, transcriptLang, durationMs, dispatch, navigation]);

  /** Discard: delete temp file + go back */
  const handleDiscard = useCallback(() => {
    Alert.alert('Discard recording?', 'The imported audio will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: async () => {
          dispatch(closePlayer());
          const { deleteRecordingFromStorage } =
            await import('@services/storage/asyncStorageService');
          await deleteRecordingFromStorage(recordingId).catch(() => undefined);
          const RNFS =
            require('react-native-fs') as typeof import('react-native-fs');
          if (RNFS) {
            const { encryptedFilePath } =
              await import('@features/recording/utils/fileNaming');
            RNFS.unlink(encryptedFilePath(recordingId)).catch(() => undefined);
          }
          navigation.goBack();
        },
      },
    ]);
  }, [recordingId, dispatch, navigation]);

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container} edges={['bottom']}>
        {audioUri ? <AudioPlayer audioUri={audioUri} /> : null}
        <SeekBar />
        <PlayerControls />
        <PlaybackSpeed />

        {isImported ? (
          /* ── Imported recording: language selector + Save / Discard ── */
          <View style={styles.importPanel}>
            {/* Language selector label */}
            <Text style={styles.langLabel}>Transcript language</Text>

            {/* Inline language chips — horizontal scroll */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {SUPPORTED_LANGUAGES.map(
                (lang: (typeof SUPPORTED_LANGUAGES)[number]) => (
                  <TouchableOpacity
                    key={lang.code}
                    onPress={() =>
                      setTranscriptLang(lang.code as SupportedLanguageCode)
                    }
                    style={[
                      styles.chip,
                      transcriptLang === lang.code && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        transcriptLang === lang.code && styles.chipTextActive,
                      ]}
                    >
                      {lang.flag} {lang.name}
                    </Text>
                  </TouchableOpacity>
                ),
              )}
            </ScrollView>

            {/* Save / Discard buttons */}
            <View style={styles.importActions}>
              <TouchableOpacity
                style={styles.discardBtn}
                onPress={handleDiscard}
              >
                <Text style={styles.discardText}>🗑 Discard</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveText}>
                  💾 Save &amp; Transcribe ({selectedLangOption.flag})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* ── Normal recording: transcript tabs ── */
          <>
            <View style={styles.tabRow}>
              <View style={styles.tabs}>
                <Text
                  onPress={() => dispatch(setViewMode('story'))}
                  style={[styles.tab, viewMode === 'story' && styles.tabActive]}
                >
                  {t('player.storyMode')}
                </Text>
                <Text
                  onPress={() => dispatch(setViewMode('raw'))}
                  style={[styles.tab, viewMode === 'raw' && styles.tabActive]}
                >
                  {t('player.rawMode')}
                </Text>
              </View>
            </View>
            <SyncedTranscriptView transcript={transcript} />
          </>
        )}

        <LoadingOverlay
          visible={isLoading}
          message={t('player.loadingAudio')}
        />
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  tabRow: { paddingHorizontal: 16 },
  tabs: { flexDirection: 'row', gap: 12 },
  tab: { fontSize: 14, fontWeight: '600', color: '#999', paddingVertical: 6 },
  tabActive: {
    color: '#6200ea',
    borderBottomWidth: 2,
    borderBottomColor: '#6200ea',
  },
  // Import panel
  importPanel: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
    paddingBottom: 4,
  },
  langLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#888',
    marginBottom: 8,
    paddingHorizontal: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipRow: { paddingHorizontal: 12, gap: 8, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#ddd',
    backgroundColor: '#fafafa',
  },
  chipActive: { borderColor: '#6200ea', backgroundColor: '#f3e5ff' },
  chipText: { fontSize: 13, color: '#555', fontWeight: '500' },
  chipTextActive: { color: '#6200ea', fontWeight: '700' },
  importActions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  discardBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e57373',
    alignItems: 'center',
  },
  discardText: { color: '#e53935', fontWeight: '600' },
  saveBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#6200ea',
    alignItems: 'center',
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
// ─────────────────────────────────────────────────────────────────────────────
