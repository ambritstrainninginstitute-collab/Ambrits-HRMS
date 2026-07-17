const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>System Design Spec: Hikvision MinMoe Cloud Integration</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
    
    @page {
      size: A4;
      margin: 15mm;
    }
    
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: #0F172A;
      line-height: 1.5;
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
      font-size: 10pt;
    }

    h1, h2, h3, h4 {
      color: #1E3A8A;
      font-weight: 700;
      margin-top: 0;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }

    h1 {
      font-size: 20pt;
      line-height: 1.2;
      border-bottom: 2px solid #3B82F6;
      padding-bottom: 6px;
      margin-bottom: 16px;
    }

    h2 {
      font-size: 14pt;
      border-left: 4px solid #2563EB;
      padding-left: 8px;
      margin-top: 18px;
      margin-bottom: 8px;
      color: #0F172A;
    }

    h3 {
      font-size: 11pt;
      color: #1E3A8A;
      margin-top: 10px;
      margin-bottom: 4px;
    }

    p {
      margin-top: 0;
      margin-bottom: 8px;
      text-align: justify;
    }

    ul, ol {
      margin-top: 0;
      margin-bottom: 8px;
      padding-left: 20px;
    }

    li {
      margin-bottom: 3px;
    }

    .page-break {
      page-break-before: always;
      break-before: page;
    }

    .cover-page {
      height: 90vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-sizing: border-box;
      padding: 30px 0;
    }

    .cover-header {
      border-bottom: 4px solid #1E3A8A;
      padding-bottom: 16px;
    }

    .cover-title {
      font-size: 24pt;
      font-weight: 800;
      color: #1E3A8A;
      line-height: 1.2;
    }

    .cover-subtitle {
      font-size: 14pt;
      font-weight: 400;
      color: #475569;
      margin-top: 10px;
    }

    .cover-meta {
      margin-top: 80px;
      font-size: 11pt;
      color: #334155;
    }

    .meta-row {
      display: flex;
      margin-bottom: 6px;
    }

    .meta-label {
      font-weight: 700;
      width: 180px;
      color: #0F172A;
    }

    .meta-value {
      color: #475569;
    }

    .table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 9pt;
    }

    .table th, .table td {
      border: 1px solid #CBD5E1;
      padding: 6px 8px;
      text-align: left;
    }

    .table th {
      background-color: #F8FAFC;
      font-weight: 700;
      color: #1E3A8A;
    }

    .table tr:nth-child(even) {
      background-color: #F8FAFC;
    }

    .diagram {
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 10px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 8.5pt;
      white-space: pre;
      margin-bottom: 12px;
      color: #334155;
    }

    .code-block {
      background-color: #0F172A;
      color: #F8FAFC;
      padding: 10px;
      border-radius: 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 8.5pt;
      margin-bottom: 12px;
      overflow-x: auto;
    }

    .accent-box {
      background-color: #EFF6FF;
      border-left: 4px solid #3B82F6;
      padding: 8px 12px;
      margin-bottom: 12px;
      border-radius: 0 6px 6px 0;
    }

    .accent-box-title {
      font-weight: 700;
      color: #1E3A8A;
      margin-bottom: 2px;
    }
  </style>
