with open('scratch/project_map_diff.txt', 'r', encoding='utf-8') as f:
    text = f.read()

import re
queries = [
    r'DETAILED CONTOUR',
    r'opacity',
    r'cluster',
    r'tilt',
    r'elevation',
    r'north',
    r'navbar',
    r'unbold',
    r'states',
    r'zoom',
    r'options'
]

for q in queries:
    m = re.findall(rf'.{{0,50}}{q}.{{0,50}}', text, re.IGNORECASE)
    print(f"=== QUERY: {q} ({len(m)} matches) ===")
    for match in m[:5]:
        print("  ...", match.strip().replace('\n', ' '), "...")
