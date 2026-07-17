with open(r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\eas_build_full.log", "r", encoding="utf-8") as f:
    lines = f.readlines()

print(f"Log has {len(lines)} lines.")
targets = ["basic_seq", "CallSeqFactory", "-Wmissing-template-arg-list-after-template-kw", "Wno-unused-command-line-argument"]

for line_no, line in enumerate(lines):
    for target in targets:
        if target in line:
            clean_line = line.strip()[:180].encode('ascii', 'ignore').decode()
            print(f"L{line_no}: {clean_line}")
