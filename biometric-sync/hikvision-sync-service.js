/**
 * ============================================================
 *  HIKVISION AUTO-SYNC BRIDGE SERVICE
 *  Professional production-grade attendance sync service
 * ============================================================
 *
 *  Architecture:
 *    Hikvision Camera (LAN: 192.168.29.149)
 *         ↓  ISAPI Pull (every 5 min)
 *    This Service (Office PC / Raspberry Pi)
 *         ↓  HTTPS POST
 *    Firebase Cloud Function (hikvisionWebhook)
 *         ↓
 *    Firestore Database → Mobile App + Web Dashboard
 *
 *  Features:
 *    - Polls Hikvision ISAPI for access control events
 *    - Tracks last synced timestamp (persistent across restarts)
 *    - Auto-recovers ALL missed events after network outage
 *    - 60s dedup built into Cloud Function (no duplicates)
 *    - Runs as Windows Service / PM2 daemon
 *    - Full structured logging
 *
 *  Setup:
 *    1. npm install
 *    2. Edit config below
 *    3. node hikvision-sync-service.js
 *    4. (Production) pm2 start hikvision-sync-service.js --name hik-sync
 *
 * ============================================================
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ══════════════════════════════════════════════════════════════
//  CONFIGURATION
// ══════════════════════════════════════════════════════════════
const CONFIG = {
  // Hikvision Camera
  camera: {
    host: process.env.HIKVISION_CAMERA_HOST || '192.168.29.149',
    port: Number(process.env.HIKVISION_CAMERA_PORT) || 443,
    protocol: process.env.HIKVISION_CAMERA_PROTOCOL || 'https',
    username: process.env.HIKVISION_CAMERA_USER || 'admin',
    password: process.env.HIKVISION_CAMERA_PASSWORD || '',
  },

  // Firebase Cloud Function Webhook
  webhook: {
    url: 'https://us-central1-ambrits-attendance.cloudfunctions.net/hikvisionWebhook',
    // Must match the HIKVISION_WEBHOOK_SECRET secret configured on the
    // Cloud Function (`firebase functions:secrets:set HIKVISION_WEBHOOK_SECRET`).
    // Required — the function now rejects any request without it.
    secret: process.env.HIKVISION_WEBHOOK_SECRET || '',
  },

  // Sync Settings
  sync: {
    intervalMs: 5 * 60 * 1000,   // Poll every 5 minutes
    maxResults: 50,               // Events per page
    lookbackHours: 72,            // On first run, look back 72 hours
    retryDelayMs: 30 * 1000,     // Retry failed requests after 30s
    maxRetries: 3,
  },

  // State file (tracks last synced timestamp)
  stateFile: path.join(__dirname, '.hik-sync-state.json'),

  // Log file
  logFile: path.join(__dirname, 'hik-sync.log'),
};

// ══════════════════════════════════════════════════════════════
//  LOGGING
// ══════════════════════════════════════════════════════════════
function log(level, msg, data = null) {
  const ts = new Date().toISOString();
  const entry = `[${ts}] [${level}] ${msg}${data ? ' | ' + JSON.stringify(data) : ''}`;
  console.log(entry);
  try {
    fs.appendFileSync(CONFIG.logFile, entry + '\n');
  } catch (e) { /* ignore log write failures */ }
}

// ══════════════════════════════════════════════════════════════
//  STATE MANAGEMENT (persistent across restarts)
// ══════════════════════════════════════════════════════════════
function loadState() {
  try {
    if (fs.existsSync(CONFIG.stateFile)) {
      return JSON.parse(fs.readFileSync(CONFIG.stateFile, 'utf8'));
    }
  } catch (e) {
    log('WARN', 'Failed to load state file, starting fresh', { error: e.message });
  }
  return { lastSyncTime: null, totalSynced: 0 };
}

function saveState(state) {
  try {
    fs.writeFileSync(CONFIG.stateFile, JSON.stringify(state, null, 2));
  } catch (e) {
    log('ERROR', 'Failed to save state file', { error: e.message });
  }
}

// ══════════════════════════════════════════════════════════════
//  HIKVISION DIGEST AUTH
// ══════════════════════════════════════════════════════════════
function md5(str) {
  return crypto.createHash('md5').update(str).digest('hex');
}

function parseDigestChallenge(header) {
  const fields = {};
  const regex = /(\w+)="?([^",]+)"?/g;
  let match;
  while ((match = regex.exec(header)) !== null) {
    fields[match[1]] = match[2];
  }
  return fields;
}

function buildDigestHeader(method, uri, challenge, username, password) {
  const ha1 = md5(`${username}:${challenge.realm}:${password}`);
  const ha2 = md5(`${method}:${uri}`);
  const nc = '00000001';
  const cnonce = crypto.randomBytes(8).toString('hex');
  const response = md5(`${ha1}:${challenge.nonce}:${nc}:${cnonce}:${challenge.qop}:${ha2}`);

  return `Digest username="${username}", realm="${challenge.realm}", ` +
    `nonce="${challenge.nonce}", uri="${uri}", qop=${challenge.qop}, ` +
    `nc=${nc}, cnonce="${cnonce}", response="${response}"` +
    (challenge.opaque ? `, opaque="${challenge.opaque}"` : '');
}

