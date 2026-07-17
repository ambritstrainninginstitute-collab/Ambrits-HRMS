log_path = r"C:\Users\SHAZ\.gemini\antigravity\brain\8ec6a9eb-a816-490f-97a7-a2e9fe8306ac\.system_generated\tasks\task-3190.log"
with open(log_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

print(f"Loaded {len(lines)} lines.")
# Print lines from 234500 to 234650 (adjusting for 0-indexed list)
start_line = max(0, 234400)
end_line = min(len(lines), 234650)
for j in range(start_line, end_line):
    print(f"L{j}: {lines[j].strip()}")
