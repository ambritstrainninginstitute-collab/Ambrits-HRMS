import os
import re
from pathlib import Path

repo_root = Path(r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App")

# 1. Search in src/
src_dir = repo_root / "src"
patterns = {
    "eval": re.compile(r"\beval\s*\("),
    "new_function": re.compile(r"new\s+Function\s*\("),
    "http_link": re.compile(r"http://"),
    "console_log": re.compile(r"console\.log\s*\("),
    "any_type": re.compile(r":\s*any\b")
}

findings = {k: [] for k in patterns}
for root, dirs, files in os.walk(src_dir):
    for file in files:
        if file.endswith(".js") or file.endswith(".ts") or file.endswith(".tsx"):
            file_path = Path(root) / file
            try:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                    for key, regex in patterns.items():
                        for match in regex.finditer(content):
                            line_num = content.count("\n", 0, match.start()) + 1
                            findings[key].append(f"src/{file_path.relative_to(src_dir)}:L{line_num}")
            except:
                pass

print("=== SRC FOLDER FINDINGS ===")
for key, matches in findings.items():
    print(f"  {key.upper()}: {len(matches)} matches")
    for m in matches[:10]:
        print(f"    {m}")

# 2. Check Android debuggable in AndroidManifest.xml
manifest_path = repo_root / "android" / "app" / "src" / "main" / "AndroidManifest.xml"
if manifest_path.exists():
    with open(manifest_path, "r", encoding="utf-8") as f:
        content = f.read()
        print("\n=== ANDROID MANIFEST ===")
        if 'android:debuggable="true"' in content:
            print("  Found android:debuggable=\"true\"!")
        else:
            print("  android:debuggable is not set to true in Manifest (which is correct/safe)")

# 3. Check minifyEnabled in build.gradle
gradle_path = repo_root / "android" / "app" / "build.gradle"
if gradle_path.exists():
    with open(gradle_path, "r", encoding="utf-8") as f:
        content = f.read()
        print("\n=== BUILD.GRADLE ===")
        minify_matches = re.findall(r"minifyEnabled\s+\w+", content)
        print(f"  minifyEnabled settings found: {minify_matches}")

# 4. Check Firestore rules
rules_path = repo_root / "firestore.rules"
if rules_path.exists():
    with open(rules_path, "r", encoding="utf-8") as f:
        content = f.read()
        print("\n=== FIRESTORE RULES (first 30 lines) ===")
        print("\n".join(content.splitlines()[:30]))
