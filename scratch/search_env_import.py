import os

target = "@env"
project_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App"

print("Searching for @env imports...")
for root, dirs, files in os.walk(project_dir):
    if any(p in root for p in ["node_modules", "android", ".git", ".expo"]):
        continue
    for file in files:
        if file.endswith((".js", ".ts", ".tsx", ".jsx")):
            filepath = os.path.join(root, file)
            try:
                with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                    if target in content:
                        print(f"Found in: {filepath}")
            except Exception as e:
                pass
print("Search complete.")
