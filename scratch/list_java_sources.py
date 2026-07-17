import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\android\app\src\main\java"
print(f"Listing java/kotlin files in {start_dir}...")

for root, dirs, files in os.walk(start_dir):
    for file in files:
        if file.endswith(".kt") or file.endswith(".java"):
            filepath = os.path.join(root, file)
            print(f"File: {filepath}")
            # print first 15 lines of each file
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    print("--- First 15 lines ---")
                    for i in range(15):
                        line = f.readline()
                        if not line:
                            break
                        print(f"  {line.strip()}")
            except Exception as e:
                print(f"Error: {e}")
