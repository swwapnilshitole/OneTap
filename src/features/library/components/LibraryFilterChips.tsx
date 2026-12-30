// [FILE: src/features/library/components/LibraryFilterChips.tsx]
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { setFilter } from '@features/library/store/librarySlice';
import type { LibraryFilter } from '@features/library/types/library.types';

const FILTERS: Array<{ key: LibraryFilter; labelKey: string }> = [
  { key: 'all', labelKey: 'library.filterAll' },
  { key: 'ai_story', labelKey: 'library.filterAiStory' },
  { key: 'offline', labelKey: 'library.filterOffline' },
];

export function LibraryFilterChips(): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const filter = useAppSelector(s => s.library.filter);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {FILTERS.map(f => (
        <Chip
          key={f.key}
          selected={filter === f.key}
          onPress={() => dispatch(setFilter(f.key))}
          style={styles.chip}
          compact
        >
          {t(f.labelKey)}
        </Chip>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  chip: { marginRight: 0 },
});
// ─────────────────────────────────────────────────────────────────────────────
