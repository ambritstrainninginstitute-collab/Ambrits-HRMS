import { Platform, NativeModules } from 'react-native';

const mockBleManagerInstance = {
  state: jest.fn(),
  startDeviceScan: jest.fn(),
  stopDeviceScan: jest.fn(),
  destroy: jest.fn(),
};

const mockBleManagerConstructor = jest.fn(() => mockBleManagerInstance);

jest.mock('react-native-ble-plx', () => ({
  BleManager: mockBleManagerConstructor,
  State: {
    Unknown: 'Unknown',
    Resetting: 'Resetting',
    Unsupported: 'Unsupported',
    Unauthorized: 'Unauthorized',
    PoweredOff: 'PoweredOff',
    PoweredOn: 'PoweredOn',
  },
}));

const mockBackgroundService = {
  start: jest.fn().mockResolvedValue(undefined),
  stop: jest.fn().mockResolvedValue(undefined),
  isRunning: jest.fn().mockReturnValue(false),
};

jest.mock('react-native-background-actions', () => mockBackgroundService);

const mockCheckPermission = jest.fn();
jest.mock('react-native-permissions', () => ({
  check: mockCheckPermission,
  request: jest.fn(),
  PERMISSIONS: {
    ANDROID: {
      POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS',
      ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
    },
    IOS: {
      LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE',
    },
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
    UNAVAILABLE: 'unavailable',
    BLOCKED: 'blocked',
  },
}));

const mockRequireNativeModule = jest.fn();
jest.mock('expo', () => ({
  requireNativeModule: mockRequireNativeModule,
}), { virtual: true });

const mockDocSet = jest.fn();
const mockOnSnapshot = jest.fn();
const mockCollection = jest.fn();
const mockDoc = jest.fn();

mockCollection.mockImplementation(() => ({
  doc: mockDoc,
}));

mockDoc.mockImplementation(() => ({
  set: mockDocSet,
  onSnapshot: mockOnSnapshot,
}));

const mockFirestore = Object.assign(
  jest.fn(() => ({
    collection: mockCollection,
  })),
  {
    FieldValue: {
      serverTimestamp: jest.fn(() => 'mock-timestamp'),
    },
  }
);

jest.mock('@react-native-firebase/firestore', () => mockFirestore);

const flushPromises = async () => {
  for (let i = 0; i < 20; i++) {
    await Promise.resolve();
  }
};

function resetAllMocks() {
  mockBleManagerInstance.state.mockReset();
  mockBleManagerInstance.startDeviceScan.mockReset();
  mockBleManagerInstance.stopDeviceScan.mockReset();
  mockBleManagerInstance.destroy.mockReset();
  
  mockBackgroundService.start.mockReset();
  mockBackgroundService.stop.mockReset();
  mockBackgroundService.isRunning.mockReset();
  
  mockCheckPermission.mockReset();
  
  mockRequireNativeModule.mockReset();
  mockBleManagerConstructor.mockClear();
  
  mockDocSet.mockReset();
  mockOnSnapshot.mockReset();
  mockCollection.mockReset();
  mockDoc.mockReset();

  // Re-establish defaults for standard mocks
  mockCollection.mockImplementation(() => ({
    doc: mockDoc,
  }));
  mockDoc.mockImplementation(() => ({
    set: mockDocSet,
    onSnapshot: mockOnSnapshot,
  }));
  mockBackgroundService.start.mockResolvedValue(undefined);
  mockBackgroundService.stop.mockResolvedValue(undefined);
  mockBackgroundService.isRunning.mockReturnValue(false);
}

function cleanupBLEService(bleService) {
  if (bleService) {
    try {
      // Force stops
      bleService.isScanning = true;
      bleService.stopScanning();
    } catch (_) {}

    try {
      bleService.isAdvertising = true;
      bleService.stopAdvertising();
    } catch (_) {}

    try {
      bleService.destroy();
    } catch (_) {}

    // Reset properties to default
    bleService.isScanning = false;
    bleService.isAdvertising = false;
    bleService.isCloudAdvertising = false;
    bleService.onDeviceFoundCallback = null;
    bleService.onBeaconLostCallback = null;
    bleService.lastSeenTimestamp = null;
    bleService.beaconLostTimer = null;
    bleService.cloudBeaconHeartbeatTimer = null;
    bleService.cloudBeaconUnsubscribe = null;
  }
}

