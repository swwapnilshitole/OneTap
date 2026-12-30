// [FILE: src/features/recording/screens/RecordingScreen.tsx]
import React, { useCallback } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  startRequested,
  stopRequested,
  cancelRequested,
  pauseRequested,
  resumeRequested,
  setLanguage,
  clearLastRecording,
} from '@features/recording/store/recordingSlice';
import { TapButton } from '@features/recording/components/TapButton';
import { WaveformVisualizer } from '@features/recording/components/WaveformVisualizer';
import { RecordingTimer } from '@features/recording/components/RecordingTimer';
import { LanguageSelectorSheet } from '@features/recording/components/LanguageSelectorSheet';
import { Toast, useToast } from '@shared/components/feedback/Toast';
import { ErrorBoundary } from '@shared/components/feedback/ErrorBoundary';
import { ROUTES } from '@shared/constants/routes';
import { loadPreferredLanguage, loadWakeWordEnabled } from '@services/storage/asyncStorageService';
import { getLanguageOption } from '@i18n/types';
import { useWakeWord } from '@features/recording/hooks/useWakeWord';
import type { SupportedLanguageCode } from '@i18n/types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { RootStackParamList, MainTabsParamList } from '@typings/navigation.types';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabsParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

/** Expanding ring that pulses outward from the mic button */
function PulseRing({
  delay,
  isRecording,
}: {
  delay: number;
  isRecording: boolean;
}): React.JSX.Element {
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    if (isRecording) {
      scale.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1.8, {
              duration: 1200,
              easing: Easing.out(Easing.ease),
            }),
            withTiming(0.6, { duration: 0 }),
          ),
          -1,
          false,
        ),
      );
      opacity.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(0.5, { duration: 200 }),
            withTiming(0, { duration: 1000, easing: Easing.out(Easing.ease) }),
          ),
          -1,
          false,
        ),
      );
    } else {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      scale.value = withTiming(0.6, { duration: 300 });
      opacity.value = withTiming(0, { duration: 300 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.pulseRing,
        style,
        isRecording ? styles.pulseRingRed : styles.pulseRingPurple,
      ]}
    />
  );
}

