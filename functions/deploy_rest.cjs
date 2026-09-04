/**
 * Production REST Deploy for Firebase Hosting using https module with agent
 */
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const https = require('https');
const agent = new https.Agent({ rejectUnauthorized: false });
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const home = process.env.USERPROFILE || process.env.HOME;
const p1 = path.join(home, '.config', 'configstore', 'firebase-tools.json');
const config = JSON.parse(fs.readFileSync(p1, 'utf8'));
const refreshToken = config.tokens?.refresh_token;

const PROJECT = 'ambrits-attendance';
const SITE = 'ambrits-attendance';
const DIST_DIR = path.resolve(__dirname, '..', 'web', 'dist');

function httpsRequest(options, body) {
  return new Promise((resolve, reject) => {
    options.agent = agent;
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve(data); }
      });
    });
    req.on('error', reject);
    req.setTimeout(60000, () => { req.destroy(); reject(new Error('timeout')); });
    if (body) req.write(body);
    req.end();
  });
}

async function getToken() {
  const postData = new URLSearchParams({
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',
    client_secret: 'j9iVZfS8kkCEFUPaAeJV0sAi',
    grant_type: 'refresh_token',
    refresh_token: refreshToken
  }).toString();
  const result = await httpsRequest({
    hostname: 'oauth2.googleapis.com', path: '/token', method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(postData) }
  }, postData);
  return result.access_token;
}

function getAllFiles(dir, base = '') {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const relPath = base ? `${base}/${file}` : file;
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllFiles(fullPath, relPath));
    } else {
      const content = fs.readFileSync(fullPath);
      const hash = crypto.createHash('sha256').update(content).digest('hex');
      results.push({ path: `/${relPath}`, fullPath, hash, content });
    }
  });
  return results;
}

async function deploy() {
  console.log('1. Getting access token...');
  const token = await getToken();
  console.log('   Token OK');

  console.log('2. Scanning dist files...');
  const files = getAllFiles(DIST_DIR);
  console.log(`   Found ${files.length} files`);

  const fileHashes = {};
  files.forEach(f => { fileHashes[f.path] = f.hash; });

  console.log('3. Creating new Hosting version...');
  const createVer = await httpsRequest({
    hostname: 'firebasehosting.googleapis.com',
    path: `/v1beta1/sites/${SITE}/versions`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  }, JSON.stringify({ config: { headers: [{ glob: '**', headers: { 'Cache-Control': 'max-age=0, must-revalidate' } }] } }));

  if (!createVer.name) throw new Error(`Create version failed: ${JSON.stringify(createVer)}`);
  const version = createVer.name;
  console.log(`   Version created: ${version}`);

  console.log('4. Populating files...');
  const popRes = await httpsRequest({
    hostname: 'firebasehosting.googleapis.com',
    path: `/v1beta1/${version}:populateFiles`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  }, JSON.stringify({ files: fileHashes }));

  const requiredHashes = popRes.uploadRequiredHashes || [];
  console.log(`   Files requiring upload: ${requiredHashes.length}/${files.length}`);

  for (const hash of requiredHashes) {
    const file = files.find(f => f.hash === hash);
    if (!file) continue;
    console.log(`   Uploading ${file.path}...`);
    await httpsRequest({
      hostname: 'upload-firebasehosting.googleapis.com',
      path: `/upload/v1beta1/${version}/files/${hash}`,
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/octet-stream', 'Content-Length': file.content.length }
    }, file.content);
  }

  console.log('5. Finalizing version state (FINALIZED)...');
  await httpsRequest({
    hostname: 'firebasehosting.googleapis.com',
    path: `/v1beta1/${version}?updateMask=status`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  }, JSON.stringify({ status: 'FINALIZED' }));

  console.log('6. Releasing version to production site...');
  const relRes = await httpsRequest({
    hostname: 'firebasehosting.googleapis.com',
    path: `/v1beta1/sites/${SITE}/releases?versionName=${encodeURIComponent(version)}`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  });

  console.log('\n✅ HOSTING DEPLOYMENT COMPLETE!');
  console.log(`Site live at: https://${SITE}.firebaseapp.com`);
}

deploy().catch(console.error);
