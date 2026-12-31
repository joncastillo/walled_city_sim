"""Paper plan registration, source layers and the route beside No. 8."""
import numpy as np
import cv2 as cv
from PIL import Image

from geodesy import distances,metric
from plan import IMAGE,approaches,entrances,lots,routes,stairs
from ink import (W,H,INK,WHITE,PAPER,TEAL,ORANGE,OCHRE,SAND,circle,draw_to,ease,
                 footer,header,line,mix,paper,poly,ramp,rule,sight,tag,write)


def affine(scale,center,alignment,target):
    """Interpolate between resident pixels and our registered survey."""
    src=np.float32([[0,0],[850,0],[0,672]])
    dst=np.float32([metric(*p) for p in src])
    base=cv.getAffineTransform(src,dst)[:,:2]/.29
    m=mix(np.identity(2),base,alignment)*scale
    def xy(p):
        return (np.asarray(p)-center)@m.T+target
    return xy,cv.getAffineTransform(src,xy(src).astype(np.float32))


def tick(img,left,top,right,bottom):
    for i in range(left,right+1,20):
        length=8 if (i-left)%100==0 else 4
        for y,s in [(top,1),(bottom,-1)]:
            line(img,[(i,y),(i,y+s*length)],INK,1)
    for j in range(top,bottom,20):
        length=8 if (j-top)%100==0 else 4
        for x,s in [(left,1),(right,-1)]:
            line(img,[(x,j),(x+s*length,j)],INK,1)
    line(img,[(left,top),(right,top),(right,bottom),(left,bottom)],INK,1,True)


def dimension(img,p,q,amount,color=ORANGE):
    if amount<=0:return
    a,b=p,mix(p,q,amount)
    n=(p-q)[::-1]*[1,-1]/np.linalg.norm(p-q)
    line(img,[a,b],WHITE,9)
    line(img,[a,b],color,4)
    for k in [a,b]:
        line(img,[k-n*13,k+n*13],color,3)
        circle(img,k,7,WHITE)
        circle(img,k,5,color)


def labels(img,rows,start=272):
    for i,(title,value,caption,c) in enumerate(rows):
        y=start+i*174
        line(img,[(54,y-25),(392,y-25)],SAND,1)
        write(img,54,y+5,title.upper(),22,c,"bold")
        write(img,52,y+59,value,48,INK,"title")
        write(img,54,y+114,caption,22,INK)


