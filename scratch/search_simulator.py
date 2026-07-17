import os

target = "TARGET_IPHONE_SIMULATOR"
project_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App"

print("Searching for TARGET_IPHONE_SIMULATOR...")
for root, dirs, files in os.walk(project_dir):
    # Skip node_modules, android, and .git
    if any(p in root for p in ["node_modules", "android", ".git", ".expo"]):
        continue
    for file in files:
        if file.endswith((".swift", ".m", ".h", ".js", ".ts", ".tsx", ".jsx", ".json")):
            filepath = os.path.join(root, file)
            try:
                with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                    if target in content:
                        print(f"Found in: {filepath}")
            except Exception as e:
                pass
print("Search complete.")
