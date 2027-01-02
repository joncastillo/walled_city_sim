"""Make the picture of the two 1989 aerial photographs for the roof step of How we build the city.
Run from project/: python tools/website/aerial_pair.py FIRST SECOND, with the photographs by Ian Lambot and Jidanni.
It writes progress/build-study/aerials.webp and aerials.json, with the roof corners that the survey found in both."""
import json
import sys
from pathlib import Path
from PIL import Image

WIDE = 500
OUT = Path('progress/build-study')
survey = json.loads(Path('world/kowloon/survey/city/oblique.json').read_text(encoding='utf8'))
pictures, scales = [], []
for path, view in zip(sys.argv[1:3], 'AB'):
    picture, (wide, high) = Image.open(path).convert('RGB'), survey[view]['size']
    scales.append(WIDE/wide)
    pictures.append(picture.resize((WIDE, round(WIDE*high/wide)), Image.LANCZOS))
sheet = Image.new('RGB', (WIDE, sum(p.height for p in pictures)))
sheet.paste(pictures[0], (0, 0))
sheet.paste(pictures[1], (0, pictures[0].height))
sheet.save(OUT/'aerials.webp', quality=80, method=6)
# Each front holds its corner on the plan, then the same roof corner in the first and in the second photograph.
pairs = [[[round(n*scale, 1) for n in spot] for spot, scale in zip(front[1:3], scales)]
         for front in survey['fronts'].values() if front[1] and front[2]]
text = json.dumps({'heights': [p.height for p in pictures], 'pairs': pairs}, separators=(',', ':'))
(OUT/'aerials.json').write_text(text+'\n', encoding='ascii', newline='\n')
print(len(pairs), 'roof corners')
