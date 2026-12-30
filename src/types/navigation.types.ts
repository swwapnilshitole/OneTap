// [FILE: src/types/navigation.types.ts]
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Register: undefined;
  MainTabs: undefined;
  Transcript: { recordingId: string };
  Player: { recordingId: string; isImported?: boolean };
};

export type MainTabsParamList = {
  Recording: undefined;
  Library: undefined;
  Profile: undefined;
};

export type SplashScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Splash'
>;
export type LoginScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Login'
>;
export type RegisterScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Register'
>;
export type TranscriptScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Transcript'
>;
export type PlayerScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Player'
>;

export type RecordingTabProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Recording'>,
  NativeStackScreenProps<RootStackParamList>
>;

export type LibraryTabProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Library'>,
  NativeStackScreenProps<RootStackParamList>
>;
// ─────────────────────────────────────────────────────────────────────────────
