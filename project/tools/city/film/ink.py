"""Small drawing primitives for the survey film. All colours are RGB."""
from functools import lru_cache
import math

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W,H=1440,900
PAPER=(239,234,216)
INK=(17,51,51)
SAND=(195,188,163)
OCHRE=(155,91,49)
TEAL=(20,109,107)
ORANGE=(207,61,32)
NIGHT=(8,28,34)
WHITE=(251,247,227)
GOLD=(255,198,94)
MINT=(100,234,203)
FIRE=(252,106,64)
BLUE=(55,94,157)
FONT={
    "title":("georgia.ttf","DejaVuSerif.ttf"),
    "mono":("consola.ttf","DejaVuSansMono.ttf"),
    "bold":("consolab.ttf","DejaVuSansMono-Bold.ttf"),
    "label":("arialbd.ttf","DejaVuSans-Bold.ttf")
}


def ramp(x,a=0,b=1):
    return min(1.,max(0.,(x-a)/(b-a)))


def ease(x,a=0,b=1):
    k=ramp(x,a,b)
    return k*k*(3-2*k)


def mix(a,b,t):
    return a+(b-a)*t


def blend(a,b,t):
    return tuple(round(mix(x,y,t)) for x,y in zip(a,b))


@lru_cache(maxsize=128)
def font(face,size):
    for name in FONT[face]:
        try:
            return ImageFont.truetype(name,size)
        except OSError:
            continue
    raise OSError("Install Georgia, Arial and Consolas or DejaVu fonts")


def write(img,x,y,s,size=24,color=INK,face="mono",anchor="lm"):
    f=font(face,size)
    l,t,r,b=f.getbbox(s,anchor=anchor)
    mask=Image.new("L",(r-l+4,b-t+4))
    ImageDraw.Draw(mask).text((2-l,2-t),s,font=f,fill=255,anchor=anchor)
    x,y=round(x)+l-2,round(y)+t-2
    w,h=mask.size
    if x<0 or y<0 or x+w>W or y+h>H:
        raise ValueError(f"Label off screen: {s} at {x} {y} {w} {h}")
    k=np.asarray(mask,dtype=np.uint16)[...,None]
    sub=img[y:y+h,x:x+w]
    sub[:]=(np.array(color,dtype=np.uint16)*k+(255-k)*sub+127)//255
    return w


def pts(xy):
    return np.rint(np.asarray(xy)*16).astype(np.int32)


def line(img,xy,c=INK,w=2,close=False):
    cv.polylines(img,[pts(xy)],close,c,w,cv.LINE_AA,4)


def poly(img,xy,c):
    cv.fillPoly(img,[pts(xy)],c,cv.LINE_AA,4)


def circle(img,q,r,c=INK,w=-1):
    cv.circle(img,tuple(pts(q)),max(1,round(r*16)),c,w,cv.LINE_AA,4)


def draw_to(img,p,t,c,w=2,close=False):
    if t<=0:return
    if t>=1:
        line(img,p,c,w,close)
        return
    if close:p=np.vstack((p,p[0]))
    ends=np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))
    length=t*ends[-1]
    n=min(len(p)-2,np.searchsorted(ends,length))
    start=ends[n-1] if n else 0
    mid=mix(p[n],p[n+1],(length-start)/max(.001,ends[n]-start))
    line(img,np.vstack((p[:n+1],mid)),c,w)
    circle(img,mid,w+2,c)


@lru_cache(maxsize=2)
def paper(dark=False):
    bg=NIGHT if dark else PAPER
    ink=(21,48,53) if dark else (222,216,194)
    m=np.full((H,W,3),bg,np.uint8)
    for i in range(0,W+1,36):
        line(m,[(i,0),(i,H)],ink if i%180==0 else blend(bg,ink,.45),1)
    for j in range(0,H+1,36):
        line(m,[(0,j),(W,j)],ink if j%180==0 else blend(bg,ink,.45),1)
    noise=np.random.default_rng(1989).normal(0,1.45,(H,W,1))
    return np.clip(m+noise,0,255).astype(np.uint8)


def sight(img,pos,k=1,c=ORANGE):
    if k<=0:return
    for n in range(4):
        x,y=math.cos(n*math.pi*.5),math.sin(n*math.pi*.5)
        v=np.array([x,y])
        line(img,[pos+v*10*k,pos+v*22*k],c,2)
    circle(img,pos,14*k,c,2)
    circle(img,pos,4*k,c)


def rule(img,x,y,w=65,c=ORANGE):
    for i in (0,w):
        line(img,[(x+i,y-5),(x+i,y+5)],c,2)
    line(img,[(x,y),(x+w,y)],c,2)


def tag(img,x,y,words,bg=INK,fg=WHITE,size=23,right=False):
    w=math.ceil(font("bold",size).getlength(words))+28
    if right:x-=w
    cv.rectangle(img,(round(x),round(y-21)),(round(x+w),round(y+21)),bg,-1)
    write(img,x+14,y,words,size,fg,"bold")
    return w


def header(img,n,title,sub,dark=False):
    c=WHITE if dark else INK
    a=GOLD if dark else ORANGE
    write(img,54,45,"KOWLOON    /    SURVEY   "+str(n).zfill(2)+"  OF  04",22,a,"bold")
    write(img,52,107,title,57,c,"title")
    if sub:write(img,55,167,sub,24,c,"mono")


def footer(img,note,side,dark=False):
    fore=WHITE if dark else INK
    ink=(73,102,100) if dark else (135,147,130)
    line(img,[(54,H-79),(W-54,H-79)],ink,1)
    write(img,54,H-44,note,22,fore)
    write(img,W-54,H-44,side,22,fore,"bold","rm")
