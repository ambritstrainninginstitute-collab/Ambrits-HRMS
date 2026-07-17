import os
import re

search_dirs = [
    r"C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\src",
    r"C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web\src",
    r"C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web"
]
extensions = ['.js', '.jsx', '.json']

email_regex = re.compile(r'[\w\.-]+@[\w\.-]+\.\w+')

print("Searching custom source directories for credentials/emails on main branch...")
for search_dir in search_dirs:
    if not os.path.exists(search_dir):
        continue
    for root, dirs, files in os.walk(search_dir):
        # Ignore dependency and build artifacts
        if any(ignored in root for ignored in ['node_modules', '.git', '.expo', '.firebase', 'dist', 'android', 'ios']):
            continue
        for file in files:
            if any(file.endswith(ext) for ext in extensions):
                path = os.path.join(root, file)
                try:
                    with open(path, 'r', encoding='utf-8', errors='ignore') as f:
                        content = f.read()
                        emails = email_regex.findall(content)
                        if emails:
                            print(f"\n--- File: {path} ---")
                            print(f"Emails found: {list(set(emails))}")
                            f.seek(0)
                            for line_no, line in enumerate(f, 1):
                                if any(word in line.lower() for word in ['password', 'admin', 'auth', 'email', 'seed']):
                                    print(f"L{line_no}: {line.strip()}")
                except Exception as e:
                    pass
