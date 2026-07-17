const fs = require('fs');
const path = require('path');

function search(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.expo' && file !== '.git') {
        search(fullPath);
      }
    } else if (file.endsWith('.js') || file.endsWith('.ts')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('on_leave')) {
        console.log(`Found 'on_leave' in: ${fullPath}`);
        // print lines
        const lines = content.split('\n');
        lines.forEach((line, i) => {
          if (line.includes('on_leave')) {
            console.log(`  L${i+1}: ${line.trim()}`);
          }
        });
      }
    }
  }
}

search('c:\\Users\\SHAZ\\OneDrive\\Desktop\\attendance\\Attendance-App\\src');
