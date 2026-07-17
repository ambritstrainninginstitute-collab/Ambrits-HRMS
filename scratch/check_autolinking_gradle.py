import os

target_path = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\expo\scripts\autolinking.gradle"
print(f"Checking if path exists: {target_path}")
if os.path.exists(target_path):
    print("YES! The file exists.")
else:
    print("NO, the file does not exist.")
