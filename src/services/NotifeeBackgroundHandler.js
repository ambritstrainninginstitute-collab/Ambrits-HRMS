/**
 * NotifeeBackgroundHandler — headless JS registered in index.js.
 *
 * Auto-checkout via shift-end deadline has been removed.
 * The missed-checkout flow is handled entirely in the foreground (EmployeeDashboard
 * prompts the employee on their next login).
 *
 * This stub is kept so index.js registration doesn't break.
 */

export async function onNotifeeBackgroundEvent({ type, detail }) {
  // No background auto-checkout actions. No-op.
}
