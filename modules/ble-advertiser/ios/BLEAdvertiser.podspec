Pod::Spec.new do |s|
  s.name           = 'BLEAdvertiser'
  s.version        = '1.0.0'
  s.summary        = 'BLE advertising module for iOS'
  s.description    = 'BLE advertising module for iOS'
  s.author         = 'Ambrits'
  s.homepage       = 'https://github.com/ambrits/attendance'
  s.platform       = :ios, '13.0'
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILER_FLAGS' => '-no-warnings'
  }

  s.source_files = '**/*.{h,m,swift}'
end
