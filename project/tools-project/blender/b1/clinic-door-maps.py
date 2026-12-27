# The clinic door's painted face, health poster and name plaque. Guides go to P-H3-Image; the lettering is laid back
# from here. The photographed surgery's poster is a dentist's: the layout is kept and the words are the clinic's.
#   python tools-project/blender/b1/clinic-door-maps.py guides folder
#   python tools-project/blender/b1/clinic-door-maps.py over poster-painted.png plaque-painted.png face-painted.png
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAPS = 'tools-project/blender/b1/maps/clinic-door-'
S = 2  # pictures are twice the first size: face 1024x2560, poster 1536 square, plaque 256x768
big = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 150 * S)
mid = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 52 * S)
tall = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', 84 * S)


class Scaled:
    """Draws on a picture in the first size's units."""
    def __init__(self, im):
        self.d = ImageDraw.Draw(im)

    def __getattr__(self, shape):
        def draw(at, *args, **kw):
            grow = lambda v: tuple(grow(i) for i in v) if isinstance(v, (tuple, list)) else v * S
            for k in ('width',):
                if k in kw:
                    kw[k] *= S
            getattr(self.d, shape)(grow(at), *args, **kw)
        return draw


def poster():
    base = Image.new('RGB', (768 * S, 768 * S), '#e6e2d6')
    ink = Image.new('RGB', base.size)
    mask = Image.new('L', base.size, 0)
    d, words, m = Scaled(base), Scaled(ink), Scaled(mask)

    def say(at, text, font, colour):
        words.text(at, text, font=font, fill=colour, anchor='mm')
        m.text(at, text, font=font, fill=255, anchor='mm')

    d.rectangle((0, 210, 767, 767), fill='#1f3470')
    say((384, 112), '針灸跌打', big, '#b3231c')
    say((384, 262), '經絡調理 舒筋活血', mid, '#f0ead8')
    for i, word in enumerate(('頭痛', '風濕', '腰痛')):
        x = 60 + i * 232
        d.rectangle((x, 310, x + 184, 440), fill='#d8b9a0')
        say((x + 92, 470), word, mid, '#f0ead8')
    for x in (50, 408):
        d.rectangle((x, 520, x + 310, 735), fill='#e3cf9e')
    d.ellipse((120, 545, 220, 650), fill='#c98f6c')
    d.polygon(((95, 735), (130, 640), (215, 640), (250, 735)), fill='#8f3b30')
    d.line((470, 700, 660, 560), fill='#a5683f', width=30)
    for x in (520, 570, 620):
        d.line((x, 540, x, 630), fill='#4a4a4a', width=5)
    return base, ink, mask


def plaque():
    base = Image.new('RGB', (128 * S, 384 * S), '#6b201a')
    ink, mask = Image.new('RGB', base.size, '#d8b45e'), Image.new('L', base.size, 0)
    d, m = Scaled(base), Scaled(mask)
    d.rectangle((8, 8, 119, 375), outline='#b8934a', width=4)
    for i, ch in enumerate('醫館診症'):
        m.text((64, 58 + i * 89), ch, font=tall, fill=255, anchor='mm')
    return base, ink, mask