</head>
<body>

  <!-- PAGE 1: COVER PAGE -->
  <div class="cover-page">
    <div class="cover-header">
      <div class="cover-title">SYSTEMS INTEGRATION SPECIFICATION</div>
      <div class="cover-subtitle">Hikvision MinMoe Face Recognition Integration Engine for Corporate Attendance</div>
    </div>
    
    <div class="cover-meta">
      <div class="meta-row">
        <span class="meta-label">Target Hardware:</span>
        <span class="meta-value">Hikvision MinMoe Terminal (DS-K1T343EFWX)</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Protocol Protocol:</span>
        <span class="meta-value">Outbound ISAPI HTTPS / Webhook Event Broker</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Database Target:</span>
        <span class="meta-value">Cloud Firestore (Real-Time Node API Router)</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Document Version:</span>
        <span class="meta-value">v2.0.0 (Production Release)</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Author:</span>
        <span class="meta-value">Lead Systems Architect / Senior SDE</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Classification:</span>
        <span class="meta-value">Confidential - Internal Development Use Only</span>
      </div>
    </div>

    <div style="border-top: 1px solid #E2E8F0; padding-top: 15px; font-size: 9pt; color: #64748B;">
      ARCHITECTURAL SPECIFICATION: This document details the system design, API endpoints, error mitigation algorithms, and database schemas required to connect the standalone Hikvision hardware to the cloud Firebase database, completely bypassing Apple App Store distribution barriers.
    </div>
  </div>

  <!-- PAGE 2: EXECUTIVE SUMMARY & PROJECT CONSTRAINTS -->
  <div class="page-break">
    <h2>1. Executive Summary & Project Constraints</h2>
    <p>
      The modernization of corporate attendance tracking processes requires a robust, location-verified, and cross-platform infrastructure. Currently, our mobile attendance solution relies on a native React Native application using Bluetooth Low Energy (BLE) beacon detection for location check-ins. While this system works seamlessly on Android, iOS deployment introduces severe roadblocks. Specifically, publishing the native application for internal company use requires an Apple Developer Account. The registration process necessitates a D-U-N-S (Data Universal Numbering System) number, and Apple requires a recurring annual fee of $99 USD (Standard) or $299 USD (Enterprise).
    </p>
    <p>
      Given that the client does not possess a D-U-N-S number, refuses to pay recurring Apple subscription fees, and requires a simple, maintenance-free roll-out for iPhone employees, alternative deployment and tracking strategies must be explored.
    </p>
    <p>
      This design replaces the mobile app requirement for iOS users by integrating the **Hikvision MinMoe Face Recognition Access Terminal (DS-K1T343EFWX)** directly with the Firestore cloud database. Employees authenticate using their face, fingerprint, or card at the physical wall-mounted terminal. The device automatically pushes punch data to our cloud functions API, updating their status in real-time.
    </p>
    <div class="accent-box">
      <div class="accent-box-title">Zero Mobile Friction</div>
      <p style="margin: 0; font-size: 9.5pt; text-align: left;">
        By offloading authentication to the wall terminal, we completely bypass Apple's Developer Account fees, eliminate mobile background BLE scan battery drain issues, and create a single-source-of-truth attendance record for all employee types.
      </p>
    </div>
  </div>

  <!-- PAGE 3: LEGACY BLE ARCHITECTURE ANALYSIS -->
  <div class="page-break">
    <h2>2. Legacy BLE Scanning Architecture (How it worked)</h2>
    <p>
      The initial version of our attendance system utilized a BLE-based geofence. The office entrance hosted a physical Bluetooth beacon transmitting a specific UUID, Major, and Minor identifier code.
    </p>
    <h3>2.1 Device-Side Scan Loop</h3>
    <p>
      The React Native mobile app implemented an active BLE scanning service. When launched, the phone’s Bluetooth transceiver entered RX mode to scan for advertising packets:
    </p>
    <div class="diagram">
