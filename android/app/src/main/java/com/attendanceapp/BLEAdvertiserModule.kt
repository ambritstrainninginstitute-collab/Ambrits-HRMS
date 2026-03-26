package com.attendanceapp

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.content.Context
import android.os.Build
import android.os.ParcelUuid
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.UUID

/**
 * BLEAdvertiserModule — custom native module that wraps Android's
 * BluetoothLeAdvertiser so React Native JS code can call:
 *
 *   NativeModules.BLEAdvertiser.startAdvertising(uuid)
 *   NativeModules.BLEAdvertiser.stopAdvertising()
 *
 * This avoids any third-party npm BLE advertiser library and works reliably
 * on any React Native version.
 *
 * Required permissions in AndroidManifest.xml:
 *   BLUETOOTH_ADVERTISE (API 31+), BLUETOOTH_ADMIN (API <31)
 */
class BLEAdvertiserModule(private val reactContext: ReactApplicationContext)
    : ReactContextBaseJavaModule(reactContext) {

    private var advertiser: BluetoothLeAdvertiser? = null
    private var activeCallback: AdvertiseCallback? = null

    override fun getName(): String = "BLEAdvertiser"

    @ReactMethod
    fun startAdvertising(serviceUuid: String, promise: Promise) {
        try {
            val bluetoothManager =
                reactContext.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
            val adapter: BluetoothAdapter? = bluetoothManager.adapter

            if (adapter == null || !adapter.isEnabled) {
                promise.reject("BT_DISABLED", "Bluetooth is not enabled on this device.")
                return
            }

            advertiser = adapter.bluetoothLeAdvertiser
            if (advertiser == null) {
                promise.reject("NOT_SUPPORTED", "BLE advertising is not supported on this device.")
                return
            }

            val settings = AdvertiseSettings.Builder()
                .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
                .setConnectable(false)
                .setTimeout(0) // advertise indefinitely
                .build()

            val data = AdvertiseData.Builder()
                .addServiceUuid(ParcelUuid(UUID.fromString(serviceUuid)))
                .setIncludeDeviceName(false)
                .setIncludeTxPowerLevel(false)
                .build()

            activeCallback = object : AdvertiseCallback() {
                override fun onStartSuccess(settingsInEffect: AdvertiseSettings) {
                    promise.resolve("Advertising started for UUID: $serviceUuid")
                }

                override fun onStartFailure(errorCode: Int) {
                    val reason = when (errorCode) {
                        ADVERTISE_FAILED_ALREADY_STARTED    -> "Already started"
                        ADVERTISE_FAILED_DATA_TOO_LARGE     -> "Data too large"
                        ADVERTISE_FAILED_FEATURE_UNSUPPORTED-> "Feature unsupported"
                        ADVERTISE_FAILED_INTERNAL_ERROR     -> "Internal error"
                        ADVERTISE_FAILED_TOO_MANY_ADVERTISERS -> "Too many advertisers"
                        else -> "Unknown error ($errorCode)"
                    }
                    promise.reject("ADVERTISE_FAILED", reason)
                }
            }

            advertiser!!.startAdvertising(settings, data, activeCallback)

        } catch (e: SecurityException) {
            promise.reject("PERMISSION_DENIED", "BLUETOOTH_ADVERTISE permission not granted: ${e.message}")
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun stopAdvertising(promise: Promise) {
        try {
            activeCallback?.let { cb ->
                advertiser?.stopAdvertising(cb)
            }
            activeCallback = null
            advertiser = null
            promise.resolve("Advertising stopped.")
        } catch (e: SecurityException) {
            promise.reject("PERMISSION_DENIED", e.message)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    override fun invalidate() {
        activeCallback?.let { cb ->
            try { advertiser?.stopAdvertising(cb) } catch (_: Exception) {}
        }
        super.invalidate()
    }
}
