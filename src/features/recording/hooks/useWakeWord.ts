// [FILE: src/features/recording/hooks/useWakeWord.ts]
// Wake word detection using Android's built-in SpeechRecognizer via a custom
// native bridge (WakeWordModule.kt + WakeWordForegroundService.kt).
// No third-party SDK, no API key, no signup required.
// Trigger phrase: "Hey OneTap" (also detects "hey one tap", "onetap", etc.)
// Android only — no-op on iOS.
import { useEffect, useRef, useCallback } from 'react';
import { Platform, NativeModules, NativeEventEmitter } from 'react-native';

const { WakeWordModule } = NativeModules;

interface UseWakeWordOptions {
  /** Called when "Hey OneTap" (or a close variant) is detected */
  onWakeWord: () => void;
  /** Whether wake word listening is enabled (controlled by ProfileScreen toggle) */
  enabled: boolean;
}

/**
 * Manages the wake word foreground service lifecycle.
 * - Requests RECORD_AUDIO permission if not already granted
 * - Starts WakeWordForegroundService when enabled=true
 * - Stops it when enabled=false or component unmounts
 * - Subscribes to 'onWakeWord' native events and calls onWakeWord callback
 */
export function useWakeWord({ onWakeWord, enabled }: UseWakeWordOptions): void {
  // Always call hooks unconditionally (Rules of Hooks).
  // Platform/module checks are done inside each callback/effect body.

  // Keep callback ref fresh without restarting the service
  const onWakeWordRef = useRef(onWakeWord);
  useEffect(() => {
    onWakeWordRef.current = onWakeWord;
  }, [onWakeWord]);

  const startListening = useCallback(async () => {
    if (Platform.OS !== 'android' || !WakeWordModule) return;
    try {
      await WakeWordModule.startListening();
      console.log('[WakeWord] Service started — say "Hey OneTap" to begin recording');
    } catch (e) {
      console.error('[WakeWord] Failed to start:', e);
    }
  }, []);

  const stopListening = useCallback(async () => {
    if (Platform.OS !== 'android' || !WakeWordModule) return;
    try {
      await WakeWordModule.stopListening();
      console.log('[WakeWord] Service stopped');
    } catch (e) {
      console.error('[WakeWord] Failed to stop:', e);
    }
  }, []);

  useEffect(() => {
    // Guard inside the effect — not at the top of the hook — to comply with Rules of Hooks.
    // Also guards !enabled so the cleanup from the previous run (which calls stopListening)
    // is the only stop call; avoids the double-stop that occurred when enabled went false.
    if (Platform.OS !== 'android' || !WakeWordModule || !enabled) return;

    void startListening();

    // Subscribe to wake word events from the native service
    const emitter = new NativeEventEmitter(WakeWordModule);
    const subscription = emitter.addListener('onWakeWord', () => {
      console.log('[WakeWord] Wake word detected!');
      onWakeWordRef.current();
    });

    return () => {
      subscription.remove();
      void stopListening();
    };
  }, [enabled, startListening, stopListening]);
}
