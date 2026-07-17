import json
import subprocess
import urllib.request
import gzip
import ssl
import sys

build_id = "e8df7fbb-add8-4bf7-860c-207650ea87f2"
print(f"Viewing build {build_id}...")

ssl_context = ssl._create_unverified_context()

try:
    cmd = ["eas", "build:view", build_id, "--json"]
    # Run with shell=True because we are on Windows and EAS is an npm global command
    result = subprocess.run(cmd, capture_output=True, text=True, shell=True)
    if result.returncode != 0:
        print(f"Error running EAS CLI: {result.stderr}")
        sys.exit(1)
        
    data = json.loads(result.stdout)
    log_urls = data.get("logFiles", [])
    print(f"Found {len(log_urls)} log files.")
    
    for idx, url in enumerate(log_urls):
        print(f"Downloading log file from: {url}")
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0'}
        )
        with urllib.request.urlopen(req, context=ssl_context) as response:
            content_bytes = response.read()
            print(f"Downloaded {len(content_bytes)} bytes.")
            
            # Check for gzip magic number
            if content_bytes.startswith(b'\x1f\x8b'):
                print("Gzipped content detected, decompressing...")
                decompressed = gzip.decompress(content_bytes)
            else:
                decompressed = content_bytes
                
            text = decompressed.decode('utf-8', errors='replace')
            lines = text.splitlines()
            print(f"Log has {len(lines)} lines.")
            
            # Save to scratch/android_build_real.log
            filename = f"scratch/android_build_real_{idx+1}.log"
            with open(filename, "w", encoding="utf-8") as f:
                f.write(text)
            print(f"Saved to {filename}")
            
            # Print the last 80 lines safely
            print("--- LAST 80 LINES ---")
            for line in lines[-80:]:
                # replace non-ascii to avoid console charmap errors
                clean_line = line.encode('ascii', errors='replace').decode('ascii')
                print(clean_line)
                
except Exception as e:
    print(f"Unexpected error: {e}")
