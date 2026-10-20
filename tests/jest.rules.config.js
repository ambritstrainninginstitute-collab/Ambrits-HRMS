// Security-rules tests run in plain Node against the emulators. Kept apart from the root Jest config, whose
// react-native preset (for the retired app) cannot load in a Node test environment.
module.exports = { rootDir: '..', testEnvironment: 'node', testMatch: ['<rootDir>/tests/**/*.test.js'], transform: {} };
