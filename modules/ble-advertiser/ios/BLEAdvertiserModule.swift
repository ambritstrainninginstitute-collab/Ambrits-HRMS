import ExpoModulesCore
import CoreBluetooth

public class BLEAdvertiserModule: Module {
  private var peripheralManager: CBPeripheralManager?
  private var advertiserDelegate: BLEAdvertiserDelegate?
  internal var isAdvertisingActive = false
  internal var pendingPromise: Promise?
  internal var targetUUID: CBUUID?

  public func definition() -> ModuleDefinition {
    Name("BLEAdvertiser")

    AsyncFunction("startAdvertising") { (uuidString: String, promise: Promise) in
      guard let uuid = UUID(uuidString: uuidString) else {
        promise.reject("INVALID_UUID", "The provided UUID string is invalid.")
        return
      }

      self.targetUUID = CBUUID(nsuuid: uuid)
      self.pendingPromise = promise

      if self.peripheralManager == nil {
        let delegate = BLEAdvertiserDelegate(module: self)
        self.advertiserDelegate = delegate
        self.peripheralManager = CBPeripheralManager(delegate: delegate, queue: nil, options: [CBPeripheralManagerOptionShowPowerAlertKey: true])
      } else {
        self.startAdvertisingInternal()
      }
    }

    AsyncFunction("stopAdvertising") { (promise: Promise) in
      self.stopAdvertisingInternal()
      promise.resolve("Beacon stopped.")
    }

    AsyncFunction("isAdvertising") { (promise: Promise) in
      promise.resolve(self.isAdvertisingActive)
    }
  }

  internal func startAdvertisingInternal() {
    guard let manager = self.peripheralManager else {
      self.pendingPromise?.reject("NOT_INITIALIZED", "Peripheral manager is not initialized.")
      self.pendingPromise = nil
      return
    }

    if manager.state != .poweredOn {
      self.pendingPromise?.reject("BT_DISABLED", "Bluetooth is not powered on.")
      self.pendingPromise = nil
      return
    }

    guard let serviceUUID = self.targetUUID else {
      self.pendingPromise?.reject("INVALID_UUID", "Target UUID is missing.")
      self.pendingPromise = nil
      return
    }

    if manager.isAdvertising {
      manager.stopAdvertising()
    }

    let advertisementData: [String: Any] = [
      CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
      CBAdvertisementDataLocalNameKey: "Ambrits Office Beacon"
    ]

    manager.startAdvertising(advertisementData)
    self.isAdvertisingActive = true
    
    self.pendingPromise?.resolve("Advertising started successfully.")
    self.pendingPromise = nil
  }

  internal func stopAdvertisingInternal() {
    self.isAdvertisingActive = false
    if let manager = self.peripheralManager, manager.isAdvertising {
      manager.stopAdvertising()
    }
    self.pendingPromise = nil
  }
}

class BLEAdvertiserDelegate: NSObject, CBPeripheralManagerDelegate {
  private weak var module: BLEAdvertiserModule?

  init(module: BLEAdvertiserModule) {
    self.module = module
  }

  func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
    guard let module = self.module else { return }
    
    if peripheral.state == .poweredOn {
      if module.pendingPromise != nil {
        module.startAdvertisingInternal()
      }
    } else {
      module.isAdvertisingActive = false
      if let promise = module.pendingPromise {
        let stateStr: String
        switch peripheral.state {
        case .poweredOff: stateStr = "Powered Off"
        case .unauthorized: stateStr = "Unauthorized"
        case .unsupported: stateStr = "Unsupported"
        case .resetting: stateStr = "Resetting"
        default: stateStr = "Unknown (\(peripheral.state.rawValue))"
        }
        promise.reject("BT_DISABLED", "Bluetooth is in state: \(stateStr)")
        module.pendingPromise = nil
      }
    }
  }

  func peripheralManagerDidStartAdvertising(_ peripheral: CBPeripheralManager, error: Error?) {
    guard let module = self.module else { return }
    if let error = error {
      print("[BLEAdvertiser] Start advertising failed with error: \(error.localizedDescription)")
      module.isAdvertisingActive = false
    } else {
      print("[BLEAdvertiser] Started advertising successfully")
      module.isAdvertisingActive = true
    }
  }
}
