import os

search_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\react-native\ReactAndroid\src"
for root, dirs, files in os.walk(search_dir):
    for file in files:
        if file.endswith(('.kt', '.java')):
            path = os.path.join(root, file)
            try:
                with open(path, 'r', encoding='utf-8') as f:
                    content = f.read()
                    if 'SoLoader.init' in content or 'SoLoader' in content:
                        print(f"Found in {path}")
                        lines = content.splitlines()
                        for i, line in enumerate(lines):
                            if 'SoLoader' in line:
                                print(f"  L{i+1}: {line}")
            except Exception as e:
                pass
