import sys

# Reconfigure stdout to use UTF-8
sys.stdout.reconfigure(encoding='utf-8')

log_path = r"C:\Users\SHAZ\.gemini\antigravity\brain\8ec6a9eb-a816-490f-97a7-a2e9fe8306ac\.system_generated\tasks\task-3190.log"
with open(log_path, "r", encoding="utf-8", errors="ignore") as f:
    lines = f.readlines()

print(f"Loaded {len(lines)} lines from task log.")
for idx, line in enumerate(lines):
    # Search for JavaExceptionHandler errors specifically
    if "JavaExceptionHandler" in line or "AndroidRuntime" in line:
        if "FATAL" in line or "Exception" in line or "caused by" in line.lower() or "at " in line.lower():
            print(f"--- MATCH L{idx} ---")
            start = max(0, idx - 5)
            end = min(len(lines), idx + 20)
            for j in range(start, end):
                print(f"L{j}: {lines[j].strip()}")
            print("-" * 50)