// ══════════════════════════════════════════════════════════════
//  HTTP REQUEST HELPERS
// ══════════════════════════════════════════════════════════════
function makeRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const proto = options.protocol === 'https:' ? https : http;
    const req = proto.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function hikRequest(method, apiPath, body = null) {
  const cam = CONFIG.camera;
  const protocol = cam.protocol === 'https' ? 'https:' : 'http:';

  // Step 1: Initial request to get Digest challenge
  const opts1 = {
    protocol,
    hostname: cam.host,
    port: cam.port,
    path: apiPath,
    method,
    rejectAuthorized: false,
    headers: { 'Content-Type': 'application/json' },
    agent: new (cam.protocol === 'https' ? https : http).Agent({ rejectUnauthorized: false }),
  };

  const res1 = await makeRequest(opts1);

  if (res1.statusCode !== 401 || !res1.headers['www-authenticate']) {
    // Some cameras return 200 directly if no auth required
    if (res1.statusCode === 200) return JSON.parse(res1.body);
    throw new Error(`Unexpected response: ${res1.statusCode}`);
  }

  // Step 2: Parse challenge and build Digest auth header
  const challenge = parseDigestChallenge(res1.headers['www-authenticate']);
  const authHeader = buildDigestHeader(method, apiPath, challenge, cam.username, cam.password);

  const opts2 = {
    ...opts1,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': authHeader,
    },
  };

  const bodyStr = body ? JSON.stringify(body) : null;
  if (bodyStr) opts2.headers['Content-Length'] = Buffer.byteLength(bodyStr);

  const res2 = await makeRequest(opts2, bodyStr);

  if (res2.statusCode !== 200) {
    throw new Error(`ISAPI error ${res2.statusCode}: ${res2.body.slice(0, 200)}`);
  }

  return JSON.parse(res2.body);
}

// ══════════════════════════════════════════════════════════════
//  FETCH EVENTS FROM HIKVISION ISAPI
// ══════════════════════════════════════════════════════════════
async function fetchEvents(startTime, endTime) {
  const allEvents = [];
  let position = 0;
  let hasMore = true;

  while (hasMore) {
    const searchBody = {
      AcsEventCond: {
        searchID: Date.now().toString(),
        searchResultPosition: position,
        maxResults: CONFIG.sync.maxResults,
        major: 5,       // Access Control Event
        minor: 0,       // All sub-types (face, fingerprint, card)
        startTime: startTime,
        endTime: endTime,
      },
    };

    log('DEBUG', `Fetching events position=${position}`, { startTime, endTime });

    const result = await hikRequest('POST', '/ISAPI/AccessControl/AcsEvent?format=json', searchBody);

    const eventInfo = result.AcsEvent;
    if (!eventInfo || !eventInfo.InfoList || eventInfo.InfoList.length === 0) {
      hasMore = false;
      break;
    }

    for (const evt of eventInfo.InfoList) {
      // Only process successful authentication events
      // major=5 (Access Control), minor=75 (Face), 76 (Fingerprint), 1 (Card)
      const minor = evt.minor || 0;
      const employeeNo = evt.employeeNoString || String(evt.employeeNo || '');

      if (employeeNo && employeeNo !== '0' && [1, 75, 76].includes(minor)) {
        allEvents.push({
          employeeNo,
          name: evt.name || '',
          dateTime: evt.time,
          minor,
          verifyMode: minor === 75 ? 'face' : minor === 76 ? 'fingerprint' : 'card',
          cardReaderNo: evt.cardReaderNo || 1,
          serialNo: evt.serialNo || '',
        });
      }
    }

    position += eventInfo.InfoList.length;
    hasMore = eventInfo.totalMatches > position;
  }

  return allEvents;
}

// ══════════════════════════════════════════════════════════════
//  PUSH EVENT TO FIREBASE CLOUD FUNCTION
// ══════════════════════════════════════════════════════════════
async function pushToWebhook(event) {
  // Format matching the Cloud Function's expected "poller script" format (line 840-844)
  const payload = JSON.stringify({
    EventNotificationAlert: {
      dateTime: event.dateTime,
      eventType: 'AccessControllerEvent',
      AccessControllerEvent: {
        employeeNoString: event.employeeNo,
        name: event.name,
        currentVerifyMode: event.verifyMode,
        serialNo: event.serialNo,
      },
    },
  });

  const url = new URL(CONFIG.webhook.url);

  const options = {
    hostname: url.hostname,
    port: 443,
    path: url.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
      'X-Webhook-Secret': CONFIG.webhook.secret,
    },
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: data });
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function pushWithRetry(event, retries = CONFIG.sync.maxRetries) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await pushToWebhook(event);
      if (result.statusCode === 200) return result;
      log('WARN', `Webhook returned ${result.statusCode} on attempt ${attempt}`, { body: result.body });
    } catch (e) {
      log('WARN', `Webhook push failed attempt ${attempt}`, { error: e.message });
    }
    if (attempt < retries) {
      await new Promise(r => setTimeout(r, CONFIG.sync.retryDelayMs));
    }
  }
  throw new Error(`Failed to push after ${retries} attempts`);
}

