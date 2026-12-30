package com.onetap

import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * WakeWordModule — exposes startListening / stopListening to React Native JS.
 *
 * When the wake phrase is detected by WakeWordForegroundService, this module
 * emits a "onWakeWord" event to the JS layer via DeviceEventEmitter.
 *
 * JS usage:
 *   import { NativeModules, NativeEventEmitter } from 'react-native';
 *   const { WakeWordModule } = NativeModules;
 *   const emitter = new NativeEventEmitter(WakeWordModule);
 *   emitter.addListener('onWakeWord', () => dispatch(startRequested()));
 *   WakeWordModule.startListening();
 *   WakeWordModule.stopListening();
 */
class WakeWordModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WakeWordModule"

    // Required for addListener / removeListeners (NativeEventEmitter)
    @ReactMethod fun addListener(eventName: String) {}
    @ReactMethod fun removeListeners(count: Int) {}

    @ReactMethod
    fun startListening(promise: Promise) {
        try {
            WakeWordForegroundService.onWakeWordDetected = {
                sendEvent("onWakeWord")
            }
            WakeWordForegroundService.start(reactContext)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("WAKE_WORD_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun stopListening(promise: Promise) {
        try {
            WakeWordForegroundService.onWakeWordDetected = null
            WakeWordForegroundService.stop(reactContext)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("WAKE_WORD_ERROR", e.message, e)
        }
    }

    /** Returns true if this app is already exempt from battery optimization. */
    @ReactMethod
    fun isBatteryOptimizationExempt(promise: Promise) {
        val pm = reactContext.getSystemService(android.content.Context.POWER_SERVICE) as PowerManager
        promise.resolve(pm.isIgnoringBatteryOptimizations(reactContext.packageName))
    }

    /**
     * Opens the system dialog that asks the user to exempt this app from
     * battery optimization. Works on all Android 6+ devices and OEM skins
     * (Samsung, Xiaomi, vivo, OPPO, etc.).
     */
    @ReactMethod
    fun openBatteryOptimizationRequest(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(null)
        } catch (e: Exception) {
            // Fallback: open the full battery optimization list
            try {
                val fallback = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(fallback)
                promise.resolve(null)
            } catch (e2: Exception) {
                promise.reject("ERROR", e2.message, e2)
            }
        }
    }

    private fun sendEvent(eventName: String) {
        // Guard: don't emit if the React instance has already been torn down
        // (e.g. app is being destroyed or React Native bridge is reloading).
        if (!reactContext.hasActiveReactInstance()) return
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, null)
    }
}
