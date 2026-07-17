const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>iOS Deployment Alternatives & Biometric Integration Report</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
    
    @page {
      size: A4;
      margin: 20mm;
      @bottom-right {
        content: counter(page);
      }
    }
    
    body {
      font-family: 'Inter', sans-serif;
      color: #0F172A;
      line-height: 1.6;
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
      font-size: 11.5pt;
    }

    h1, h2, h3, h4 {
      color: #1E3A8A;
      font-weight: 700;
      margin-top: 0;
    }

    h1 {
      font-size: 26pt;
      line-height: 1.2;
      border-bottom: 3px solid #3B82F6;
      padding-bottom: 8px;
    }

    h2 {
      font-size: 18pt;
      border-bottom: 2px solid #E2E8F0;
      padding-bottom: 6px;
      margin-top: 24px;
      margin-bottom: 12px;
    }

    h3 {
      font-size: 14pt;
      color: #0F172A;
      margin-top: 16px;
    }

    p {
      margin-top: 0;
      margin-bottom: 12px;
      text-align: justify;
    }

    ul, ol {
      margin-top: 0;
      margin-bottom: 12px;
      padding-left: 20px;
    }

    li {
      margin-bottom: 6px;
    }

    .page-break {
      page-break-before: always;
      break-before: page;
    }

    .cover-page {
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-sizing: border-box;
      padding: 40px 0;
    }

    .cover-header {
      border-bottom: 4px solid #1E3A8A;
      padding-bottom: 20px;
    }

    .cover-title {
      font-size: 32pt;
      font-weight: 800;
      color: #1E3A8A;
      line-height: 1.15;
    }

    .cover-subtitle {
      font-size: 18pt;
      font-weight: 400;
      color: #475569;
      margin-top: 12px;
    }

    .cover-meta {
      margin-top: 100px;
      font-size: 12pt;
      color: #334155;
    }

    .meta-row {
      display: flex;
      margin-bottom: 8px;
    }

    .meta-label {
      font-weight: 700;
      width: 150px;
      color: #0F172A;
    }

    .meta-value {
      color: #475569;
    }

    .table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
      font-size: 10pt;
    }

    .table th, .table td {
      border: 1px solid #CBD5E1;
      padding: 10px;
      text-align: left;
    }

    .table th {
      background-color: #F1F5F9;
      font-weight: 700;
      color: #1E3A8A;
    }

    .table tr:nth-child(even) {
      background-color: #F8FAFC;
    }

    .diagram {
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 16px;
      font-family: monospace;
      font-size: 10pt;
      white-space: pre-wrap;
      margin-bottom: 16px;
    }

    .code-block {
      background-color: #0F172A;
      color: #F8FAFC;
      padding: 14px;
      border-radius: 8px;
      font-family: 'Courier New', Courier, monospace;
      font-size: 9.5pt;
      margin-bottom: 16px;
      overflow-x: auto;
    }

    .accent-box {
      background-color: #EFF6FF;
      border-left: 4px solid #3B82F6;
      padding: 12px 16px;
      margin-bottom: 16px;
      border-radius: 0 8px 8px 0;
    }

    .accent-box-title {
      font-weight: 700;
      color: #1E3A8A;
      margin-bottom: 4px;
    }
  </style>
