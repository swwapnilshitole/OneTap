// [FILE: src/features/library/screens/LibraryScreen.tsx]
import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  loadRecordingsRequested,
  loadRecordingsSuccess,
  setSearchQuery,
} from '@features/library/store/librarySlice';
import { cacheTranscripts } from '@features/transcript/store/transcriptSlice';
import { deleteRequested } from '@features/recording/store/recordingSlice';
import { RecordingListItem } from '@features/library/components/RecordingListItem';
import { LibrarySearchBar } from '@features/library/components/LibrarySearchBar';
import { EmptyState } from '@shared/components/feedback/EmptyState';
import { ErrorBoundary } from '@shared/components/feedback/ErrorBoundary';
import * as asyncStorage from '@services/storage/asyncStorageService';
import { importOnetapFile } from '@features/recording/utils/importOnetapFile';
import { ROUTES } from '@shared/constants/routes';
import { ANONYMOUS_USER_ID } from '@shared/constants/storageKeys';
import type { IRecording } from '@features/recording/types/recording.types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@typings/navigation.types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function LibraryScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const { recordings, searchQuery, isLoaded } = useAppSelector(s => s.library);
  const transcripts = useAppSelector(s => s.transcript.transcripts);
  const userId = useAppSelector(s => s.auth.user?.id);
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = useCallback(async (): Promise<void> => {
    try {
      const { pick, keepLocalCopy } =
        await import('@react-native-documents/picker');
      const [file] = await pick({ mode: 'open' });
      if (
        !file.name?.toLowerCase().endsWith('.onetap') &&
        !file.uri.toLowerCase().includes('.onetap')
      ) {
        Alert.alert('Invalid file', 'Please select a .onetap recording file.');
        return;
      }
      // Copy to a stable local path before we process it
      const [localCopy] = await keepLocalCopy({
        files: [{ uri: file.uri, fileName: file.name ?? 'recording.onetap' }],
        destination: 'cachesDirectory',
      });
      if (localCopy.status === 'error') {
        Alert.alert(
          'Import Failed',
          localCopy.copyError ?? 'Could not copy file.',
        );
        return;
      }
      setIsImporting(true);
      const result = await importOnetapFile(localCopy.localUri, userId);
      if (result) {
        navigation.navigate(ROUTES.PLAYER as 'Player', {
          recordingId: result.recordingId,
          isImported: true,
        });
      }
    } catch (e: unknown) {
      // User cancelled the picker — not an error
      const isCancel =
        e != null &&
        typeof e === 'object' &&
        'code' in e &&
        (e as { code: string }).code === 'DOCUMENT_PICKER_CANCELED';
      if (!isCancel) {
        Alert.alert(
          'Import Failed',
          e instanceof Error ? e.message : String(e),
        );
      }
    } finally {
      setIsImporting(false);
    }
  }, [userId, navigation]);

  useEffect(() => {
    dispatch(loadRecordingsRequested());
    asyncStorage
      .loadAllRecordings(userId ?? ANONYMOUS_USER_ID)
      .then(async data => {
        dispatch(loadRecordingsSuccess(data));
        // Bulk-load transcripts so Library badges (✨ AI / 📱 Offline) show immediately
        // Uses cacheTranscripts — does NOT touch global transcriptStatus
        const loaded = await asyncStorage.loadAllTranscripts(
          data.map(r => r.id),
        );
        if (loaded.length > 0) dispatch(cacheTranscripts(loaded));
      })
      .catch(() => dispatch(loadRecordingsSuccess([])));
  }, [dispatch, userId]);

  const filtered = recordings.filter(r => {
    if (searchQuery) {
      return r.title.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const handleDelete = useCallback(
    (recording: IRecording): void => {
      try {
        Alert.alert(t('library.deleteTitle'), t('library.deleteMessage'), [
          { text: t('library.deleteCancel'), style: 'cancel' },
          {
            text: t('library.deleteConfirm'),
            style: 'destructive',
            onPress: () => dispatch(deleteRequested(recording.id)),
          },
        ]);
      } catch {
        dispatch(deleteRequested(recording.id));
      }
    },
    [dispatch, t],
  );

  const handlePress = useCallback(
    (recording: IRecording): void => {
      navigation.navigate(ROUTES.TRANSCRIPT as 'Transcript', {
        recordingId: recording.id,
      });
    },
    [navigation],
  );

  const renderItem = useCallback(
    ({ item }: { item: IRecording }) => (
      <RecordingListItem
        recording={item}
        transcript={transcripts[item.id]}
        onPress={handlePress}
        onDelete={handleDelete}
      />
    ),
    [transcripts, handlePress, handleDelete],
  );

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.headerRow}>
          <View style={styles.searchWrap}>
            <LibrarySearchBar
              value={searchQuery}
              onChangeText={q => dispatch(setSearchQuery(q))}
            />
          </View>
          <TouchableOpacity
            style={[styles.uploadBtn, isImporting && styles.uploadBtnDisabled]}
            onPress={() => {
              void handleImport();
            }}
            disabled={isImporting}
            accessibilityLabel="Import .onetap file"
          >
            <Text style={styles.uploadIcon}>{isImporting ? '⏳' : '📂'}</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={
            filtered.length === 0 ? styles.emptyContent : styles.listContent
          }
          ListEmptyComponent={
            isLoaded ? (
              <EmptyState
                icon="microphone-off"
                title={t('library.emptyTitle')}
                subtitle={t('library.emptyCTA')}
              />
            ) : null
          }
        />
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fafafa' },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  searchWrap: { flex: 1 },
  uploadBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#6200ea',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    elevation: 3,
  },
  uploadBtnDisabled: { backgroundColor: '#bbb' },
  uploadIcon: { fontSize: 20 },
  listContent: { paddingVertical: 8 },
  emptyContent: { flexGrow: 1 },
});
// ─────────────────────────────────────────────────────────────────────────────
