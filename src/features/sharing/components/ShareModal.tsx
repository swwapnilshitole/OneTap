// [FILE: src/features/sharing/components/ShareModal.tsx]
import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { Button } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { shareRequested } from '@features/sharing/store/sharingSlice';
import { toISOString } from '@shared/utils/dateFormatter';
import { TRANSCRIPT_SNIPPET_LENGTH } from '@shared/constants/config';
import type { MockContact } from '@features/sharing/types/sharing.types';

const MOCK_CONTACTS: MockContact[] = [
  { id: 'c1', name: 'Alex Johnson', initials: 'AJ' },
  { id: 'c2', name: 'Sam Rivera', initials: 'SR' },
  { id: 'c3', name: 'Casey Lee', initials: 'CL' },
];

interface Props {
  recordingId: string;
  transcriptSnippet: string;
  bottomSheetRef: React.RefObject<BottomSheetModal>;
}

export function ShareModal({
  recordingId,
  transcriptSnippet,
  bottomSheetRef,
}: Props): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const user = useAppSelector(s => s.auth.user);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      MOCK_CONTACTS.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [search],
  );

  const handleShare = (): void => {
    if (!selected || !user) return;
    dispatch(
      shareRequested({
        recordingId,
        senderId: user.id,
        recipientId: selected,
        transcriptSnippet: transcriptSnippet.slice(
          0,
          TRANSCRIPT_SNIPPET_LENGTH,
        ),
        sharedAt: toISOString(),
        appPlatform: 'android',
      }),
    );
    bottomSheetRef.current?.dismiss();
  };

  return (
    <BottomSheetModal ref={bottomSheetRef} snapPoints={['55%']}>
      <BottomSheetView style={styles.container}>
        <Text style={styles.title}>{t('sharing.title')}</Text>
        <TextInput
          style={styles.search}
          placeholder={t('sharing.searchPlaceholder')}
          value={search}
          onChangeText={setSearch}
        />
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.contactRow,
                selected === item.id && styles.contactSelected,
              ]}
              onPress={() => setSelected(item.id)}
            >
              <View style={styles.avatar}>
                <Text style={styles.initials}>{item.initials}</Text>
              </View>
              <Text style={styles.contactName}>{item.name}</Text>
              {selected === item.id && <Text style={styles.check}>✓</Text>}
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>{t('sharing.noContacts')}</Text>
          }
        />
        <Button
          mode="contained"
          onPress={handleShare}
          disabled={!selected}
          style={styles.shareBtn}
        >
          {t('sharing.shareButton')}
        </Button>
        {/* TODO: Replace mock contacts with real API lookup */}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  search: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    fontSize: 15,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  contactSelected: { backgroundColor: '#f3e5f5' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6200ea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#fff', fontWeight: '700', fontSize: 14 },
  contactName: { flex: 1, fontSize: 16 },
  check: { color: '#6200ea', fontWeight: '700', fontSize: 18 },
  empty: { textAlign: 'center', color: '#aaa', marginVertical: 20 },
  shareBtn: { marginTop: 12 },
});
// ─────────────────────────────────────────────────────────────────────────────
