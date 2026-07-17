import subprocess

# Run adb logcat -d -t 2000
try:
    output = subprocess.check_output(["adb", "logcat", "-d", "-t", "2000"], text=True, errors="ignore")
    lines = output.splitlines()
    print("Searching logcat lines...")
    found_any = False
    for i, line in enumerate(lines):
        if "com.ambrits.attendance" in line or "com.attendanceapp" in line or "AndroidRuntime" in line:
            print(f"L{i}: {line}")
            found_any = True
    if not found_any:
        print("No logcat lines found for the app packages or AndroidRuntime.")
except Exception as e:
    print(f"Error running adb: {e}")
