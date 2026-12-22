# The clinic door's painted face, health poster and name plaque. Guides go to P-H3-Image; the lettering is laid back
# from here. The photographed surgery's poster is a dentist's: the layout is kept and the words are the clinic's.
#   python tools-project/blender/b1/clinic-door-maps.py guides folder
#   python tools-project/blender/b1/clinic-door-maps.py over poster-painted.png plaque-painted.png face-painted.png
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAPS = 'tools-project/blender/b1/maps/clinic-door-'
big = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 150)
mid = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 52)
tall = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', 84)


def poster():
    base = Image.new('RGB', (768, 768), '#e6e2d6')
    ink = Image.new('RGB', (768, 768))
    mask = Image.new('L', (768, 768), 0)
    d, words, m = ImageDraw.Draw(base), ImageDraw.Draw(ink), ImageDraw.Draw(mask)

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
    base = Image.new('RGB', (128, 384), '#6b201a')
    ink, mask = Image.new('RGB', (128, 384), '#d8b45e'), Image.new('L', (128, 384), 0)
    d, m = ImageDraw.Draw(base), ImageDraw.Draw(mask)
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
    m = (np.clip((noise(64) - .55) * 3, 0, 1) * amount)[..., None]
    a = a * (1 - m) + np.array((150, 124, 90), np.float32) * m + (noise(3) - .5)[..., None] * 14
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def weather_pits(p):
    a=np.asarray(Image.open(p).convert('RGB'),np.float32); h,w=a.shape[:2]
    rng=np.random.default_rng(8)
    a=a*np.array((.84,.80,.80),np.float32)
    s=(rng.random((h//3,w//3))*255).astype(np.uint8)
    n=np.asarray(Image.fromarray(s).resize((w,h),Image.BICUBIC),np.float32)/255
    a[n>.8]*=.55
    yy,xx=np.mgrid[0:h,0:w]
    grime=np.exp(-(((xx-45)/60.0)**2+((yy-h*.52)/110.0)**2))*.5+np.clip((yy-h*.9)/(h*.1),0,1)*.45
    a=a*(1-grime[...,None])+np.array((70,54,40),np.float32)*grime[...,None]
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(p)


def weather_use():
    M = MAPS
    a=np.asarray(Image.open(M+'face.png').convert('RGB'),np.float32); h,w=a.shape[:2]
    rng=np.random.default_rng(12)
    def noise(cx,cy):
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
        over((ragged-.3)*2.2*np.exp(-((w-xx)/(14+20*noise(20,40)))**2)*np.where(d>0,np.exp(-d/130.0),np.exp(-(d/30.0)**2)),(96,52,28))
    low=np.clip((yy-row(.3))/(h*.1),0,1)
    over(low*(noise(26,9)-.45)*2.6,(74,62,52))
    over(np.clip((yy-row(.09))/40.0,0,1)*(ragged-.35)*2.5,(92,50,30))
    # chips to the undercoat along both edges
    edge=np.minimum(xx,w-1-xx)
    over(((ragged-.6)*5)*np.exp(-(edge/9.0)**2),(112,96,70))
    # screws and name board weeping
    for x,y in ((w*.8,1.34),(w*.8,1.72)):
        d=yy-row(y)
        over(np.exp(-((xx-x)/5.0)**2)*np.where(d>0,np.exp(-d/55.0),0)*noise(3,11),(100,58,30))
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(M+'face.png')
    p = np.asarray(Image.open(M + 'plaque.png').convert('RGB'), np.float32)
    Image.fromarray(np.clip(p*np.array((.82,.72,.78),np.float32),0,255).astype(np.uint8)).save(M+'plaque.png')


if sys.argv[1] == 'guides':
    for name, make, seed in (('poster', poster, 2), ('plaque', plaque, 4)):
        base, ink, mask = make()
        base.paste(ink, (0, 0), mask)
        base.save(sys.argv[2] + '/' + name + '.png')
        age(base, seed, .5).save(MAPS + name + '_flat.png')
    face = Image.new('RGB', (512, 1280), (188, 186, 176))
    face.save(sys.argv[2] + '/face.png')
    age(face, 6, .75).save(MAPS + 'face_flat.png')
else:
    for name, make, painted in (('poster', poster, sys.argv[2]), ('plaque', plaque, sys.argv[3])):
        base, ink, mask = make()
        out = Image.open(painted).convert('RGB').resize(base.size, Image.LANCZOS)
        under = mask.point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(11))
        out.paste(out.filter(ImageFilter.MedianFilter(31)), (0, 0), under.filter(ImageFilter.GaussianBlur(2)))
        out.paste(ink, (0, 0), mask)
        out.save(MAPS + name + '.png')
    Image.open(sys.argv[4]).convert('RGB').save(MAPS + 'face.png')
    weather_pits(MAPS + 'face.png')
    weather_use()
