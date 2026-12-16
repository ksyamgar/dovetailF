import docx
import zipfile
import os

doc_path = r'rjjjjj\19-09-2026 website updates Make it like lonks fonts no animation.docx'
doc = docx.Document(doc_path)

rels = doc.part.rels

with open('scratch/doc_structure.txt', 'w', encoding='utf-8') as out:
    for i, p in enumerate(doc.paragraphs):
        images = []
        for r in p._p.xpath('.//a:blip'):
            embed_id = r.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
            if embed_id and embed_id in rels:
                target = rels[embed_id].target_ref
                images.append(target)
        if p.text.strip() or images:
            out.write(f'P{i}: text="{p.text.strip()}" | images={images}\n')

print("Doc structure written.")
