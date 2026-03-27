package com.attendanceapp

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.os.ParcelUuid
import androidx.core.app.NotificationCompat
import java.util.UUID

/**
 * BeaconForegroundService — runs as an Android Foreground Service so the
 * BLE attendance beacon keeps broadcasting even after the admin closes the app.
 *
 * Lifecycle:
 *   start: BLEAdvertiserModule calls startForegroundService(ACTION_START, uuid)
 *   stop : BLEAdvertiserModule calls startService(ACTION_STOP) OR
 *          admin taps "Stop Beacon" in the persistent notification
 *
 * The companion object's `isRunning` flag lets BLEAdvertiserModule (and JS via
 * isAdvertising()) detect when the service was stopped externally (notification).
 */
class BeaconForegroundService : Service() {

    private var advertiser: BluetoothLeAdvertiser? = null
    private var advertiseCallback: AdvertiseCallback? = null

    companion object {
        const val ACTION_START = "com.attendanceapp.ACTION_START_BEACON"
        const val ACTION_STOP  = "com.attendanceapp.ACTION_STOP_BEACON"
        const val EXTRA_UUID   = "SERVICE_UUID"

        private const val CHANNEL_ID      = "beacon_service_channel"
        private const val NOTIFICATION_ID = 2001

        /** True while the service is actively advertising. Readable from JS via isAdvertising(). */
        @Volatile var isRunning: Boolean = false
            private set
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return when (intent?.action) {
            ACTION_START -> {
                val uuid = intent.getStringExtra(EXTRA_UUID)
                if (uuid != null) {
                    startForeground(NOTIFICATION_ID, buildNotification())
                    startBLEAdvertising(uuid)
                    isRunning = true
                }
                START_STICKY  // restart automatically if killed by OS
            }
            ACTION_STOP -> {
                stopBLEAdvertising()
                isRunning = false
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_REMOVE)
                } else {
                    @Suppress("DEPRECATION")
                    stopForeground(true)
                }
                stopSelf()
                START_NOT_STICKY
            }
            else -> START_NOT_STICKY
        }
    }

    // ── Notification ────────────────────────────────────────────────────────────

    private fun buildNotification(): Notification {
        // Create notification channel (required on Android 8+)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Attendance Beacon",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps the attendance beacon broadcasting in the background"
                setShowBadge(false)
            }
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(channel)
        }

        // Tap notification → open app
        val openPendingIntent = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // "Stop Beacon" action in notification
        val stopPendingIntent = PendingIntent.getService(
            this, 0,
            Intent(this, BeaconForegroundService::class.java).apply {
                action = ACTION_STOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Attendance Beacon Active")
            .setContentText("Broadcasting — employees can check in")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(openPendingIntent)
            .addAction(0, "Stop Beacon", stopPendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    // ── BLE advertising ─────────────────────────────────────────────────────────

    private fun startBLEAdvertising(serviceUuid: String) {
        try {
            val btManager = getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
            val adapter = btManager.adapter ?: run { stopSelf(); return }
            advertiser = adapter.bluetoothLeAdvertiser ?: run { stopSelf(); return }

            val settings = AdvertiseSettings.Builder()
                .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
                .setConnectable(false)
                .setTimeout(0)
                .build()

            val data = AdvertiseData.Builder()
                .addServiceUuid(ParcelUuid(UUID.fromString(serviceUuid)))
                .setIncludeDeviceName(false)
                .setIncludeTxPowerLevel(false)
                .build()

            advertiseCallback = object : AdvertiseCallback() {
                override fun onStartSuccess(settingsInEffect: AdvertiseSettings) {
                    // Successfully advertising
                }
                override fun onStartFailure(errorCode: Int) {
                    isRunning = false
                    stopSelf()
                }
            }

            advertiser!!.startAdvertising(settings, data, advertiseCallback!!)

        } catch (e: SecurityException) {
            isRunning = false
            stopSelf()
        } catch (e: Exception) {
            isRunning = false
            stopSelf()
        }
    }

    private fun stopBLEAdvertising() {
        try {
            advertiseCallback?.let { cb -> advertiser?.stopAdvertising(cb) }
        } catch (_: Exception) {}
        advertiseCallback = null
        advertiser = null
    }

    override fun onDestroy() {
        stopBLEAdvertising()
        isRunning = false
        super.onDestroy()
    }
}
