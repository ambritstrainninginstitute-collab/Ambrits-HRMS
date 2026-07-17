/**
 * BLEService — handles both sides of proximity attendance:
 *
 *  ADMIN SIDE  (beacon / peripheral)
 *    Android: calls the custom native BLEAdvertiserModule (Kotlin) to advertise
 *             the company-wide SERVICE_UUID so employee devices can detect it.
 *    iOS    : uses CBPeripheralManager via the same NativeModule bridge.
 *             (Requires the native iOS module — see ios/AttendanceApp/BLEAdvertiser.*)
 *
 *  EMPLOYEE SIDE (scanner / central)
 *    Both platforms: react-native-ble-plx scans for the SERVICE_UUID.
 *    When RSSI >= RSSI_THRESHOLD the device is considered "in range" and
 *    attendance is automatically marked (handled by AttendanceService).
 *
 *  Background scanning on Android is kept alive by react-native-background-actions
 *  which wraps a Foreground Service so the OS cannot kill it.
 *
 *  AUTO CHECKOUT:
 *    If no beacon is detected for 60 seconds while scanning, the `onBeaconLost`
 *    callback is fired so the caller (EmployeeDashboard) can trigger check-out.
 */

import { BleManager, State } from 'react-native-ble-plx';
import { NativeModules, Platform } from 'react-native';
import BackgroundService from 'react-native-background-actions';
import { check, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { firestore } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';
import { BLE_SERVICE_UUID, RSSI_THRESHOLD, SCAN_INTERVAL_MS, SCAN_DURATION_MS } from '../utils/constants';

const { BLEAdvertiser: AndroidBLEAdvertiser } = NativeModules;
let BLEAdvertiser = null;
try {
  if (Platform.OS === 'ios') {
    const { requireNativeModule } = require('expo');
    BLEAdvertiser = requireNativeModule('BLEAdvertiser');
  } else {
    BLEAdvertiser = AndroidBLEAdvertiser;
  }
} catch (e) {
  console.warn('[BLEService] Could not load BLEAdvertiser native module:', e);
}

const CLOUD_BEACON_DOC_ID = 'active';
const CLOUD_BEACON_HEARTBEAT_MS = 5000;
const BLUETOOTH_STATE_SETTLE_MS = 500;

// How long (ms) with no beacon detected before firing onBeaconLost (triggers auto-checkout)
const BEACON_LOST_TIMEOUT_MS = 30000;

class BLEService {
  constructor() {
    this._manager = null; // lazy — do NOT create BleManager at import time
    this.isScanning = false;
    this.isAdvertising = false;
    this.isCloudAdvertising = false;
    this.onDeviceFoundCallback = null;
    this.onBeaconLostCallback = null;
    this.lastSeenTimestamp = null;
    this.cloudBeaconHeartbeatTimer = null;
    this.cloudBeaconUnsubscribe = null;
  }

  // Lazily create the BleManager only when BLE is first needed
  get manager() {
    if (!this._manager) {
      try {
        this._manager = new BleManager();
      } catch (err) {
        console.error('[BLEService] Failed to create BleManager:', err);
        this._manager = null;
      }
    }
    return this._manager;
  }

  // ─────────────────────────────────────────────
  //  ADMIN — start / stop advertising
  // ─────────────────────────────────────────────

  async startAdvertising() {
    if (!BLEAdvertiser) {
      console.warn('BLEAdvertiser native module not available on this platform. Falling back to Firestore beacon presence for iPhone admin.');
      await this.startCloudAdvertising();
      return;
    }

    try {
      // Sync with native service state first to avoid stale JS flags.
      const running = await this.checkAdvertisingState();
      if (running) {
        this.isAdvertising = true;
        return;
      }
      await BLEAdvertiser.startAdvertising(BLE_SERVICE_UUID);
      this.isAdvertising = true;
      console.log('[BLE] Advertising started:', BLE_SERVICE_UUID);

      if (Platform.OS === 'android' && !BackgroundService.isRunning()) {
        try {
          const backgroundOptions = {
            taskName: 'AttendanceBeacon',
            taskTitle: 'Attendance Beacon Active',
            taskDesc: 'Broadcasting BLE beacon signals…',
            taskIcon: { name: 'ic_launcher', type: 'mipmap' },
            color: '#2563EB',
            parameters: {},
          };
          const notifStatus = await check(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
          const canShowNotif = notifStatus === RESULTS.GRANTED || notifStatus === RESULTS.UNAVAILABLE;
          if (canShowNotif) {
            await BackgroundService.start(this._dummyBackgroundLoop.bind(this), backgroundOptions);
            console.log('[BLE] Android background service started for beacon advertising.');
          }
        } catch (bgErr) {
          console.warn('[BLE] Failed to start background service for advertising:', bgErr);
        }
      }
    } catch (err) {
      console.error('[BLE] Advertising failed:', err);
      throw err;
    }
  }

  async stopAdvertising() {
    try {
      if (BLEAdvertiser) {
        // Always ask native side to stop; JS state may be stale.
        await BLEAdvertiser.stopAdvertising();
      }
      await this.stopCloudAdvertising();
      this.isAdvertising = false;
      console.log('[BLE] Advertising stopped.');

      if (Platform.OS === 'android' && !this.isScanning && BackgroundService.isRunning()) {
        try {
          await BackgroundService.stop();
          console.log('[BLE] Android background service stopped.');
        } catch (_) {}
      }
    } catch (err) {
      console.error('[BLE] Stop advertising error:', err);
    }
  }

  async startCloudAdvertising() {
    this.isCloudAdvertising = true;
    const beaconRef = firestore().collection(COLLECTIONS.BEACONS).doc(CLOUD_BEACON_DOC_ID);

    const publishState = async () => {
      try {
        await beaconRef.set({
          active: true,
          serviceUuid: BLE_SERVICE_UUID,
          mode: 'cloud',
          updatedAt: firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
      } catch (err) {
        console.warn('[BLE] Cloud beacon publish failed:', err?.message ?? err);
      }
    };

    await publishState();

    if (this.cloudBeaconHeartbeatTimer) {
      clearInterval(this.cloudBeaconHeartbeatTimer);
    }
    this.cloudBeaconHeartbeatTimer = setInterval(publishState, CLOUD_BEACON_HEARTBEAT_MS);
    this.isAdvertising = true;
    console.log('[BLE] Cloud beacon advertising started:', BLE_SERVICE_UUID);
  }

  async stopCloudAdvertising() {
    this.isCloudAdvertising = false;
    if (this.cloudBeaconHeartbeatTimer) {
      clearInterval(this.cloudBeaconHeartbeatTimer);
      this.cloudBeaconHeartbeatTimer = null;
    }

    try {
      await firestore().collection(COLLECTIONS.BEACONS).doc(CLOUD_BEACON_DOC_ID).set({
        active: false,
        serviceUuid: BLE_SERVICE_UUID,
        mode: 'cloud',
        updatedAt: firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    } catch (err) {
      console.warn('[BLE] Cloud beacon stop failed:', err?.message ?? err);
    }
  }

  /**
   * Checks the native Foreground Service to see if the beacon is actually running.
   * Use this on app resume to sync JS state when admin stopped the beacon via
   * the notification while the app was backgrounded.
   * Returns true if running, false otherwise.
   */
  async checkAdvertisingState() {
    if (this.isCloudAdvertising) {
      return true;
    }
    if (!BLEAdvertiser?.isAdvertising) return false;
    try {
      const running = await BLEAdvertiser.isAdvertising();
      this.isAdvertising = running;
      return running;
    } catch {
      return this.isAdvertising;
    }
  }

  // ─────────────────────────────────────────────
  //  EMPLOYEE — start / stop scanning
  // ─────────────────────────────────────────────

  /**
   * Start a foreground-service-backed BLE scan loop.
   * @param {Function} onDeviceFound  Called with (deviceId, rssi) when beacon detected.
   * @param {Function} [onBeaconLost] Called when beacon has not been seen for 60 s.
   */
  async startScanning(onDeviceFound, onBeaconLost) {
    if (this.isScanning) return;

    await this._ensureBluetoothReadyForScan();

    try {
      this.onDeviceFoundCallback = onDeviceFound;
      this.onBeaconLostCallback = onBeaconLost ?? null;
      this.lastSeenTimestamp = null;
      this.isScanning = true;

      this._startCloudBeaconMonitor();
      this._startScanLoop();

      if (Platform.OS === 'android') {
        try {
          const backgroundOptions = {
            taskName: 'AttendanceScan',
            taskTitle: 'Attendance App',
            taskDesc: 'Scanning for office proximity…',
            taskIcon: { name: 'ic_launcher', type: 'mipmap' },
            color: '#2563EB',
            parameters: {},
          };
          const notifStatus = await check(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
          const canShowNotif = notifStatus === RESULTS.GRANTED || notifStatus === RESULTS.UNAVAILABLE;

          if (canShowNotif) {
            await BackgroundService.start(this._dummyBackgroundLoop.bind(this), backgroundOptions);
            console.log('[BLE] Android background service started.');
          } else {
            console.warn('[BLE] Notifications denied — keeping foreground scan without background service.');
          }
        } catch (err) {
          console.warn('[BLE] Android background service fail; foreground scan will continue:', err);
        }
      }
      console.log('[BLE] Scanning started.');
    } catch (err) {
      this._stopCloudBeaconMonitor();
      this._stopScanLoop();
      this.isScanning = false;
      throw err;
    }
  }

  async stopScanning() {
    if (!this.isScanning) return;


    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }
    this.lastSeenTimestamp = null;

    this._stopCloudBeaconMonitor();
    this._stopScanLoop();

    try {
      this.manager.stopDeviceScan();
    } catch (_) {}

    if (Platform.OS === 'android') {
      try {
        await BackgroundService.stop();
      } catch (_) {}
    }
    this.isScanning = false;
    console.log('[BLE] Scanning stopped.');
  }

  // ─────────────────────────────────────────────
  //  Scan Loop (runs on main thread)
  // ─────────────────────────────────────────────

  _startScanLoop() {
    if (this.scanTimer) clearInterval(this.scanTimer);

    const runScanTick = async () => {
      if (!this.isScanning) return;

      if (this.isCloudActive) {
        this.lastSeenTimestamp = Date.now();
        this.onDeviceFoundCallback?.(`cloud:${BLE_SERVICE_UUID}`, -55);
      }

      await this._doScan();

      if (this.lastSeenTimestamp !== null) {
        const elapsed = Date.now() - this.lastSeenTimestamp;
        if (elapsed > BEACON_LOST_TIMEOUT_MS) {
          console.log('[BLE] Beacon lost — no signal for', Math.round(elapsed / 1000), 's');
          this.onBeaconLostCallback?.();
          this.lastSeenTimestamp = null;
        }
      }
    };

    this.scanTimer = setInterval(runScanTick, SCAN_INTERVAL_MS);
    runScanTick();
  }

  _stopScanLoop() {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
  }

  async _dummyBackgroundLoop() {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    while (BackgroundService.isRunning()) {
      await sleep(10000);
    }
  }

  async _getStableBluetoothState() {
    const mgr = this.manager;
    if (!mgr) return null;

    const readState = async () => {
      try {
        return await mgr.state();
      } catch (err) {
        console.warn('[BLEService] Bluetooth state read failed:', err);
        return null;
      }
    };

    let state = await readState();
    if (
      Platform.OS === 'ios' &&
      (state === State.Unknown || state === State.Resetting || state === null)
    ) {
      await new Promise(r => setTimeout(r, BLUETOOTH_STATE_SETTLE_MS));
      state = await readState();
    }
    return state;
  }

  async _ensureBluetoothReadyForScan() {
    const state = await this._getStableBluetoothState();

    if (state === State.PoweredOn) return;
    if (state === State.PoweredOff) {
      throw new Error('Bluetooth is powered off.');
    }
    if (state === State.Unauthorized) {
      throw new Error('Bluetooth permission is not authorized.');
    }
    if (state === State.Unsupported) {
      throw new Error('Bluetooth LE is not supported on this device.');
    }
    if (state === State.Resetting || state === State.Unknown || state === null) {
      throw new Error('Bluetooth is still initializing. Please try again.');
    }
    throw new Error(`Bluetooth is not ready for scanning. State: ${state}`);
  }

  _doScan() {
    return new Promise((resolve) => {
      try {
        const mgr = this.manager;
        if (!mgr) {
          console.warn('[BLEService] BleManager is not initialized.');
          resolve();
          return;
        }

        mgr.startDeviceScan(
          [BLE_SERVICE_UUID],
          { allowDuplicates: false },
          (error, device) => {
            try {
              if (error) {
                console.warn('[BLE] Scan error:', error.message);
                resolve();
                return;
              }

              if (device && device.rssi !== null && device.rssi >= RSSI_THRESHOLD) {
                console.log('[BLE] Beacon in range! RSSI:', device.rssi, 'Device:', device.id);

                this.lastSeenTimestamp = Date.now();

                if (this.onDeviceFoundCallback) {
                  this.onDeviceFoundCallback(device.id, device.rssi);
                }
              }
            } catch (innerErr) {
              console.error('[BLEService] Error in scan callback:', innerErr);
            }
          },
        );
      } catch (err) {
        console.error('[BLEService] startDeviceScan error:', err);
        resolve();
      }

      if (this.scanTimeout) clearTimeout(this.scanTimeout);
      this.scanTimeout = setTimeout(() => {
        try {
          const mgr = this._manager; // use backing field to prevent lazy recreation
          if (mgr) {
            mgr.stopDeviceScan();
          }
        } catch (_) {}
        this.scanTimeout = null;
        resolve();
      }, SCAN_DURATION_MS);
    });
  }

  _startCloudBeaconMonitor() {
    if (this.cloudBeaconUnsubscribe) return;

    this.cloudBeaconUnsubscribe = firestore()
      .collection(COLLECTIONS.BEACONS)
      .doc(CLOUD_BEACON_DOC_ID)
      .onSnapshot(
        (snap) => {
          if (!snap || !snap.exists) {
            this.isCloudActive = false;
            return;
          }
          const data = typeof snap.data === 'function' ? snap.data() : (snap.data || null);
          if (data?.active && data.serviceUuid === BLE_SERVICE_UUID) {
            this.isCloudActive = true;
            this.lastSeenTimestamp = Date.now();
            if (this.onDeviceFoundCallback) {
              this.onDeviceFoundCallback(`cloud:${BLE_SERVICE_UUID}`, -55);
            }
          } else {
            this.isCloudActive = false;
          }
        },
        (err) => {
          console.warn('[BLEService] Cloud beacon monitor error:', err);
          this.isCloudActive = false;
        },
      );
  }

  _stopCloudBeaconMonitor() {
    this.isCloudActive = false;
    if (this.cloudBeaconUnsubscribe) {
      this.cloudBeaconUnsubscribe();
      this.cloudBeaconUnsubscribe = null;
    }
  }

  // ─────────────────────────────────────────────
  //  Utility — check if beacon is currently in range
  // ─────────────────────────────────────────────

  /**
   * Re-registers the detection callbacks after the React component re-mounts
   * (e.g. app was brought back to foreground while scan was still running).
   * This keeps the foreground scan service alive without restarting it.
   */
  updateCallbacks(onDeviceFound, onBeaconLost) {
    this.onDeviceFoundCallback = onDeviceFound;
    this.onBeaconLostCallback  = onBeaconLost ?? null;
  }

  /**
   * Returns true only if scanning is active AND the beacon was seen within the
   * last scan cycle. This prevents stale RSSI values from appearing "in range"
   * after the admin turns off the beacon.
   */
  isBeaconInRange() {
    if (!this.isScanning) return false;
    if (this.lastSeenTimestamp === null) return false;
    const elapsed = Date.now() - this.lastSeenTimestamp;
    // Declare out-of-range after one full scan cycle (interval + duration = ~13 s).
    // This means within 13–15 s of the beacon going dark, status chips are disabled.
    return elapsed < (SCAN_INTERVAL_MS + SCAN_DURATION_MS);
  }

  // ─────────────────────────────────────────────
  //  Utility — check Bluetooth state
  // ─────────────────────────────────────────────

  async isBluetoothOn() {
    try {
      const state = await this._getStableBluetoothState();
      return state === State.PoweredOn;
    } catch (err) {
      console.warn('[BLEService] isBluetoothOn error:', err);
      return false;
    }
  }

  destroy() {
    this.isScanning = false;
    this._stopScanLoop();
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }


    if (this.cloudBeaconHeartbeatTimer) {
      clearInterval(this.cloudBeaconHeartbeatTimer);
      this.cloudBeaconHeartbeatTimer = null;
    }
    this._stopCloudBeaconMonitor();
    if (this._manager) {
      this._manager.destroy();
      this._manager = null;
    }
  }
}

export default new BLEService();
