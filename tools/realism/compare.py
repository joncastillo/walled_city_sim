"""Put a reference photograph and a capture side by side. python tools/realism/compare.py <reference> <capture> <out.png>"""
import sys
from PIL import Image
ref, cap, out = sys.argv[1:4]
a, b = Image.open(ref).convert('RGB'), Image.open(cap).convert('RGB')
h = 540
a = a.resize((int(a.width * h / a.height), h)); b = b.resize((int(b.width * h / b.height), h))
sheet = Image.new('RGB', (a.width + b.width + 8, h), (0, 0, 0))
sheet.paste(a, (0, 0)); sheet.paste(b, (a.width + 8, 0))
sheet.save(out)
