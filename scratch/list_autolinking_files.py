import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\expo-modules-autolinking"
print(f"Listing files in {start_dir}...")

for root, dirs, files in os.walk(start_dir):
    # skip build folders
    # if "build" in dirs:
    #     dirs.remove("build")
    for file in files:
        # print relative path
        rel_path = os.path.relpath(os.path.join(root, file), start_dir)
        print(rel_path)
