"""Rebuild private comparisons for district_review from registered originals."""
from contextlib import contextmanager

import numpy as np
from PIL import Image, ImageDraw

from geodesy import GRID, PRIMARY, hk, on_sheet
from hillside import COMPARISONS, EAST_HILL, WEST_HILL
from park_track import DX, DY, EASTING, NORTHING, LEVEL, WIDTH, HEIGHT, position
from review_index import OUT, library, select
from roof_review import VIEWS, photos
from survey_marks import EARLY, EAST, WEST
from surroundings import region

PICTURES = [
    ("district-cycle.jpg","1989 cycle track / Cobb, Lambot and the trace on Cobb"),
    ("district-courts.jpg","Courts on the same quadrilateral / Lambot and Cobb"),
    ("district-park.jpg","From earlier roofs to park / 1982, 1984, 1987, 1989"),
    ("district-market.png","Temporary market site / June 1988 and November 1989"),
    ("district-south.png","First block south of Carpenter Road / November and October 1989"),
    ("district-slope.png","Cemetery / period pair above, other editions below"),
    ("district-edges.jpg","Frontages and surroundings / full masked views A, C and B"),
]
INK, GOLD, BLUE = "#252a2a","#fed261","#57f7ff"
LANCZOS = Image.Resampling.LANCZOS


def tiled(name,items,width,height,cols=1):
    rows = (len(items)+cols-1)//cols
    canvas = Image.new("RGB",(cols*width,rows*(height+30)),INK)
    draw = ImageDraw.Draw(canvas)
    for i,(label,im) in enumerate(items):
        x,y = (i%cols)*width,(i//cols)*(height+30)
        im.thumbnail((width,height),LANCZOS)
        canvas.paste(im,(x+(width-im.width)//2,y+30))
        draw.text((x+6,y+5),label,fill="white",font_size=15)
    canvas.save(OUT/("district-"+name),quality=94)


def rectify(image,cam,points,size):
    """Map the four corners at the estimated ground level into the original photo."""
    w,h = size
    rows,targets = [],[]
    for uv,(x,y) in zip(points,[(0,0),(w,0),(w,h),(0,h)],strict=True):
        u,v = cam.project(uv,LEVEL)
        rows.extend([[x,y,1,0,0,0,-x*u,-y*u],[0,0,0,x,y,1,-x*v,-y*v]])
        targets.extend([u,v])
    inverse = np.linalg.solve(rows,targets)
    return image.transform(size,Image.Transform.PERSPECTIVE,inverse,Image.Resampling.BICUBIC,fillcolor=INK)


def overlay(image,features):
    image = image.copy()
    draw = ImageDraw.Draw(image)
    for r in features:
        if not r.get("view"):
            continue
        xy = []
        for p in zip(r["path"][::2],r["path"][1::2],strict=True):
            e,n = hk(p)
            xy.append(((e-EASTING)/DX,(NORTHING-n)/DY))
        if r["kind"]=="pad":
            xy.append(xy[0])
        draw.line(xy,fill=BLUE if r["kind"]=="flyover" else GOLD,width=2)
    return image


def aerials():
    features = region()
    court = next(r for r in features if r["name"]=="Basketball courts")
    corners = list(zip(court["path"][::2],court["path"][1::2],strict=True))
    park = [position(x,y) for x,y in ((0,0),(WIDTH,0),(WIDTH,HEIGHT),(0,HEIGHT))]
    edges,flat,courts = [],{},[]
    for tag,photo in photos():
        cam = VIEWS[tag][0]
        if tag!="B":
            flat[tag] = rectify(photo,cam,park,(WIDTH,HEIGHT))
            courts.append((tag+" / courts at estimated 8 mPD",rectify(photo,cam,corners,(632,279))))
        edges.append((tag+" / "+cam.source,photo))
    tiled("cycle.jpg",[("C",flat["C"]),("A",flat["A"]),
         ("Trace at ground level / blue crossing adjusted for rise",overlay(flat["C"],features))],WIDTH,HEIGHT)
    tiled("courts.jpg",courts,632,279)
    tiled("edges.jpg",edges,1500,1132)


@contextmanager
def survey(sheet):
    key = GRID["sourcePrefix"]+sheet
    [(path,digest)] = select("select a.path,a.hash from photos p join assets a on p.asset=a.id "
                             f"where p.id='{key}' and a.status='ready'")
    storage = library().storage
    source = storage.locate(path,digest)
    if storage.digest(source)!=digest:
        raise ValueError("Survey hash mismatch for "+sheet)
    limit = Image.MAX_IMAGE_PIXELS
    try:
        Image.MAX_IMAGE_PIXELS = 220000000
        with Image.open(source) as image:
            yield image
    finally:
        Image.MAX_IMAGE_PIXELS = limit


def crop(sheet,e,n,w,h,scale):
    left,top = on_sheet((e,n),sheet)
    right,bottom = on_sheet((e+w,n-h),sheet)
    with survey(sheet) as original:
        image = original.crop((round(left),round(top),round(right),round(bottom))).convert("L")
    return image.resize((w*scale,h*scale),LANCZOS)


def render():
    aerials()
    park = [(GRID["sheets"][k][0]+" / "+k,crop(k,837580,821427,220,155,4))
            for k in ("T11-NE-11A-82",EARLY,PRIMARY,EAST)]
    tiled("park.jpg",park,880,620,2)
    market = [(GRID["sheets"][k][0]+" / "+k,crop(k,837300,821395,200,125,4))
              for k in ("11-NW-15B-9",WEST)]
    tiled("market.png",market,800,500,2)
    street = [(GRID["sheets"][k][0]+" / "+k,crop(k,e,821308,300,230,3))
              for k,e in [(WEST,837200),(EAST,837500)]]
    tiled("south.png",street,900,690,2)
    pairs = []
    for west,east in [(WEST_HILL,EAST_HILL),(COMPARISONS[WEST_HILL],COMPARISONS[EAST_HILL])]:
        hill = Image.new("L",(1440,1120),255)
        hill.paste(crop(west,837320,821880,180,280,4),(0,0))
        hill.paste(crop(east,837500,821880,180,280,4),(720,0))
        pairs.append((" / ".join(GRID["sheets"][k][0]+" "+k for k in [west,east]),hill))
    tiled("slope.png",pairs,1440,1120)
