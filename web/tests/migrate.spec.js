import { test, expect } from '@playwright/test';

test('Migrate Firebase Data', async ({ page }) => {
  console.log("Navigating to app...");
  await page.goto('https://ambrits-attendance.firebaseapp.com/');
  
  // Wait for load
  await page.waitForTimeout(3000);
  
  // Login as admin
  await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
  await page.fill('input[type="password"]', 'REDACTED****');
  await page.click('button:has-text("Sign In")');
  
  // Wait for login
  await page.waitForTimeout(5000);
  
  console.log("Logged in. Injecting migration script...");
  
  // We can't access bundled db directly, so we inject Firebase SDK from CDN
  const result = await page.evaluate(async () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.textContent = `
        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
        import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
        import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

        // Extract config from the running app by looking at window or re-initialize
        // We know the config:
        const firebaseConfig = {
          apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
          authDomain: "ambrits-attendance.firebaseapp.com",
          projectId: "ambrits-attendance",
          storageBucket: "ambrits-attendance.firebasestorage.app",
          messagingSenderId: "847313092876",
          appId: "1:847313092876:web:3108606c923cce6adf8929",
        };
        
        try {
          // Initialize a secondary app just for migration
          const app = initializeApp(firebaseConfig, "migration");
          const db = getFirestore(app);
          const auth = getAuth(app); // Shares session state automatically because it's same domain!
          
          async function runMigration() {
            try {
              console.log("Fetching real users...");
              const usersSnap = await getDocs(collection(db, "users"));
              const realUsers = {};
              usersSnap.forEach(snap => {
                const data = snap.data();
                if (data.email) realUsers[data.email.toLowerCase()] = data.uid;
              });

              const oldToNew = {};
              usersSnap.forEach(snap => {
                const data = snap.data();
                if (data.uid && data.uid.startsWith("emp_") && data.email) {
                  const realUid = realUsers[data.email.toLowerCase()];
                  if (realUid && realUid !== data.uid) {
                    oldToNew[data.uid] = realUid;
                  }
                }
              });

              oldToNew["emp_2"] = "juuJlyDdd2RFh18q8mfNBnCk8H63"; // Habiba
              console.log("UID Migration Map:", oldToNew);

              const attSnap = await getDocs(collection(db, "attendance"));
              let count = 0;

              for (const record of attSnap.docs) {
                const data = record.data();
                if (data.uid && oldToNew[data.uid]) {
                  const newUid = oldToNew[data.uid];
                  const newId = record.id.replace(data.uid, newUid); 
                  
                  data.uid = newUid;
                  data.employeeId = data.employeeId || ""; 
                  
                  await setDoc(doc(db, "attendance", newId !== record.id ? newId : record.id + "_migrated"), data);
                  await deleteDoc(doc(db, "attendance", record.id));
                  count++;
                }
              }
              
              for (const oldUid of Object.keys(oldToNew)) {
                try {
                  await deleteDoc(doc(db, "users", oldUid));
                } catch(e) {}
              }
              
              window.__migrationResult = "Success: Migrated " + count + " records.";
            } catch (err) {
              window.__migrationResult = "Error: " + err.message;
            }
          }
          
          runMigration();
        } catch (e) {
           window.__migrationResult = "Init Error: " + e.message;
        }
      `;
      document.body.appendChild(script);
      
      // Poll for result
      const interval = setInterval(() => {
        if (window.__migrationResult) {
          clearInterval(interval);
          resolve(window.__migrationResult);
        }
      }, 1000);
      
      // Timeout after 30s
      setTimeout(() => {
        clearInterval(interval);
        resolve("Timeout waiting for migration script");
      }, 30000);
    });
  });
  
  console.log("Migration Result:", result);
});
