import subprocess
import time
import sys
import xml.etree.ElementTree as ET
import re

def run_adb(cmd):
    result = subprocess.run(f"adb {cmd}", shell=True, capture_output=True, text=True)
    if result.returncode != 0:
        print(f"ADB Error for 'adb {cmd}': {result.stderr}")
    return result.stdout

def capture_and_dump():
    # Capture screen
    run_adb("shell screencap -p /sdcard/screen.png")
    run_adb(r"pull /sdcard/screen.png c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\screen.png")
    
    # Dump UI
    run_adb("shell uiautomator dump /sdcard/window_dump.xml")
    run_adb(r"pull /sdcard/window_dump.xml c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\window_dump.xml")
    print("Screenshot and UI dump updated.")

def find_node(query):
    xml_path = r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\window_dump.xml"
    try:
        tree = ET.parse(xml_path)
        root = tree.getroot()
    except Exception as e:
        print(f"Error parsing XML: {e}")
        return None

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

def tap(cx, cy, wait=0.5, dump=True):
    print(f"Tapping at ({cx}, {cy})...")
    run_adb(f"shell input tap {cx} {cy}")
    time.sleep(wait)
    if dump:
        capture_and_dump()

def input_text(text, wait=0.5, dump=True):
    escaped_text = text.replace(" ", "%s")
    print(f"Inputting text: '{text}'...")
    run_adb(f"shell input text {escaped_text}")
    time.sleep(wait)
    if dump:
        capture_and_dump()

def press_key(keycode, wait=0.5, dump=True):
    print(f"Pressing keycode: {keycode}...")
    run_adb(f"shell input keyevent {keycode}")
    time.sleep(wait)
    if dump:
        capture_and_dump()

def clear_focused_field(count=50, wait=0.5, dump=True):
    print(f"Clearing field (sending {count} backspaces)...")
    for _ in range(count):
        subprocess.run("adb shell input keyevent 67", shell=True)
    time.sleep(wait)
    if dump:
        capture_and_dump()

if __name__ == '__main__':
    # Set encoding to utf-8 to avoid Windows print crashes
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        pass

    if len(sys.argv) < 2:
        print("Usage: python automate.py <command> [args]")
        print("Commands: dump, tap <x> <y>, find <query>, text <text>, tap_text <query>, clear [count]")
        sys.exit(1)
        
    cmd = sys.argv[1]
    if cmd == 'dump':
        capture_and_dump()
    elif cmd == 'tap':
        tap(int(sys.argv[2]), int(sys.argv[3]))
    elif cmd == 'text':
        input_text(sys.argv[2])
    elif cmd == 'key':
        press_key(int(sys.argv[2]))
    elif cmd == 'clear':
        count = int(sys.argv[2]) if len(sys.argv) > 2 else 50
        clear_focused_field(count)
    elif cmd == 'find':
        q = sys.argv[2]
        res = find_node(q)
        if res:
            for r in res:
                text_clean = r[2].encode('ascii', 'ignore').decode('ascii')
                desc_clean = r[3].encode('ascii', 'ignore').decode('ascii')
                print(f"Found '{text_clean}' / '{desc_clean}' at center: ({r[0]}, {r[1]})")
        else:
            print("Not found")
    elif cmd == 'tap_text':
        q = sys.argv[2]
        res = find_node(q)
        if res:
            cx, cy = res[0][0], res[0][1]
            text_clean = res[0][2].encode('ascii', 'ignore').decode('ascii')
            desc_clean = res[0][3].encode('ascii', 'ignore').decode('ascii')
            print(f"Found '{text_clean}' / '{desc_clean}' at ({cx}, {cy}), tapping...")
            tap(cx, cy)
        else:
            print(f"Could not find node with text matching: {q}")
