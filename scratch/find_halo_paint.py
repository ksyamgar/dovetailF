with open('components/map/ProjectMap.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

import re
print("Occurrences of 'halo':")
for m in re.finditer(r'halo', text, re.IGNORECASE):
    start = max(0, m.start() - 60)
    end = min(len(text), m.end() + 60)
    print("...", text[start:end].replace('\n', ' '), "...")

print("\nOccurrences of 'paint':")
for m in re.finditer(r'paint', text, re.IGNORECASE):
    start = max(0, m.start() - 60)
    end = min(len(text), m.end() + 100)
    print("...", text[start:end].replace('\n', ' '), "...")
