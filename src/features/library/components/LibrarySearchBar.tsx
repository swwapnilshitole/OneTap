// [FILE: src/features/library/components/LibrarySearchBar.tsx]
import React from 'react';
import { StyleSheet } from 'react-native';
import { Searchbar } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useDebounce } from '@shared/hooks/useDebounce';
import { DEBOUNCE_SEARCH_MS } from '@shared/constants/config';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
}

export function LibrarySearchBar({
  value,
  onChangeText,
}: Props): React.JSX.Element {
  const { t } = useTranslation();
  const [localValue, setLocalValue] = React.useState(value);
  const debounced = useDebounce(localValue, DEBOUNCE_SEARCH_MS);

  React.useEffect(() => {
    onChangeText(debounced);
  }, [debounced, onChangeText]);

  return (
    <Searchbar
      placeholder={t('library.searchPlaceholder')}
      value={localValue}
      onChangeText={setLocalValue}
      style={styles.bar}
      elevation={0}
    />
  );
}

const styles = StyleSheet.create({
  bar: { margin: 12, borderRadius: 12, backgroundColor: '#f0f0f0' },
});
// ─────────────────────────────────────────────────────────────────────────────
