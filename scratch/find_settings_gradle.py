import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules"
print("Searching for files named settings.gradle in node_modules...")

for root, dirs, files in os.walk(start_dir):
    for file in files:
        if file == "settings.gradle":
            filepath = os.path.join(root, file)
            print(f"Found: {filepath}")
            # print first 15 lines
            try:
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    lines = f.readlines()[:15]
                    print("  " + "  ".join(lines))
            except:
                pass