Every 5 seconds:
  1. Trigger OS Wake Lock (Prevents CPU from entering deep sleep)
  2. Power up Bluetooth/Wi-Fi radio transceiver to RX (Receive) state
  3. Scan channel bands for 1.2 seconds (High RF current draw: ~80-120mA)
  4. Parse advertisement packet payloads in memory
  5. If target matches, establish network socket to push to Firebase
  6. Release Wake Lock, sleep for 3.8 seconds (Repeat)
    </div>
    <h3>2.2 The iOS Background Execution Roadblock</h3>
    <p>
      While Android allows long-running foreground services, iOS suspends background applications after a maximum of 30 seconds of inactivity unless the app carries a high-priority "location updates" or "bluetooth-central" background permission flag. Apple's app store review guidelines strictly reject internal enterprise apps requesting these permissions without public commercial justification, causing high rejection rates.
    </p>
  </div>

  <!-- PAGE 4: APPLE DEVELOPER ECOSYSTEM CONSTRAINTS -->
  <div class="page-break">
    <h2>3. Apple Developer Ecosystem Constraints</h2>
    <p>
      Apple maintains a closed distribution pipeline. Sideloading native iOS applications (IPAs) without an App Store account is prohibited for standard consumer devices.
    </p>
    <h3>3.1 D-U-N-S Verification Bottleneck</h3>
    <p>
      To register as an organization (Standard or Enterprise), Apple requires a verified D-U-N-S number from Dun & Bradstreet. Verification requires corporate registration papers, utility bills matching the office address, and manual auditing. For smaller enterprises, this verification process can take weeks or months.
    </p>
    <h3>3.2 Account License Fee Structures</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Account Program</th>
          <th>Annual Cost</th>
          <th>Verification Requirements</th>
          <th>Distribution Model</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Individual Developer</td>
          <td>$99 USD</td>
          <td>Personal ID</td>
          <td>Public App Store only (Requires public login screens)</td>
        </tr>
        <tr>
          <td>Organizational Developer</td>
          <td>$99 USD</td>
          <td>D-U-N-S Number, Org Verification</td>
          <td>Public App Store / Unlisted B2B Custom App</td>
        </tr>
        <tr>
          <td>Enterprise Developer</td>
          <td>$299 USD</td>
          <td>Strict Audits, D-U-N-S, Legal Binding</td>
          <td>In-House Direct Sideload Links (No App Store)</td>
        </tr>
      </tbody>
    </table>
    <h3>3.3 Operational Feasibility</h3>
    <p>
      Sideloading using personal developer certificates requires manual re-signing and re-installing via USB every 7 days (maximum limit for free developer accounts), making it completely unfeasible for corporate environments.
    </p>
  </div>

  <!-- PAGE 5: THE WEB PWA ZERO-COST ALTERNATIVE -->
  <div class="page-break">
    <h2>4. The Web PWA Alternative (₹0 Cost iOS Solution)</h2>
    <p>
      To provide immediate, zero-cost support for iOS users, we built a Progressive Web Application (PWA). PWA removes browser address bars and behaves like a native app when added to the home screen.
    </p>
    <h3>4.1 On-Demand Verification</h3>
    <p>
      To eliminate battery drain, the PWA uses a passive model. The browser executes coordinate checks (via HTML5 Geolocation API) and IP lookups (via egress router NAT IP) **only** when the user taps "Check In".
    </p>
    <div class="diagram">
[ PWA UI (Safari Standalone) ]
              |
              | User Taps "Check In" (On-Demand Execution)
              v
[ Fetch Device Coordinates ] -------> Call navigator.geolocation.getCurrentPosition()
              |
              | Fetch Public IP Address
              v
[ Fetch Client Public IP ] ---------> GET request to https://api.ipify.org?format=json
              |
              | Send Payload: { userId, coords, clientIp }
              v
[ Backend Serverless API Validation ]
    </div>
    <h3>4.2 Multi-Factor Spoof Resistance</h3>
    <p>
      Because GPS mock applications can spoof coordinates on the browser level, the PWA backend verifies the public IP matches the office router's WAN gateway. This network gate is impossible to spoof from home without setting up a dedicated VPN server within the office LAN.
    </p>
  </div>

  <!-- PAGE 6: HARDWARE OVERVIEW: HIKVISION MINMOE -->
  <div class="page-break">
    <h2>5. Introducing Hikvision MinMoe (DS-K1T343EFWX)</h2>
    <p>
      The **Hikvision MinMoe (DS-K1T343EFWX)** is a standalone access control and face recognition terminal.
    </p>
    <h3>5.1 Key Specifications</h3>
    <ul>
      <li><strong>Camera:</strong> 2 MP dual-lens camera with anti-spoofing (prevents authorization using printed photos or video streams).</li>
      <li><strong>Screen:</strong> 4.3-inch touch screen for setup and user feedback.</li>
      <li><strong>Networking:</strong> Ethernet (10/100 Mbps) and built-in Wi-Fi (2.4 GHz).</li>
      <li><strong>Capacity:</strong> Stores up to 1,500 faces, 3,000 fingerprints, and 150,000 event logs.</li>
      <li><strong>Security Modes:</strong> Face authentication, Fingerprint matching, Card scanning, Pin entry.</li>
    </ul>
    <h3>5.2 Standalone Integration Model</h3>
    <p>
      Unlike older biometric readers that require local client-server software (like iVMS-4200) running continuously on a local office computer, the MinMoe terminal functions as an independent cloud client. It contains an integrated web server and supports outbound ISAPI HTTPS event brokers, enabling direct connection to Firebase Cloud Functions over the internet.
    </p>
  </div>

  <!-- PAGE 7: NETWORK ROTUING & TOPOGRAPHY -->
  <div class="page-break">
    <h2>6. Network Routing & Topography (ISAPI Event Push)</h2>
    <p>
      Traditional SDK setups require the server to open TCP sockets to the device. This requires forwarding ports on the office router (e.g. port 8000), exposing the device to external network attacks.
    </p>
    <p>
      This design utilizes the **ISAPI Event Push (HTTP Listening Station)** model. The terminal acts as a client, initiating outbound connections.
    </p>
    <div class="diagram">
