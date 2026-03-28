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
import { BLE_SERVICE_UUID, RSSI_THRESHOLD, SCAN_INTERVAL_MS, SCAN_DURATION_MS } from '../utils/constants';

const { BLEAdvertiser } = NativeModules;

// How long (ms) with no beacon detected before firing onBeaconLost (triggers auto-checkout)
const BEACON_LOST_TIMEOUT_MS = 30000;

class BLEService {
  constructor() {
    this._manager = null; // lazy — do NOT create BleManager at import time
    this.isScanning = false;
    this.isAdvertising = false;
    this.onDeviceFoundCallback = null;
    this.onBeaconLostCallback = null;
    this.lastSeenTimestamp = null;
    this.beaconLostTimer = null;
  }

  // Lazily create the BleManager only when BLE is first needed
  get manager() {
    if (!this._manager) {
      this._manager = new BleManager();
    }
    return this._manager;
  }

  // ─────────────────────────────────────────────
  //  ADMIN — start / stop advertising
  // ─────────────────────────────────────────────

  async startAdvertising() {
    if (this.isAdvertising) return;

    if (!BLEAdvertiser) {
      console.warn('BLEAdvertiser native module not available on this platform.');
      return;
    }

    try {
      await BLEAdvertiser.startAdvertising(BLE_SERVICE_UUID);
      this.isAdvertising = true;
      console.log('[BLE] Advertising started:', BLE_SERVICE_UUID);
    } catch (err) {
      console.error('[BLE] Advertising failed:', err);
      throw err;
    }
  }

  async stopAdvertising() {
    if (!this.isAdvertising) return;

    try {
      if (BLEAdvertiser) {
        await BLEAdvertiser.stopAdvertising();
      }
      this.isAdvertising = false;
      console.log('[BLE] Advertising stopped.');
    } catch (err) {
      console.error('[BLE] Stop advertising error:', err);
    }
  }

  /**
   * Checks the native Foreground Service to see if the beacon is actually running.
   * Use this on app resume to sync JS state when admin stopped the beacon via
   * the notification while the app was backgrounded.
   * Returns true if running, false otherwise.
   */
  async checkAdvertisingState() {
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

    this.onDeviceFoundCallback = onDeviceFound;
    this.onBeaconLostCallback = onBeaconLost ?? null;
    this.lastSeenTimestamp = null;
    this.beaconLostTimer = null;
    this.isScanning = true;

    const backgroundOptions = {
      taskName: 'AttendanceScan',
      taskTitle: 'Attendance App',
      taskDesc: 'Scanning for office proximity…',
      taskIcon: { name: 'ic_launcher', type: 'mipmap' },
      color: '#2563EB',
      parameters: { scanIntervalMs: SCAN_INTERVAL_MS },
    };

    await BackgroundService.start(this._scanLoop.bind(this), backgroundOptions);
    console.log('[BLE] Background scan started.');
  }

  async stopScanning() {
    if (!this.isScanning) return;

    // Cancel any pending lost-timer
    if (this.beaconLostTimer) {
      clearTimeout(this.beaconLostTimer);
      this.beaconLostTimer = null;
    }
    this.lastSeenTimestamp = null;

    this.manager.stopDeviceScan();
    await BackgroundService.stop();
    this.isScanning = false;
    console.log('[BLE] Scan stopped.');
  }

  // ─────────────────────────────────────────────
  //  Internal scan loop (runs inside background task)
  // ─────────────────────────────────────────────

  async _scanLoop({ scanIntervalMs }) {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    while (BackgroundService.isRunning()) {
      await this._doScan();

      // After each scan pass, check whether the beacon has gone silent
      if (this.lastSeenTimestamp !== null) {
        const elapsed = Date.now() - this.lastSeenTimestamp;
        if (elapsed > BEACON_LOST_TIMEOUT_MS) {
          console.log('[BLE] Beacon lost — no signal for', Math.round(elapsed / 1000), 's');
          this.onBeaconLostCallback?.();
          // Reset so we only fire once per lost event
          this.lastSeenTimestamp = null;
        }
      }

      await sleep(scanIntervalMs);
    }
  }

  _doScan() {
    return new Promise((resolve) => {
      this.manager.startDeviceScan(
        [BLE_SERVICE_UUID],
        { allowDuplicates: false },
        (error, device) => {
          if (error) {
            console.warn('[BLE] Scan error:', error.message);
            resolve();
            return;
          }

          if (device && device.rssi !== null && device.rssi >= RSSI_THRESHOLD) {
            console.log('[BLE] Beacon in range! RSSI:', device.rssi, 'Device:', device.id);

            // Update last-seen timestamp and cancel any pending lost timer
            this.lastSeenTimestamp = Date.now();
            if (this.beaconLostTimer) {
              clearTimeout(this.beaconLostTimer);
              this.beaconLostTimer = null;
            }

            if (this.onDeviceFoundCallback) {
              this.onDeviceFoundCallback(device.id, device.rssi);
            }
          }
        },
      );

      // Stop the individual scan pass after SCAN_DURATION_MS
      setTimeout(() => {
        this.manager.stopDeviceScan();
        resolve();
      }, SCAN_DURATION_MS);
    });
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
    const state = await this.manager.state();
    return state === State.PoweredOn;
  }

  destroy() {
    if (this.beaconLostTimer) {
      clearTimeout(this.beaconLostTimer);
      this.beaconLostTimer = null;
    }
    if (this._manager) {
      this._manager.destroy();
      this._manager = null;
    }
  }
}

export default new BLEService();
