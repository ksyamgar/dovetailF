with open('scratch/commit_4a0b09c.patch', 'r', encoding='utf-16', errors='ignore') as f:
    patch = f.read()

import re
matches = re.findall(r'.{0,50}(?:discipline|navbar|icon).{0,50}', patch, re.IGNORECASE)
for m in matches[:25]:
    print("MATCH:", m.strip().replace('\n', ' '))