</head>
<body>

  <!-- PAGE 1: COVER PAGE -->
  <div class="cover-page">
    <div class="cover-header">
      <div class="cover-title">STRATEGIC ANALYSIS REPORT</div>
      <div class="cover-subtitle">iOS Deployment Alternatives & Biometric Integration Options for Employee Attendance Systems</div>
    </div>
    
    <div class="cover-meta">
      <div class="meta-row">
        <span class="meta-label">Prepared For:</span>
        <span class="meta-value">Executive Management</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Project Scope:</span>
        <span class="meta-value">Multi-Location Attendance System Redesign</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Prepared By:</span>
        <span class="meta-value">Lead Systems Architect / Senior SDE</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Date of Issue:</span>
        <span class="meta-value">July 14, 2026</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Classification:</span>
        <span class="meta-value">Confidential - Internal Use Only</span>
      </div>
    </div>

    <div style="border-top: 1px solid #E2E8F0; padding-top: 20px; font-size: 9.5pt; color: #64748B;">
      This document outlines alternative mechanisms for managing employee attendance tracking for iOS users and evaluating biometric integration models to completely bypass App Store fees, enterprise licensing requirements, and D-U-N-S registration bottlenecks.
    </div>
  </div>

  <!-- PAGE 2: EXECUTIVE SUMMARY -->
  <div class="page-break">
    <h2>1. Executive Summary</h2>
    <p>
      The modernization of corporate attendance tracking processes requires a robust, location-verified, and cross-platform infrastructure. Currently, our mobile attendance solution relies on a native React Native application using Bluetooth Low Energy (BLE) beacon detection for location check-ins. While this system works seamlessly on Android, iOS deployment introduces severe roadblocks. Specifically, publishing the native application for internal company use requires an Apple Developer Account. The registration process necessitates a D-U-N-S (Data Universal Numbering System) number, and Apple requires a recurring annual fee of $99 USD (Standard) or $299 USD (Enterprise). 
    </p>
    <p>
      Given that the client does not possess a D-U-N-S number, refuses to pay recurring Apple subscription fees, and requires a simple, maintenance-free roll-out for iPhone employees, alternative deployment and tracking strategies must be explored.
    </p>
    <div class="accent-box">
      <div class="accent-box-title">Key Objective</div>
      <p style="margin: 0; font-size: 11pt; text-align: left;">
        Identify, design, and detail alternative tracking channels for iOS users that eliminate the need for standard App Store publishing, while maintaining high anti-spoofing security and supporting potential integration with physical biometric hardware (fingerprint readers).
      </p>
    </div>
    <p>
      This report analyzes four primary technical pathways:
    </p>
    <ol>
      <li><strong>iOS Application Distribution Workarounds:</strong> Utilizing Ad Hoc provisioning, TestFlight, or Apple Business Manager.</li>
      <li><strong>Progressive Web Application (PWA) with Geolocation:</strong> Bypassing the App Store entirely using a browser-based, location-gated application.</li>
      <li><strong>Rotating Dynamic QR Code System:</strong> Using a tablet screen at the office entrance displaying secure, time-locked QR codes to verify physical presence.</li>
      <li><strong>Physical Biometric Integration:</strong> Syncing local network fingerprint devices directly to the cloud backend.</li>
    </ol>
  </div>

  <!-- PAGE 3: APPLE DEVELOPER ACCOUNT CONSTRAINTS -->
  <div class="page-break">
    <h2>2. Apple iOS Developer Account Constraints</h2>
    <p>
      Apple maintains a highly restricted sandboxed ecosystem for iOS applications, enforcing strict distribution rules. Unlike Android, which permits free sideloading of APK files directly from an email, website, or local storage, iOS prevents arbitrary application installation to protect user security and monetize developer access.
    </p>
    <h3>2.1 The D-U-N-S Number Requirement</h3>
    <p>
      To publish an app as an organization (which is required to limit distribution to internal employees or distribute private apps), Apple mandates a D-U-N-S number. Dun & Bradstreet issues this unique nine-digit identifier to verify the organization's legal status, location, and corporate entity type. For many private businesses and emerging companies, acquiring a D-U-N-S number introduces significant administrative delays, paperwork, and requirements for corporate registration documents.
    </p>
    <h3>2.2 Fee Structures and Account Types</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Account Type</th>
          <th>Annual Cost</th>
          <th>Verification Requirements</th>
          <th>Distribution Channel</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Individual Developer</td>
          <td>$99 USD</td>
          <td>Government ID & Personal Verification</td>
          <td>Public App Store Only</td>
        </tr>
        <tr>
          <td>Organizational Developer</td>
          <td>$99 USD</td>
          <td>D-U-N-S Number, Legal Sign-off, Corp Registry</td>
          <td>Public Store / Custom B2B (Private)</td>
        </tr>
        <tr>
          <td>Enterprise Developer</td>
          <td>$299 USD</td>
          <td>Strict Audits, D-U-N-S, Large Employee Base</td>
          <td>In-House / Direct Sideloading Links</td>
        </tr>
      </tbody>
    </table>
    <h3>2.3 Impact on Client Project</h3>
    <p>
      Since the client is unwilling to pay recurring fees and lacks a D-U-N-S number, pursuing standard organizational or enterprise Apple accounts is blocked. Sideloading native IPA files via private tools (such as AltStore or Cydia Impactor) requires employees to re-sign the app every 7 days using personal Apple IDs, which is completely unviable for corporate operations.
    </p>
  </div>

  <!-- PAGE 4: ALTERNATIVE 1 - APPLE DISTRIBUTION WORKAROUNDS -->
  <div class="page-break">
    <h2>3. Alternative 1: iOS Application Distribution Workarounds</h2>
    <p>
      If the client insists on maintaining a native iOS app, there are a few restricted pathways that do not require public App Store publishing, although they do not completely escape the need for a developer account.
    </p>
    <h3>3.1 Ad Hoc Provisioning</h3>
    <p>
      Ad Hoc distribution allows developers to package an application for up to 100 specific iOS devices per year. However, this process requires registering the unique hardware identifier (UDID) of every single employee's iPhone inside the Apple Developer Portal, rebuilding the app, and re-exporting it.
    </p>
    <div class="accent-box" style="background-color: #FEF2F2; border-left-color: #EF4444;">
      <div class="accent-box-title" style="color: #991B1B;">Critical Limitations of Ad Hoc</div>
      <p style="margin: 0; font-size: 11pt; color: #991B1B; text-align: left;">
        Every time a new employee is hired or changes their iPhone, their UDID must be manually extracted, added to the portal, and a new IPA compiled and distributed. This introduces severe administrative overhead.
      </p>
    </div>
    <h3>3.2 TestFlight Beta Distribution</h3>
    <p>
      TestFlight allows distributing beta versions of apps to internal (100 users) and external (10,000 users) testers.
    </p>
    <ul>
      <li><strong>External Testing:</strong> Requires Apple Beta Review, which checks the app against the same guidelines as the public store.</li>
      <li><strong>Expiration:</strong> Every build uploaded to TestFlight automatically expires after exactly 90 days. The developer must upload a new build at least once every 3 months, or the app will stop launching on all employee devices.</li>
    </ul>
    <h3>3.3 Custom App Distribution via Apple Business Manager (ABM)</h3>
    <p>
      This represents Apple's standard private distribution method. The app is submitted to Apple for review but marked as "Private B2B". It is then distributed to the client's Apple Business Manager account. This still requires a D-U-N-S number to register for ABM, making it unusable under the current constraints.
    </p>
  </div>

  <!-- PAGE 5: ALTERNATIVE 2 - GEOLOCATED PROGRESSIVE WEB APP (PWA) -->
  <div class="page-break">
    <h2>4. Alternative 2: Progressive Web Apps (PWA) with Geolocation</h2>
    <p>
      A Progressive Web Application (PWA) is a website designed to act like a native app. Users can add it to their iPhone home screen via the "Add to Home Screen" action in Safari. It runs in standalone mode, removing browser URL bars and address details.
    </p>
    <h3>4.1 Architecture and Geolocation Verification</h3>
    <p>
      To check in or out, the employee loads the web page. The web app requests permission to access the device's location. It then calls the browser's HTML5 Geolocation API to fetch coordinates:
    </p>
    <div class="code-block">
