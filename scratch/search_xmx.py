import os

project_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App"
search_term = "Xmx"

print(f"Searching for '{search_term}' in {project_dir}...")

for root, dirs, files in os.walk(project_dir):
    # Skip node_modules, .git, .expo
    if any(p in root for p in ["node_modules", ".git", ".expo", "build"]):
        continue
    for file in files:
        filepath = os.path.join(root, file)
        try:
            with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
                if search_term in content:
                    print(f"Found in {filepath}:")
                    for line_no, line in enumerate(content.splitlines(), 1):
                        if search_term in line:
                            print(f"  Line {line_no}: {line}")
        except Exception as e:
            pass
