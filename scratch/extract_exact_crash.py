import re

log_path = r"C:\Users\SHAZ\.gemini\antigravity\brain\8ec6a9eb-a816-490f-97a7-a2e9fe8306ac\.system_generated\tasks\task-3190.log"
with open(log_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

print(f"Loaded {len(lines)} lines.")
# Let's search for FATAL EXCEPTION
# We want to print any line containing com.ambrits.attendance or com.attendanceapp
# along with lines containing the process pid
pids = set()
for line in lines:
    if "com.ambrits.attendance" in line:
        # Extract pid
        # Logcat lines usually look like: "05-21 17:25:54.913   818   941 I ... or 05-21 17:25:54.025 23553 23583"
        match = re.search(r'\s+(\d+)\s+(\d+)\s+[VDIWE]', line)
        if match:
            pids.add(match.group(1))
            pids.add(match.group(2))

print(f"Extracted PIDs related to app: {pids}")

# Let's print any lines matching these PIDs that contain error or fatal or exception
for i, line in enumerate(lines):
    for pid in pids:
        # Check if pid is in line as a word
        if f" {pid} " in line or f"\t{pid}\t" in line:
            if "AndroidRuntime" in line or "FATAL" in line or "Exception" in line or "Error" in line or "caused by" in line.lower() or "so" in line.lower():
                print(f"L{i}: {line.strip()}")