navigator.geolocation.getCurrentPosition((position) => {
  const latitude = position.coords.latitude;
  const longitude = position.coords.longitude;
  const accuracy = position.coords.accuracy;
  // Send to backend for validation
}, (error) => {
  console.error("Location access denied", error);
}, { enableHighAccuracy: true });
    </div>
    <p>
      The backend computes the Haversine distance between the employee's coordinates and the coordinate boundaries of the assigned office location. If the distance is less than the allowed threshold (e.g. 50 meters), the check-in is logged.
    </p>
    <h3>4.2 Key Advantages</h3>
    <ul>
      <li><strong>No App Store:</strong> Zero dependency on Apple or Google play review, policies, and annual developer fees.</li>
      <li><strong>Instant Deployment:</strong> Any bug fixes or features deployed to the web server are immediately available to all users on page refresh.</li>
    </ul>
    <h3>4.3 Spoofing Risks</h3>
    <p>
      iOS browsers allow users to fake coordinates using VPNs, proxy tools, or developer-mode location simulation tools. A tech-savvy employee can spoof their location coordinates, making it look like they are checking in from the office while remaining at home.
    </p>
  </div>

  <!-- PAGE 6: ALTERNATIVE 3 - ROTATING DYNAMIC QR CODE DISPLAY -->
  <div class="page-break">
    <h2>5. Alternative 3: Rotating Dynamic QR Code System</h2>
    <p>
      To prevent geolocation spoofing while avoiding the native App Store, we can introduce a physical checkpoint inside the office lobby: a permanent screen or tablet displaying a dynamic, rotating QR code. Employees scan this QR code with their mobile browser to check in/out.
    </p>
    <h3>5.1 Security Protocol (Time-Locked Tokens)</h3>
    <p>
      To prevent employees from taking a screenshot of the QR code and messaging it to absent coworkers (who could scan it from home), the QR code must rotate frequently, similar to Google Authenticator (TOTP).
    </p>
    <div class="diagram">
