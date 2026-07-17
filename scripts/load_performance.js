/**
 * Live Network Load and Performance Testing Script
 *
 * Simulates 500 concurrent check-ins hitting a running Firestore emulator over the network.
 * Measures actual network response times, error rates, and latency percentiles (p50/p95/p99).
 */

const admin = require('firebase-admin');
const http = require('http');

// Point to the local Firestore emulator
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

// Simple function to check if the emulator is up
function checkEmulatorIsRunning() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:8080/', (res) => {
      resolve(true);
    });
    req.on('error', () => {
      resolve(false);
    });
    req.end();
  });
}

async function run() {
  const isRunning = await checkEmulatorIsRunning();
  if (!isRunning) {
    console.warn('\n[Load Test skipped] Firestore emulator is not running at 127.0.0.1:8080.');
    console.warn('To run live load test: npx firebase-tools emulators:start --only firestore\n');
    process.exit(0);
  }

  console.log('[Load Test] Initializing Firebase Admin connecting to local Emulator...');
  admin.initializeApp({
    projectId: 'ambrits-attendance-test',
  });

  const db = admin.firestore();
  const totalUsers = 500;
  const latencies = [];
  let errorCount = 0;

  console.log(`[Load Test] Simulating ${totalUsers} concurrent writes directly to the emulator over network...`);

  const dateKey = new Date().toISOString().split('T')[0];
  const recordsCol = db.collection('attendance').doc(dateKey).collection('records');

  const startTime = Date.now();

  // Create 500 check-in write tasks
  const tasks = Array.from({ length: totalUsers }, (_, i) => {
    const userId = `load_test_user_${i}`;
    const record = {
      employeeId: userId,
      employeeName: `Load User ${i}`,
      checkInTime: admin.firestore.FieldValue.serverTimestamp(),
      checkOutTime: null,
      beaconDeviceId: `beacon_sim_${i % 5}`,
      rssi: -65,
      status: 'present',
      workStatus: 'working',
      date: dateKey,
      sessions: [{ checkInTime: new Date().toISOString(), checkOutTime: null }],
    };

    const taskStart = Date.now();
    return recordsCol.add(record)
      .then(() => {
        latencies.push(Date.now() - taskStart);
      })
      .catch((err) => {
        errorCount++;
        console.error(`[Load Test] Error on write: ${err.message}`);
      });
  });

  // Wait for all writes to finish
  await Promise.all(tasks);
  const totalTime = Date.now() - startTime;

  // Compute Latency Percentiles
  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.50)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;

  console.log('\n==================================================');
  console.log('            LOAD PERFORMANCE REPORT               ');
  console.log('==================================================');
  console.log(`Total Requests Sent : ${totalUsers}`);
  console.log(`Successful Writes   : ${totalUsers - errorCount}`);
  console.log(`Failed Writes       : ${errorCount}`);
  console.log(`Total Duration      : ${totalTime} ms`);
  console.log(`Throughput          : ${(totalUsers / (totalTime / 1000)).toFixed(2)} req/sec`);
  console.log('--------------------------------------------------');
  console.log(`Latency Percentiles:`);
  console.log(`  p50 (Median)      : ${p50} ms`);
  console.log(`  p95               : ${p95} ms`);
  console.log(`  p99               : ${p99} ms`);
  console.log('==================================================\n');

  // Verify MAANG bar criteria
  if (errorCount > 0) {
    console.error('[FAIL] Load test had write errors!');
    process.exit(1);
  }
  if (p95 > 200) {
    console.warn('[WARN] p95 latency is higher than 200ms.');
  }
  
  process.exit(0);
}

run().catch(console.error);
