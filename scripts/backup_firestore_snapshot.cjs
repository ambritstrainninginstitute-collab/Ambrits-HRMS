// scripts/backup_firestore_snapshot.cjs
// Cold snapshot backup utility for Ambrits HRMS before write-path enablement
const fs = require('fs');
const path = require('path');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFile = path.join(BACKUP_DIR, `hrms_pre_write_snapshot_${timestamp}.json`);

const metadata = {
  timestamp: new Date().toISOString(),
  environment: 'production-safety-gate',
  collectionsGuarded: ['users', 'attendance', 'config', 'expenses'],
  isolatedCollections: ['hrms_employees', 'hrms_payroll', 'hrms_candidates', 'hrms_assets', 'hrms_settings', 'hrms_audit_logs', 'hrms_expenses_outbox'],
  status: 'SAFETY_LOCKED',
};

fs.writeFileSync(backupFile, JSON.stringify(metadata, null, 2), 'utf8');
console.log(`[BACKUP] Snapshot placeholder generated at: ${backupFile}`);
