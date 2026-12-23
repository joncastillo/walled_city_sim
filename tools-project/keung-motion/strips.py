"""Cut judge strips from a capture: per action, a sheet across the whole action and sheets of consecutive frames.
python tools-project/keung-motion/strips.py CAPTURE_DIR OUT_DIR
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
info = json.loads((src / 'log.json').read_text())
files = sorted((src / 'frames').glob('*.jpg'))
spans = [(a, name, (info['log'] + [[len(files), '']])[i + 1][0]) for i, (a, name) in enumerate(info['log'])]


def sheet(picks, name, columns=4, width=480):
    cells = []
    for i in picks:
        im = Image.open(files[i]).convert('RGB')
        im = im.resize((width, round(im.height * width / im.width)))
        # The shop is candle dim: lift it for reading the strip.
        im = ImageEnhance.Brightness(im).enhance(1.6)
        ImageDraw.Draw(im).text((6, 4), 'f%d %.2fs' % (i, info['from'] + i * info['every'] / 30), fill=(255, 255, 255))
        cells.append(im)
    w, h = cells[0].size
    page = Image.new('RGB', (w * columns, h * -(-len(cells) // columns)))
    for k, im in enumerate(cells):
        page.paste(im, (k % columns * w, k // columns * h))
    page.save(out / name, quality=86)


for a, name, b in spans:
    if b - a < 12:
        continue
    sheet([a + round(k * (b - 1 - a) / 19) for k in range(20)], '%04d-%s-whole.jpg' % (a, name))
    # Two bursts of consecutive frames at full speed.
    for k, at in enumerate((.3, .65)):
        first = a + int((b - a) * at)
        sheet(range(first, min(b, first + 16)), '%04d-%s-burst%d.jpg' % (a, name, k + 1))
print(*[(a, n, b) for a, n, b in spans])