+---------------------+
| Biometric Device    |
| (IP: 192.168.1.150) |
+---------------------+
         |
         | Local Wi-Fi / Ethernet
         v
+---------------------+
| Office Router       |
| (NAT Gateway)       |
+---------------------+
         |
         | Outbound HTTPS (Port 443)
         v
+---------------------+
| Cloud Firebase      |
| (Cloud Functions)   |
+---------------------+
    </div>
    <p>
      Because requests are outbound, the office router does not need port forwarding. The network security posture remains secure.
    </p>
  </div>

  <!-- PAGE 8: DETAILED WEBHOOK INGESTION API -->
  <div class="page-break">
    <h2>7. Detailed Webhook Ingestion API Spec</h2>
    <p>
      The Firebase Cloud Function exposes a public HTTPS endpoint to ingest event payloads from the Hikvision terminal.
    </p>
    <h3>7.1 Endpoint Signature</h3>
    <ul>
      <li><strong>URL:</strong> <code>https://us-central1-ambrits-attendance.cloudfunctions.net/hikvisionWebhook</code></li>
      <li><strong>Method:</strong> <code>POST</code></li>
      <li><strong>Content-Type:</strong> <code>application/xml</code> or <code>application/json</code></li>
      <li><strong>Authentication:</strong> HTTP Digest/Basic Auth headers managed inside the device.</li>
    </ul>
    <h3>7.2 Raw XML Event Format</h3>
    <div class="code-block">
&lt;?xml version="1.0" encoding="utf-8"?&gt;
&lt;EventNotificationAlert version="2.0" xmlns="http://www.hikvision.com/ver20/XMLSchema"&gt;
  &lt;ipAddress&gt;192.168.1.150&lt;/ipAddress&gt;
  &lt;portNo&gt;80&lt;/portNo&gt;
  &lt;dateTime&gt;2026-07-16T08:30:00+05:30&lt;/dateTime&gt;
  &lt;activePostCount&gt;1&lt;/activePostCount&gt;
  &lt;eventType&gt;accessControl&lt;/eventType&gt;
  &lt;eventState&gt;active&lt;/eventState&gt;
  &lt;eventDescription&gt;Face Recognition Successful&lt;/eventDescription&gt;
  &lt;AccessControllerEvent&gt;
    &lt;deviceName&gt;MinMoe-Entrance&lt;/deviceName&gt;
    &lt;majorEventType&gt;5&lt;/majorEventType&gt;
    &lt;minorEventType&gt;75&lt;/minorEventType&gt;
    &lt;employeeNo&gt;104&lt;/employeeNo&gt;
    &lt;cardNo&gt;9823490&lt;/cardNo&gt;
    &lt;serialNo&gt;1452&lt;/serialNo&gt;
  &lt;/AccessControllerEvent&gt;
&lt;/EventNotificationAlert&gt;
    </div>
  </div>

  <!-- PAGE 9: WEBHOOK PARSING AND DECODING -->
  <div class="page-break">
    <h2>8. Webhook Ingestion & XML Parsing Engine</h2>
    <p>
      The backend function uses <code>xml2js</code> to parse the raw body. It extracts <code>employeeNo</code>, <code>dateTime</code>, <code>majorEventType</code>, and <code>minorEventType</code>.
    </p>
    <h3>8.1 Ingestion Router Implementation</h3>
    <div class="code-block">
const xml2js = require('xml2js');

