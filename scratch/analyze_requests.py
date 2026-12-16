import docx
import os

doc = docx.Document(r'rjjjjj\19-09-2026 website updates Make it like lonks fonts no animation.docx')
rels = doc.part.rels

with open('scratch/analysis_out.txt', 'w', encoding='utf-8') as f:
    for i, p in enumerate(doc.paragraphs):
        text = p.text.strip()
        imgs = []
        for blip in p._p.xpath('.//a:blip'):
            r_id = blip.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
            if r_id in rels:
                target = rels[r_id].target_ref
                imgs.append((r_id, target))
        if text or imgs:
            f.write(f'Paragraph {i}:\n  Text: {text}\n  Images: {imgs}\n\n')

print("Analysis done")
