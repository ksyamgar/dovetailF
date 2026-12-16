import subprocess

def run(cmd):
    p = subprocess.run(cmd, shell=True, capture_output=True, text=True, encoding='utf-8', errors='ignore')
    return p.stdout

print("=== LOG SINCE SEP 19, 2026 ===")
print(run('git log --after="2026-09-19" --stat'))

print("=== UNSTAGED DIFF STAT ===")
print(run('git diff --stat'))