class Sheet:
    def __init__(self):
        self.photo=np.array(Image.open(IMAGE).convert("RGB"))
        self.tint=np.uint8(np.clip((255.-self.photo)*np.array([.88,.78,.74]),0,255))
        self.spans=list(distances())
        self.walls=sorted((np.array(v["at"]) for v in lots.values()),key=lambda p:p[:,0].mean()+p[:,1].mean()*.45)
        self.steps=[np.array(v["at"]) for v in approaches.values()]
        self.arrows=np.array([[v["arrow"],v["tip"]] for v in entrances.values()])
        self.dots=np.array([v["at"] for v in stairs.values()])
        self.paths=[np.array(v["at"]) for v in routes.values()]

    def register(self,t):
        img=paper().copy()
        header(img,1,"Fit the map.","Check two street spans.")
        km,north,west=self.spans[:3]
        survey=ease(t,.31,.58)
        wide=ease(t,.44,.76)
        k=mix(3.05,1.066,wide)
        center=mix(np.array([710,399]),np.array([423,329]),wide)
        xy,m=affine(k,center,survey,[921,422])
        art=cv.warpAffine(self.tint,m,(W,H))
        zone=np.s_[58:787,447:1388]
        img[zone]=cv.subtract(img[zone],art[zone])
        tick(img,447,58,1388,787)
        p,q=xy(km["ends"])
        dimension(img,p,q,ease(t,.04,.22))
        if t>=.15:
            sight(img,p,ease(t,.15,.22))
            sight(img,q,ease(t,.15,.22))
        if .22<t<.51:
            tag(img,p[0]-50,p[1]-37,"KWONG MING ST",right=True)
        for i,(s,c) in enumerate([(north,TEAL),(west,ORANGE)]):
            p,q=xy(s["ends"])
            a=ease(t,.72+.09*i,.84+.09*i)
            if a>0:
                dimension(img,p,q,a,c)
                if a>.95:
                    pos=(p+q)/2+[(-64,33),(22,0)][i]
                    tag(img,*pos,f"{s['grid']:.1f} m",c)
        labels(img,[
            ("In the game",f"{km['game']:.2f} m","Between two junctions",ORANGE),
            ("On the survey",f"{km['grid']:.2f} m","Same two junctions",TEAL),
            ("West side",f"{west['grid']:.1f} m",f"Game span  {west['game']:.1f} m",INK),
        ])
        tag(img,465,94,("01   RESIDENT PLAN" if t<.47 else "02   SURVEY GRID"),INK)
        if wide==1:
            rule(img,1250,749,round(20*k/.29),INK)
            write(img,1286,723,"20 m",21,INK,"bold","mm")
        footer(img,"Resident plan  /  Kowloon Walled City Welfare Association via Chung Hwa","HK1980    /    MAY 1987")
        return img

    def trace(self,t):
        img=paper().copy()
        header(img,2,"Trace the ink.","Separate the map layers.")
        focus=ease(t,.55,.83)
        scale=mix(1.044,5.48,focus)
        center=mix(np.array([423,329]),np.array([302,585]),focus)
        xy,m=affine(scale,center,1,[921,421])
        scan=cv.warpAffine(self.tint,m,(W,H))
        layer=cv.subtract(img,np.uint8(scan*(.08+.73*(1-ease(t,.02,.26)))))
        count=0
        for j,p in enumerate(self.walls):
            a=ramp(t-j/len(self.walls)*.239,0,.085)
            if a==0:break
            q=xy(p)
            if a==1:
                count+=1
                poly(layer,q,(211,216,196))
            draw_to(layer,q,a,INK,2 if focus>.4 else 1,True)
        for p in self.paths:
            if t>.42:
                draw_to(layer,xy(p),ease(t,.42,.57),TEAL,3)
        for p in self.steps:
            draw_to(layer,xy(p),ease(t,.34,.46),OCHRE,3 if focus<.4 else 5)
        a=ease(t,.4,.46)
        if a:
            for q in xy(self.dots):circle(layer,q,a*(3.2+5.6*focus),INK)
        for j,(base,tip) in enumerate(xy(self.arrows)):
            a=ease(t,.18+j*.00053,.24+j*.00053)
            if a==0:break
            v=tip-base
            v=v/max(.01,np.linalg.norm(v))*(7+11*focus)*a
            b=tip-v
            d=v[::-1]*[.56,-.56]
            poly(layer,[tip,b-d,b+d],ORANGE)
        for name in ["tai-chang-tap-to-lung-chun","tai-chang-shop-spur"]:
            route=xy(routes[name]["at"])
            draw_to(layer,route,ease(t,.71,.96),TEAL,8)
        zone=np.s_[58:787,447:1388]
        img[zone]=layer[zone]
        tick(img,447,58,1388,787)
        if focus>.96:
            p=xy([283.5,549])
            sight(img,p,ease(t,.81,.86))
            tag(img,p[0]-35,p[1]-35,"POSSIBLE TAP",TEAL,right=True)
            tag(img,xy([322,550])[0],xy([322,550])[1]+8,"NO. 8",INK)
            if t>.928:
                p=xy([300,640])
                tag(img,p[0]+32,p[1]-4,"LUNG CHUN RD",TEAL)
        else:
            tag(img,465,94,f"{count:03d}   CLOSED OUTLINES")
        labels(img,[
            ("Red arrows",f"{len(entrances)} marks","Check the wall side",ORANGE),
            ("Brown lines",f"{len(approaches)} paths",f"To {len(stairs)} stair dots",OCHRE),
            ("Green lines","Street level","Test both directions",TEAL)
        ])
        footer(img,"Walled City Sim    /    Drawn from the resident plan","TAI CHANG STREET    /    NO. 8")
        return img
