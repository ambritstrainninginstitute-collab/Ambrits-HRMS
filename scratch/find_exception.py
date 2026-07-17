import subprocess

try:
    # Run adb logcat -d
    output = subprocess.check_output(["adb", "logcat", "-d"], text=True, errors="ignore")
    lines = output.splitlines()
    print(f"Total logcat lines: {len(lines)}")
    
    # Search for "Exception" or "Fatal"
    for i, line in enumerate(lines):
        lower_line = line.lower()
        if "fatal" in lower_line or "exception" in lower_line or "caused by" in lower_line or "runtime" in lower_line:
            # Check if this line is related to the app com.ambrits.attendance
            # or if it's within a reasonable window of an app launch
            if "com.ambrits.attendance" in line or "com.attendanceapp" in line:
                print(f"\n--- MATCH FOUND AT L{i} ---")
                start = max(0, i - 5)
                end = min(len(lines), i + 25)
                for j in range(start, end):
                    print(f"L{j}: {lines[j]}")
except Exception as e:
    print(f"Error: {e}")
