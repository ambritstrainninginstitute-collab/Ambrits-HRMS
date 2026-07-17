import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\expo\android"
if os.path.exists(start_dir):
    print(f"Listing files in {start_dir}...")
    for root, dirs, files in os.walk(start_dir):
        for file in files:
            print(os.path.relpath(os.path.join(root, file), start_dir))
else:
    print(f"Directory {start_dir} does not exist!")
