exports.config = {
    runner: 'local',
    port: 4723,
    specs: [
        './__e2e__/**/*.test.js'
    ],
    maxInstances: 1,
    capabilities: [{
        platformName: 'Android',
        'appium:deviceName': 'Android Device',
        'appium:automationName': 'UiAutomator2',
        'appium:appPackage': 'com.ambrits.attendance',
        'appium:appActivity': 'com.attendanceapp.MainActivity',
        'appium:app': require('path').join(__dirname, 'app.apk'),
        'appium:autoGrantPermissions': true
    }],
    logLevel: 'info',
    bail: 0,
    waitforTimeout: 10000,
    connectionRetryTimeout: 120000,
    connectionRetryCount: 3,
    services: ['appium'],
    framework: 'mocha',
    reporters: ['spec'],
    mochaOpts: {
        ui: 'bdd',
        timeout: 60000
    }
}