exports.hikvisionWebhook = async (req, res) => {
  try {
    const parser = new xml2js.Parser({ explicitArray: false });
    const result = await parser.parseStringPromise(req.body);
    const alert = result.EventNotificationAlert;
    
    if (alert.eventType !== 'accessControl') {
      return res.status(200).send('Ignored non-access event');
    }
    
    const employeeNo = alert.AccessControllerEvent.employeeNo;
    const dateTime   = alert.dateTime;
    const serialNo   = alert.AccessControllerEvent.serialNo;
    
    await processPunch(employeeNo, dateTime, serialNo);
    
    res.status(200).send('&lt;Response&gt;&lt;status&gt;OK&lt;/status&gt;&lt;/Response&gt;');
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).send('Internal Server Error');
  }
};
    </div>
    <h3>8.2 Verification of Authentication Types</h3>
    <p>
      We check major/minor event codes to ensure checkout/checkin is only written if authentication succeeded (e.g. Code <code>5/75</code> for face match, <code>5/38</code> for fingerprint match).
    </p>
  </div>

  <!-- PAGE 10: CLOCK DRIFT & TAMPERING THREAT -->
  <div class="page-break">
    <h2>9. Clock Drift & Tampering Threat Analysis</h2>
    <p>
      Relying on the device-pushed <code>dateTime</code> introduces a vulnerability: if the terminal's internal clock is manipulated or drifts, check-in timestamps will be incorrect.
    </p>
    <h3>9.1 Skew Validation Algorithm</h3>
    <p>
      Every incoming punch is validated by comparing the payload <code>dateTime</code> against the server's NTP clock:
    </p>
    <div class="diagram">
            +------------------------+
            | Incoming Punch Log     |
            | (deviceTime: T_dev)    |
            +------------------------+
                        |
                        v
            +------------------------+
            | Fetch Server Time      |
            | (serverTime: T_srv)    |
            +------------------------+
                        |
                        v
          Is |T_dev - T_srv| > 10 mins?
             /                 \
            /                   \
        [Yes]                   [No]
          |                      |
          v                      v
 Flag Alert: clock_drift    Write record using T_dev
 Reject check-in auto-status
    </div>
    <h3>9.2 NTP Synchronization Setup</h3>
    <p>
      To prevent drift, the terminal is configured to sync every hour with <code>time.google.com</code> via SNTP protocol.
    </p>
  </div>

  <!-- PAGE 11: THE DOUBLE-SCAN PROXIMITY VULNERABILITY -->
  <div class="page-break">
    <h2>10. The Double-Scan Proximity Vulnerability</h2>
    <p>
      Unlike mobile apps where checking in requires manual button presses, a face recognition terminal scans users automatically when they stand in front of the camera.
    </p>
    <h3>11.1 The Session Corruption Loop</h3>
    <p>
      If an employee stands near the entrance talking to a colleague, the terminal will repeatedly detect their face and push punches:
    </p>
    <div class="diagram">
      Time 08:30:00 -> Face Detected -> Webhook -> Checks In (Status: Working)
      Time 08:30:04 -> Face Detected -> Webhook -> Checks Out (Status: Offline)
      Time 08:30:08 -> Face Detected -> Webhook -> Checks In (Status: Working)
      Time 08:30:12 -> Face Detected -> Webhook -> Checks Out (Status: Offline)
    </div>
    <p>
      This causes session corruption, generating incorrect working hours, incorrect overtime calculations, and corrupt break logs.
    </p>
    <h3>11.2 Operational Impact</h3>
    <p>
      If left unmitigated, employees will accidentally check themselves out immediately after checking in. The admin would have to manually correct logs daily.
    </p>
  </div>

  <!-- PAGE 12: ALGORITHMIC COOLDOWN ENGINE -->
  <div class="page-break">
    <h2>11. Algorithmic Cooldown Engine</h2>
    <p>
      To resolve the double-scan proximity issue, we implement a **10-minute cooldown transaction guard** inside the Cloud Function.
    </p>
    <h3>11.1 Cooldown Check Implementation</h3>
    <div class="code-block">
