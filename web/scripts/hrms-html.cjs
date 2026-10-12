// After `vite build`: copy dist/index.html to dist/hrms.html with HRMS title + link-preview (WhatsApp etc.) tags.
// Crawlers don't run JS, so the right name must be in the HTML itself. firebase.json serves it for /apply/** and /hrms/**.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'dist');
const og = (p, c) => `<meta property="${p}" content="${c}" />`;
const tags = [
  og('og:site_name', 'Ambrits HRMS'), og('og:type', 'website'),
  og('og:title', 'Ambrits HRMS'), og('og:description', 'Ambrits Training Institute – careers and HR portal'),
  og('og:image', 'https://hrms.ambrits.com/ambrits_hrms_logo.png'),
  '<meta name="twitter:card" content="summary" />',
].join('\n    ');
let h = fs.readFileSync(path.join(f, 'index.html'), 'utf8');
h = h.replace('<title>Ambrits Attendance</title>', `<title>Ambrits HRMS</title>\n    ${tags}`)
  .replace('content="Employee attendance tracking application"', 'content="Ambrits Training Institute – careers and HR portal"')
  .replace('content="Ambrits" />', 'content="Ambrits HRMS" />')
  .replace('<link rel="icon" type="image/png" href="/favicon.png" />', '<link rel="icon" type="image/png" href="/favicon-hrms.png" />');
if (!h.includes('og:site_name')) throw new Error('hrms-html: title marker not found in dist/index.html');
fs.writeFileSync(path.join(f, 'hrms.html'), h);
