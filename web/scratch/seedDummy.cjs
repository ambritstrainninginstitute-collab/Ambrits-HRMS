const { initializeApp } = require("firebase/app");
const { getFirestore, doc, getDocs, collection, Timestamp, writeBatch } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
  databaseURL: "https://ambrits-attendance-default-rtdb.firebaseio.com"
};

const app = initializeApp(attConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 60 days before 15th July 2026
const targetEndDate = new Date("2026-07-14T12:00:00Z");
const totalDays = 60;
const STATUSES = ["present", "late", "absent"];

async function run() {
  try {
    // Authenticate using the known working config credentials
    await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'REDACTED****');
    console.log("✅ Authenticated!");

    const usersSnap = await getDocs(collection(db, "users"));
    if (usersSnap.empty) {
      console.log("❌ No users found!");
      return;
    }

    const employees = [];
    usersSnap.forEach(d => {
      const data = d.data();
      employees.push({ id: d.id, name: data.name || "Test Employee" });
    });

    console.log(`Generating dummy data for ${employees.length} employees over ${totalDays} days...`);

    for (let i = 0; i < totalDays; i++) {
      const current = new Date(targetEndDate.getTime() - i * 24 * 60 * 60 * 1000);
      const dayOfWeek = current.getDay();
      if (dayOfWeek === 0) continue; // Skip Sundays

      const dateKey = current.toISOString().split("T")[0]; // YYYY-MM-DD
      const batch = writeBatch(db);

      employees.forEach(emp => {
        const randStatus = STATUSES[Math.floor(Math.random() * STATUSES.length)];
        if (randStatus === "absent") return;

        const isLate = randStatus === "late";
        const inHour = isLate ? 9.5 + Math.random() : 8.5 + Math.random() * 0.4;
        
        const currentYear = current.getFullYear();
        const currentMonth = current.getMonth();
        const currentDate = current.getDate();

        const checkInDate = new Date(currentYear, currentMonth, currentDate, Math.floor(inHour), Math.floor((inHour % 1) * 60), 0, 0);
        const checkOutDate = new Date(currentYear, currentMonth, currentDate, 17 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60), 0, 0);

        const checkInMs = checkInDate.getTime();
        const checkOutMs = checkOutDate.getTime();

        const totalMins = Math.floor((checkOutMs - checkInMs) / 60000);
        const breakMins = Math.floor(Math.random() * 45) + 15;

        const recordRef = doc(db, 'attendance', dateKey, 'records', emp.id);

        batch.set(recordRef, {
          userId: emp.id,
          employeeId: emp.id,
          employeeName: emp.name,
          userName: emp.name,
          date: dateKey,
          status: randStatus,
          workStatus: "offline",
          checkInTime: Timestamp.fromDate(checkInDate),
          checkInTimeMs: checkInMs,
          checkOutTime: Timestamp.fromDate(checkOutDate),
          checkOutTimeMs: checkOutMs,
          totalHours: parseFloat((totalMins / 60).toFixed(2)),
          breaks: [
            {
              type: "Lunch",
              startTime: new Date(checkInMs + 3 * 3600 * 1000).toISOString(),
              endTime: new Date(checkInMs + 3 * 3600 * 1000 + breakMins * 60000).toISOString()
            }
          ],
          statusHistory: [
            { status: "working", timestamp: new Date(checkInMs).toISOString() },
            { status: "on_break", timestamp: new Date(checkInMs + 3 * 3600 * 1000).toISOString() },
            { status: "working", timestamp: new Date(checkInMs + 3 * 3600 * 1000 + breakMins * 60000).toISOString() },
            { status: "offline", timestamp: new Date(checkOutMs).toISOString() }
          ]
        });
      });

      await batch.commit();
      console.log(`   Seeded ${dateKey}`);
    }
    console.log("🎉 Seeding complete!");
  } catch (err) {
    console.error("❌ Failed:", err);
  }
}

run();
