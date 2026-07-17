filepath = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\expo-dev-menu\ios\DevMenuViewController.swift"

print("Reading DevMenuViewController.swift...")
with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
    lines = f.readlines()

for idx, line in enumerate(lines):
    if "TARGET_IPHONE_SIMULATOR" in line:
        print(f"L{idx+1}: {line.strip()}")
        # print 5 lines before and after
        start = max(0, idx - 5)
        end = min(len(lines), idx + 6)
        print("Context:")
        for context_idx in range(start, end):
            prefix = "-> " if context_idx == idx else "   "
            print(f"{prefix}L{context_idx+1}: {lines[context_idx].strip()}")