// ══════════════════════════════════════════════════════════════
//  MAIN SYNC CYCLE
// ══════════════════════════════════════════════════════════════
async function syncCycle() {
  const state = loadState();

  // Determine start time
  let startTime;
  if (state.lastSyncTime) {
    startTime = state.lastSyncTime;
  } else {
    // First run: look back N hours
    const lookback = new Date(Date.now() - CONFIG.sync.lookbackHours * 3600 * 1000);
    startTime = lookback.toISOString().replace('Z', '+05:30');
  }

  // End time = now
  const now = new Date();
  const endTime = new Date(now.getTime() + (5.5 * 3600 * 1000));
  const endTimeStr = endTime.toISOString().replace('Z', '+05:30');

  log('INFO', `=== SYNC CYCLE START ===`, { from: startTime, to: endTimeStr });

  try {
    // 1. Fetch events from camera
    const events = await fetchEvents(startTime, endTimeStr);
    log('INFO', `Fetched ${events.length} authentication events from camera`);

    if (events.length === 0) {
      log('INFO', 'No new events to sync');
      // Still update lastSyncTime so next cycle only looks from now
      state.lastSyncTime = endTimeStr;
      saveState(state);
      return;
    }

    // 2. Push each event to Cloud Function
    let pushed = 0;
    let failed = 0;

    for (const event of events) {
      try {
        await pushWithRetry(event);
        pushed++;
        log('INFO', `SYNCED: emp=${event.employeeNo} name=${event.name} time=${event.dateTime} mode=${event.verifyMode}`);
      } catch (e) {
        failed++;
        log('ERROR', `FAILED: emp=${event.employeeNo} time=${event.dateTime}`, { error: e.message });
      }
    }

    // 3. Update state. With a failed punch the window stays put so the next cycle sends it again: the webhook ignores
    //    the ones it already has. Moving on anyway would lose that punch for good.
    if (failed === 0) state.lastSyncTime = endTimeStr;
    state.totalSynced = (state.totalSynced || 0) + pushed;
    state.lastRunAt = new Date().toISOString();
    state.lastRunPushed = pushed;
    state.lastRunFailed = failed;
    saveState(state);

    log('INFO', `=== SYNC CYCLE COMPLETE === pushed=${pushed} failed=${failed} totalSynced=${state.totalSynced}`);

  } catch (e) {
    log('ERROR', `Sync cycle FAILED`, { error: e.message, stack: e.stack });
  }
}

// ══════════════════════════════════════════════════════════════
//  SERVICE ENTRY POINT
// ══════════════════════════════════════════════════════════════
async function main() {
  if (!CONFIG.webhook.secret) {
    log('ERROR', 'HIKVISION_WEBHOOK_SECRET is not set — the Cloud Function will reject every request. Set the env var before starting this service.');
    process.exit(1);
  }
  if (!CONFIG.camera.password) {
    log('ERROR', 'HIKVISION_CAMERA_PASSWORD is not set — cannot authenticate to the device. Set the env var before starting this service.');
    process.exit(1);
  }
  log('INFO', '╔══════════════════════════════════════════════════╗');
  log('INFO', '║  HIKVISION AUTO-SYNC BRIDGE SERVICE v1.0        ║');
  log('INFO', '║  Camera: ' + CONFIG.camera.host + ':' + CONFIG.camera.port + '                     ║');
  log('INFO', '║  Interval: ' + (CONFIG.sync.intervalMs / 1000) + 's                              ║');
  log('INFO', '╚══════════════════════════════════════════════════╝');

  // Run first sync immediately
  await syncCycle();

  // Then run on interval
  setInterval(async () => {
    try {
      await syncCycle();
    } catch (e) {
      log('ERROR', 'Unhandled sync error', { error: e.message });
    }
  }, CONFIG.sync.intervalMs);

  log('INFO', `Service running. Next sync in ${CONFIG.sync.intervalMs / 1000}s...`);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  log('INFO', 'Service shutting down (SIGINT)');
  process.exit(0);
});
process.on('SIGTERM', () => {
  log('INFO', 'Service shutting down (SIGTERM)');
  process.exit(0);
});

if (require.main === module) {
  main().catch((e) => {
    log('ERROR', 'Service crashed', { error: e.message, stack: e.stack });
    process.exit(1);
  });
}

module.exports = { syncCycle, CONFIG };