async function processPunch(employeeNo, dateTime, serialNo) {
  const db = getDb();
  const punchTime = new Date(dateTime).getTime();
  
  // Resolve User
  const userSnap = await db.collection('users').where('hikvisionId', '==', employeeNo).limit(1).get();
  if (userSnap.empty) throw new Error(<code>Unknown Hikvision ID: \${employeeNo}</code>);
  const userId = userSnap.docs[0].id;

  const cooldownRef = db.collection('cooldowns').doc(userId);
  await db.runTransaction(async (transaction) => {
    const cooldownDoc = await transaction.get(cooldownRef);
    
    if (cooldownDoc.exists) {
      const lastPunchTime = cooldownDoc.data().lastPunchTime;
      if (punchTime - lastPunchTime &lt; 600000) { // 10 minutes in ms
        console.log(<code>[Cooldown] Discarding duplicate punch for \${userId}. Delta: \${(punchTime - lastPunchTime)/1000}s</code>);
        return; // Ignore punch silently
      }
    }
    
    // Valid punch: Update cooldown cursor
    transaction.set(cooldownRef, { lastPunchTime: punchTime, serialNo });
    await routePunchToAttendance(userId, userSnap.docs[0].data(), punchTime);
  });
}
    </div>
  </div>

  <!-- PAGE 13: OFFLINE CACHE & BATCH UPLOAD -->
  <div class="page-break">
    <h2>12. Offline Cache & Batch Upload Management</h2>
    <p>
      If the office internet router loses connection, the Hikvision terminal cannot push webhooks. The device stores up to 150,000 logs in its internal database cache.
    </p>
    <h3>12.1 Batch Sync Recovery</h3>
    <p>
      When the internet connection is restored, the device pushes all cached events as a sequential batch.
    </p>
    <div class="diagram">
Internet restored at 12:00:00. Pushes buffered logs:
  - Punch 1: User A, deviceTime: 08:55:00 (Buffered) -> Processed
  - Punch 2: User B, deviceTime: 08:58:00 (Buffered) -> Processed
  - Punch 3: User C, deviceTime: 09:02:00 (Buffered) -> Processed
    </div>
    <h3>12.2 Skip Cooldown Check during Recovery</h3>
    <p>
      Because we need to log check-ins and check-outs that occurred hours ago, we skip the cooldown checks *only* if the incoming punch's transaction serial number is sequential and the event age is greater than 10 minutes, ensuring historical synchronization completes accurately.
    </p>
  </div>

  <!-- PAGE 14: DATABASE INDEXING & USER SCHEMA -->
  <div class="page-break">
    <h2>13. Database Indexing & User Schema Specifications</h2>
    <p>
      To match event logs with users, we extend the Firestore schemas.
    </p>
    <h3>13.1 User Profile Document</h3>
    <p>
      Path: <code>/users/{userId}</code>
    </p>
    <div class="code-block">
{
  "name": "Shaz",
  "email": "shaz@company.com",
  "role": "employee",
  "department": "Engineering",
  "hikvisionId": "104", // Unique mapped identifier
  "createdAt": "2026-07-14T05:00:00.000Z"
}
    </div>
    <h3>13.2 Index Constraints</h3>
    <p>
      We configure a composite index on Firestore:
    </p>
    <table class="table">
      <thead>
        <tr>
          <th>Collection</th>
          <th>Field 1</th>
          <th>Field 2</th>
          <th>Index Type</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>users</td>
          <td>hikvisionId</td>
          <td>role</td>
          <td>Single Field / Unique</td>
        </tr>
        <tr>
          <td>attendance/{date}/records</td>
          <td>employeeId</td>
          <td>checkInTime</td>
          <td>Composite / Ascending</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- PAGE 15: ADMIN CONTROL PANEL SPECIFICATION -->
  <div class="page-break">
    <h2>14. Admin Control Panel Specification</h2>
    <p>
      To link employees with the terminal, we add configuration fields to the Admin Web and Mobile applications.
    </p>
    <h3>14.1 ID Assignment Interface</h3>
    <p>
      In <code>EmployeeDetailScreen.jsx</code> under the edit drawer, we add a field **Terminal ID Mapping**.
    </p>
    <div class="code-block">
&lt;div style={{ marginTop: 16 }}&gt;
  &lt;label style={styles.label}&gt;Hikvision Enrollment ID&lt;/label&gt;
  &lt;input
    className="input"
    type="text"
    placeholder="e.g. 104"
    value={hikvisionId}
    onChange={(e) => setHikvisionId(e.target.value)}
  /&gt;
&lt;/div&gt;
    </div>
    <h3>14.2 Database Uniqueness Guard</h3>
    <p>
      Before writing the updated ID, the client app runs a query to ensure the ID is not already assigned to another employee:
    </p>
    <div class="code-block">
