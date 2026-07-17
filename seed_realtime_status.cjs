const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, collection, getDocs, deleteDoc, Timestamp } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");
const { getDatabase, ref, set: rtdbSet, push: rtdbPush } = require("firebase/database");

const hubConfig = {
  apiKey: "AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8",
  authDomain: "ambrits-training-hub.firebaseapp.com",
  projectId: "ambrits-training-hub",
  storageBucket: "ambrits-training-hub.firebasestorage.app",
  messagingSenderId: "347128324982",
  appId: "1:347128324982:web:e67b128cbe65860edc5057",
};

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
  databaseURL: "https://ambrits-attendance-default-rtdb.firebaseio.com"
};

const hubApp = initializeApp(hubConfig, "hub");
const attApp = initializeApp(attConfig, "att");

const hubAuth = getAuth(hubApp);
const attAuth = getAuth(attApp);

const hubDb = getFirestore(hubApp);
const attDb = getFirestore(attApp);
const attRtdb = getDatabase(attApp);

// Format date to local YYYY-MM-DD
function getLocalDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const targetDate = getLocalDateString();
console.log(`Target date for seeding: ${targetDate}`);

async function run() {
  console.log("Signing in to both Firebase projects...");
  await signInWithEmailAndPassword(hubAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  console.log("Logged in successfully. Starting bidirectional user sync...");

  // 1. Fetch users from both Firestore databases
  const hubUsersSnap = await getDocs(collection(hubDb, "users"));
  const attUsersSnap = await getDocs(collection(attDb, "users"));

  const hubUsers = [];
  hubUsersSnap.forEach(d => hubUsers.push({ uid: d.id, ...d.data() }));

  const attUsers = [];
  attUsersSnap.forEach(d => attUsers.push({ uid: d.id, ...d.data() }));

  console.log(`Fetched ${hubUsers.length} users from Hub, ${attUsers.length} users from Attendance.`);

  // Bidirectional sync: Ensure every user in attDb exists in hubDb and vice-versa
  const syncedUsersMap = new Map();

  // Seed default metadata if syncing from att to hub or vice-versa
  for (const attU of attUsers) {
    if (!attU.email) continue;
    syncedUsersMap.set(attU.email.toLowerCase(), attU);

    // If missing in Hub, write it
    const existsInHub = hubUsers.some(h => h.email?.toLowerCase() === attU.email.toLowerCase());
    if (!existsInHub) {
      console.log(`Syncing user from Attendance -> Hub: ${attU.name} (${attU.email})`);
      await setDoc(doc(hubDb, "users", attU.uid), {
        name: attU.name,
        email: attU.email,
        role: attU.role || "counselor",
        employeeId: attU.employeeId || `AMB-${Math.floor(10 + Math.random() * 90)}`,
        isActive: true,
        createdAt: Timestamp.now()
      }, { merge: true });
    }
  }

  for (const hubU of hubUsers) {
    if (!hubU.email) continue;
    
    // Skip the Admin accounts or check if they already exist
    const isSpecialAdmin = hubU.email.toLowerCase() === "ambritstrainninginstitute@gmail.com";
    if (isSpecialAdmin) continue;

    syncedUsersMap.set(hubU.email.toLowerCase(), hubU);

    // If missing in Attendance, write it
    const existsInAtt = attUsers.some(a => a.email?.toLowerCase() === hubU.email.toLowerCase());
    if (!existsInAtt) {
      console.log(`Syncing user from Hub -> Attendance: ${hubU.name} (${hubU.email})`);
      await setDoc(doc(attDb, "users", hubU.uid), {
        uid: hubU.uid,
        name: hubU.name,
        email: hubU.email,
        role: hubU.role === 'trainer' ? 'trainer' : 'counselor',
        employeeId: hubU.employeeId || `AMB-${Math.floor(10 + Math.random() * 90)}`,
        isActive: true,
        createdAt: Timestamp.now()
      }, { merge: true });
    }
  }

  // Reload synced employees lists (excluding admins)
  const allSyncedUsersSnap = await getDocs(collection(attDb, "users"));
  const allEmployees = [];
  allSyncedUsersSnap.forEach(d => {
    const data = d.data();
    if (data.role !== "admin" && data.email.toLowerCase() !== "ambritstrainninginstitute@gmail.com") {
      allEmployees.push({ uid: d.id, ...data });
    }
  });

  const N = allEmployees.length;
  console.log(`Total employees to seed: ${N}`);

  if (N === 0) {
    console.log("No employees found to generate attendance for.");
    process.exit(0);
  }

  // Determine 80% active count
  const activeCount = Math.max(1, Math.round(N * 0.80));
  console.log(`Seeding ${activeCount} active employees (80% of ${N}), and ${N - activeCount} absent/inactive employees.`);

  // Shuffle employees to randomize who is present/absent/on break/etc.
  const shuffled = [...allEmployees].sort(() => 0.5 - Math.random());
  const activeEmployees = shuffled.slice(0, activeCount);
  const absentEmployees = shuffled.slice(activeCount);

  // Clear existing attendance records for today first to avoid stale states
  console.log("Clearing today's records...");
  const recordsCol = collection(attDb, "attendance", targetDate, "records");
  const todayRecordsSnap = await getDocs(recordsCol);
  for (const d of todayRecordsSnap.docs) {
    await deleteDoc(d.ref);
  }

  // Create attendance sessions & statuses
  const todayStart = new Date();
  todayStart.setHours(9, 0, 0, 0); // Standard shift start at 9:00 AM

  // Allocate roles among the 80% active employees:
  // - working (present + working)
  // - on break (present + break)
  // - late coming (late + working)
  // - left early (present + offline + checked out)
  // - on leave (leave + offline)
  const leaveCount = Math.round(activeCount * 0.10); // 10% on leave
  const breakCount = Math.round(activeCount * 0.15); // 15% on break
  const lateEntryCount = Math.round(activeCount * 0.15); // 15% late entry
  const earlyExitCount = Math.round(activeCount * 0.15); // 15% early exit
  const regularCount = Math.max(0, activeCount - (leaveCount + breakCount + lateEntryCount + earlyExitCount));

  console.log("Active Employees details:");
  activeEmployees.forEach(e => console.log(`- ${e.name} (${e.role})`));

  console.log(`Distribution of active employees (Total: ${activeCount}):`);
  console.log(`- Working (On Time): ${regularCount}`);
  console.log(`- On Break: ${breakCount}`);
  console.log(`- Late Entry: ${lateEntryCount}`);
  console.log(`- Early Exit (Checked Out): ${earlyExitCount}`);
  console.log(`- On Leave (Absent/Leave): ${leaveCount}`);

  let index = 0;

  // 1. Regular Working employees
  for (let i = 0; i < regularCount; i++) {
    const emp = activeEmployees[index++];
    if (!emp) break;
    const checkIn = new Date(todayStart.getTime() + Math.random() * 15 * 60 * 1000); // 9:00 AM - 9:15 AM
    const record = {
      employeeId: emp.uid,
      employeeName: emp.name,
      status: "present",
      workStatus: "working",
      checkInTime: Timestamp.fromDate(checkIn),
      checkOutTime: null,
      beaconDeviceId: "beacon_floor1",
      rssi: -55 - Math.floor(Math.random() * 15),
      date: targetDate,
      sessions: [{ checkInTime: checkIn.toISOString(), checkOutTime: null }]
    };
    const docId = `${targetDate}_${emp.uid}`;
    await setDoc(doc(attDb, "attendance", targetDate, "records", docId), record);
  }

  // 2. On Break employees
  for (let i = 0; i < breakCount; i++) {
    const emp = activeEmployees[index++];
    if (!emp) break;
    const checkIn = new Date(todayStart.getTime() + Math.random() * 10 * 60 * 1000); // 9:00 AM - 9:10 AM
    const record = {
      employeeId: emp.uid,
      employeeName: emp.name,
      status: "present",
      workStatus: "on_break",
      checkInTime: Timestamp.fromDate(checkIn),
      checkOutTime: null,
      beaconDeviceId: "beacon_floor1",
      rssi: -60 - Math.floor(Math.random() * 10),
      date: targetDate,
      sessions: [{ checkInTime: checkIn.toISOString(), checkOutTime: null }]
    };
    const docId = `${targetDate}_${emp.uid}`;
    await setDoc(doc(attDb, "attendance", targetDate, "records", docId), record);
  }

  // 3. Late Entry employees
  for (let i = 0; i < lateEntryCount; i++) {
    const emp = activeEmployees[index++];
    if (!emp) break;
    // Checked in late (e.g. 10:30 AM)
    const checkIn = new Date(todayStart.getTime() + (90 * 60 * 1000) + (Math.random() * 20 * 60 * 1000));
    const record = {
      employeeId: emp.uid,
      employeeName: emp.name,
      status: "late",
      workStatus: "working",
      checkInTime: Timestamp.fromDate(checkIn),
      checkOutTime: null,
      beaconDeviceId: "beacon_floor1",
      rssi: -55 - Math.floor(Math.random() * 15),
      date: targetDate,
      sessions: [{ checkInTime: checkIn.toISOString(), checkOutTime: null }]
    };
    const docId = `${targetDate}_${emp.uid}`;
    await setDoc(doc(attDb, "attendance", targetDate, "records", docId), record);
  }

  // 4. Early Exit (Checked Out) employees
  for (let i = 0; i < earlyExitCount; i++) {
    const emp = activeEmployees[index++];
    if (!emp) break;
    const checkIn = new Date(todayStart.getTime() + Math.random() * 8 * 60 * 1000); // 9:00 AM - 9:08 AM
    // Checked out early, e.g. 4 hours later (around 1:00 PM)
    const checkOut = new Date(checkIn.getTime() + (4 * 60 * 60 * 1000) + (Math.random() * 30 * 60 * 1000));
    const record = {
      employeeId: emp.uid,
      employeeName: emp.name,
      status: "present",
      workStatus: "offline",
      checkInTime: Timestamp.fromDate(checkIn),
      checkOutTime: Timestamp.fromDate(checkOut),
      beaconDeviceId: "beacon_floor1",
      rssi: -58 - Math.floor(Math.random() * 12),
      date: targetDate,
      sessions: [{ checkInTime: checkIn.toISOString(), checkOutTime: checkOut.toISOString() }]
    };
    const docId = `${targetDate}_${emp.uid}`;
    await setDoc(doc(attDb, "attendance", targetDate, "records", docId), record);
  }

  // 5. On Leave employees
  for (let i = 0; i < leaveCount; i++) {
    const emp = activeEmployees[index++];
    if (!emp) break;
    const leaveId = `leave_${targetDate}_${emp.uid}`;
    await setDoc(doc(attDb, "leaveRequests", leaveId), {
      id: leaveId,
      employeeId: emp.uid,
      employeeName: emp.name,
      type: "Casual",
      date: targetDate,
      startDate: targetDate,
      endDate: targetDate,
      reason: "Seeded leave request for testing.",
      status: "approved",
      adminRemark: "Approved by System Seeder",
      requestedAt: Timestamp.now(),
      resolvedAt: Timestamp.now()
    });
    
    // Also write an attendance record for web stats to count leave
    const docId = `${targetDate}_${emp.uid}`;
    await setDoc(doc(attDb, "attendance", targetDate, "records", docId), {
      employeeId: emp.uid,
      employeeName: emp.name,
      status: "leave",
      workStatus: "offline",
      checkInTime: null,
      checkOutTime: null,
      beaconDeviceId: null,
      rssi: 0,
      date: targetDate
    });
    console.log(`Seeded approved leave request and attendance record for ${emp.name}`);
  }

  // 6. Absent employees (remaining 20%)
  for (const emp of absentEmployees) {
    console.log(`Employee is absent today (no records seeded): ${emp.name}`);
  }

  // Update date root doc metadata
  await setDoc(doc(attDb, "attendance", targetDate), {
    date: targetDate,
    updatedAt: Timestamp.now()
  }, { merge: true });

  // 7. Seed unread text messages to the admin
  console.log("Fetching Admin profiles...");
  const usersSnap = await getDocs(collection(attDb, "users"));
  const adminProfiles = [];
  usersSnap.forEach(d => {
    const data = d.data();
    if (data.role === "admin") {
      adminProfiles.push({ id: d.id, ...data });
    }
  });
  console.log(`Found ${adminProfiles.length} admin profiles to seed messages for.`);

  console.log("Seeding unread text messages to all admins...");
  const msgCount = 4;
  const messagingEmployees = activeEmployees.slice(0, msgCount);
  const mockMessages = [
    "Hey admin, I am running slightly late today due to traffic.",
    "Hello, I need to go on an urgent personal break for 30 minutes.",
    "Can you please review and approve my leave request for tomorrow?",
    "Just updated my status. I have left early for a client meeting.",
    "Hi admin, my BLE scanner is not connecting to the beacon.",
    "Good morning! Just letting you know I'm working from desk 4 today."
  ];

  for (const adminProfile of adminProfiles) {
    for (let i = 0; i < messagingEmployees.length; i++) {
      const emp = messagingEmployees[i];
      const text = mockMessages[i % mockMessages.length];
      
      // Sort UIDs deterministically to get conversation ID
      const convId = [adminProfile.id, emp.uid].sort().join("_");
      
      console.log(`Sending message from ${emp.name} to Admin (${adminProfile.email}) -> Conversation: ${convId}`);
      
      // Write message to Realtime Database
      const msgRef = rtdbPush(ref(attRtdb, `/chats/${convId}/messages`));
      const msgTimestamp = Date.now();
      await rtdbSet(msgRef, {
        text: text,
        senderId: emp.uid,
        senderName: emp.name,
        senderRole: "employee",
        timestamp: msgTimestamp,
        readBy: { [emp.uid]: msgTimestamp }
      });

      // Write conversation metadata to Firestore
      const convDocRef = doc(attDb, "conversations", convId);
      await setDoc(convDocRef, {
        id: convId,
        type: "direct",
        participants: [adminProfile.id, emp.uid],
        participantProfiles: {
          [adminProfile.id]: {
            name: adminProfile.name || "System Seeder",
            role: adminProfile.role || "admin",
            employeeId: adminProfile.employeeId || ""
          },
          [emp.uid]: {
            name: emp.name,
            role: emp.role || "employee",
            employeeId: emp.employeeId || ""
          }
        },
        lastMessage: text,
        lastMessageTime: Timestamp.fromMillis(msgTimestamp),
        lastSenderId: emp.uid,
        unreadCount: {
          [adminProfile.id]: 1, // 1 unread message for Admin
          [emp.uid]: 0
        },
        createdAt: Timestamp.fromMillis(msgTimestamp - 5000), // slightly in past
        updatedAt: Timestamp.fromMillis(msgTimestamp)
      }, { merge: true });
    }
  }

  console.log("Seeding real-time employee attendance statuses and messages successfully finished!");
  process.exit(0);
}

run().catch(e => {
  console.error("Error running realtime seeder script:", e);
  process.exit(1);
});
