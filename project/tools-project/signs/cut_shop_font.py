"""Cut public/fonts/signs-brush-shop.woff2 again: every character it has now, plus every Chinese character in the
files named here. Run it after changing the wording of a road board.

    python tools-project/signs/cut_shop_font.py PATH/LXGWWenKaiTC-Medium.ttf

The source face is LXGW WenKai TC Medium (SIL Open Font License), from github.com/lxgw/LxgwWenkaiTC releases.
"""
import pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'fonts' / 'signs-brush-shop.woff2'
USERS = ['world/kowloon/ground/tung-tau-tsuen/shops/signs.ts', 'world/kowloon/north-block/road-u01-boards.ts',
         'world/kowloon/ground/tung-tau-tsuen/shops/city4-boards.ts']

have = set(TTFont(OUT).getBestCmap())
for name in USERS:
    text = (ROOT / name).read_text(encoding='utf-8')
    # A bare escape is four digits: the figures of a telephone number may follow it.
    have |= {int(a or b, 16) for a, b in re.findall(r'\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})', text)}
    have |= {ord(ch) for ch in text if ord(ch) > 0x2e7f}
options = subset.Options()
options.flavor = 'woff2'
cutter = subset.Subsetter(options)
cutter.populate(unicodes=sorted(have))
font = TTFont(sys.argv[1])
cutter.subset(font)
font.flavor = 'woff2'
font.save(OUT)
print(len(have), 'characters,', OUT.stat().st_size, 'bytes')
