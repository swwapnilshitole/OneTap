// [FILE: src/app/AppNavigator.tsx]
import React, { useEffect } from 'react';
import {
  Linking,
  Platform,
  View,
  ActivityIndicator,
  Text,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { bootstrapRequested } from '@features/auth/store/authSlice';
import { importOnetapFile } from '@features/recording/utils/importOnetapFile';

const navigationRef = createNavigationContainerRef<RootStackParamList>();
import { SplashScreen } from '@features/auth/screens/SplashScreen';
import { LoginScreen } from '@features/auth/screens/LoginScreen';
import { RegisterScreen } from '@features/auth/screens/RegisterScreen';
import { RecordingScreen } from '@features/recording/screens/RecordingScreen';
import { TranscriptScreen } from '@features/transcript/screens/TranscriptScreen';
import { LibraryScreen } from '@features/library/screens/LibraryScreen';
import { PlayerScreen } from '@features/player/screens/PlayerScreen';
import { ProfileScreen } from '@features/auth/screens/ProfileScreen';
import type {
  RootStackParamList,
  MainTabsParamList,
} from '@typings/navigation.types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabsParamList>();

function MainTabs(): React.JSX.Element {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6200ea',
      }}
    >
      <Tab.Screen
        name="Recording"
        component={RecordingScreen}
        options={{
          tabBarLabel: 'Record',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <Icon name="microphone" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Library"
        component={LibraryScreen}
        options={{
          tabBarLabel: 'Library',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <Icon name="playlist-play" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <Icon name="account-circle-outline" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator(): React.JSX.Element {
  const { isBootstrapping, user } = useAppSelector(s => s.auth);
  const dispatch = useAppDispatch();
  // Global busy state — blocks tab navigation during transcription
  const transcriptStatus = useAppSelector(s => s.transcript.status);
  const recordingStatus = useAppSelector(s => s.recording.status);
  const isGlobalBusy =
    recordingStatus === 'processing' ||
    transcriptStatus === 'loading' ||
    transcriptStatus === 'transcribing' ||
    transcriptStatus === 'generating_story';
  // Ref so importFile always sees the latest user without re-registering listeners
  const userRef = React.useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  // Guard: getInitialURL must only be processed once even if effect re-runs
  const initialUrlHandled = React.useRef(false);
  // Tracks every URL already processed — prevents both getInitialURL + addEventListener
  // firing for the same intent (known Android behaviour on cold start)
  const processedUrlsRef = React.useRef(new Set<string>());

  // Bootstrap runs exactly once on app start — checks for a saved session token
  useEffect(() => {
    dispatch(bootstrapRequested());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle incoming .onetap file intents (Android VIEW action)
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const importFile = async (url: string | null): Promise<void> => {
      if (!url) return;
      // Skip duplicate — Android fires both getInitialURL and url event for the same intent
      if (processedUrlsRef.current.has(url)) return;
      processedUrlsRef.current.add(url);
      const lower = url.toLowerCase();
      if (
        !lower.includes('.onetap') &&
        !lower.startsWith('content://') &&
        !lower.startsWith('file://')
      )
        return;

      const result = await importOnetapFile(url, userRef.current?.id);
      if (result && navigationRef.isReady()) {
        navigationRef.navigate('Player', {
          recordingId: result.recordingId,
          isImported: true,
        });
      }
    };

    // getInitialURL: run only ONCE across all renders using the ref guard
    if (!initialUrlHandled.current) {
      initialUrlHandled.current = true;
      Linking.getInitialURL()
        .then(importFile)
        .catch(() => undefined);
    }

    // addEventListener handles files opened while app is already running
    const subscription = Linking.addEventListener('url', ({ url }) => {
      importFile(url).catch(() => undefined);
    });
    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {isBootstrapping ? (
            // Show splash only during initial session restore — never during login/register
            <Stack.Screen name="Splash" component={SplashScreen} />
          ) : (
            // App is always accessible — no auth gate at launch.
            // Login/Register are pushed onto the stack on demand (e.g. Share flow).
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} />
              <Stack.Screen
                name="Transcript"
                component={TranscriptScreen}
                options={{ headerShown: true, title: 'Transcript' }}
              />
              <Stack.Screen
                name="Player"
                component={PlayerScreen}
                options={{ headerShown: true, title: 'Player' }}
              />
              <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{ headerShown: true, title: 'Sign In' }}
              />
              <Stack.Screen
                name="Register"
                component={RegisterScreen}
                options={{ headerShown: true, title: 'Create Account' }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>

      {/* Global overlay — fades at status bar (top) and tab bar (bottom) */}
      {isGlobalBusy && (
        <LinearGradient
          colors={[
            'rgba(13,3,26,0)', // top: transparent — status bar shows through
            'rgba(13,3,26,0.92)', // upper-middle: opaque
            'rgba(13,3,26,0.92)', // lower-middle: opaque
            'rgba(13,3,26,0)', // bottom: transparent — tab bar shows through
          ]}
          locations={[0, 0.12, 0.88, 1]}
          style={overlayStyles.overlay}
        >
          <ActivityIndicator color="#c9b0f0" size="large" />
          <Text style={overlayStyles.label}>
            {transcriptStatus === 'generating_story'
              ? '\u2728 Generating story...'
              : '\uD83C\uDFA4 Transcribing audio...'}
          </Text>
        </LinearGradient>
      )}
    </>
  );
}

const overlayStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    zIndex: 9999,
    elevation: 99,
  },
  label: {
    color: '#c9b0f0',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
// ─────────────────────────────────────────────────────────────────────────────
