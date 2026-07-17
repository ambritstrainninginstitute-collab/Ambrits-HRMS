import os

search_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\expo"
print(f"Searching settings.gradle templates in {search_dir}...")

for root, dirs, files in os.walk(search_dir):
    for file in files:
        if "settings.gradle" in file or "settings-gradle" in file:
            filepath = os.path.join(root, file)
            print(f"\n--- Found template: {filepath} ---")
            try:
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    print(f.read())
            except Exception as e:
                print(f"Error reading: {e}")
