const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, deleteUser } = require('firebase/auth');
const { getFirestore, doc, setDoc, getDoc, deleteDoc } = require('firebase/firestore');
const { getDatabase, ref, push, set, get, remove } = require('firebase/database');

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
const rtdb = getDatabase(app);

async function runAlphaTests() {
    console.log("Starting Backend Client SDK Integration Alpha Test...");
    const testEmail = "alpha_test_" + Date.now() + "@example.com";
    let testUser = null;

    try {
        // Log in as Admin first to authenticate
        console.log("0. Authenticating as Admin...");
        await signInWithEmailAndPassword(auth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
        console.log("✅ Admin Logged In");

        // 1. Auth Test -> Create test user
        console.log("1. Testing Auth -> Creating user...");
        // Re-auth admin is done after creation in Firebase client auth.
        // Actually, to create a user using client SDK, it automatically logs you in as that user.
        const cred = await createUserWithEmailAndPassword(auth, testEmail, "password123");
        testUser = cred.user;
        const testUid = testUser.uid;
        console.log(`✅ Auth Success: Created test user [${testUid}]`);

        // Re-authenticate as admin to write to DB if database rules require admin privilege
        await signInWithEmailAndPassword(auth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
        console.log("✅ Re-authenticated as Admin");

        // 2. Firestore Test
        console.log("2. Testing Firestore -> Writing test attendance record...");
        const attendanceRef = doc(db, 'attendance', testUid, 'records', 'TEST_RECORD');
        await setDoc(attendanceRef, {
            status: "Present",
            testMode: true,
            timestamp: new Date()
        });
        console.log(`✅ Firestore Success: Wrote record`);

        const docSnap = await getDoc(attendanceRef);
        if (docSnap.exists()) {
             console.log(`✅ Firestore Success: Read record back -> ${docSnap.data().status}`);
        } else {
             throw new Error("Failed to read back Firestore record");
        }

        // 3. RTDB Test
        console.log("3. Testing RTDB -> Writing chat message...");
        const chatRef = push(ref(rtdb, `chats/${testUid}/messages`));
        await set(chatRef, {
            text: "Hello from Alpha Test",
            senderId: testUid,
            senderName: "Alpha Tester",
            timestamp: Date.now()
        });
        console.log(`✅ RTDB Success: Wrote chat message`);

        const chatSnap = await get(ref(rtdb, `chats/${testUid}/messages`));
        if (chatSnap.exists()) {
             console.log(`✅ RTDB Success: Read chat messages back`);
        } else {
             throw new Error("Failed to read back RTDB record");
        }

        // Cleanup
        console.log("Running Cleanup...");
        await deleteDoc(attendanceRef);
        await remove(ref(rtdb, `chats/${testUid}/messages`));
        
        // To delete the auth user, we need to sign in as the user again or use Admin SDK. 
        // Firebase Client SDK cannot delete another user directly.
        // We will sign in as the test user to delete their own account.
        console.log("Logging back as test user to delete account...");
        await signInWithEmailAndPassword(auth, testEmail, "password123");
        await deleteUser(auth.currentUser);
        console.log("✅ Cleanup Success: Removed all test data and test user account.");

    } catch (err) {
        console.error("❌ Test Failed:", err);
    } finally {
        console.log("Alpha Testing Complete.");
        process.exit(0);
    }
}

runAlphaTests();