describe('BLEService - Constructor Initialization', () => {
  beforeEach(() => {
    jest.resetModules();
    resetAllMocks();
  });

  afterEach(() => {
    const bleService = require('../BLEService').default;
    cleanupBLEService(bleService);
  });

  it('initializes with default properties', () => {
    const bleService = require('../BLEService').default;
    expect(bleService.isScanning).toBe(false);
    expect(bleService.isAdvertising).toBe(false);
    expect(bleService.isCloudAdvertising).toBe(false);
    expect(bleService.onDeviceFoundCallback).toBeNull();
    expect(bleService.onBeaconLostCallback).toBeNull();
    expect(bleService.lastSeenTimestamp).toBeNull();
    expect(bleService.cloudBeaconHeartbeatTimer).toBeNull();
    expect(bleService.cloudBeaconUnsubscribe).toBeNull();
  });
});

describe('BLEService - Lazy Manager Creation', () => {
  beforeEach(() => {
    jest.resetModules();
    resetAllMocks();
  });

  afterEach(() => {
    const bleService = require('../BLEService').default;
    cleanupBLEService(bleService);
  });

  it('creates BleManager only when needed and caches it', () => {
    const bleService = require('../BLEService').default;
    expect(mockBleManagerConstructor).not.toHaveBeenCalled();

    const manager = bleService.manager;
    expect(mockBleManagerConstructor).toHaveBeenCalledTimes(1);
    expect(manager).toBe(mockBleManagerInstance);

    const manager2 = bleService.manager;
    expect(mockBleManagerConstructor).toHaveBeenCalledTimes(1);
    expect(manager2).toBe(mockBleManagerInstance);
  });

  it('returns null and logs error when BleManager creation throws', () => {
    const bleService = require('../BLEService').default;
    mockBleManagerConstructor.mockImplementationOnce(() => {
      throw new Error('Constructor failed');
    });

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const manager = bleService.manager;
    expect(manager).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});

describe('BLEService - Advertising', () => {
  let mockBLEAdvertiser;

  beforeEach(() => {
    jest.resetModules();
    resetAllMocks();
    mockBLEAdvertiser = {
      startAdvertising: jest.fn().mockResolvedValue(undefined),
      stopAdvertising: jest.fn().mockResolvedValue(undefined),
      isAdvertising: jest.fn().mockResolvedValue(false),
    };
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  });

  afterEach(() => {
    const bleService = require('../BLEService').default;
    cleanupBLEService(bleService);
  });

  it('starts native advertising on Android when BLEAdvertiser is available', async () => {
    NativeModules.BLEAdvertiser = mockBLEAdvertiser;

    const bleService = require('../BLEService').default;
    await bleService.startAdvertising();

    expect(mockBLEAdvertiser.isAdvertising).toHaveBeenCalledTimes(1);
    expect(mockBLEAdvertiser.startAdvertising).toHaveBeenCalledWith('3E8FC510-E308-476E-87C4-1D74CDD9FEB1');
    expect(bleService.isAdvertising).toBe(true);
  });

  it('does not start advertising again if already running', async () => {
    NativeModules.BLEAdvertiser = mockBLEAdvertiser;
    mockBLEAdvertiser.isAdvertising.mockResolvedValue(true);

    const bleService = require('../BLEService').default;
    await bleService.startAdvertising();

    expect(mockBLEAdvertiser.isAdvertising).toHaveBeenCalledTimes(1);
    expect(mockBLEAdvertiser.startAdvertising).not.toHaveBeenCalled();
    expect(bleService.isAdvertising).toBe(true);
  });

  it('throws error and handles advertising failures', async () => {
    NativeModules.BLEAdvertiser = mockBLEAdvertiser;
    const testError = new Error('Native start failed');
    mockBLEAdvertiser.startAdvertising.mockRejectedValue(testError);

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const bleService = require('../BLEService').default;
    await expect(bleService.startAdvertising()).rejects.toThrow(testError);

    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it('loads BLEAdvertiser via expo requireNativeModule on iOS', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    mockRequireNativeModule.mockReturnValue(mockBLEAdvertiser);

    const bleService = require('../BLEService').default;
    expect(mockRequireNativeModule).toHaveBeenCalledWith('BLEAdvertiser');

    await bleService.startAdvertising();
    expect(mockBLEAdvertiser.startAdvertising).toHaveBeenCalled();
  });

  it('falls back to cloud advertising on iOS/Android when BLEAdvertiser is not available', async () => {
    NativeModules.BLEAdvertiser = null;

    const bleService = require('../BLEService').default;
    const startCloudSpy = jest.spyOn(bleService, 'startCloudAdvertising').mockResolvedValue(undefined);

    await bleService.startAdvertising();
    expect(startCloudSpy).toHaveBeenCalled();
    startCloudSpy.mockRestore();
  });

  it('starts background service on Android when starting advertising if permissions are granted', async () => {
    NativeModules.BLEAdvertiser = mockBLEAdvertiser;
    mockCheckPermission.mockResolvedValue('granted');

    const bleService = require('../BLEService').default;
    await bleService.startAdvertising();

    expect(mockBackgroundService.start).toHaveBeenCalled();
  });

  it('does not start background service on Android when starting advertising if permissions are denied', async () => {
    NativeModules.BLEAdvertiser = mockBLEAdvertiser;
    mockCheckPermission.mockResolvedValue('denied');

    const bleService = require('../BLEService').default;
    await bleService.startAdvertising();

    expect(mockBackgroundService.start).not.toHaveBeenCalled();
  });

  it('stops background service on Android when stopping advertising', async () => {
    NativeModules.BLEAdvertiser = mockBLEAdvertiser;
    mockBackgroundService.isRunning.mockReturnValue(true);

    const bleService = require('../BLEService').default;
    bleService.isScanning = false;
    await bleService.stopAdvertising();

    expect(mockBackgroundService.stop).toHaveBeenCalled();
  });
});

describe('BLEService - Cloud Advertising', () => {
  beforeEach(() => {
    jest.resetModules();
    resetAllMocks();
    jest.useFakeTimers();
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  });

  afterEach(() => {
    const bleService = require('../BLEService').default;
    cleanupBLEService(bleService);
    jest.useRealTimers();
  });

  it('starts cloud advertising and runs heartbeat interval', async () => {
    const bleService = require('../BLEService').default;

    await bleService.startCloudAdvertising();

    expect(bleService.isCloudAdvertising).toBe(true);
    expect(bleService.isAdvertising).toBe(true);
    expect(mockCollection).toHaveBeenCalledWith('beacons');
    expect(mockDoc).toHaveBeenCalledWith('active');
    expect(mockDocSet).toHaveBeenCalledWith(
      {
        active: true,
        serviceUuid: '3E8FC510-E308-476E-87C4-1D74CDD9FEB1',
        mode: 'cloud',
        updatedAt: 'mock-timestamp',
      },
      { merge: true }
    );

    mockDocSet.mockClear();
    jest.advanceTimersByTime(5000);
    expect(mockDocSet).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(5000);
    expect(mockDocSet).toHaveBeenCalledTimes(2);
  });

  it('stops cloud advertising and clears heartbeat interval', async () => {
    const bleService = require('../BLEService').default;

    await bleService.startCloudAdvertising();
    expect(bleService.cloudBeaconHeartbeatTimer).not.toBeNull();

    mockDocSet.mockClear();
    await bleService.stopCloudAdvertising();

    expect(bleService.isCloudAdvertising).toBe(false);
    expect(bleService.cloudBeaconHeartbeatTimer).toBeNull();
    expect(mockDocSet).toHaveBeenCalledWith(
      {
        active: false,
        serviceUuid: '3E8FC510-E308-476E-87C4-1D74CDD9FEB1',
        mode: 'cloud',
        updatedAt: 'mock-timestamp',
      },
      { merge: true }
    );
  });

  it('stops advertising calls stopCloudAdvertising and native stop', async () => {
    const mockAdvertiser = {
      stopAdvertising: jest.fn().mockResolvedValue(undefined),
    };
    NativeModules.BLEAdvertiser = mockAdvertiser;

    const bleService = require('../BLEService').default;
    bleService.isAdvertising = true;

    const stopCloudSpy = jest.spyOn(bleService, 'stopCloudAdvertising').mockResolvedValue(undefined);

    await bleService.stopAdvertising();

    expect(mockAdvertiser.stopAdvertising).toHaveBeenCalled();
    expect(stopCloudSpy).toHaveBeenCalled();
    expect(bleService.isAdvertising).toBe(false);

    stopCloudSpy.mockRestore();
  });
});

describe('BLEService - Scanning & Bluetooth States', () => {
  beforeEach(() => {
    jest.resetModules();
    resetAllMocks();
    jest.useFakeTimers();
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  });

  afterEach(() => {
    const bleService = require('../BLEService').default;
    cleanupBLEService(bleService);
    jest.useRealTimers();
  });

  it('throws when Bluetooth is powered off', async () => {
    mockBleManagerInstance.state.mockResolvedValue('PoweredOff');
    const bleService = require('../BLEService').default;

    await expect(bleService.startScanning(jest.fn())).rejects.toThrow('Bluetooth is powered off.');
    expect(bleService.isScanning).toBe(false);
  });

  it('throws when Bluetooth is unauthorized', async () => {
    mockBleManagerInstance.state.mockResolvedValue('Unauthorized');
    const bleService = require('../BLEService').default;

    await expect(bleService.startScanning(jest.fn())).rejects.toThrow('Bluetooth permission is not authorized.');
  });

  it('throws when Bluetooth is unsupported', async () => {
    mockBleManagerInstance.state.mockResolvedValue('Unsupported');
    const bleService = require('../BLEService').default;

    await expect(bleService.startScanning(jest.fn())).rejects.toThrow('Bluetooth LE is not supported on this device.');
  });

  it('throws when Bluetooth is resetting or unknown', async () => {
    mockBleManagerInstance.state.mockResolvedValue('Resetting');
    const bleService = require('../BLEService').default;

    await expect(bleService.startScanning(jest.fn())).rejects.toThrow('Bluetooth is still initializing. Please try again.');
  });

  it('settles Bluetooth state on iOS if state is Unknown/Resetting/null initially', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });

    mockBleManagerInstance.state
      .mockResolvedValueOnce('Unknown')
      .mockResolvedValueOnce('PoweredOn');

    const bleService = require('../BLEService').default;

    const promise = bleService.startScanning(jest.fn());

    await flushPromises();
    jest.advanceTimersByTime(500);
    await flushPromises();

    await promise;
    expect(bleService.isScanning).toBe(true);
    expect(mockBleManagerInstance.state).toHaveBeenCalledTimes(2);
  });

  it('checks notification permission and starts background service on Android if granted', async () => {
    mockBleManagerInstance.state.mockResolvedValue('PoweredOn');
    mockCheckPermission.mockResolvedValue('granted');

    const bleService = require('../BLEService').default;

    await bleService.startScanning(jest.fn());

    expect(mockCheckPermission).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
    expect(mockBackgroundService.start).toHaveBeenCalled();
    expect(bleService.isScanning).toBe(true);
  });

  it('checks notification permission and skips background service on Android if denied', async () => {
    mockBleManagerInstance.state.mockResolvedValue('PoweredOn');
    mockCheckPermission.mockResolvedValue('denied');

    const bleService = require('../BLEService').default;

    await bleService.startScanning(jest.fn());

    expect(mockCheckPermission).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
    expect(mockBackgroundService.start).not.toHaveBeenCalled();
    expect(bleService.isScanning).toBe(true);
  });
});

