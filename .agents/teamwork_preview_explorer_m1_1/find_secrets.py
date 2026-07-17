import os
import re

PROJECT_DIR = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App"
EXCLUDED_DIRS = ["node_modules", ".git", ".expo", "build", "dist", "gradle", ".gradle"]
FILE_EXTENSIONS = (".js", ".ts", ".tsx", ".jsx", ".json", ".plist", ".gradle", ".xml", ".cjs")

# Regexes
API_KEY_REGEX = re.compile(r"AIzaSy[A-Za-z0-9_-]{33}")
EMAIL_REGEX = re.compile(r"[A-Za-z0-9._%+-]+@ambrits\.(?:test|local|com)")

print("=== STARTING SECRET AUDIT ===")
found_secrets = []

for root, dirs, files in os.walk(PROJECT_DIR):
    # Skip excluded directories
    dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS and not d.startswith(".agents")]
    
    for file in files:
        if not file.endswith(FILE_EXTENSIONS):
            continue
            
        filepath = os.path.join(root, file)
        rel_path = os.path.relpath(filepath, PROJECT_DIR)
        
        # Skip lock files
        if "package-lock.json" in file:
            continue
            
        try:
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                lines = f.readlines()
                
            for idx, line in enumerate(lines, 1):
                # Search for API keys
                api_keys = API_KEY_REGEX.findall(line)
                for key in api_keys:
                    found_secrets.append({
                        "file": rel_path,
                        "line": idx,
                        "type": "Firebase API Key",
                        "value": key,
                        "context": line.strip()
                    })
                    
                # Search for potential password configs or hardcoded admin emails
                if "password" in line.lower() or "secret" in line.lower() or "keystore" in line.lower():
                    # skip trivial cases like 'change_password' function names unless it has assignment
                    if "=" in line or ":" in line:
                        found_secrets.append({
                            "file": rel_path,
                            "line": idx,
                            "type": "Potential Password/Credential",
                            "value": "[omitted]",
                            "context": line.strip()
                        })
                        
                # Search for emails in seed files
                if "@ambrits" in line:
                    found_secrets.append({
                        "file": rel_path,
                        "line": idx,
                        "type": "Test/Admin User Email",
                        "value": "[omitted]",
                        "context": line.strip()
                    })
        except Exception as e:
            print(f"Error reading {rel_path}: {e}")

print(f"\nAudit completed. Found {len(found_secrets)} potential secrets/credentials.")
for s in found_secrets[:100]: # limit output
    print(f"- {s['file']}:{s['line']} | {s['type']} | Context: {s['context']}")
