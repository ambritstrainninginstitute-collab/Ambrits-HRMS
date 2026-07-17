import urllib.request
import json
import subprocess
import ssl

ssl_context = ssl._create_unverified_context()

build_id = "eeaf96ef-d2d1-47d6-a549-f2ccaac22e97"
print(f"Fetching build view for {build_id}...")

cmd = ["eas", "build:view", build_id, "--json"]
result = subprocess.run(cmd, capture_output=True, text=True, shell=True)
data = json.loads(result.stdout)

log_urls = data.get("logFiles", [])
print(f"Found {len(log_urls)} log files.")

for idx, url in enumerate(log_urls):
    print(f"\n--- Downloading Log #{idx+1} ---")
    try:
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0'}
        )
        with urllib.request.urlopen(req, context=ssl_context) as response:
            content = response.read().decode('utf-8', errors='ignore')
            lines = content.splitlines()
            print(f"Log length: {len(lines)} lines.")
            
            # Print any line that contains "withModularHeaders", "post_install", or "basic_seq"
            for line_no, line in enumerate(lines):
                if "[withModularHeaders]" in line or "basic_seq" in line or "CallSeqFactory" in line or "gRPC-Core" in line:
                    print(f"L{line_no}: {line}")
                    
            # Print the last 30 lines which usually contain the crash details
            print("Last 30 lines:")
            for line in lines[-30:]:
                print(line)
    except Exception as e:
        print(f"Error downloading log #{idx+1}: {e}")
