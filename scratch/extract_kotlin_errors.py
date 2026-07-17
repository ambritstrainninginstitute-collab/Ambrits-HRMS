import json

log_file = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\android_build_clean.log"
print(f"Reading {log_file}...")

try:
    with open(log_file, 'r', encoding='utf-8') as f:
        lines = f.readlines()
        
    print("Searching for compilation errors in the logs...")
    
    # We want to print lines from the RUN_GRADLEW phase that contain error messages or are around compilation output
    gradle_logs = []
    for line in lines:
        try:
            data = json.loads(line)
            if data.get("phase") == "RUN_GRADLEW":
                msg = data.get("msg", "")
                source = data.get("source", "")
                gradle_logs.append((source, msg))
        except:
            # Not JSON
            pass
            
    print(f"Total gradle phase logs: {len(gradle_logs)} lines.")
    
    # Find errors
    errors = []
    for idx, (source, msg) in enumerate(gradle_logs):
        if "error" in msg.lower() or "exception" in msg.lower() or " e: " in msg or "failure" in msg.lower():
            errors.append(idx)
            
    print(f"Found {len(errors)} potential error positions.")
    
    # Print lines around the errors
    printed_indices = set()
    for err_idx in errors:
        start = max(0, err_idx - 10)
        end = min(len(gradle_logs), err_idx + 10)
        
        print("\n--- ERROR CONTEXT ---")
        for i in range(start, end):
            if i not in printed_indices:
                source, msg = gradle_logs[i]
                print(f"[{source}] {msg}")
                printed_indices.add(i)
                
except Exception as e:
    print(f"Error: {e}")
