import re

with open('scratch/commit_4a0b09c.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch1 = f.read()

with open('scratch/commit_107a550.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch2 = f.read()

keywords = [
    "admin", "navbar", "explore", "states", "contour", "detailed contour", "elevation",
    "zoomed", "north up", "transparenc", "alpha", "opacity", "cluster", "tilt", "filter",
    "area", "size", "loading", "bar", "3d", "minimize", "mobile", "scroll"
]

print("=== COMMIT 4a0b09c MATCHES ===")
for kw in keywords:
    matches = len(re.findall(re.escape(kw), patch1, re.IGNORECASE))
    print(f"{kw}: {matches} matches")

print("\n=== COMMIT 107a550 MATCHES ===")
for kw in keywords:
    matches = len(re.findall(re.escape(kw), patch2, re.IGNORECASE))
    print(f"{kw}: {matches} matches")
