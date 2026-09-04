const API_KEY = 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY';

async function recreate() {
  console.log('Recreating alhannan@ambrits.com account...');
  
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alhannan@ambrits.com', password: 'REDACTED****', returnSecureToken: true })
  });
  const data = await res.json();
  console.log('SignUp status:', res.status, data);

  if (res.ok) {
    console.log('Successfully created fresh alhannan@ambrits.com account! UID:', data.localId);
  }

  process.exit(0);
}

recreate().catch(console.error);
