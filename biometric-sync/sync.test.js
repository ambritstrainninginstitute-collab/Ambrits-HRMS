// The sync cycle with the camera and the webhook faked at the https layer. Run: node --test biometric-sync/sync.test.js
process.env.HIKVISION_WEBHOOK_SECRET = 'test-secret';
process.env.HIKVISION_CAMERA_PASSWORD = 'test-password';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');

let webhookStatus = 200;
const delivered = [];
const cameraStarts = [];

https.request = (opts, onResponse) => {
  const req = new EventEmitter();
  let body = '';
  req.write = (chunk) => { body += chunk; };
  req.end = () => setImmediate(() => {
    const res = new EventEmitter();
    res.headers = {};
    let out = '';
    if (opts.hostname.endsWith('cloudfunctions.net')) {
      res.statusCode = webhookStatus;
      if (webhookStatus === 200) delivered.push(JSON.parse(body));
    } else if (!opts.headers.Authorization) {
      res.statusCode = 401;
      res.headers['www-authenticate'] = 'Digest realm="cam", nonce="n", qop="auth"';
    } else {
      cameraStarts.push(JSON.parse(body).AcsEventCond.startTime);
      res.statusCode = 200;
      out = JSON.stringify({ AcsEvent: { totalMatches: 1, InfoList: [{ minor: 75, employeeNoString: '101', name: 'Asha Rao', time: '2026-11-03T18:00:00+05:30' }] } });
    }
    onResponse(res);
    res.emit('data', out);
    res.emit('end');
  });
  return req;
};

const { syncCycle, CONFIG } = require('./hikvision-sync-service.js');

test('a punch the webhook refused is sent again next cycle instead of being skipped for good', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hik-sync-'));
  CONFIG.stateFile = path.join(dir, 'state.json');
  CONFIG.logFile = path.join(dir, 'sync.log');
  CONFIG.sync.maxRetries = 1;
  const start = '2026-11-03T17:55:00+05:30';
  fs.writeFileSync(CONFIG.stateFile, JSON.stringify({ lastSyncTime: start, totalSynced: 0 }));
  const state = () => JSON.parse(fs.readFileSync(CONFIG.stateFile, 'utf8'));

  webhookStatus = 401; // e.g. the secret on this PC does not match the deployed function
  await syncCycle();
  assert.equal(delivered.length, 0);
  assert.equal(state().lastSyncTime, start);

  webhookStatus = 200;
  await syncCycle();
  assert.equal(cameraStarts[1], start);
  assert.equal(delivered.length, 1);
  assert.notEqual(state().lastSyncTime, start);
});
