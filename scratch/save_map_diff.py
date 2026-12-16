with open('scratch/commit_4a0b09c.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch = f.read()

import re
files = re.split(r'diff --git a/', patch)
for part in files[1:]:
    if 'ProjectMap.tsx' in part.splitlines()[0]:
        lines = part.splitlines()
        with open('scratch/project_map_diff.txt', 'w', encoding='utf-8') as f:
            for l in lines:
                f.write(l + '\n')
print("ProjectMap diff written.")
