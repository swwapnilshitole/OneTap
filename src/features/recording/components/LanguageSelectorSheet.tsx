// [FILE: src/features/recording/components/LanguageSelectorSheet.tsx]
import React, { useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { setLanguage } from '@features/recording/store/recordingSlice';
import { savePreferredLanguage } from '@services/storage/asyncStorageService';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '@i18n/types';
import type { SupportedLanguageCode, LanguageOption } from '@i18n/types';

export function LanguageSelectorSheet(): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const selectedLang = useAppSelector(s => s.recording.selectedLanguage);
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  const currentLang = getLanguageOption(selectedLang);

  const openSheet = useCallback((): void => {
    bottomSheetRef.current?.present();
  }, []);

  const handleSelect = useCallback(
    async (lang: LanguageOption): Promise<void> => {
      dispatch(setLanguage(lang.code as SupportedLanguageCode));
      // Saves preferred transcription language only — does NOT change app UI language
      await savePreferredLanguage(lang.code);
      bottomSheetRef.current?.dismiss();
    },
    [dispatch],
  );

  return (
    <>
      <View style={styles.header}>
        <TouchableOpacity style={styles.langButton} onPress={openSheet}>
          <Text style={styles.micIcon}>🎙</Text>
          <Text style={styles.flag}>{currentLang.flag}</Text>
          <Text style={styles.code}>{currentLang.code.toUpperCase()}</Text>
        </TouchableOpacity>
      </View>
      <BottomSheetModal ref={bottomSheetRef} snapPoints={['50%']}>
        <BottomSheetView>
          <Text style={styles.sheetTitle}>{t('recording.selectLanguage')}</Text>
          <FlatList
            data={SUPPORTED_LANGUAGES as unknown as LanguageOption[]}
            keyExtractor={item => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.langItem,
                  item.code === selectedLang && styles.langItemSelected,
                ]}
                onPress={() => {
                  void handleSelect(item);
                }}
              >
                <Text style={styles.itemFlag}>{item.flag}</Text>
                <Text style={styles.itemName}>{item.name}</Text>
                {item.code === selectedLang ? (
                  <Text style={styles.check}>✓</Text>
                ) : null}
              </TouchableOpacity>
            )}
          />
        </BottomSheetView>
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {}, // header is now positioned by RecordingScreen's topBar
  langButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155,89,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(155,89,255,0.4)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
  },
  micIcon: { fontSize: 14 },
  flag: { fontSize: 18 },
  code: { fontWeight: '700', color: '#e0d0ff', fontSize: 13 },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    padding: 20,
    paddingBottom: 8,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  langItemSelected: { backgroundColor: '#f3e5f5' },
  itemFlag: { fontSize: 24 },
  itemName: { flex: 1, fontSize: 16 },
  check: { color: '#6200ea', fontWeight: '700', fontSize: 18 },
});
