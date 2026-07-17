import subprocess
import time
import sys
import xml.etree.ElementTree as ET
import re

def run_adb(cmd):
    result = subprocess.run(f"adb {cmd}", shell=True, capture_output=True, text=True)
    return result.stdout.strip()

def dump_ui():
    run_adb("shell uiautomator dump /sdcard/window_dump.xml")
    run_adb(r"pull /sdcard/window_dump.xml c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\window_dump.xml")
    run_adb("shell screencap -p /sdcard/screen.png")
    run_adb(r"pull /sdcard/screen.png c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\screen.png")

def find_node(query):
    xml_path = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\window_dump.xml"
    try:
        tree = ET.parse(xml_path)
        root = tree.getroot()
    except Exception as e:
        print(f"Error parsing XML: {e}")
        return []

    query_lower = query.lower()
    matches = []

    def search(node):
        text = node.attrib.get('text', '')
        desc = node.attrib.get('content-desc', '')
        resource_id = node.attrib.get('resource-id', '')
        
        match = False
        if query_lower in text.lower() or query_lower in desc.lower() or query_lower in resource_id.lower():
            match = True
            
        if match:
            bounds = node.attrib.get('bounds', '')
            m = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', bounds)
            if m:
                x1, y1, x2, y2 = map(int, m.groups())
                cx = (x1 + x2) // 2
                cy = (y1 + y2) // 2
                matches.append((cx, cy, text, desc))
        for child in node:
            search(child)

    search(root)
    return matches

def fast_input(tap_x, tap_y, text, clear=True):
    # Tap field
    run_adb(f"shell input tap {tap_x} {tap_y}")
    time.sleep(0.3)
    
    # Clear if needed using backspaces loop
    if clear:
        backspaces = " ".join(["input keyevent 67;"] * 60)
        run_adb(f"shell \"input keyevent 123; {backspaces}\"")
        time.sleep(0.3)
        
    # Input text (replace space with %s for adb compatibility)
    escaped_text = text.replace(" ", "%s")
    run_adb(f"shell input text {escaped_text}")
    time.sleep(0.3)

def tap(x, y, wait=0.5):
    run_adb(f"shell input tap {x} {y}")
    time.sleep(wait)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Usage: python run_workflow.py <step>")
        print("Steps: login_admin, create_emp, delete_emp, login_emp, apply_leave, approve_leave")
        sys.exit(1)
        
    step = sys.argv[1]
    
    if step == "login_admin":
        print("Step 1: Logging in as Admin...")
        # Coordinates on login screen
        # Email: (360, 783), Password: (305, 967)
        fast_input(360, 783, "seed_admin@ambrits.test")
        fast_input(305, 967, "Test@1234")
        
        # Dismiss keyboard
        print("Dismissing keyboard...")
        run_adb("shell input keyevent 4")
        time.sleep(1.0)
        
        # Tap Sign In
        print("Tapping Sign In...")
        tap(360, 1170, wait=5.0) # Wait for login to complete and dashboard to load
        
        dump_ui()
        print("Admin Login Completed! UI Dumped.")
        
    elif step == "create_emp":
        print("Step 2: Navigating to Employees tab and creating a new employee...")
        dump_ui()
        # Find Employees tab at bottom or top bar
        # In Admin dashboard:
        # Let's search for "Employees" or click its tab coordinate.
        # Let's first search in XML dump. We will do this via the script.
        nodes = find_node("Employees")
        if nodes:
            print(f"Found Employees tab at {nodes[0][:2]}, tapping...")
            tap(nodes[0][0], nodes[0][1], wait=2.0)
            dump_ui()
        else:
            print("Warning: Employees tab not found, attempting direct coordinate tap...")
            # We can use standard Employees tab coordinates from active XML if known
            
    elif step == "login_emp":
        print("Step 3: Logging out of Admin and Logging in as New Employee...")
        # To be implemented with coordinates once admin dashboard is dump-verified.
        pass
