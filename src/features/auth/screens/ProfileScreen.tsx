// [FILE: src/features/auth/screens/ProfileScreen.tsx]
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  FlatList,
  Pressable,
  Switch,
  Platform,
  Alert,
  NativeModules,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { logoutRequested } from '@features/auth/store/authSlice';
import { loadRecordingsSuccess } from '@features/library/store/librarySlice';
import { loadAllRecordings, loadWakeWordEnabled, saveWakeWordEnabled } from '@services/storage/asyncStorageService';
import { ANONYMOUS_USER_ID } from '@shared/constants/storageKeys';
import { changeLanguage } from '@i18n/index';
import { SUPPORTED_LANGUAGES, getLanguageOption } from '@i18n/types';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@typings/navigation.types';
import type { SupportedLanguageCode, LanguageOption } from '@i18n/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ProfileScreen(): React.JSX.Element {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const { i18n } = useTranslation();
  const [langPickerVisible, setLangPickerVisible] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    loadWakeWordEnabled()
      .then(val => setWakeWordEnabled(val))
      .catch(() => {});
  }, []);

  const handleWakeWordToggle = useCallback(async (val: boolean): Promise<void> => {
    if (val && Platform.OS === 'android') {
      // check() is safe without Activity — it only reads the system permission state
      const micGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );
      if (!micGranted) {
        Alert.alert(
          'Microphone permission required',
          'Please tap the record button and allow microphone access first, then come back and enable the wake word.',
          [{ text: 'OK' }],
        );
        return;
      }

      const { WakeWordModule } = NativeModules;
      if (WakeWordModule) {
        const isExempt: boolean = await WakeWordModule.isBatteryOptimizationExempt();
        if (!isExempt) {
          Alert.alert(
            'One-time setup required',
            'To keep wake word detection running in the background, tap "Allow" on the next screen when asked to disable battery optimization for OneTap.',
            [
              { text: 'Not now', style: 'cancel' },
              {
                text: 'Continue',
                onPress: () => { void WakeWordModule.openBatteryOptimizationRequest(); },
              },
            ],
          );
          return;
        }
      }
    }
    setWakeWordEnabled(val);
    await saveWakeWordEnabled(val);
  }, []);

  // Current app UI language — read directly from i18next so it reacts to changes
  const currentAppLang = getLanguageOption(
    (i18n.language as SupportedLanguageCode) ?? 'en',
  );

  // App language options — all except 'auto' (auto-detect is for transcription only)
  const appLanguageOptions = SUPPORTED_LANGUAGES.filter(
    l => l.code !== 'auto',
  ) as LanguageOption[];

  const handleSelectAppLanguage = useCallback(
    async (lang: LanguageOption): Promise<void> => {
      await changeLanguage(lang.code as SupportedLanguageCode);
      setLangPickerVisible(false);
    },
    [],
  );
  const user = useAppSelector(s => s.auth.user);
  const isAuthenticated = useAppSelector(s => s.auth.isAuthenticated);
  const recordings = useAppSelector(s => s.library.recordings);

  useEffect(() => {
    const uid = user?.id ?? ANONYMOUS_USER_ID;
    loadAllRecordings(uid)
      .then(data => dispatch(loadRecordingsSuccess(data)))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // ── Shared UI pieces (used in both auth states) ──────────────────────────────────
  const langRow = (
    <TouchableOpacity
      style={styles.row}
      onPress={() => setLangPickerVisible(true)}
      activeOpacity={0.7}
    >
      <Text style={styles.rowLabel}>App Language</Text>
      <View style={styles.rowLangValue}>
        <Text style={styles.rowLangFlag}>{currentAppLang.flag}</Text>
        <Text style={styles.rowValue}>{currentAppLang.name}</Text>
        <Text style={styles.rowChevron}>›</Text>
      </View>
    </TouchableOpacity>
  );

  const infoSection = (
    <View style={styles.section}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>App</Text>
        <Text style={styles.rowValue}>OneTap</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Version</Text>
        <Text style={styles.rowValue}>1.0.0-poc</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Encryption</Text>
        <Text style={styles.rowValue}>AES-256-CBC</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Transcription</Text>
        <Text style={styles.rowValue}>Azure Whisper + GPT</Text>
      </View>
      {langRow}
      {Platform.OS === 'android' && (
        <View style={styles.row}>
          <View style={styles.wakeWordLabelWrap}>
            <Text style={styles.rowLabel}>Wake Word</Text>
            <Text style={styles.wakeWordHint}>Say “Hey OneTap” to start recording</Text>
          </View>
          <Switch
            value={wakeWordEnabled}
            onValueChange={val => { void handleWakeWordToggle(val); }}
            trackColor={{ false: '#ccc', true: '#6200ea' }}
            thumbColor={wakeWordEnabled ? '#fff' : '#f4f3f4'}
          />
        </View>
      )}
    </View>
  );

  // Modal is defined once and included in both auth-state returns so the state works correctly.
  const langModal = (
    <Modal
      visible={langPickerVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setLangPickerVisible(false)}
    >
      <View style={styles.modalContainer}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLangPickerVisible(false)}
        />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>App Language</Text>
          <Text style={styles.modalSubtitle}>
            Changes the display language for the entire app
          </Text>
          <FlatList
            data={appLanguageOptions}
            keyExtractor={item => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.langItem,
                  item.code === i18n.language && styles.langItemSelected,
                ]}
                onPress={() => {
                  void handleSelectAppLanguage(item);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.itemFlag}>{item.flag}</Text>
                <Text style={styles.itemName}>{item.name}</Text>
                {item.code === i18n.language ? (
                  <Text style={styles.check}>✓</Text>
                ) : null}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  // ── Unauthenticated state ─────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.guestContent}>
          <View style={styles.guestHeader}>
            <Text style={styles.guestLogo}>⏺</Text>
            <Text style={styles.guestTitle}>Welcome to OneTap</Text>
            <Text style={styles.guestSubtitle}>
              Sign in or create an account to save your recordings across
              sessions and share them with others.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.signInBtn}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.8}
          >
            <Text style={styles.signInText}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => navigation.navigate('Register')}
            activeOpacity={0.8}
          >
            <Text style={styles.createText}>Create Account</Text>
          </TouchableOpacity>

          {infoSection}
        </ScrollView>
        {langModal}
      </SafeAreaView>
    );
  }

  // ── Authenticated state ─────────────────────────────────────────────────────────────────
  const initials = user?.name
    ? user.name
        .split(' ')
        .map(w => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>{user?.name ?? 'User'}</Text>
          <Text style={styles.email}>{user?.email ?? ''}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{recordings.length}</Text>
            <Text style={styles.statLabel}>Recordings</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {recordings.filter(r => r.language !== 'en').length}
            </Text>
            <Text style={styles.statLabel}>Multilingual</Text>
          </View>
        </View>

        {infoSection}

        {/* Sign out */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={() => dispatch(logoutRequested())}
          activeOpacity={0.8}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
      {langModal}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fafafa' },
  // Authenticated
  content: { padding: 24, paddingBottom: 48 },
  avatarContainer: { alignItems: 'center', paddingVertical: 32 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#6200ea',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    elevation: 4,
    shadowColor: '#6200ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  name: { fontSize: 22, fontWeight: '700', color: '#111', marginBottom: 4 },
  email: { fontSize: 14, color: '#888' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  statNumber: { fontSize: 32, fontWeight: '700', color: '#6200ea' },
  statLabel: { fontSize: 12, color: '#888', marginTop: 4 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 28,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f0f0f0',
  },
  rowLabel: { fontSize: 15, color: '#555' },
  rowValue: { fontSize: 15, color: '#888' },
  rowLangValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowLangFlag: { fontSize: 16 },
  rowChevron: { fontSize: 18, color: '#bbb', marginLeft: 2 },
  wakeWordLabelWrap: { flex: 1, gap: 2 },
  wakeWordHint: { fontSize: 11, color: '#999' },
  // App language picker modal
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 32,
    maxHeight: '70%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 2,
    color: '#111',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#888',
    paddingHorizontal: 20,
    paddingBottom: 12,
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
  itemName: { flex: 1, fontSize: 16, color: '#111' },
  check: { color: '#6200ea', fontWeight: '700', fontSize: 18 },
  signOutBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#d32f2f',
  },
  signOutText: { fontSize: 16, fontWeight: '700', color: '#d32f2f' },
  // Guest / unauthenticated
  guestContent: { flexGrow: 1, padding: 32, justifyContent: 'center' },
  guestHeader: { alignItems: 'center', marginBottom: 40 },
  guestLogo: { fontSize: 64, marginBottom: 16 },
  guestTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111',
    marginBottom: 12,
    textAlign: 'center',
  },
  guestSubtitle: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  signInBtn: {
    backgroundColor: '#6200ea',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#6200ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  signInText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  createBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#6200ea',
    marginBottom: 32,
  },
  createText: { fontSize: 16, fontWeight: '700', color: '#6200ea' },
});
// ─────────────────────────────────────────────────────────────────────────────
