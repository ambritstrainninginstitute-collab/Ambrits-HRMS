const fs = require('fs');
const https = require('https');
const zlib = require('zlib');
const { execSync } = require('child_process');

const buildId = "6e3dfbcd-c929-4e89-87ff-7bb75ddfee90";
console.log(`Getting metadata for build ${buildId}...`);

try {
  // Get EAS build JSON metadata
  const metadataStr = execSync(`eas build:view ${buildId} --json`, { encoding: 'utf-8', shell: true });
  const metadata = JSON.parse(metadataStr);
  const logUrls = metadata.logFiles || [];
  
  if (logUrls.length === 0) {
    console.error("No log files found in build metadata.");
    process.exit(1);
  }
  
  const logUrl = logUrls[0];
  console.log(`Downloading log from: ${logUrl}`);
  
  https.get(logUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  }, (res) => {
    const chunks = [];
    
    res.on('data', (chunk) => {
      chunks.push(chunk);
    });
    
    res.on('end', () => {
      const buffer = Buffer.concat(chunks);
      console.log(`Downloaded ${buffer.length} bytes.`);
      
      let decompressed;
      const contentEncoding = res.headers['content-encoding'];
      console.log(`Content-Encoding header: ${contentEncoding}`);
      
      // If it's brotli, decompress it
      if (contentEncoding === 'br' || buffer[0] === 0x8b || true) { // check magic or force brotli
        try {
          console.log("Attempting Brotli decompression...");
          decompressed = zlib.brotliDecompressSync(buffer);
          console.log("Brotli decompression successful!");
        } catch (brErr) {
          console.log("Brotli decompression failed, trying raw text:", brErr.message);
          decompressed = buffer;
        }
      } else {
        decompressed = buffer;
      }
      
      const text = decompressed.toString('utf-8');
      const filename = `scratch/android_build_clean.log`;
      fs.writeFileSync(filename, text);
      console.log(`Saved clean log to ${filename}`);
      
      const lines = text.split('\n');
      console.log(`Log has ${lines.length} lines.`);
      
      console.log("\n=== LAST 80 LINES OF CLEAN LOG ===");
      const lastLines = lines.slice(-80);
      lastLines.forEach((line) => console.log(line));
    });
  }).on('error', (err) => {
    console.error(`HTTPS request error: ${err.message}`);
  });
  
} catch (err) {
  console.error(`Error: ${err.message}`);
}
