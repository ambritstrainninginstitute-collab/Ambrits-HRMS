import urllib.request
import json
import subprocess
import re

# Fetch the JSON from eas build:view
cmd = ["eas", "build:view", "9df84fe9-205b-43b5-95aa-4dd78e1a4134", "--json"]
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
        with urllib.request.urlopen(req) as response:
            content = response.read().decode('utf-8', errors='ignore')
            lines = content.splitlines()
            print(f"Log length: {len(lines)} lines.")
            # Print the last 40 lines which usually contain the crash details
            print("Last 40 lines:")
            for line in lines[-40:]:
                print(line)
    except Exception as e:
        print(f"Error downloading log #{idx+1}: {e}")
