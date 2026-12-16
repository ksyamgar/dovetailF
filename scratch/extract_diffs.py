import re

with open('scratch/commit_4a0b09c.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch1 = f.read()

with open('scratch/commit_107a550.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch2 = f.read()

with open('scratch/unstaged.patch', 'r', encoding='utf-8', errors='ignore') as f:
    patch3 = f.read()

with open('scratch/extracted_diffs.txt', 'w', encoding='utf-8') as out:
    out.write("=== COMMIT 4a0b09c: HomePageClient.tsx ===\n")
    for part in re.split(r'diff --git a/', patch1)[1:]:
        if 'HomePageClient.tsx' in part.splitlines()[0]:
            out.write(part + "\n")
            
    out.write("\n=== COMMIT 4a0b09c: Preloader.tsx ===\n")
    for part in re.split(r'diff --git a/', patch1)[1:]:
        if 'Preloader.tsx' in part.splitlines()[0]:
            out.write(part + "\n")

    out.write("\n=== COMMIT 4a0b09c: CustomCursor.tsx ===\n")
    for part in re.split(r'diff --git a/', patch1)[1:]:
        if 'CustomCursor.tsx' in part.splitlines()[0]:
            out.write(part + "\n")

    out.write("\n=== COMMIT 4a0b09c: app/admin/page.tsx ===\n")
    for part in re.split(r'diff --git a/', patch1)[1:]:
        if 'admin/page.tsx' in part.splitlines()[0]:
            out.write(part + "\n")

    out.write("\n=== COMMIT 4a0b09c: ProjectMap.tsx highlights ===\n")
    for part in re.split(r'diff --git a/', patch1)[1:]:
        if 'ProjectMap.tsx' in part.splitlines()[0]:
            for l in part.splitlines():
                if any(k in l.lower() for k in ['detailed contour', 'transparen', 'cluster', 'tilt', 'elevation', 'north', 'filter', 'area', 'size', 'reset']):
                    out.write(l + "\n")

    out.write("\n=== COMMIT 107a550: Highlights ===\n")
    for part in re.split(r'diff --git a/', patch2)[1:]:
        header = part.splitlines()[0]
        out.write(f"File: {header}\n")
        for l in part.splitlines():
            if any(k in l.lower() for k in ['mobile', 'quote', 'specs', 'gallery', 'card', 'picture', 'scroll', 'hero']):
                out.write(l + "\n")

print("Extracted diffs written.")
