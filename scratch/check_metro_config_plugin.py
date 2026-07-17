import os

target_path = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\@expo\metro-config\android\expo-gradle-plugin"
print(f"Checking if path exists: {target_path}")
if os.path.exists(target_path):
    print("YES! The path exists.")
    # list files
    for root, dirs, files in os.walk(target_path):
        for file in files:
            print(os.path.relpath(os.path.join(root, file), target_path))
else:
    print("NO, the path does not exist.")
