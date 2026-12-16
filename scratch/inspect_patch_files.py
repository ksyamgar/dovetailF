with open('scratch/commit_4a0b09c.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch = f.read()

# Let's find each file section
import re
files = re.split(r'diff --git a/', patch)
print(f"Total files in 4a0b09c: {len(files)-1}")

for part in files[1:]:
    header = part.splitlines()[0]
    filename = header.split(' ')[0]
    print(f"\n--- FILE: {filename} ---")
    # print lines that show key changes
    lines = part.splitlines()
    added = [l for l in lines if l.startswith('+') and not l.startswith('+++')]
    removed = [l for l in lines if l.startswith('-') and not l.startswith('---')]
    print(f"Added lines: {len(added)}, Removed lines: {len(removed)}")
