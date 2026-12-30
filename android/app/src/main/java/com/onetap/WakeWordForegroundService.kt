package com.onetap

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.media.AudioManager
import android.media.ToneGenerator
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * Foreground service that continuously listens for the "Hey OneTap" wake phrase
 * using Android's built-in SpeechRecognizer (no third-party SDK, no API key).
 *
 * When the wake phrase is detected it invokes [onWakeWordDetected] which
 * WakeWordModule forwards to the React Native JS layer as an event.
 *
 * SpeechRecognizer must be created and operated on a thread with a Looper.
 * We use the main looper for this — the service's own lifecycle methods run on
 * the main thread so this is safe and avoids HandlerThread complexity.
 */
class WakeWordForegroundService : Service(), RecognitionListener {

    companion object {
        private const val TAG = "WakeWord"

        /** Phrases that trigger recording — checked as substring (case-insensitive) */
        private val WAKE_PHRASES = listOf(
            // Canonical forms
            "hey onetap",
            "hey one tap",
            "hey on tap",
            "hey 1 tap",
            "hey won tap",
            "hey one top",
            "hey onto",
            "onetap",
            "one tap start",
            "one tap",
            "start recording",
            "start record",
            // Phonetic variants observed from this device's recognizer
            "heaven tab",
            "heaven tap",
            "haven tap",
            "haven't app",
            "haven't have",
            "havan tap",
            "havan tab",
            "hemant app",
            "heaven app",
        )
        private const val CHANNEL_ID = "wake_word_channel"
        private const val NOTIFICATION_ID = 2001

        /** Set by WakeWordModule before starting the service */
        @Volatile
        var onWakeWordDetected: (() -> Unit)? = null

        fun start(context: Context) {
            val intent = Intent(context, WakeWordForegroundService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, WakeWordForegroundService::class.java))
        }
    }

    private var speechRecognizer: SpeechRecognizer? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var active = false
    // Debounce: prevent partial+final double-trigger and rapid re-triggers
    @Volatile private var wakeTriggered = false

    // ── Lifecycle ─────────────────────────────────────────────────────────────

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification())
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        active = true
        wakeTriggered = false
        mainHandler.post { initRecognizer() }
        // START_STICKY: auto-restart if the system kills the process (e.g. low memory).
        // This does NOT restart the service after an explicit stopService() call from JS —
        // Android only retries on system-initiated kills, so the JS stop/start cycle is safe.
        return START_STICKY
    }

    override fun onDestroy() {
        active = false
        mainHandler.post {
            speechRecognizer?.destroy()
            speechRecognizer = null
        }
        super.onDestroy()
    }

    // ── SpeechRecognizer ──────────────────────────────────────────────────────

    private fun initRecognizer() {
        speechRecognizer?.destroy()
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this).also {
            it.setRecognitionListener(this)
        }
        startRecognizing()
    }

    private fun startRecognizing() {
        if (!active) return
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, packageName)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            // Keep the mic open for at least 12 s before timing out on no-match.
            // Without this, the recognizer cycles every ~6 s, causing the device
            // to play a microphone-access sound on each new session.
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 12000L)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 4000L)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L)
        }
        mainHandler.post { speechRecognizer?.startListening(intent) }
    }

    /** Check a list of strings for any wake phrase match */
    private fun containsWakePhrase(results: List<String>): Boolean =
        results.any { text -> WAKE_PHRASES.any { phrase -> text.lowercase().contains(phrase) } }

    // ── RecognitionListener ───────────────────────────────────────────────────

    override fun onResults(results: Bundle?) {
        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) ?: emptyList()
        Log.d(TAG, "onResults: ${matches.joinToString(" | ")}")
        if (containsWakePhrase(matches)) handleWakeWord("final")
        // Always restart the listen loop
        if (active) mainHandler.postDelayed({ startRecognizing() }, 300)
    }

    override fun onPartialResults(partialResults: Bundle?) {
        val partial = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) ?: return
        Log.d(TAG, "onPartialResults: ${partial.joinToString(" | ")}")
        if (containsWakePhrase(partial)) handleWakeWord("partial")
    }

    override fun onError(error: Int) {
        Log.d(TAG, "onError: $error")
        // Wait 3 s before restarting — gives an audible gap between mic-open events.
        // The device plays a notification sound each time the mic is accessed;
        // a longer gap makes this much less intrusive.
        if (active) mainHandler.postDelayed({ startRecognizing() }, 3000)
    }

    // Unused callbacks
    override fun onReadyForSpeech(params: Bundle?) {}
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(rmsdB: Float) {}
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onEvent(eventType: Int, params: Bundle?) {}

    /**
     * Debounced wake-word handler. Guards against partial+final double-firing
     * and rapid re-triggers within a 3-second window.
     */
    private fun handleWakeWord(source: String) {
        if (wakeTriggered) return
        wakeTriggered = true
        Log.d(TAG, "*** WAKE PHRASE DETECTED ($source) ***")
        playWakeBeep()
        // Only launch the app when it is NOT already in the foreground.
        // Calling startActivity() while the app is on-screen can disrupt the
        // JS bridge and swallow the onWakeWord event that starts recording.
        if (!isAppInForeground()) {
            val intent = packageManager.getLaunchIntentForPackage(packageName)
            intent?.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_SINGLE_TOP or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            )
            intent?.let { startActivity(it) }
        }
        onWakeWordDetected?.invoke()
        // Reset debounce after 3 s so the next legitimate wake word is accepted
        mainHandler.postDelayed({ wakeTriggered = false }, 3000)
    }

    /** True when this app's process is currently visible to the user */
    private fun isAppInForeground(): Boolean {
        val am = getSystemService(ACTIVITY_SERVICE) as ActivityManager
        val processes = am.runningAppProcesses ?: return false
        return processes.any {
            it.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND &&
            it.processName == packageName
        }
    }

    /** Play a short confirmation beep so the user knows the wake word was heard */
    private fun playWakeBeep() {
        try {
            val tg = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80)
            tg.startTone(ToneGenerator.TONE_PROP_BEEP, 200)
            mainHandler.postDelayed({ tg.release() }, 400)
        } catch (_: Exception) { /* ignore if audio unavailable */ }
    }

    // ── Notification ──────────────────────────────────────────────────────────

    private fun buildNotification(): Notification {
        val pendingIntent = PendingIntent.getActivity(
            this, 0,
            packageManager.getLaunchIntentForPackage(packageName),
            PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("OneTap is listening")
            .setContentText("Say \"Hey OneTap\" to start recording")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            // Show the notification immediately on Android 12+ without the 10-second delay
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Wake Word",
                NotificationManager.IMPORTANCE_LOW,
            ).apply { description = "Listens for Hey OneTap wake phrase" }
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }
}