export function RecordingScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const { status, durationMs, metering, lastRecording, selectedLanguage } =
    useAppSelector(s => s.recording);
  const transcriptStatus = useAppSelector(s => s.transcript.status);
  const transcripts = useAppSelector(s => s.transcript.transcripts);
  const [toast, showToast, hideToast] = useToast();
  const lang = getLanguageOption(selectedLanguage);

  const isRecording = status === 'recording';
  const isPaused = status === 'paused';
  const isProcessing = status === 'processing';
  const isActiveSession = isRecording || isPaused;
  const isTranscribing =
    transcriptStatus === 'transcribing' ||
    transcriptStatus === 'generating_story' ||
    transcriptStatus === 'loading';
  const transcriptStageLabel =
    transcriptStatus === 'generating_story'
      ? '✨ Generating story...'
      : '🎙 Transcribing audio...';

  // True whenever the app is busy post-recording — no user interaction allowed
  const isBusy = isProcessing || isTranscribing;

  // Wake word — only active when idle, not recording, not busy
  const [wakeWordEnabled, setWakeWordEnabled] = React.useState(false);
  const wakeWordActive = wakeWordEnabled && status === 'idle' && !isBusy;
  useWakeWord({
    enabled: wakeWordActive,
    onWakeWord: useCallback(() => {
      // Navigate to the Recording tab first so the user can see the active recording
      navigation.navigate('Recording');
      dispatch(startRequested());
    }, [dispatch, navigation]),
  });

  const handleTap = useCallback((): void => {
    if (isActiveSession) {
      dispatch(stopRequested());
    } else if (!isBusy) {
      dispatch(startRequested());
    }
  }, [isActiveSession, isBusy, dispatch]);

  const handlePause = useCallback((): void => {
    dispatch(pauseRequested());
  }, [dispatch]);

  const handleResume = useCallback((): void => {
    dispatch(resumeRequested());
  }, [dispatch]);

  const handleDiscard = useCallback((): void => {
    dispatch(cancelRequested());
  }, [dispatch]);

  // Clear lastRecording each time this screen gains focus so language changes
  // or back-navigation don't re-trigger old transcript navigation
  useFocusEffect(
    React.useCallback(() => {
      dispatch(clearLastRecording());
    }, [dispatch]),
  );

  React.useEffect(() => {
    loadPreferredLanguage()
      .then(saved => {
        if (saved) {
          dispatch(setLanguage(saved as SupportedLanguageCode));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload the wake-word toggle every time this screen gains focus so that
  // changes made in ProfileScreen take effect without a full remount.
  useFocusEffect(
    React.useCallback(() => {
      loadWakeWordEnabled()
        .then(val => setWakeWordEnabled(val))
        .catch(() => {});
    }, []),
  );

  React.useEffect(() => {
    // Only navigate when the transcript for THIS specific recording is ready —
    // prevents premature navigation when status is 'success' from a prior recording
    if (
      transcriptStatus === 'success' &&
      lastRecording &&
      transcripts[lastRecording.id]
    ) {
      navigation.navigate(ROUTES.TRANSCRIPT as 'Transcript', {
        recordingId: lastRecording.id,
      });
    }
    if (transcriptStatus === 'error') {
      showToast(t('errors.transcriptionFailed'), 'error');
    }
    if (transcriptStatus === 'openai_not_configured') {
      showToast(t('errors.openaiNotConfigured'), 'info');
    }
  }, [transcriptStatus, transcripts, lastRecording, navigation, showToast, t]);

  return (
    <ErrorBoundary>
      <StatusBar barStyle="light-content" backgroundColor="#130524" />
      <SafeAreaView style={styles.container} edges={['bottom']}>
        {/* Top bar — language + branding */}
        <View style={styles.topBar}>
          <Text style={styles.appName}>OneTap</Text>
          <LanguageSelectorSheet />
        </View>

        {/* Tagline — hidden while transcription is in progress to avoid overlap */}
        <View style={styles.taglineArea}>
          {!isTranscribing && (
            <Text style={styles.tagline}>
              {isRecording
                ? t('recording.listening')
                : isPaused
                  ? t('recording.paused')
                  : isProcessing
                    ? t('recording.creatingStory')
                    : t('recording.tagline')}
            </Text>
          )}
          {isActiveSession && (
            <Text style={styles.langIndicator}>
              {lang.flag} {lang.name}
            </Text>
          )}
        </View>

        {/* Processing / transcribing banner — shown whenever busy post-recording */}
        {isTranscribing && !isRecording && !isBusy && (
          <View style={styles.transcribingBanner}>
            <ActivityIndicator color="#c9b0f0" size="small" />
            <Text style={styles.transcribingText}>{transcriptStageLabel}</Text>
          </View>
        )}

        {/* Button + rings */}
        <View style={styles.buttonArea}>
          <PulseRing delay={0} isRecording={isRecording} />
          <PulseRing delay={400} isRecording={isRecording} />
          <PulseRing delay={800} isRecording={isRecording} />

          <TapButton
            isRecording={isActiveSession}
            isDisabled={isBusy}
            onPress={handleTap}
          />
        </View>

        {/* Pause / Resume + Discard row — visible only during an active session */}
        {isActiveSession && (
          <View style={styles.pauseRow}>
            <TouchableOpacity
              style={styles.pauseBtn}
              onPress={isPaused ? handleResume : handlePause}
              accessibilityLabel={
                isPaused ? 'Resume recording' : 'Pause recording'
              }
            >
              <Text style={styles.pauseBtnText}>
                {isPaused ? '▶  Resume' : '⏸  Pause'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.discardBtn}
              onPress={handleDiscard}
              accessibilityLabel="Discard recording"
            >
              <Text style={styles.discardBtnText}>✕ Discard</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Timer / waveform */}
        <View style={styles.statusArea}>
          {isActiveSession ? (
            <>
              <RecordingTimer durationMs={durationMs} />
              {isRecording && <WaveformVisualizer metering={metering} />}
              {isPaused && <Text style={styles.pausedLabel}>⏸ Paused</Text>}
            </>
          ) : isProcessing && !isBusy ? (
            <Text style={styles.processingText}>{transcriptStageLabel}</Text>
          ) : (
            <Text style={styles.hintText}>{t('recording.tapToRecord')}</Text>
          )}
        </View>

        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const RING_SIZE = 220;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#130524',
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 52,
    paddingBottom: 8,
  },
  appName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
  taglineArea: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 16,
    gap: 6,
  },
  tagline: {
    fontSize: 18,
    color: '#c9b0f0',
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  langIndicator: {
    fontSize: 14,
    color: '#9b72d0',
  },
  buttonArea: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  pulseRing: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 2,
  },
  pulseRingPurple: { borderColor: '#9b59ff' },
  pulseRingRed: { borderColor: '#ff4444' },
  statusArea: {
    alignItems: 'center',
    marginTop: 48,
    gap: 16,
    minHeight: 80,
  },
  hintText: {
    fontSize: 15,
    color: '#7a5e9a',
    letterSpacing: 0.5,
  },
  processingText: {
    fontSize: 15,
    color: '#c9b0f0',
    letterSpacing: 0.5,
  },
  transcribingBanner: {
    position: 'absolute',
    top: 130,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(155,89,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(155,89,255,0.3)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  transcribingText: {
    fontSize: 14,
    color: '#c9b0f0',
    fontWeight: '500',
  },
  pauseRow: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseBtn: {
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#c9b0f0',
    backgroundColor: 'rgba(155,89,255,0.12)',
  },
  pauseBtnText: {
    color: '#c9b0f0',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  discardBtn: {
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#f44336',
    backgroundColor: 'rgba(244,67,54,0.10)',
  },
  discardBtnText: {
    color: '#f44336',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  pausedLabel: {
    fontSize: 14,
    color: '#c9b0f0',
    marginTop: 6,
    letterSpacing: 0.5,
  },
});