const checkUnique = async (id, uid) => {
  const snap = await getDocs(query(collection(db, 'users'), where('hikvisionId', '==', id)));
  const dup = snap.docs.find(d => d.id !== uid);
  if (dup) throw new Error(<code>ID already assigned to \${dup.data().name}</code>);
};
    </div>
  </div>

  <!-- PAGE 16: EMPLOYEE DASHBOARD REAL-TIME SYNC -->
  <div class="page-break">
    <h2>15. Employee Dashboard Real-Time Sync</h2>
    <p>
      Because our apps are built on reactive Firestore state listeners, the employee does not need to refresh their app after scanning their face.
    </p>
    <h3>15.1 UI Listeners</h3>
    <p>
      The mobile React Native app and Web PWA run real-time document listeners:
    </p>
    <div class="code-block">
useEffect(() => {
  if (!profile?.id) return;
  const todayKey = getTodayKey();
  
  // Real-time listener for today's record
  const unsub = onSnapshot(doc(db, 'attendance', todayKey, 'records', profile.id), (snap) => {
    if (snap.exists()) {
      setTodayRecord(snap.data());
      // Updates status text and triggers duration tickers
    }
  });
  return () => unsub();
}, [profile?.id]);
    </div>
    <h3>15.2 Zero Power State</h3>
    <p>
      When the employee receives updates, their app is in a passive listening state. Firebase WebSocket listeners consume practically 0% battery when idle.
    </p>
  </div>

  <!-- PAGE 17: MULTI-LOCATION ROUTING ENGINE -->
  <div class="page-break">
    <h2>16. Multi-Location Routing Engine</h2>
    <p>
      For clients with multiple offices, our backend webhook routes punches dynamically based on the device serial number.
    </p>
    <h3>16.1 Location Configuration</h3>
    <p>
      Firestore config matches device serials with specific office profiles:
    </p>
    <div class="code-block">
{
  "terminals": {
    "ZK950012048590": {
      "locationId": "loc_hyd",
      "locationName": "Hyderabad HQ",
      "officeHours": { "startHour": 9, "startMinute": 0 }
    },
    "ZK950012048999": {
      "locationId": "loc_blr",
      "locationName": "Bangalore Branch",
      "officeHours": { "startHour": 9, "startMinute": 30 }
    }
  }
}
    </div>
    <h3>16.2 Location Resolution Code</h3>
    <p>
      The webhook resolves target configurations dynamically using the device identity:
    </p>
    <div class="code-block">
const deviceConfig = terminalsConfig[deviceSerial];
if (!deviceConfig) throw new Error("Unknown terminal registration");

