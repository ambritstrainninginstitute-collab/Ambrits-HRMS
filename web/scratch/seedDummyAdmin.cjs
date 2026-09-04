const admin = require("firebase-admin");
const { getFirestore } = require("firebase-admin/firestore");

admin.initializeApp({
  projectId: "ambrits-attendance"
});

const db = getFirestore();

// 60 days before 15th July 2026
const targetEndDate = new Date("2026-07-14T12:00:00Z");
const totalDays = 60;
const STATUSES = ["present", "late", "absent"];

async function run() {
  try {
    console.log("Checking connection using firebase-admin SDK...");
    const usersSnap = await db.collection("users").get();
    if (usersSnap.empty) {
      console.log("❌ No users found!");
      return;
    }

    const employees = [];
    usersSnap.forEach(d => {
      const data = d.data();
      employees.push({ id: d.id, name: data.name || "Test Employee" });
    });

    console.log(`Generating dummy data for ${employees.length} employees over ${totalDays} days before 2026-07-15...`);

    for (let i = 0; i < totalDays; i++) {
      const current = new Date(targetEndDate.getTime() - i * 24 * 60 * 60 * 1000);
      const dayOfWeek = current.getDay();
      if (dayOfWeek === 0) continue; // Skip Sundays

      const dateKey = current.toISOString().split("T")[0]; // YYYY-MM-DD
      const batch = db.batch();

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

        const recordRef = db.collection('attendance').doc(dateKey).collection('records').doc(emp.id);

        batch.set(recordRef, {
          userId: emp.id,
          employeeId: emp.id,
          employeeName: emp.name,
          userName: emp.name,
          date: dateKey,
          status: randStatus,
          workStatus: "offline",
          checkInTime: admin.firestore.Timestamp.fromDate(checkInDate),
          checkInTimeMs: checkInMs,
          checkOutTime: admin.firestore.Timestamp.fromDate(checkOutDate),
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
