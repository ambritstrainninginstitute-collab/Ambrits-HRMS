import gzip

input_file = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\android_build_full.log"
output_file = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\android_build_decompressed.log"

print(f"Decompressing {input_file} to {output_file}...")

try:
    with open(input_file, 'rb') as f_in:
        # Let's read first few bytes to check if it's gzip
        magic = f_in.read(2)
        f_in.seek(0)
        
        if magic == b'\x1f\x8b':
            print("Gzip format detected, decompressing...")
            with gzip.open(input_file, 'rb') as gz:
                content = gz.read()
        else:
            print("Not gzip format, writing directly...")
            content = f_in.read()
            
    with open(output_file, 'wb') as f_out:
        f_out.write(content)
        
    # Also print the last 60 lines
    lines = content.decode('utf-8', errors='ignore').splitlines()
    print(f"Decompressed log has {len(lines)} lines.")
    print("Last 60 lines:")
    for line in lines[-60:]:
        print(line)
except Exception as e:
    print(f"Error decompressing: {e}")