+------------------+     Gen Token (Seed + Salt + Time)      +--------------------+
|  Office Display  | -------------------------------------> | Dynamic QR Code    |
|  (Entrance Web)  |                                        | (Rotates every 15s)|
+------------------+                                        +--------------------+
                                                                      |
                                                                      | Physical Scan
                                                                      v
+------------------+     Verifies token is active            +--------------------+
|  Backend Server  | <------------------------------------- | Employee iPhone    |
|  (Firestore API) |                                        | (Web PWA Camera)   |
+------------------+                                        +--------------------+
    </div>
    <h3>5.2 Mathematical Formulation</h3>
    <p>
      The server and display compute a secure token based on a shared secret and the current time epoch:
    </p>
    <p>
      Let \(S\) be the location's shared secret key, \(T\) be the current Unix timestamp in seconds, and \(P\) be the rotation period (e.g., 15 seconds).
    </p>
    <p>
      The current time step interval is calculated as:
      \[I = \lfloor \frac{T}{P} \rfloor\]
    </p>
    <p>
      The dynamic token is generated using a secure SHA-256 HMAC hash:
      \[\text{Token} = \text{HMAC-SHA256}(S, I)\]
    </p>
    <p>
      The QR code displays: <code>https://attendance-pwa.com/scan?locId=LOC_001&amp;token=Token</code>. When scanned, the server validates both the current time step \(I\) and the previous step \(I-1\) to account for network latency.
    </p>
  </div>

  <!-- PAGE 7: ALTERNATIVE 3 - DISPLAY IMPLEMENTATION -->
  <div class="page-break">
    <h2>6. Dynamic QR Code: Implementation & Interface Flow</h2>
    <p>
      This approach requires two separate web interfaces in our PWA project:
    </p>
    <h3>6.1 The Entrance Display App</h3>
    <p>
      An administrative screen displayed on an iPad or Android Tablet mounted on the office wall. It connects to the internet and runs a secure, loop-based webpage that updates the QR code every 15 seconds.
    </p>
    <div class="code-block">
