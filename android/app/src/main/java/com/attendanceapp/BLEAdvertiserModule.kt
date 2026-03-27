package com.attendanceapp

import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * BLEAdvertiserModule — thin JS bridge that delegates all BLE advertising to
 * BeaconForegroundService so the beacon keeps broadcasting even after the admin
 * closes or backgrounds the app.
 *
 * JS usage (unchanged):
 *   NativeModules.BLEAdvertiser.startAdvertising(uuid)
 *   NativeModules.BLEAdvertiser.stopAdvertising()
 *   NativeModules.BLEAdvertiser.isAdvertising()  ← new: lets JS sync beacon state on resume
 */
class BLEAdvertiserModule(private val reactContext: ReactApplicationContext)
    : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BLEAdvertiser"

    @ReactMethod
    fun startAdvertising(serviceUuid: String, promise: Promise) {
        try {
            // Validate Bluetooth is on before starting the service
            val btManager = reactContext.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
            val adapter = btManager.adapter
            if (adapter == null || !adapter.isEnabled) {
                promise.reject("BT_DISABLED", "Bluetooth is not enabled on this device.")
                return
            }
            if (adapter.bluetoothLeAdvertiser == null) {
                promise.reject("NOT_SUPPORTED", "BLE advertising is not supported on this device.")
                return
            }

            val intent = Intent(reactContext, BeaconForegroundService::class.java).apply {
                action = BeaconForegroundService.ACTION_START
                putExtra(BeaconForegroundService.EXTRA_UUID, serviceUuid)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                reactContext.startForegroundService(intent)
            } else {
                reactContext.startService(intent)
            }
            promise.resolve("Beacon service started.")

        } catch (e: SecurityException) {
            promise.reject("PERMISSION_DENIED", "BLUETOOTH_ADVERTISE permission not granted: ${e.message}")
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun stopAdvertising(promise: Promise) {
        try {
            val intent = Intent(reactContext, BeaconForegroundService::class.java).apply {
                action = BeaconForegroundService.ACTION_STOP
            }
            reactContext.startService(intent)
            promise.resolve("Beacon service stopped.")
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    /**
     * Returns the live running state of the beacon service.
     * Call this on app resume to sync the JS beacon toggle if admin stopped
     * the beacon via the notification while the app was backgrounded.
     */
    @ReactMethod
    fun isAdvertising(promise: Promise) {
        promise.resolve(BeaconForegroundService.isRunning)
    }

    override fun invalidate() {
        // Intentionally do NOT stop the service here.
        // The Foreground Service runs independently of the React Native bridge
        // and should keep advertising even if the JS bridge is torn down.
        super.invalidate()
    }
}
