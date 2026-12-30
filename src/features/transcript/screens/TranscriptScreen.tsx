// [FILE: src/features/transcript/screens/TranscriptScreen.tsx]
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  TextInput,
  Share,
  Platform,
  Modal,
  Pressable,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import Clipboard from '@react-native-clipboard/clipboard';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import {
  shareRequested,
  resetSharing,
} from '@features/sharing/store/sharingSlice';
import {
  retranscribeRequested,
  transcriptSuccess,
  updateStoryTranscript,
  revertStoryTranscript,
} from '@features/transcript/store/transcriptSlice';
import { updateRecordingTitleAction } from '@features/library/store/librarySlice';
import { TranscriptStatusBadge } from '@features/transcript/components/TranscriptStatusBadge';
import { Toast, useToast } from '@shared/components/feedback/Toast';
import { ErrorBoundary } from '@shared/components/feedback/ErrorBoundary';
import { LoadingOverlay } from '@shared/components/ui/LoadingOverlay';
import { formatRecordingDate } from '@shared/utils/dateFormatter';
import { formatDuration } from '@shared/utils/durationFormatter';
import { toISOString } from '@shared/utils/dateFormatter';
import { TRANSCRIPT_SNIPPET_LENGTH } from '@shared/constants/config';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { ROUTES } from '@shared/constants/routes';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '@i18n/types';
import * as asyncStorage from '@services/storage/asyncStorageService';
import type { SupportedLanguageCode, LanguageOption } from '@i18n/types';
import type { TranscriptScreenProps } from '@typings/navigation.types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@typings/navigation.types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function TranscriptScreen({
  route,
}: TranscriptScreenProps): React.JSX.Element {
  const { recordingId } = route.params;
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const [activeTab, setActiveTab] = useState<'story' | 'raw'>('story');
  const [toast, showToast, hideToast] = useToast();

  const transcriptInRedux = useAppSelector(
    s => s.transcript.transcripts[recordingId],
  );
  const transcriptStatus = useAppSelector(s => s.transcript.status);
  const recordings = useAppSelector(s => s.library.recordings);
  const recording = recordings.find(r => r.id === recordingId);
  const user = useAppSelector(s => s.auth.user);
  const isAuthenticated = useAppSelector(s => s.auth.isAuthenticated);

  // Ref to remember which share type was requested before auth — survives nav push/pop
  const pendingShareTypeRef = useRef<'audio' | 'transcript' | null>(null);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [isEditingStory, setIsEditingStory] = useState(false);
  const [editDraft, setEditDraft] = useState('');

  // When user returns from Login after authenticating, auto-fire the pending share
  const transcriptEarly = useAppSelector(
    s => s.transcript.transcripts[recordingId],
  );
  // Computed early so displayText is available to useFocusEffect below
  const displayText =
    activeTab === 'story'
      ? (transcriptEarly?.storyTranscript ??
        transcriptEarly?.rawTranscript ??
        '')
      : (transcriptEarly?.rawTranscript ?? '');

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated && pendingShareTypeRef.current && user && recording) {
        const type = pendingShareTypeRef.current;
        pendingShareTypeRef.current = null;
        if (type === 'audio') {
          dispatch(
            shareRequested({
              recordingId,
              senderId: user.id,
              recipientId: '',
              transcriptSnippet: displayText.slice(
                0,
                TRANSCRIPT_SNIPPET_LENGTH,
              ),
              sharedAt: toISOString(),
              appPlatform: 'android',
            }),
          );
        } else if (displayText) {
          // Use inline Share.share for the auto-fire path (avoids stale closure with RNFS)
          const titleLine = recording.title ?? 'OneTap Recording';
          void Share.share({
            title: titleLine,
            message: `📝 ${titleLine}\n\n---\n\n${displayText}`,
          });
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated, recording, user, dispatch, recordingId, displayText]),
  );

  // Load transcript from AsyncStorage if not already in Redux (e.g. app restarted)
  useEffect(() => {
    if (!transcriptInRedux) {
      asyncStorage
        .loadTranscript(recordingId)
        .then(saved => {
          if (saved) dispatch(transcriptSuccess(saved));
        })
        .catch(() => {
          /* non-fatal */
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordingId]);

  const transcript = transcriptInRedux;

  // Language for (re-)transcription — starts from recording's saved language
  const [selectedLang, setSelectedLang] = useState<SupportedLanguageCode>(
    (recording?.language ??
      transcript?.language ??
      'en') as SupportedLanguageCode,
  );
  // Reset stale sharing state on mount so a previous share doesn't re-trigger
  useEffect(() => {
    dispatch(resetSharing());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sharingState = useAppSelector(s => s.sharing.state);

  // When saga finishes: native ShareModule already opened the file share sheet.
  // Only fall back to text-only Share.share() if the native module wasn't available.
  useEffect(() => {
    if (sharingState.status === 'success') {
      const destPath = (
        sharingState as { status: 'success'; destPath: string | null }
      ).destPath;
      // If native file share was used (destPath set), the sheet is already open — just reset
      if (destPath) {
        dispatch(resetSharing());
        return;
      }
      // Fallback: share transcript text only (no file)
      const message = displayText
        ? displayText.slice(0, 500)
        : 'OneTap recording.';
      void Share.share({
        title: recording?.title ?? 'OneTap Recording',
        message,
      }).finally(() => {
        dispatch(resetSharing());
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharingState.status]);
  const isRegenerating = [
    'loading',
    'transcribing',
    'generating_story',
  ].includes(transcriptStatus);
  const hasTranscript = Boolean(transcript?.rawTranscript);

  // Stage-aware label shown in the full-screen overlay
  const transcriptStageLabel =
    transcriptStatus === 'transcribing'
      ? '🎙 Transcribing audio...'
      : transcriptStatus === 'generating_story'
        ? '✨ Generating story...'
        : '⏳ Processing...';

  // ── Inline rename ──────────────────────────────────────────────────────────
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(recording?.title ?? '');

  const handleRenameSubmit = async (): Promise<void> => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setIsRenaming(false);
      return;
    }
    await asyncStorage.updateRecordingTitle(recordingId, trimmed);
    dispatch(updateRecordingTitleAction({ id: recordingId, title: trimmed }));
    setIsRenaming(false);
    showToast('Recording renamed', 'success');
  };

  const handleCopy = (): void => {
    Clipboard.setString(displayText);
    showToast(t('transcript.copySuccess'), 'success');
  };

  const handlePlay = (): void => {
    navigation.navigate(ROUTES.PLAYER as 'Player', { recordingId });
  };

  const handleShare = (): void => {
    if (!recording) return;
    // Guard against double-tap while already waiting for auth
    if (pendingShareTypeRef.current !== null) return;
    setShowShareSheet(true);
  };

  const executeShare = (type: 'audio' | 'transcript'): void => {
    setShowShareSheet(false);
    if (!isAuthenticated || !user) {
      showToast('Please sign in to share recordings', 'info');
      pendingShareTypeRef.current = type;
      navigation.navigate(ROUTES.LOGIN as 'Login');
      return;
    }
    if (type === 'audio') {
      if (!recording) return;
      dispatch(
        shareRequested({
          recordingId,
          senderId: user.id,
          recipientId: '',
          transcriptSnippet: displayText.slice(0, TRANSCRIPT_SNIPPET_LENGTH),
          sharedAt: toISOString(),
          appPlatform: 'android',
        }),
      );
    } else {
      void shareTranscriptText();
    }
  };

  const handleRegenerate = (): void => {
    if (transcript?.editedAt) {
      Alert.alert(
        'Overwrite your edits?',
        'Regenerating will replace your edited story with a fresh AI version.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Regenerate',
            style: 'destructive',
            onPress: () =>
              dispatch(
                retranscribeRequested({ recordingId, language: selectedLang }),
              ),
          },
        ],
      );
    } else {
      dispatch(retranscribeRequested({ recordingId, language: selectedLang }));
    }
  };

  // ── Inline story edit ─────────────────────────────────────────────────────
  const handleEditStart = (): void => {
    setEditDraft(displayText);
    setIsEditingStory(true);
  };

  const handleEditSave = async (): Promise<void> => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    // Preserve the original AI version on first edit; keep it on subsequent saves
    const originalStory =
      transcript?.originalStoryTranscript ??
      transcript?.storyTranscript ??
      null;
    dispatch(updateStoryTranscript({ recordingId, storyTranscript: trimmed }));
    if (transcript) {
      await asyncStorage.saveTranscript({
        ...transcript,
        storyTranscript: trimmed,
        originalStoryTranscript: originalStory,
        editedAt: now,
      });
    }
    setIsEditingStory(false);
    showToast('Story saved', 'success');
  };

  const handleRevertStory = async (): Promise<void> => {
    if (!transcript?.originalStoryTranscript) return;
    Alert.alert(
      'Revert to AI version?',
      'Your edited story will be replaced with the original AI-generated version.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revert',
          style: 'destructive',
          onPress: async () => {
            dispatch(revertStoryTranscript(recordingId));
            if (transcript) {
              await asyncStorage.saveTranscript({
                ...transcript,
                storyTranscript: transcript.originalStoryTranscript!,
                editedAt: null,
                originalStoryTranscript: null,
              });
            }
            showToast('Reverted to AI version', 'success');
          },
        },
      ],
    );
  };

  const handleEditCancel = (): void => {
    setIsEditingStory(false);
    setEditDraft('');
  };

  // ── Share transcript as a formatted .txt file ────────────────────────────────
  const shareTranscriptText = async (): Promise<void> => {
    if (!displayText) {
      showToast('No transcript available to share', 'info');
      return;
    }
    const titleLine = recording?.title ?? 'OneTap Recording';
    const metaLine = recording
      ? `Recorded: ${formatRecordingDate(recording.recordedAt)} · ${formatDuration(recording.originalDurationMs)}`
      : '';
    const fullText = `📝 ${titleLine}\n${metaLine}\n\n---\n\n${displayText}`;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
      const RNFS = ((require('react-native-fs') as any).default ??
        require('react-native-fs')) as typeof import('react-native-fs');
      const asciiTitle =
        (recording?.title ?? 'OneTap_Transcript')
          .replace(/[^a-zA-Z0-9 \-_]/g, '')
          .replace(/\s+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 60) || 'OneTap_Transcript';
      const fileName = `${asciiTitle}.txt`;
      const filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      await RNFS.writeFile(filePath, fullText, 'utf8');
      // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
      const RNShare = (require('react-native-share') as any).default;
      await RNShare.open({
        url: Platform.OS === 'android' ? `file://${filePath}` : filePath,
        type: 'text/plain',
        filename: fileName,
        title: fileName,
        subject: fileName,
        failOnCancel: false,
      });
    } catch {
      // Fallback: share as inline text if RNFS/RNShare unavailable
      void Share.share({ title: titleLine, message: fullText });
    }
  };

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container} edges={['bottom']}>
        {/* Header */}
        <View style={styles.header}>
          {isRenaming ? (
            <View style={styles.renameRow}>
              <TextInput
                style={styles.renameInput}
                value={renameValue}
                onChangeText={setRenameValue}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={() => {
                  void handleRenameSubmit();
                }}
                onBlur={() => {
                  void handleRenameSubmit();
                }}
              />
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setRenameValue(recording?.title ?? '');
                setIsRenaming(true);
              }}
            >
              <Text style={styles.title} numberOfLines={2}>
                {recording?.title ?? 'Recording'}
              </Text>
              <Text style={styles.renameTip}>✏️ Tap to rename</Text>
            </TouchableOpacity>
          )}
          <View style={styles.meta}>
            <Text style={styles.metaText}>
              {recording ? formatRecordingDate(recording.recordedAt) : ''}
            </Text>
            <Text style={styles.metaText}>·</Text>
            <Text style={styles.metaText}>
              {recording ? formatDuration(recording.originalDurationMs) : ''}
            </Text>
            <TranscriptStatusBadge
              status={transcriptStatus}
              source={transcript?.source}
            />
          </View>
        </View>

        {/* Language selector + regenerate */}
        <View style={styles.langRow}>
          <Text style={styles.langLabel}>{t('transcript.language')}:</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={SUPPORTED_LANGUAGES as unknown as LanguageOption[]}
            keyExtractor={item => item.code}
            style={styles.langScroll}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.langChip,
                  item.code === selectedLang && styles.langChipActive,
                ]}
                onPress={() =>
                  setSelectedLang(item.code as SupportedLanguageCode)
                }
              >
                <Text style={styles.langChipFlag}>{item.flag}</Text>
                <Text
                  style={[
                    styles.langChipCode,
                    item.code === selectedLang && styles.langChipCodeActive,
                  ]}
                >
                  {item.code.toUpperCase()}
                </Text>
              </TouchableOpacity>
            )}
          />
          <TouchableOpacity
            style={[styles.regenBtn, isRegenerating && styles.regenBtnDisabled]}
            onPress={handleRegenerate}
            disabled={isRegenerating}
          >
            {isRegenerating ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.regenBtnText}>
                ↺ {t('transcript.regenerate')}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Tab pills + inline Edit shortcut for Story tab */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'story' && styles.tabActive]}
            onPress={() => setActiveTab('story')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'story' && styles.tabTextActive,
              ]}
            >
              {t('transcript.storyTab')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'raw' && styles.tabActive]}
            onPress={() => setActiveTab('raw')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'raw' && styles.tabTextActive,
              ]}
            >
              {t('transcript.rawTab')}
            </Text>
          </TouchableOpacity>
          {activeTab === 'story' && hasTranscript && !isEditingStory && (
            <View style={styles.editActions}>
              {transcript?.editedAt ? (
                <TouchableOpacity
                  style={styles.revertTabBtn}
                  onPress={() => {
                    void handleRevertStory();
                  }}
                >
                  <Text style={styles.revertTabBtnText}>↩ Revert</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={styles.editTabBtn}
                onPress={handleEditStart}
              >
                <Text style={styles.editTabBtnText}>✏️ Edit</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Content — or empty state when no transcript exists yet */}
        {hasTranscript ? (
          isEditingStory && activeTab === 'story' ? (
            <KeyboardAvoidingView
              style={styles.editWrapper}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 80}
            >
              <TextInput
                style={styles.editInput}
                value={editDraft}
                onChangeText={setEditDraft}
                multiline
                autoFocus
                textAlignVertical="top"
                scrollEnabled
              />
            </KeyboardAvoidingView>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
            >
              <Text
                style={[styles.body, activeTab === 'raw' && styles.bodyMono]}
              >
                {displayText}
              </Text>
            </ScrollView>
          )
        ) : (
          <View style={styles.emptyTranscript}>
            {/* LoadingOverlay (full-screen) handles isRegenerating — only show prompt when idle */}
            {!isRegenerating && (
              <>
                <Text style={styles.emptyText}>
                  {t('transcript.noTranscript')}
                </Text>
                <TouchableOpacity
                  style={styles.generateBtn}
                  onPress={handleRegenerate}
                >
                  <Text style={styles.generateBtnText}>
                    ✨ {t('transcript.generateNow')}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Actions */}
        {isEditingStory ? (
          <View style={styles.actions}>
            <Button
              icon="close"
              mode="outlined"
              onPress={handleEditCancel}
              style={styles.actionBtn}
            >
              Cancel
            </Button>
            <Button
              icon="content-save"
              mode="contained"
              onPress={() => {
                void handleEditSave();
              }}
              style={styles.actionBtn}
            >
              Save
            </Button>
          </View>
        ) : (
          <View style={styles.actions}>
            <Button
              icon="play"
              mode="outlined"
              onPress={handlePlay}
              style={styles.actionBtn}
            >
              {t('transcript.play')}
            </Button>
            <Button
              icon="content-copy"
              mode="outlined"
              onPress={handleCopy}
              style={styles.actionBtn}
            >
              {t('common.copy')}
            </Button>
            <Button
              icon="share-variant"
              mode="outlined"
              onPress={handleShare}
              style={styles.actionBtn}
            >
              {t('common.share')}
            </Button>
          </View>
        )}

        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />

        {/* Share type picker — Audio or Transcript */}
        <Modal
          visible={showShareSheet}
          transparent
          animationType="slide"
          onRequestClose={() => setShowShareSheet(false)}
        >
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setShowShareSheet(false)}
          />
          <View style={styles.sheetContainer}>
            <Text style={styles.sheetTitle}>Share as</Text>
            <TouchableOpacity
              style={styles.sheetOption}
              onPress={() => executeShare('audio')}
            >
              <Text style={styles.sheetOptionIcon}>🎵</Text>
              <View>
                <Text style={styles.sheetOptionLabel}>Audio</Text>
                <Text style={styles.sheetOptionSub}>
                  Share the recording file
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.sheetOption}
              onPress={() => executeShare('transcript')}
              disabled={!hasTranscript}
            >
              <Text
                style={[
                  styles.sheetOptionIcon,
                  !hasTranscript && styles.sheetDisabled,
                ]}
              >
                📄
              </Text>
              <View>
                <Text
                  style={[
                    styles.sheetOptionLabel,
                    !hasTranscript && styles.sheetDisabled,
                  ]}
                >
                  Transcript
                </Text>
                <Text
                  style={[
                    styles.sheetOptionSub,
                    !hasTranscript && styles.sheetDisabled,
                  ]}
                >
                  {hasTranscript
                    ? 'Share the full transcript text'
                    : 'No transcript yet'}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.sheetCancel}
              onPress={() => setShowShareSheet(false)}
            >
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Modal>

        {/* Full-screen overlay for transcribing / generating — covers existing content too */}
        <LoadingOverlay
          visible={isRegenerating}
          message={transcriptStageLabel}
        />
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 20, paddingBottom: 0 },
  title: { fontSize: 20, fontWeight: '700', color: '#111' },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  metaText: { fontSize: 13, color: '#888' },
  tabs: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 12,
    gap: 8,
    alignItems: 'center',
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
  },
  tabActive: { backgroundColor: '#6200ea' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#666' },
  tabTextActive: { color: '#fff' },
  editActions: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6200ea',
  },
  editTabBtnText: { fontSize: 12, fontWeight: '600', color: '#6200ea' },
  revertTabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#999',
  },
  revertTabBtnText: { fontSize: 12, fontWeight: '600', color: '#666' },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  body: { fontSize: 17, lineHeight: 26, color: '#222' },
  bodyMono: {
    fontFamily: 'monospace',
    fontSize: 14,
    lineHeight: 22,
    color: '#444',
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionBtn: { flex: 1 },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  langLabel: { fontSize: 12, color: '#888', flexShrink: 0 },
  langScroll: { flex: 1 },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    marginRight: 6,
    gap: 3,
  },
  langChipActive: { backgroundColor: '#6200ea' },
  langChipFlag: { fontSize: 14 },
  langChipCode: { fontSize: 11, fontWeight: '600', color: '#555' },
  langChipCodeActive: { color: '#fff' },
  regenBtn: {
    backgroundColor: '#6200ea',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    flexShrink: 0,
    minWidth: 80,
    alignItems: 'center',
  },
  regenBtnDisabled: { backgroundColor: '#b39ddb' },
  regenBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  editWrapper: {
    flex: 1,
  },
  editInput: {
    flex: 1,
    padding: 20,
    fontSize: 17,
    lineHeight: 26,
    color: '#222',
    backgroundColor: '#fafafa',
    borderTopWidth: 1,
    borderTopColor: '#e0d7f7',
    textAlignVertical: 'top',
  },
  emptyTranscript: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    padding: 32,
  },
  emptyText: { fontSize: 15, color: '#888', textAlign: 'center' },
  generateBtn: {
    backgroundColor: '#6200ea',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  generateBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  renameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  renameInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    borderBottomWidth: 2,
    borderBottomColor: '#6200ea',
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  renameTip: { fontSize: 11, color: '#bbb', marginTop: 2 },
  // Share sheet
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheetContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#888',
    textAlign: 'center',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sheetOptionIcon: { fontSize: 28 },
  sheetOptionLabel: { fontSize: 16, fontWeight: '600', color: '#111' },
  sheetOptionSub: { fontSize: 13, color: '#888', marginTop: 2 },
  sheetDisabled: { opacity: 0.35 },
  sheetCancel: {
    marginTop: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
  },
  sheetCancelText: { fontSize: 16, fontWeight: '600', color: '#6200ea' },
});
// ─────────────────────────────────────────────────────────────────────────────
