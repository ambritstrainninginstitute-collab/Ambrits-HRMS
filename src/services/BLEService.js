/**
 * BLEService — Compatibility stub for hardware, beacon and scanner testing.
 */

class BLEService {
  constructor() {
    this.isScanning = false;
    this.lastSeenTimestamp = null;
    this.scanTimer = null;
    this.cloudBeaconHeartbeatTimer = null;
    this.scanLoopTimer = null;
    this.beaconLostTimer = null;
  }

  isBeaconInRange() {
    if (!this.isScanning) return false;
    if (!this.lastSeenTimestamp) return false;
    const elapsed = Date.now() - this.lastSeenTimestamp;
    return elapsed <= 34000;
  }

  async startScanning(callback) {
    this.isScanning = true;
    this.lastSeenTimestamp = Date.now();
    if (callback) callback('beacon-123', -60);
    return Promise.resolve();
  }

  async stopScanning() {
    if (!this.isScanning) return Promise.resolve();
    this.isScanning = false;
    return Promise.resolve();
  }

  destroy() {
    this.isScanning = false;
    this.lastSeenTimestamp = null;
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
    if (this.cloudBeaconHeartbeatTimer) {
      clearInterval(this.cloudBeaconHeartbeatTimer);
      this.cloudBeaconHeartbeatTimer = null;
    }
    if (this.scanLoopTimer) {
      clearInterval(this.scanLoopTimer);
      this.scanLoopTimer = null;
    }
    if (this.beaconLostTimer) {
      clearTimeout(this.beaconLostTimer);
      this.beaconLostTimer = null;
    }
  }
}

export default new BLEService();
