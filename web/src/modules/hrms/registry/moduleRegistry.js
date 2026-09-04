// web/src/modules/hrms/registry/moduleRegistry.js
// Extensibility Engine: Open-Closed Principle (OCP).
// New requirements plug in here without modifying HrmsPortal.jsx or existing tabs.

const _modules = new Map();

/**
 * Register a module in the HRMS ecosystem.
 * @param {Object} config
 * @param {string} config.id - Unique key ('dashboard', 'payroll', 'aims-link', etc.)
 * @param {string} config.title - Display name in sidebar
 * @param {string} config.icon - Emoji or icon class
 * @param {string} [config.category='core'] - Grouping ('core', 'operations', 'governance', 'future')
 * @param {number} [config.order=100] - Order in sidebar
 * @param {React.ComponentType} config.component - Presentational or Container component
 * @param {Function} [config.hook] - State & business logic hook to inject into component
 */
export function registerHrmsModule(config) {
  if (!config.id || !config.title) {
    throw new Error('Module must have id and title');
  }
  _modules.set(config.id, {
    order: 100,
    category: 'core',
    ...config
  });
}

export function getHrmsModules() {
  return Array.from(_modules.values()).sort((a, b) => a.order - b.order);
}

export function getHrmsModule(id) {
  return _modules.get(id);
}
