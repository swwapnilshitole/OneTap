// [FILE: jest.setup.ts]
import '@testing-library/react-native/extend-expect';

jest.mock('react-native-config', () => ({
  default: {
    APP_ENV: 'test',
    APP_NAME: 'OneTap',
    APP_VERSION: '0.1.0',
    OPENAI_API_KEY: '',
    OPENAI_WHISPER_MODEL: 'whisper-1',
    OPENAI_CHAT_MODEL: 'gpt-4o',
    OPENAI_MAX_TOKENS: '2000',
    OPENAI_TEMPERATURE: '0.7',
    MOCK_JWT_SECRET: 'test-secret-32-chars-minimum-here!!',
    JWT_EXPIRY_HOURS: '8',
    ENABLE_BIOMETRIC_LOGIN: 'true',
    ENABLE_OFFLINE_TRANSCRIPTION: 'true',
    ENABLE_SHARING_STUB: 'true',
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///document/',
  cacheDirectory: 'file:///cache/',
  readAsStringAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
  deleteAsync: jest.fn(),
  makeDirectoryAsync: jest.fn(),
  getInfoAsync: jest.fn(),
  EncodingType: { Base64: 'base64', UTF8: 'utf8' },
}));

jest.mock('expo-av', () => ({
  Audio: {
    Recording: { createAsync: jest.fn() },
    Sound: { createAsync: jest.fn() },
    requestPermissionsAsync: jest.fn(),
    setAudioModeAsync: jest.fn(),
    AndroidOutputFormat: { MPEG_4: 2 },
    AndroidAudioEncoder: { AAC: 3 },
    IOSAudioQuality: { HIGH: 127 },
  },
}));

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(),
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  supportedAuthenticationTypesAsync: jest.fn(),
}));

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'en', languageTag: 'en-US' }]),
}));

jest.mock('react-native-aes-crypto', () => ({
  default: {
    randomKey: jest.fn(() =>
      Promise.resolve('deadbeefdeadbeefdeadbeefdeadbeef'),
    ),
    encrypt: jest.fn(() => Promise.resolve('encryptedbase64==')),
    decrypt: jest.fn(() => Promise.resolve('decryptedbase64==')),
  },
}));

jest.mock('react-native-vosk', () => ({
  default: {
    loadModel: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    onResult: jest.fn(() => ({ remove: jest.fn() })),
    onError: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
  addEventListener: jest.fn(() => jest.fn()),
}));

jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = jest.fn();
  return Reanimated;
});

jest.mock('react-native-gesture-handler', () => {
  const {
    View,
    TouchableOpacity,
    ScrollView,
    FlatList,
  } = require('react-native');
  return {
    GestureHandlerRootView: View,
    PanGestureHandler: View,
    TapGestureHandler: View,
    State: {},
    Directions: {},
    ScrollView,
    FlatList,
    Swipeable: View,
    DrawerLayout: View,
    TouchableOpacity,
    Gesture: { Pan: () => ({}), Tap: () => ({}) },
    GestureDetector: View,
  };
});

jest.mock('@gorhom/bottom-sheet', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    BottomSheetModal: View,
    BottomSheetView: View,
    BottomSheetBackdrop: View,
    BottomSheetFlatList: require('react-native').FlatList,
    BottomSheetScrollView: require('react-native').ScrollView,
    useBottomSheetModal: () => ({ present: jest.fn(), dismiss: jest.fn() }),
    BottomSheetModalProvider: View,
    TouchableOpacity: View,
  };
});

jest.mock('lottie-react-native', () => {
  const { View } = require('react-native');
  return { default: View };
});

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

jest.mock('@react-native-clipboard/clipboard', () => ({
  default: {
    setString: jest.fn(),
    getString: jest.fn(() => Promise.resolve('')),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-config', () => ({ default: { OPENAI_API_KEY: '' } }));

const originalError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]): void => {
    const msg = typeof args[0] === 'string' ? args[0] : '';
    if (msg.includes('Warning:') || msg.includes('act(')) return;
    originalError(...args);
  };
});
afterAll(() => {
  console.error = originalError;
});
// ─────────────────────────────────────────────────────────────────────────────
