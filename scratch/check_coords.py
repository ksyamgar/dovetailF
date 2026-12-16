import re

with open('lib/data/projects.ts', 'r', encoding='utf-8') as f:
    text = f.read()

# Match each project block
blocks = re.findall(r'\{\s*id:\s*[\'"][^\'"]+[\'"].*?\}', text, re.DOTALL)
kangra = []
for b in blocks:
    name_m = re.search(r'name:\s*[\'"]([^\'"]+)[\'"]', b)
    lat_m = re.search(r'lat:\s*([0-9\.-]+)', b)
    lng_m = re.search(r'lng:\s*([0-9\.-]+)', b)
    loc_m = re.search(r'location:\s*[\'"]([^\'"]+)[\'"]', b)
    if name_m and lat_m and lng_m and loc_m:
        name = name_m.group(1)
        lat = float(lat_m.group(1))
        lng = float(lng_m.group(1))
        loc = loc_m.group(1)
        if any(k in loc for k in ['Kangra', 'Palampur', 'Dharamshala', 'Neugal', 'Baijnath', 'Chimbalhar', 'Samloti', 'Bundla', 'Billing', 'Jia']):
            kangra.append((name, lat, lng, loc))

print(f"Kangra projects count: {len(kangra)}")
for k in kangra:
    print(f"  {k[0]} ({k[3]}): lat={k[1]}, lng={k[2]}")

if kangra:
    minLng = min(p[2] for p in kangra)
    maxLng = max(p[2] for p in kangra)
    minLat = min(p[1] for p in kangra)
    maxLat = max(p[1] for p in kangra)
    centerLng = (minLng + maxLng) / 2
    centerLat = (minLat + maxLat) / 2
    print(f"\nKangra Bounds: lng=[{minLng}, {maxLng}], lat=[{minLat}, {maxLat}]")
    print(f"Kangra Geographic Center: lng={centerLng:.4f}, lat={centerLat:.4f}")
    print(f"Palampur Office: lng=76.5399, lat=32.1196")
