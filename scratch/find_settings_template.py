import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules"
print("Searching for files containing 'useExpoModules' in node_modules...")

count = 0
for root, dirs, files in os.walk(start_dir):
    for file in files:
        if file.endswith(".gradle") or "settings" in file:
            filepath = os.path.join(root, file)
            try:
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                    if "useExpoModules" in content:
                        print(f"Found in {filepath}")
                        count += 1
                        if count > 10:
                            break
            except:
                pass
    if count > 10:
        break
