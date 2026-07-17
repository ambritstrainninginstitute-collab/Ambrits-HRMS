import urllib.request
import json
import subprocess

# Fetch JSON from eas build:view
cmd = ["eas", "build:view", "9df84fe9-205b-43b5-95aa-4dd78e1a4134", "--json"]
result = subprocess.run(cmd, capture_output=True, text=True, shell=True)
data = json.loads(result.stdout)

log_urls = data.get("logFiles", [])

# Download the INSTALL_PODS phase log (which is usually the 3rd log file)
for idx, url in enumerate(log_urls):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            content = response.read().decode('utf-8', errors='ignore')
            lines = content.splitlines()
            
            # Check if this log has "pod install" or "INSTALL_PODS"
            is_pod_log = any("pod" in line.lower() or "INSTALL_PODS" in line for line in lines)
            if is_pod_log:
                print(f"\n=================== FULL LOG FOR PHASE #{idx+1} ===================")
                for line in lines:
                    # Parse the JSON logs printed by turtles/workers
                    try:
                        log_obj = json.loads(line)
                        msg = log_obj.get("msg", "")
                        err = log_obj.get("err", {})
                        if msg:
                            print(msg.encode('ascii', 'ignore').decode())
                        if err:
                            print("Error Details:", str(err).encode('ascii', 'ignore').decode())
                    except Exception as ex:
                        try:
                            print(line.encode('ascii', 'ignore').decode())
                        except:
                            pass
    except Exception as e:
        print(f"Error reading log #{idx+1}: {e}")
