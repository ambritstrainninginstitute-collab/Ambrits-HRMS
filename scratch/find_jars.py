import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\expo-modules-autolinking"
print(f"Listing jar files in {start_dir}...")

for root, dirs, files in os.walk(start_dir):
    for file in files:
        if file.endswith(".jar"):
            print(os.path.join(root, file))
