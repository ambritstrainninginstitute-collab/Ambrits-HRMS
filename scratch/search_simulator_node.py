import os

target = "TARGET_IPHONE_SIMULATOR"
project_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules"

print("Searching inside node_modules for TARGET_IPHONE_SIMULATOR...")
count = 0
for root, dirs, files in os.walk(project_dir):
    for file in files:
        if file.endswith((".swift", ".m", ".h")):
            filepath = os.path.join(root, file)
            try:
                with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                    if target in content:
                        print(f"Found in: {filepath}")
                        count += 1
                        if count > 20:
                            break
            except Exception as e:
                pass
    if count > 20:
        break
print("Search complete.")
