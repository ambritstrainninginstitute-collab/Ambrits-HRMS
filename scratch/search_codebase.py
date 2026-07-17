import os
import re
from pathlib import Path

repo_root = Path(r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App")

patterns = {
    "eval": re.compile(r"\beval\s*\("),
    "new_function": re.compile(r"new\s+Function\s*\("),
    "http_link": re.compile(r"http://[a-zA-Z0-9.-]+"),
    "debuggable": re.compile(r"android:debuggable\s*=\s*\"true\""),
    "console_log": re.compile(r"console\.log\s*\("),
    "any_type": re.compile(r":\s*any\b")
}

findings = {k: [] for k in patterns}

exclude_names = {
    "node_modules", ".git", ".expo", ".firebase", "web-dev.log", 
    "package-lock.json", "build", "ios", "android", ".playwright-mcp"
}

for root, dirs, files in os.walk(repo_root):
    # Prune in-place to prevent descending
    dirs[:] = [d for d in dirs if d not in exclude_names and not d.startswith('.')]
    
    for file in files:
        if file in exclude_names or file.endswith(".png") or file.endswith(".jpg") or file.endswith(".pdf"):
            continue
        file_path = Path(root) / file
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
                for key, regex in patterns.items():
                    for match in regex.finditer(content):
                        line_num = content.count("\n", 0, match.start()) + 1
                        findings[key].append(f"{file_path.relative_to(repo_root)}:L{line_num}")
        except Exception as e:
            pass

for key, matches in findings.items():
    print(f"=== {key.upper()} (Found {len(matches)}) ===")
    for m in matches[:20]:
        print(f"  {m}")
    if len(matches) > 20:
        print("  ...")
