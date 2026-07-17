import shutil
from pathlib import Path
import time

src = Path(r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\android\app\build\outputs\apk\release\app-release.apk")
dst = Path(r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\app.apk")

print("Watching for new APK...")
last_mtime = src.stat().st_mtime if src.exists() else 0

while True:
    if src.exists():
        current_mtime = src.stat().st_mtime
        if current_mtime > last_mtime:
            print("New APK detected! Copying...")
            time.sleep(2)  # Wait for write to finish
            try:
                shutil.copy2(src, dst)
                print("Successfully copied to:", dst)
                break
            except Exception as e:
                print("Copy failed:", e)
    time.sleep(10)
