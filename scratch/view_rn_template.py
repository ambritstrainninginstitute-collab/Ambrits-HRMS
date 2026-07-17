import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\react-native\template"
print("Searching for MainApplication.kt in template...")

for root, dirs, files in os.walk(start_dir):
    for file in files:
        if file == "MainApplication.kt":
            filepath = os.path.join(root, file)
            print(f"\n--- Found Template: {filepath} ---")
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    print(f.read())
            except Exception as e:
                print(f"Error: {e}")
