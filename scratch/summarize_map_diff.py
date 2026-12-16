with open('scratch/map_full_diff.patch', 'r', encoding='utf-16', errors='ignore') as f:
    diff = f.read()

# Let's inspect added and removed blocks
print("Diff length:", len(diff))
added = [l for l in diff.splitlines() if l.startswith('+') and not l.startswith('+++')]
removed = [l for l in diff.splitlines() if l.startswith('-') and not l.startswith('---')]
print(f"Total added lines: {len(added)}, removed lines: {len(removed)}")

with open('scratch/map_diff_summary.txt', 'w', encoding='utf-8') as out:
    for l in diff.splitlines():
        if l.startswith('@@') or l.startswith('+') or l.startswith('-'):
            out.write(l + '\n')

print("Summary written")
