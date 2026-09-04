const API_KEY = 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY';

async function fixAuth() {
  console.log('Attempting to delete or update alhannan@ambrits.com user via Identity Toolkit REST API...');
  
  // Try to sign in as admin first
  const adminRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ambritstrainninginstitute@gmail.com', password: 'REDACTED****', returnSecureToken: true })
  });
  const adminData = await adminRes.json();
  console.log('Admin login status:', adminRes.status, adminData.idToken ? 'ID Token obtained' : adminData);

  if (adminData.idToken) {
    // Try updating password for alhannan@ambrits.com
    const resetRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken: adminData.idToken,
        email: 'alhannan@ambrits.com',
        password: 'REDACTED****',
        returnSecureToken: true
      })
    });
    console.log('Update res:', resetRes.status, await resetRes.json());
  }

  process.exit(0);
}

fixAuth().catch(console.error);