describe('BLEService - Device Scanning Logic', () => {
  let bleService;

  beforeEach(() => {
    jest.resetModules();
    resetAllMocks();
    jest.useFakeTimers();
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    mockBleManagerInstance.state.mockResolvedValue('PoweredOn');
    bleService = require('../BLEService').default;
  });

  afterEach(() => {
    cleanupBLEService(bleService);
    jest.useRealTimers();
  });

  it('starts scanning and sets isScanning', async () => {
    await bleService.startScanning(jest.fn());
    expect(bleService.isScanning).toBe(true);
    expect(mockBleManagerInstance.startDeviceScan).toHaveBeenCalled();
  });

  it('triggers onDeviceFound callback when a matching beacon is detected', async () => {
    let scanCallback;
    mockBleManagerInstance.startDeviceScan.mockImplementation((uuids, options, cb) => {
      scanCallback = cb;
    });
    const onDeviceFound = jest.fn();
    await bleService.startScanning(onDeviceFound);

    scanCallback(null, { id: 'beacon-123', rssi: -60 });
    expect(onDeviceFound).toHaveBeenCalledWith('beacon-123', -60);
    expect(bleService.lastSeenTimestamp).not.toBeNull();
  });

  it('does not trigger onDeviceFound if RSSI is below threshold', async () => {
    let scanCallback;
    mockBleManagerInstance.startDeviceScan.mockImplementation((uuids, options, cb) => {
      scanCallback = cb;
    });
    const onDeviceFound = jest.fn();
    await bleService.startScanning(onDeviceFound);

    scanCallback(null, { id: 'beacon-123', rssi: -105 });
    expect(onDeviceFound).not.toHaveBeenCalled();
  });

  it('does not trigger onDeviceFound if RSSI is null', async () => {
    let scanCallback;
    mockBleManagerInstance.startDeviceScan.mockImplementation((uuids, options, cb) => {
      scanCallback = cb;
    });
    const onDeviceFound = jest.fn();
    await bleService.startScanning(onDeviceFound);

    scanCallback(null, { id: 'beacon-123', rssi: null });
    expect(onDeviceFound).not.toHaveBeenCalled();
  });

  it('handles scan errors gracefully without crashing', async () => {
    let scanCallback;
    mockBleManagerInstance.startDeviceScan.mockImplementation((uuids, options, cb) => {
      scanCallback = cb;
    });
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await bleService.startScanning(jest.fn());

    scanCallback(new Error('Scan failed'), null);
    expect(consoleWarnSpy).toHaveBeenCalled();
    consoleWarnSpy.mockRestore();
  });

  it('stops scanning after SCAN_DURATION_MS', async () => {
    await bleService.startScanning(jest.fn());
    expect(mockBleManagerInstance.stopDeviceScan).not.toHaveBeenCalled();
    
    await flushPromises();
    jest.advanceTimersByTime(5000);
    await flushPromises();
    
    expect(mockBleManagerInstance.stopDeviceScan).toHaveBeenCalled();
  });

  it('triggers onBeaconLost after BEACON_LOST_TIMEOUT_MS of no beacon detected', async () => {
    jest.spyOn(bleService, '_doScan').mockResolvedValue(undefined);

    const systemTimeSpy = jest.spyOn(Date, 'now');
    let currentTime = 1000000;
    systemTimeSpy.mockImplementation(() => currentTime);

    const onBeaconLost = jest.fn();
    
    const startPromise = bleService.startScanning(jest.fn(), onBeaconLost);
    await flushPromises();
    await startPromise;

    bleService.lastSeenTimestamp = currentTime;

    currentTime += 8000;
    await flushPromises();
    jest.advanceTimersByTime(8000);
    await flushPromises();
    expect(onBeaconLost).not.toHaveBeenCalled();

    currentTime += 8000;
    await flushPromises();
    jest.advanceTimersByTime(8000);
    await flushPromises();
    expect(onBeaconLost).not.toHaveBeenCalled();

    currentTime += 8000;
    await flushPromises();
    jest.advanceTimersByTime(8000);
    await flushPromises();
    expect(onBeaconLost).not.toHaveBeenCalled();

    currentTime += 8000;
    await flushPromises();
    jest.advanceTimersByTime(8000);
    await flushPromises();
    expect(onBeaconLost).toHaveBeenCalledTimes(1);
    expect(bleService.lastSeenTimestamp).toBeNull();

    systemTimeSpy.mockRestore();
  });

  it('isBeaconInRange returns correct status based on elapsed time', async () => {
    const systemTimeSpy = jest.spyOn(Date, 'now');
    let currentTime = 1000000;
    systemTimeSpy.mockImplementation(() => currentTime);

    await bleService.startScanning(jest.fn());

    bleService.isScanning = false;
    expect(bleService.isBeaconInRange()).toBe(false);

    bleService.isScanning = true;

    bleService.lastSeenTimestamp = null;
    expect(bleService.isBeaconInRange()).toBe(false);

    bleService.lastSeenTimestamp = 1000000;
    currentTime = 1005000;
    expect(bleService.isBeaconInRange()).toBe(true);

    currentTime = 1040000;
    expect(bleService.isBeaconInRange()).toBe(false);

    systemTimeSpy.mockRestore();
  });

  it('updateCallbacks updates active callbacks', async () => {
    await bleService.startScanning(jest.fn());
    const newOnDeviceFound = jest.fn();
    const newOnBeaconLost = jest.fn();
    bleService.updateCallbacks(newOnDeviceFound, newOnBeaconLost);

    expect(bleService.onDeviceFoundCallback).toBe(newOnDeviceFound);
    expect(bleService.onBeaconLostCallback).toBe(newOnBeaconLost);
  });

  it('isBluetoothOn returns true when PoweredOn, false otherwise', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });

    mockBleManagerInstance.state.mockResolvedValue('PoweredOn');
    expect(await bleService.isBluetoothOn()).toBe(true);

    mockBleManagerInstance.state.mockResolvedValue('PoweredOff');
    expect(await bleService.isBluetoothOn()).toBe(false);

    mockBleManagerInstance.state.mockRejectedValue(new Error('State fail'));
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await bleService.isBluetoothOn()).toBe(false);
    expect(consoleWarnSpy).toHaveBeenCalled();
    consoleWarnSpy.mockRestore();
  });

  it('isBluetoothOn on iOS with null state settles and returns false', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    mockBleManagerInstance.state
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('PoweredOff');

    const promise = bleService.isBluetoothOn();
    
    await flushPromises();
    jest.advanceTimersByTime(500);
    await flushPromises();

    expect(await promise).toBe(false);
  });

  it('destroy cleans up resources and manager', async () => {
    await bleService.startScanning(jest.fn());
    bleService.cloudBeaconHeartbeatTimer = 456;
    const stopCloudSpy = jest.spyOn(bleService, '_stopCloudBeaconMonitor').mockImplementation(() => {});

    bleService.destroy();

    expect(bleService.cloudBeaconHeartbeatTimer).toBeNull();
    expect(stopCloudSpy).toHaveBeenCalled();
    expect(mockBleManagerInstance.destroy).toHaveBeenCalled();
    expect(bleService._manager).toBeNull();

    stopCloudSpy.mockRestore();
  });

  it('runs _dummyBackgroundLoop and loops while background service is running', async () => {
    mockBackgroundService.isRunning
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);

    const loopPromise = bleService._dummyBackgroundLoop();

    await flushPromises();
    jest.advanceTimersByTime(10000);
    await flushPromises();

    await loopPromise;
    expect(mockBackgroundService.isRunning).toHaveBeenCalledTimes(2);
  });
});

