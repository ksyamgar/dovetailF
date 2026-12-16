with open('components/map/ProjectMap.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if any(k in l.lower() for k in ['hero-statement', '3d tilt', 'detailed contour', 'options-menu', 'context leads', 'years', 'states', 'elev ', 'transparen']):
        print(f"L{i+1}: {l.strip()}")
