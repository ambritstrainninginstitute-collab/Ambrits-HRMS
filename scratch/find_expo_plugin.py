import os

start_dir = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules"
print("Searching for expo-gradle-plugin or jar files in node_modules...")

for root, dirs, files in os.walk(start_dir):
    # If we find expo-gradle-plugin in directory name, print it
    if "expo-gradle-plugin" in root:
        print(f"Found directory: {root}")
        
    for file in files:
        if "expo-autolinking-settings-plugin" in file or "expo-autolinking-plugin" in file:
            print(f"Found file: {os.path.join(root, file)}")