describe('BLEService - Cloud Beacon Monitoring', () => {
  let bleService;
  let onDeviceFound;
  let snapshotCallback;
  let snapshotErrorCallback;

  beforeEach(async () => {
    jest.resetModules();
    resetAllMocks();
    jest.useFakeTimers();

    mockBleManagerInstance.state.mockResolvedValue('PoweredOn');

    mockOnSnapshot.mockImplementation((cb, errCb) => {
      snapshotCallback = cb;
      snapshotErrorCallback = errCb;
      return jest.fn();
    });

    bleService = require('../BLEService').default;
    onDeviceFound = jest.fn();

    await bleService.startScanning(onDeviceFound);
  });

  afterEach(() => {
    cleanupBLEService(bleService);
    jest.useRealTimers();
  });

  it('registers cloud beacon snapshot listener and handles updates', () => {
    expect(mockOnSnapshot).toHaveBeenCalled();

    snapshotCallback({ exists: false });
    expect(onDeviceFound).not.toHaveBeenCalled();

    snapshotCallback({
      exists: true,
      data: () => ({ active: false, serviceUuid: '3E8FC510-E308-476E-87C4-1D74CDD9FEB1' }),
    });
    expect(onDeviceFound).not.toHaveBeenCalled();

    snapshotCallback({
      exists: true,
      data: () => ({ active: true, serviceUuid: 'wrong-uuid' }),
    });
    expect(onDeviceFound).not.toHaveBeenCalled();

    snapshotCallback({
      exists: true,
      data: () => ({ active: true, serviceUuid: '3E8FC510-E308-476E-87C4-1D74CDD9FEB1' }),
    });
    expect(onDeviceFound).toHaveBeenCalledWith('cloud:3E8FC510-E308-476E-87C4-1D74CDD9FEB1', -55);
    expect(bleService.lastSeenTimestamp).not.toBeNull();
  });

  it('handles snapshot error callback gracefully', () => {
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    snapshotErrorCallback(new Error('Snapshot error'));
    expect(consoleWarnSpy).toHaveBeenCalled();
    consoleWarnSpy.mockRestore();
  });
});