def age(im, seed, amount):
    rng = np.random.default_rng(seed)
    w, h = im.size

    def noise(cell):
        s = (rng.random((h // cell + 2, w // cell + 2)) * 255).astype(np.uint8)
        return np.asarray(Image.fromarray(s).resize((w, h), Image.BICUBIC), np.float32) / 255

    a = np.asarray(im, np.float32)
    m = (np.clip((noise(64 * S) - .55) * 3, 0, 1) * amount)[..., None]
    a = a * (1 - m) + np.array((150, 124, 90), np.float32) * m + (noise(3 * S) - .5)[..., None] * 14
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def weather_pits(p):
    a=np.asarray(Image.open(p).convert('RGB'),np.float32); h,w=a.shape[:2]
    rng=np.random.default_rng(8)
    a=a*np.array((.84,.80,.80),np.float32)
    s=(rng.random((h//(3*S),w//(3*S)))*255).astype(np.uint8)
    n=np.asarray(Image.fromarray(s).resize((w,h),Image.BICUBIC),np.float32)/255
    a[n>.8]*=.55
    yy,xx=np.mgrid[0:h,0:w]
    grime=np.exp(-(((xx-45*S)/(60.0*S))**2+((yy-h*.52)/(110.0*S))**2))*.5+np.clip((yy-h*.9)/(h*.1),0,1)*.45
    a=a*(1-grime[...,None])+np.array((70,54,40),np.float32)*grime[...,None]
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(p)


def weather_use(name='face'):
    M = MAPS
    a=np.asarray(Image.open(M+name+'.png').convert('RGB'),np.float32); h,w=a.shape[:2]
    rng=np.random.default_rng(12)
    def noise(cx,cy):
        cx, cy = cx * S, cy * S
        s=(rng.random((h//cy+2,w//cx+2))*255).astype(np.uint8)
        return np.asarray(Image.fromarray(s).resize((w,h),Image.BICUBIC),np.float32)/255
    def over(mask,colour):
        nonlocal a
        m=np.clip(mask,0,1)[...,None]
        a=a*(1-m)+np.array(colour,np.float32)*m
    big=noise(70,90)*.65+noise(18,22)*.35
    a*=(1+(big-.5)*.45)[...,None]
    a*=np.array((.95,.99,1.02),np.float32)
    ragged=noise(7,7)*.6+noise(3,3)*.4
    yy,xx=np.mgrid[0:h,0:w]
    row=lambda y:(1-(y-.012)/2.03)*h
    # rust bleeding down from the hinges and the foot of the door
    for y in (.22,1.02,1.8):
        d=yy-row(y)
        over((ragged-.3)*2.2*np.exp(-((w-xx)/(S*(14+20*noise(20,40))))**2)*np.where(d>0,np.exp(-d/(130.0*S)),np.exp(-(d/(30.0*S))**2)),(96,52,28))
    low=np.clip((yy-row(.3))/(h*.1),0,1)
    over(low*(noise(26,9)-.45)*2.6,(74,62,52))
    over(np.clip((yy-row(.09))/(40.0*S),0,1)*(ragged-.35)*2.5,(92,50,30))
    # chips to the undercoat along both edges
    edge=np.minimum(xx,w-1-xx)
    over(((ragged-.6)*5)*np.exp(-(edge/(9.0*S))**2),(112,96,70))
    # screws and name board weeping
    for x,y in ((w*.8,1.34),(w*.8,1.72)):
        d=yy-row(y)
        over(np.exp(-((xx-x)/(5.0*S))**2)*np.where(d>0,np.exp(-d/(55.0*S)),0)*noise(3,11),(100,58,30))
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(M+name+'.png')


def code_face():
    """The same worn grey-white paint made without a picture model: brush grain, soft speckle, damp and scuffs."""
    w, h = 512 * S, 1280 * S
    rng = np.random.default_rng(21)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    def noise(cx, cy):
        s = (rng.random((int(h / (cy * S)) + 3, int(w / (cx * S)) + 3)) * 255).astype(np.uint8)
        return np.asarray(Image.fromarray(s).resize((w, h), Image.BICUBIC), np.float32) / 255

    def fbm(cx, cy, n=4):
        return sum(noise(cx / 2 ** i, cy / 2 ** i) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n))

    # Domain warp, so blotches get ragged outlines and not round ones.
    wx, wy = ((fbm(40, 40) - .5) * 40 * S).astype(np.int32), ((fbm(40, 40) - .5) * 40 * S).astype(np.int32)
    warp = lambda f: f[np.clip(yy.astype(np.int32) + wy, 0, h - 1), np.clip(xx.astype(np.int32) + wx, 0, w - 1)]
    a = np.zeros((h, w, 3), np.float32) + np.array((146, 144, 138), np.float32)

    def over(mask, colour):
        nonlocal a
        m = np.clip(mask, 0, 1)[..., None]
        a = a * (1 - m) + np.array(colour, np.float32) * m

    over((fbm(120, 180) - .42) * 1.8, (170, 171, 166))
    over((warp(fbm(90, 120)) - .53) * 3.2, (112, 104, 90))
    damp = warp(fbm(110, 190, 5))
    low = np.clip((yy - h * .55) / (h * .45), 0, 1)
    over((damp + low * .22 - .64) * 2.6 * (.35 + fbm(12, 12)), (112, 82, 58))
    over(np.exp(-((damp + low * .22 - .66) / .01) ** 2) * fbm(50, 50) * .4, (92, 68, 46))
    # Brush strokes run up and down the flush face.
    a += (noise(2.2, 46) - .5)[..., None] * 17 + (noise(1.2, 9) - .5)[..., None] * 9
    # Soft speckle: fly dirt and grit, two sizes, each dot feathered.
    for share, radius, depth in ((.0016, .6, .55), (.00012, 1.6, .5)):
        dots = Image.fromarray(((rng.random((h, w)) < share / S ** 2) * 255).astype(np.uint8))
        soft = np.asarray(dots.filter(ImageFilter.GaussianBlur(radius * S)), np.float32)
        over(soft / max(soft.max(), 1) * 2.4 * depth * (.4 + fbm(60, 60)), (68, 56, 42))
    # Hand grime beside the pull, and shoe scuffs along the foot.
    hand = np.exp(-(((xx - 45 * S) / (60.0 * S)) ** 2 + ((yy - h * .52) / (120.0 * S)) ** 2))
    over(hand * (.25 + fbm(14, 18)) * .75, (92, 74, 54))
    foot = np.clip((yy - h * .84) / (h * .14), 0, 1)
    over(foot * (warp(fbm(26, 9)) - .46) * 3.4, (78, 66, 52))
    over(foot * (noise(22, 4) - .72) * 3.5 * noise(60, 40), (56, 48, 40))
    a += (noise(1, 1) - .5)[..., None] * 8
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(MAPS + 'face_code.png')
    weather_use('face_code')


if sys.argv[1] == 'code':
    code_face()
elif sys.argv[1] == 'guides':
    for name, make, seed in (('poster', poster, 2), ('plaque', plaque, 4)):
        base, ink, mask = make()
        base.paste(ink, (0, 0), mask)
        base.save(sys.argv[2] + '/' + name + '.png')
        age(base, seed, .5).save(MAPS + name + '_flat.png')
    face = Image.new('RGB', (512 * S, 1280 * S), (188, 186, 176))
    face.save(sys.argv[2] + '/face.png')
    age(face, 6, .75).save(MAPS + 'face_flat.png')
else:
    for name, make, painted in (('poster', poster, sys.argv[2]), ('plaque', plaque, sys.argv[3])):
        base, ink, mask = make()
        out = Image.open(painted).convert('RGB').resize(base.size, Image.LANCZOS)
        under = mask.point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(10 * S + 1))
        out.paste(out.filter(ImageFilter.MedianFilter(30 * S + 1)), (0, 0), under.filter(ImageFilter.GaussianBlur(2 * S)))
        out.paste(ink, (0, 0), mask)
        out.save(MAPS + name + '.png')
    Image.open(sys.argv[4]).convert('RGB').save(MAPS + 'face.png')
    weather_pits(MAPS + 'face.png')
    weather_use()
    p = np.asarray(Image.open(MAPS + 'plaque.png').convert('RGB'), np.float32)
    Image.fromarray(np.clip(p * np.array((.82, .72, .78), np.float32), 0, 255).astype(np.uint8)).save(MAPS + 'plaque.png')
