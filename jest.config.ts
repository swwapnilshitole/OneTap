// [FILE: jest.config.ts]
import type { Config } from 'jest';

const config: Config = {
  preset: 'react-native',
  setupFilesAfterFramework: ['./jest.setup.ts'],
  setupFiles: ['./jest.setup.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  transform: {
    '^.+\\.(ts|tsx)$': [
      'babel-jest',
      {
        presets: ['module:@react-native/babel-preset'],
        plugins: [
          [
            'module-resolver',
            {
              root: ['./src'],
              alias: {
                '@app': './src/app',
                '@features': './src/features',
                '@shared': './src/shared',
                '@store': './src/store',
                '@services': './src/services',
                '@i18n': './src/i18n',
                '@types': './src/types',
                '@assets': './assets',
              },
            },
          ],
        ],
      },
    ],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-paper|react-native-vector-icons|react-native-reanimated|react-native-gesture-handler|@gorhom|expo-av|expo-secure-store|expo-file-system|expo-localization|expo-local-authentication|expo-modules-core|expo|ffmpeg-kit-react-native|react-native-aes-crypto|react-native-config|react-native-logs|lottie-react-native|react-native-screens|react-native-safe-area-context|@react-native-async-storage|@react-native-community|react-native-vosk|react-native-reanimated|@react-native-clipboard)/)',
  ],
  moduleNameMapper: {
    '^@app/(.*)$': '<rootDir>/src/app/$1',
    '^@features/(.*)$': '<rootDir>/src/features/$1',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1',
    '^@store/(.*)$': '<rootDir>/src/store/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@i18n/(.*)$': '<rootDir>/src/i18n/$1',
    '^@types/(.*)$': '<rootDir>/src/types/$1',
    '^@assets/(.*)$': '<rootDir>/assets/$1',
    '\\.(png|jpg|jpeg|gif|webp|ttf|mp4)$': 'identity-obj-proxy',
    '\\.json$': '<rootDir>/__mocks__/fileMock.js',
  },
  testRegex: '(/__tests__/.*|(\\.|/)(test|spec))\\.[jt]sx?$',
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    '!src/types/**',
    '!src/i18n/locales/**',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/'],
};

export default config;
// ─────────────────────────────────────────────────────────────────────────────
