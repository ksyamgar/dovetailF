with open('scratch/commit_107a550.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch2 = f.read()

import re
print("=== FILES IN 107a550 ===")
for p in re.split(r'diff --git a/', patch2)[1:]:
    print(" -", p.splitlines()[0])

with open('scratch/unstaged.patch', 'r', encoding='utf-8', errors='ignore') as f:
    unstaged = f.read()

print("=== FILES IN UNSTAGED ===")
for p in re.split(r'diff --git a/', unstaged)[1:]:
    print(" -", p.splitlines()[0])
