import subprocess

try:
    # Run adb logcat -d -t 3000
    output = subprocess.check_output(["adb", "logcat", "-d", "-t", "3000"], text=True, errors="ignore")
    lines = output.splitlines()
    print("Searching logcat for crash stack traces...")
    
    # We want to print lines around "Fatal", "AndroidRuntime", "System.err", "Exception", "caused by"
    interesting_indices = []
    for i, line in enumerate(lines):
        lower_line = line.lower()
        if "fatal" in lower_line or "androidruntime" in lower_line or "exception" in lower_line or "caused by" in lower_line or "soloader" in lower_line or "com.attendanceapp" in lower_line or "com.ambrits.attendance" in lower_line:
            interesting_indices.append(i)
            
    # Print the lines with some context
    printed_lines = set()
    for idx in interesting_indices:
        # Print a window of 5 lines before and 10 lines after the match
        start = max(0, idx - 3)
        end = min(len(lines), idx + 8)
        print(f"--- Crash Context around L{idx} ---")
        for j in range(start, end):
            if j not in printed_lines:
                print(f"L{j}: {lines[j]}")
                printed_lines.add(j)
except Exception as e:
    print(f"Error: {e}")
