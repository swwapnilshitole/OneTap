package com.onetap

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise

/**
 * WakeLockModule — starts/stops RecordingForegroundService which holds both
 * a PARTIAL_WAKE_LOCK and a foreground-service notification.
 *
 * Using a foreground service (instead of a bare WakeLock) is the only reliable
 * way to survive screen-off on Android 8+ and on MIUI / OxygenOS devices whose
 * battery optimisers aggressively kill background processes.
 *
 * JS usage:
 *   import { NativeModules } from 'react-native';
 *   NativeModules.WakeLockModule.acquire();
 *   NativeModules.WakeLockModule.release();
 */
class WakeLockModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WakeLockModule"

    @ReactMethod
    fun acquire(promise: Promise) {
        try {
            RecordingForegroundService.start(reactContext)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("WAKE_LOCK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun release(promise: Promise) {
        try {
            RecordingForegroundService.stop(reactContext)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("WAKE_LOCK_ERROR", e.message, e)
        }
    }
}

