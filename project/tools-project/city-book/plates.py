"""Extract the reviewed photographs from this specific OCR scan, without the OCR layers."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from PIL import Image

BOOK = '633baeecd8100d701994dde931724fc40e504c244b86dd72bf84da00bf1ea77e'
SOURCE = 'references/city-of-darkness-1993.pdf'
# Fractional crop rectangles in the original picture layer, in reading order.
PAIR = [(0,0,1,.48),(0,.52,1,1)]
SIDE = [(0,0,.49,1),(.51,0,1,1)]
CROPS = {
    '001-Bg': [(0,.212,1,.90)],
    '021-P2': PAIR, '038-P0': PAIR,
    '039-P0': [(0,0,1,.66),(0,.68,.36,.94),(.5,.68,1,1)],
    '043-P0': [(0,0,.51,1),(.78,.19,1,.49),(.53,.51,1,.85)],
    '045-P0': [(0,0,.62,1),(.65,0,1,.50)],
    '049-P0': SIDE,
    '056-P0': [(0,.30,.47,.61),(.50,0,1,.61),(.13,.64,.71,1)],
    '074-P0': [(0,0,.33,.82),(.35,0,.67,.82),(.69,.20,1,1)],
    '075-P0': [(0,.30,.31,1),(.34,0,.65,.71),(.68,.30,1,1)],
    '088-P1': [(0,0,.49,.63),(.26,.68,.49,1),(.52,.37,1,1)],
    '089-P0': [(0,.17,.49,.48),(.52,0,.74,.31),(.76,.35,1,.48),(0,.50,.23,.65),(.26,.50,1,1)],
    '094-P1': [(0,.31,.32,.62),(0,.66,.32,.98),(.36,0,1,.62)],
    '097-P0': SIDE,
    '099-P0': [(0,0,1,.66),(0,.69,.48,1),(.51,.69,1,1)],
    '102-P0': [(0,0,.66,.62),(.69,.35,1,1)],
    '108-P0': [(0,.40,.23,.59),(0,.62,.49,1),(.26,0,1,.59)],
    '109-P0': [(0,.18,.48,.48),(.52,0,.74,.31),(0,.51,.23,.65),(.26,.51,1,1)],
    '114-P0': [(0,0,.49,1),(.52,.52,1,1)],
    '115-P1': [(0,0,.48,1),(.52,0,1,.48)],
    '124-P0': [(.26,0,1,.49),(0,.51,.48,.81),(.51,.67,.74,1)],
    '128-P3': PAIR, '134-P1': SIDE,
    '135-P0': [(0,0,.31,1),(.34,0,.65,1),(.68,0,1,1)],
    '143-P2': PAIR, '146-P2': PAIR, '151-P2': PAIR, '158-P0': SIDE,
    '166-P2': PAIR, '167-P1': PAIR, '181-P1': PAIR,
    '187-P0': [(0,0,1,.24),(0,.26,1,.49),(0,.51,1,.74),(0,.76,1,1)],
    '188-P2': PAIR, '205-P3': PAIR,
}


def extract(pdf, folder):
    import fitz
    if sha256(pdf.read_bytes()).hexdigest() != BOOK:
        raise ValueError('Different scan. Review crop coordinates and credits first.')
    folder.mkdir(parents=True, exist_ok=True)
    with fitz.open(pdf) as book:
        for number, page in enumerate(book, 1):
            for ref, *_, name, codec in page.get_images():
                if not (name.startswith('P') or number == 1):
                    continue
                if codec != 'JPXDecode':
                    raise ValueError('Unexpected picture layer')
                plate = f'{number:03}-{name}'
                with Image.open(BytesIO(book.xref_stream_raw(ref))) as raw:
                    yield from split(raw, plate, folder)


def split(raw, plate, folder):
    boxes = CROPS.get(plate, [(0,0,1,1)])
    for i, rect in enumerate(boxes, 1):
        name = plate if len(boxes) == 1 else f'{plate}-{i}'
        pixels = tuple(round(a*b) for a,b in zip(rect, raw.size*2))
        path = folder / (name + '.jpg')
        image = raw.crop(pixels).convert('RGB')
        image.info.clear()  # Avoid encoder comments changing the stable R2 digest.
        image.save(path, quality=96, subsampling=0)
        yield path