const locationId = deviceConfig.locationId;
const officeHours = deviceConfig.officeHours;
    </div>
  </div>

  <!-- PAGE 18: PROJECT ROADMAP & TIMELINE -->
  <div class="page-break">
    <h2>17. Project Roadmap & Implementation Timeline</h2>
    <p>
      This roadmap outlines the milestones for direct development.
    </p>
    <h3>18.1 Implementation Stages</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Milestone</th>
          <th>Task description</th>
          <th>Estimated effort</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Milestone 1</strong></td>
          <td>Database extensions (Firestore indices, new <code>/hikvisionLogs</code> collection)</td>
          <td>1 Day</td>
          <td>Completed</td>
        </tr>
        <tr>
          <td><strong>Milestone 2</strong></td>
          <td>Express cloud function development, XML parser, and routing engine</td>
          <td>3 Days</td>
          <td>In progress</td>
        </tr>
        <tr>
          <td><strong>Milestone 3</strong></td>
          <td>Admin UI panels (uniqueness check, user edit fields mapping)</td>
          <td>2 Days</td>
          <td>In progress</td>
        </tr>
        <tr>
          <td><strong>Milestone 4</strong></td>
          <td>Local device Wi-Fi configuration and listening station setup</td>
          <td>1 Day</td>
          <td>Pending</td>
        </tr>
        <tr>
          <td><strong>Milestone 5</strong></td>
          <td>Pilot test run (10 testers, dry runs)</td>
          <td>2 Days</td>
          <td>Pending</td>
        </tr>
      </tbody>
    </table>
    <h3>18.2 Critical Path</h3>
    <p>
      Milestone 2 (Express Webhook development) is the critical path block. We must verify XML structure variations between various Hikvision firmware updates.
    </p>
  </div>

  <!-- PAGE 19: DISASTER RECOVERY & TROUBLESHOOTING -->
  <div class="page-break">
    <h2>18. Disaster Recovery & Troubleshooting Protocols</h2>
    <p>
      Physical terminals operate in real-world office environments and will encounter connectivity and hardware errors.
    </p>
    <h3>19.1 Failure Recovery Playbook</h3>
    <ul>
      <li><strong>Scenario 1: System loses network access.</strong>
        <br>
        <em>Effect:</em> Real-time database synchronizations pause.
        <br>
        <em>Recovery:</em> The Hikvision terminal continues logging scans offline. Once connection is restored, the terminal pushes buffered events sequentially.
      </li>
      <li><strong>Scenario 2: Camera lens gets dirty or fingerprint sensor degrades.</strong>
        <br>
        <em>Effect:</em> Face matching fails.
        <br>
        <em>Recovery:</em> Employees use the touch screen keypad to punch in using their passcode + Pin, which uses the same webhook routing logic.
      </li>
      <li><strong>Scenario 3: Server crash or webhook timeouts.</strong>
        <br>
        <em>Effect:</em> Webhook calls fail.
        <br>
        <em>Recovery:</em> The terminal retries failed webhook requests automatically until a <code>200 OK</code> is returned by the server.
      </li>
    </ul>
  </div>

  <!-- PAGE 20: STRATEGIC RECOMMENDATIONS & CONCLUSION -->
  <div class="page-break">
    <h2>19. Strategic Recommendations & Conclusion</h2>
    <p>
      Deploying the Hikvision MinMoe (DS-K1T343EFWX) terminal provides a secure, cost-effective alternative to native iOS application distribution.
    </p>
    <div class="accent-box">
      <div class="accent-box-title">System Architecture Verification</div>
      <p style="margin: 0; font-size: 10pt; text-align: left;">
        - **Bypasses iOS constraints** at ₹0 developer costs.
        <br>
        - **Resolves phone battery drain** (No active background scanner).
        <br>
        - **Protects against clock tampering** (NTP sync + server validations).
        <br>
        - **Prevents session corruption** (10-minute cooldown transaction engine).
      </p>
    </div>
    <p>
      We recommend proceeding directly with the implementation of the webhook router (Milestone 2) to complete integration.
    </p>
    
    <div style="margin-top: 100px; border-top: 1px solid #CBD5E1; padding-top: 15px;">
      <h4 style="margin: 0; color: #475569;">Approvals & Sign-off</h4>
      <div style="display: flex; justify-content: space-between; margin-top: 30px;">
        <div>
          <div style="border-bottom: 1px solid #94A3B8; width: 180px; height: 30px;"></div>
          <p style="font-size: 8.5pt; color: #64748B; margin-top: 4px;">Systems Lead Architect</p>
        </div>
        <div>
          <div style="border-bottom: 1px solid #94A3B8; width: 180px; height: 30px;"></div>
          <p style="font-size: 8.5pt; color: #64748B; margin-top: 4px;">Project Technical Sponsor</p>
        </div>
      </div>
    </div>
  </div>

</body>
</html>
`;

const htmlFilePath = path.join(__dirname, 'temp_hikvision_report.html');
const pdfFilePath = path.join(__dirname, 'Hikvision_Integration_Architecture_Spec.pdf');

// Write the HTML report to a temporary file
fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');

console.log('HTML written successfully. Compiling PDF using headless MS Edge...');

// Command to execute headless MS Edge to print the HTML file to PDF
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const command = `"${edgePath}" --headless --disable-gpu --print-to-pdf="${pdfFilePath}" "${htmlFilePath}"`;

exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('Error generating PDF:', error);
    process.exit(1);
  }
  console.log('Hikvision PDF Report generated successfully at:', pdfFilePath);
  // Clean up the temporary HTML file
  try {
    fs.unlinkSync(htmlFilePath);
  } catch (e) {
    console.warn('Could not clean up temporary HTML file:', e);
  }
  process.exit(0);
});