// Updates the QR code on the wall display
setInterval(() => {
  const timeStep = Math.floor(Date.now() / 15000);
  const rawToken = sha256(officeSecret + timeStep);
  updateQRCodeUI("https://my-app.com/scan?token=" + rawToken + "&amp;loc=" + officeId);
}, 15000);
    </div>
    <h3>6.2 The Employee Scan Web Interface</h3>
    <p>
      Employees open the PWA on their iPhones, tap the "Scan QR Check-In" button, which requests camera permissions using the browser's WebRTC API. Once permissions are granted, it uses a lightweight JS scanner library (like 'html5-qrcode') to read the token.
    </p>
    <div class="accent-box">
      <div class="accent-box-title">Why this is spoof-proof</div>
      <p style="margin: 0; font-size: 11pt; text-align: left;">
        If an employee takes a photo of the QR code and sends it to a colleague, the colleague must scan it within 15 seconds. Given network lag, photo capture latency, and chat delivery times, reusing the token remotely is nearly impossible.
      </p>
    </div>
    <h3>6.3 Data Verification Pipeline</h3>
    <p>
      When the server receives the request, it verifies:
    </p>
    <ol>
      <li>Is the employee authenticated and active?</li>
      <li>Does the scanned token match <code>HMAC(S, I)</code> or <code>HMAC(S, I-1)</code>?</li>
      <li>Is the employee's browser geolocation also within the office radius? (Double-factor verification for maximum security).</li>
    </ol>
  </div>

  <!-- PAGE 8: ALTERNATIVE 4 - BIOMETRIC FINGERPRINT INTEGRATION -->
  <div class="page-break">
    <h2>7. Alternative 4: Biometric Fingerprint Scanner Integration</h2>
    <p>
      Integrating a physical fingerprint attendance machine eliminates the need for employee mobile devices, resolving all iOS deployment issues. Employees check in or out by placing their finger on the sensor.
    </p>
    <h3>7.1 Hardware Selection and Communication Models</h3>
    <p>
      Most modern biometric scanners (e.g. ZKTeco, Matrix COSEC, Realtime) support three primary interface methods:
    </p>
    <ol>
      <li><strong>Direct TCP/IP Socket Connection:</strong> The device sits on the local network, acting as a TCP server. A service connects to it on port 4370 (ZKTeco default) to pull logs.</li>
      <li><strong>ADMS / Cloud Push Protocol:</strong> The device automatically pushes punch data to a configured HTTP/HTTPS server in real-time. This is ideal since it operates over standard outbound web traffic and does not require opening firewall ports.</li>
      <li><strong>USB Log Pull:</strong> Logs are manually exported via a USB flash drive. This is unviable due to the lack of real-time visibility.</li>
    </ol>
    <h3>7.2 Hardware Specifications</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Feature</th>
          <th>ZKTeco Standalone (K40/uFace)</th>
          <th>ADMS Push-Capable Device</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Network Interface</td>
          <td>Ethernet (TCP/IP), Wi-Fi</td>
          <td>Ethernet, Wi-Fi, 4G Sim</td>
        </tr>
        <tr>
          <td>Sync Mode</td>
          <td>Local SDK Pull (requires polling)</td>
          <td>Cloud Push HTTP (Real-time push)</td>
        </tr>
        <tr>
          <td>Local Storage</td>
          <td>80,000 - 100,000 punch records</td>
          <td>100,000+ punch records</td>
        </tr>
        <tr>
          <td>Integration Complexity</td>
          <td>Moderate (requires local bridge service)</td>
          <td>Low (direct backend webhook endpoint)</td>
        </tr>
      </tbody>
    </table>
    <p>
      By choosing an ADMS push-enabled device, we can configure it to hit our cloud API endpoint directly every time an employee touches the scanner.
    </p>
  </div>

  <!-- PAGE 9: BIOMETRIC BRIDGE SERVICE ARCHITECTURE -->
  <div class="page-break">
    <h2>8. Biometric Bridge Service Architecture</h2>
    <p>
      If the client already owns a standard TCP/IP standalone biometric machine without ADMS capabilities, we must implement a local network bridge service to connect the machine to our cloud Firestore database.
    </p>
    <h3>8.1 System Topology</h3>
    <p>
      A lightweight service (written in Node.js or C#) runs on a local computer (e.g. reception desk PC) on the same office LAN as the fingerprint scanner.
    </p>
    <div class="diagram">
+---------------------+
| Biometric Device    |
| (IP: 192.168.1.150) |
+---------------------+
         |
         | Local TCP (Port 4370)
         v
+---------------------+
| Local Bridge Server | ----> Buffer Log in local SQLite database
| (Node.js Service)   |
+---------------------+
         |
         | Outbound HTTPS
         v
+---------------------+
| Cloud Firestore DB  | ----> Triggers UI updates & push notifications
+---------------------+
    </div>
    <h3>8.2 Local Sync Loop Logic</h3>
    <p>
      The local bridge service polls the fingerprint reader every 10 seconds, tracks the last synchronized record ID to avoid duplicates, and sends new records to the cloud.
    </p>
    <div class="code-block">
async function syncLogs() {
  const logs = await zkDevice.getAttendances(); // Fetch from machine
  const newLogs = logs.filter(log => log.uid > lastSyncedUid);
  
  for (const log of newLogs) {
    await firestore.collection('rawPunches').add({
      employeeId: log.deviceUserId,
      timestamp: new Date(log.timestamp),
      deviceSerialNumber: deviceSerial,
      syncTime: new Date()
    });
    lastSyncedUid = log.uid;
    saveConfig({ lastSyncedUid }); // Persist sync cursor
  }
}
    </div>
  </div>

  <!-- PAGE 10: SECURITY AND ANTI-SPOOFING ANALYSIS -->
  <div class="page-break">
    <h2>9. Security and Anti-Spoofing Analysis</h2>
    <p>
      Any attendance tracking system must guarantee that logged punches correspond to the physical presence of the employee at the designated workplace. Here we analyze the vulnerability profiles of our options.
    </p>
    <h3>9.1 Vulnerability Matrix</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Option</th>
          <th>Spoofing Vector</th>
          <th>Difficulty</th>
          <th>Mitigation Strategy</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Mobile BLE Beacon</td>
          <td>BLE Transmitter cloning</td>
          <td>High</td>
          <td>Rotate beacon advertisement key or encrypt payloads.</td>
        </tr>
        <tr>
          <td>PWA Geolocation</td>
          <td>Fake GPS developer apps</td>
          <td>Low</td>
          <td>Compare browser metadata, IP address, and network provider.</td>
        </tr>
        <tr>
          <td>Dynamic QR Code</td>
          <td>Remote screenshot sharing</td>
          <td>Medium</td>
          <td>Set rotation to 10 seconds; check scan latency.</td>
        </tr>
        <tr>
          <td>Biometric Scanner</td>
          <td>Physical silicone finger prints</td>
          <td>Extreme</td>
          <td>Use optical scanners with live-tissue detection.</td>
        </tr>
      </tbody>
    </table>
    <h3>9.2 Dynamic QR Rotation Validation Code</h3>
    <p>
      Below is the backend validation routine used to verify dynamic QR codes:
    </p>
    <div class="code-block">
function verifyScan(clientToken, officeSecret) {
  const currentInterval = Math.floor(Date.now() / 15000);
  
  // Accept current window and previous window to handle transit delays
  const validTokenCurrent = hash(officeSecret + currentInterval);
  const validTokenPrev    = hash(officeSecret + (currentInterval - 1));
  
  if (clientToken === validTokenCurrent || clientToken === validTokenPrev) {
    return { valid: true, error: null };
  }
  return { valid: false, error: "Token expired. Please rescan." };
}
    </div>
  </div>

  <!-- PAGE 11: COMPARATIVE ANALYSIS MATRIX -->
  <div class="page-break">
    <h2>10. Comparative Analysis Matrix</h2>
    <p>
      To assist management in choosing the optimal strategy for iOS employees, we rate each alternative across six critical dimensions.
    </p>
    <table class="table" style="font-size: 9.5pt;">
      <thead>
        <tr>
          <th>Evaluation Metric</th>
          <th>Native App + BLE</th>
          <th>Geolocated PWA</th>
          <th>Dynamic QR PWA</th>
          <th>Biometric Integration</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Apple License Cost</strong></td>
          <td>$99/yr + D-U-N-S req.</td>
          <td>$0</td>
          <td>$0</td>
          <td>$0</td>
        </tr>
        <tr>
          <td><strong>Device Dependency</strong></td>
          <td>Native App required</td>
          <td>Safari (No App Store)</td>
          <td>Safari (No App Store)</td>
          <td>No employee phone needed</td>
        </tr>
        <tr>
          <td><strong>Hardware Setup Cost</strong></td>
          <td>$30 (BLE beacons)</td>
          <td>$0</td>
          <td>$150 (Wall Tablet)</td>
          <td>$100-$300 per device</td>
        </tr>
        <tr>
          <td><strong>Spoofing Resistance</strong></td>
          <td>Very High</td>
          <td>Low</td>
          <td>Very High</td>
          <td>Absolute (Physically Secure)</td>
        </tr>
        <tr>
          <td><strong>Setup Timeline</strong></td>
          <td>2-4 Weeks (Apple hurdles)</td>
          <td>1 Week</td>
          <td>1-2 Weeks</td>
          <td>2-3 Weeks (Hardware configuration)</td>
        </tr>
        <tr>
          <td><strong>Employee Friction</strong></td>
          <td>Low (Auto check-in)</td>
          <td>Low (One-click)</td>
          <td>Medium (Scan at wall)</td>
          <td>Low (Touch finger)</td>
        </tr>
        <tr>
          <td><strong>Offline Support</strong></td>
          <td>Supported</td>
          <td>No</td>
          <td>No</td>
          <td>Excellent (Local buffer storage)</td>
        </tr>
      </tbody>
    </table>
    <h3>10.1 Cost-Benefit Summary</h3>
    <p>
      While <strong>Geolocated PWA</strong> offers the fastest, lowest-cost deployment, its security is weak. The <strong>Dynamic QR Code</strong> alternative balances zero licensing fees, low setup costs, and strong anti-spoofing security. <strong>Biometric integration</strong> offers the highest security and reliability, but requires physical hardware installation and local network configuration.
    </p>
  </div>

  <!-- PAGE 12: DATABASE SCHEMA & API PAYLOAD DETAILS -->
  <div class="page-break">
    <h2>11. Database Schema & API Payload Details</h2>
    <p>
      To support the alternatives, we must define structured Firestore database schemas and API payloads.
    </p>
    <h3>11.1 Dynamic QR Log Schema</h3>
    <p>
      Stored under 'qrScans' collection:
    </p>
    <div class="code-block">
{
  "scanId": "scan_892374928",
  "employeeId": "emp_shaz_01",
  "employeeName": "Shaz",
  "locationId": "loc_hyd_main",
  "tokenScanned": "c5a7df8b9c2a3e74f88123da4b",
  "timestamp": "2026-07-14T11:50:00.000Z",
  "deviceMetadata": {
    "os": "iOS",
    "browser": "Safari",
    "ipAddress": "183.82.115.220"
  },
  "verified": true
}
    </div>
    <h3>11.2 Biometric Punch Log Schema</h3>
    <p>
      Stored under 'biometricPunches' collection:
    </p>
    <div class="code-block">
{
  "punchId": "punch_zk_9823490",
  "employeeId": "emp_shaz_01",
  "deviceEnrollmentId": "14",
  "deviceSerialNumber": "ZK950012048590",
  "punchTime": "2026-07-14T11:49:58.000Z",
  "syncTime": "2026-07-14T11:50:02.000Z",
  "locationId": "loc_hyd_main",
  "status": "check_in"
}
    </div>
  </div>

  <!-- PAGE 13: PROJECT ROADMAP & TIMELINES -->
  <div class="page-break">
    <h2>12. Project Roadmap & Timelines</h2>
    <p>
      Implementing these modifications requires a structured, phased release cycle to minimize operations disruption.
    </p>
    <h3>12.1 Implementation Gantt Chart</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Phase</th>
          <th>Task Details</th>
          <th>Est. Duration</th>
          <th>Dependencies</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Phase 1</strong></td>
          <td>Database migration: update schemas for dynamic QR validation & raw biometric inputs.</td>
          <td>2 Days</td>
          <td>None</td>
        </tr>
        <tr>
          <td><strong>Phase 2</strong></td>
          <td>Build dynamic QR generation endpoint and display layout page.</td>
          <td>4 Days</td>
          <td>Phase 1</td>
        </tr>
        <tr>
          <td><strong>Phase 3</strong></td>
          <td>Integrate web camera scanner inside employee PWA portal.</td>
          <td>3 Days</td>
          <td>Phase 2</td>
        </tr>
        <tr>
          <td><strong>Phase 4</strong></td>
          <td>Write & test Node.js Local Bridge Service for TCP Biometric pulls.</td>
          <td>5 Days</td>
          <td>Phase 1</td>
        </tr>
        <tr>
          <td><strong>Phase 5</strong></td>
          <td>Hardware deployment: install entrance tablets and fingerprint devices at locations.</td>
          <td>4 Days</td>
          <td>Phase 3, Phase 4</td>
        </tr>
        <tr>
          <td><strong>Phase 6</strong></td>
          <td>Pilot testing, employee onboarding, and final launch.</td>
          <td>3 Days</td>
          <td>Phase 5</td>
        </tr>
      </tbody>
    </table>
    <h3>12.2 Critical Path</h3>
    <p>
      The critical path runs through the implementation of the web camera scanner integration (Phase 3). Because Safari on iOS handles camera permissions in a highly restrictive manner (requiring explicit user gestures), testing browser WebRTC APIs on target devices must begin early.
    </p>
  </div>

  <!-- PAGE 14: FAILURE MODES & RECOVERY PROCEDURES -->
  <div class="page-break">
    <h2>13. Failure Modes & Recovery Procedures</h2>
    <p>
      Systems operating in real-world office conditions will encounter hardware, network, and human errors. We must define clear disaster recovery procedures.
    </p>
    <h3>13.1 Troubleshooting Protocols</h3>
    <ul>
      <li><strong>Scenario 1: Office internet drops out.</strong>
        <br>
        <em>Effect:</em> The Entrance Display tablet cannot fetch new time steps, and the fingerprint bridge service cannot push to Firestore.
        <br>
        <em>Recovery:</em> The biometric machine buffers up to 100,000 logs locally. Once internet connectivity is restored, the local bridge service automatically flushes the queue. For QR scans, the display app enters "Local Fallback Mode", generating offline codes that the employee’s phone caches locally until their phone goes online.
      </li>
      <li><strong>Scenario 2: Employee's phone camera fails to focus.</strong>
        <br>
        <em>Effect:</em> The employee cannot scan the Dynamic QR code.
        <br>
        <em>Recovery:</em> The PWA portal provides a fallback manual check-in form requiring GPS validation. The punch is flagged for admin review.
      </li>
      <li><strong>Scenario 3: Biometric scanner mismatch.</strong>
        <br>
        <em>Effect:</em> An employee's fingerprint is not recognized (dry skin/damaged sensor).
        <br>
        <em>Recovery:</em> The device keypad fallback allows entering an employee ID + pin code.
      </li>
    </ul>
    <h3>13.2 Emergency Bypass Procedures</h3>
    <p>
      In case of complete hardware failure, admins can activate "Manual Day Log Override" in the Admin Dashboard, enabling employees to check in via location services directly from their browsers without QR or fingerprint checks.
    </p>
  </div>

  <!-- PAGE 15: RECOMMENDATIONS & STRATEGIC CONCLUSION -->
  <div class="page-break">
    <h2>14. Strategic Recommendations & Conclusion</h2>
    <p>
      Deploying mobile attendance tracking for iOS devices without developer accounts or annual subscription fees requires moving away from native App Store distribution. We have analyzed the core alternatives and suggest a concrete hybrid recommendation.
    </p>
    <div class="accent-box">
      <div class="accent-box-title">The Recommended Path: Hybrid Model</div>
      <p style="margin: 0; font-size: 11.5pt; text-align: left;">
        <strong>Phase 1 (Immediate):</strong> Implement the Geolocated PWA for iOS users. This resolves immediate access constraints at zero cost.
        <br>
        <strong>Phase 2 (Mid-term):</strong> Deploy the Dynamic QR Code Entrance Display to secure the check-in process against location spoofing.
        <br>
        <strong>Phase 3 (Enterprise scale):</strong> Integrate biometric fingerprint scanners at primary locations, syncing them to Firestore for hands-free tracking.
      </p>
    </div>
    <p>
      By implementing this roadmap, the client completely avoids Apple's Developer Account fees, avoids all D-U-N-S registration hurdles, and obtains a high-security attendance system compatible with both native Android and web-based iOS users.
    </p>
    
    <div style="margin-top: 100px; border-top: 2px solid #E2E8F0; padding-top: 20px;">
      <h4 style="margin: 0; color: #475569;">Sign-off & Approval</h4>
      <div style="display: flex; justify-content: space-between; margin-top: 30px;">
        <div>
          <div style="border-bottom: 1px solid #94A3B8; width: 200px; height: 30px;"></div>
          <p style="font-size: 9pt; color: #64748B; margin-top: 4px;">Systems Architect</p>
        </div>
        <div>
          <div style="border-bottom: 1px solid #94A3B8; width: 200px; height: 30px;"></div>
          <p style="font-size: 9pt; color: #64748B; margin-top: 4px;">Project Sponsor / Client Representative</p>
        </div>
      </div>
    </div>
  </div>

</body>
</html>
`;

const htmlFilePath = path.join(__dirname, 'temp_report.html');
const pdfFilePath = path.join(__dirname, 'iOS_Deployment_Alternatives_Report.pdf');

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
  console.log('PDF Report generated successfully at:', pdfFilePath);
  // Clean up the temporary HTML file
  try {
    fs.unlinkSync(htmlFilePath);
  } catch (e) {
    console.warn('Could not clean up temporary HTML file:', e);
  }
  process.exit(0);
});
