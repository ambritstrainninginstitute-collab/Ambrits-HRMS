import sys
import xml.etree.ElementTree as ET
import re

def find_node(xml_path, query):
    try:
        tree = ET.parse(xml_path)
        root = tree.getroot()
    except Exception as e:
        print(f"Error parsing XML: {e}")
        return

    query_lower = query.lower()
    matches = []

    # Recursive search
    def search(node):
        text = node.attrib.get('text', '')
        desc = node.attrib.get('content-desc', '')
        resource_id = node.attrib.get('resource-id', '')
        
        match = False
        if query_lower in text.lower() or query_lower in desc.lower() or query_lower in resource_id.lower():
            match = True
            
        if match:
            bounds = node.attrib.get('bounds', '')
            # Parse bounds, format: [x1,y1][x2,y2]
            m = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', bounds)
            if m:
                x1, y1, x2, y2 = map(int, m.groups())
                cx = (x1 + x2) // 2
                cy = (y1 + y2) // 2
                matches.append({
                    'text': text,
                    'desc': desc,
                    'id': resource_id,
                    'bounds': bounds,
                    'center': (cx, cy),
                    'class': node.attrib.get('class', '')
                })
        for child in node:
            search(child)

    search(root)
    
    if not matches:
        print(f"No nodes found matching: {query}")
        return

    print(f"Found {len(matches)} matching nodes:")
    for i, m in enumerate(matches):
        print(f"[{i}] Text: '{m['text']}' | Desc: '{m['desc']}' | ID: '{m['id']}' | Class: '{m['class']}'")
        print(f"    Bounds: {m['bounds']} | Center: {m['center']}")

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python find_node.py <xml_path> <query>")
    else:
        find_node(sys.argv[1], sys.argv[2])
