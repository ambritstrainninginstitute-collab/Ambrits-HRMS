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

# Download the main build log (usually the last one)
if log_urls:
    url = log_urls[-1]
    print(f"Downloading main build log from {url}...")
    try:
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0'}
        )
        with urllib.request.urlopen(req, context=ssl_context) as response:
            content = response.read().decode('utf-8', errors='ignore')
            
            # Save the full log to scratch folder as UTF-8
            out_path = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\eas_build_full.log"
            with open(out_path, "w", encoding="utf-8") as f:
                f.write(content)
            print(f"Successfully saved full log to {out_path}")
            
            # Print total lines
            lines = content.splitlines()
            print(f"Total lines: {len(lines)}")
            
            # Find the error section (search for compile errors or basic_seq)
            for line_no, line in enumerate(lines):
                if "basic_seq" in line or "CallSeqFactory" in line:
                    print(f"Match at L{line_no}: {line}")
            
            # Print the last 60 lines
            print("\nLast 60 lines:")
            for line in lines[-60:]:
                print(line.encode('ascii', 'ignore').decode())
                
    except Exception as e:
        print(f"Error downloading log: {e}")
