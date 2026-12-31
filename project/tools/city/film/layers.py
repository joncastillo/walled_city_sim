"""Orthographic animation of the measured agreement fields and review queue."""
import json
import math

import cv2 as cv
import numpy as np

from planes import Plane
from ink import (W,H,INK,WHITE,MINT,GOLD,blend,ease,footer,header,
                 circle,line,mix,paper,poly,pts,ramp,tag,write)


def palette():
    # Average signed correlation in hundredths. Clipping changes colour only.
    stops=[-100,-18,0,15,30,50,100]
    col=np.array([(16,38,53),(15,54,69),(19,82,96),(60,180,164),
                  (244,204,105),(255,246,179),(255,255,230)])
    return np.uint8(np.stack([np.interp(np.arange(-100,101),stops,v) for v in col.T],axis=1))


class Sweep:
    def __init__(self,directory):
        p=Plane()
        self.meta=meta=json.loads((directory/"candidates.json").read_text())
        self.levels=np.array(meta["levels"])
        self.volume=np.load(directory/"agreement.npy",mmap_mode="r")
        shape=(len(self.levels),len(meta["pairs"]),p.size[1]//2,p.size[0]//2)
        if self.volume.shape!=shape or meta["pairs"]!=["AV","AB","BV"]:
            raise ValueError("Recreate the agreement fields with the sweep tool")
        self.color=palette()
        self.mask=cv.resize(np.uint8(p.mask>0),shape[:1:-1],interpolation=cv.INTER_NEAREST)
        self.border=np.array([[0,0],[p.size[0],0],p.size,[0,p.size[1]]],np.float32)
        self.rings=list(p.rings.values())
        self.picks=np.array([meta["buildings"][k]["surface"][0]["pd"] for k in p.keys])
        self.areas=np.array([cv.contourArea(np.float32(r)) for r in self.rings])
        self.centres=np.array([q.mean(axis=0) for q in self.rings])
        self.origin=np.array(p.size)/2
        self.ppm=p.ppm

    def sweep(self,t):
        img=paper(True).copy()
        fraction=ramp(t,.06,.84)
        i=round(fraction*(len(self.levels)-1))
        height=self.levels[i]
        k=ease(t,.81,.977)
        angle=mix(.10,.358,ease(t))
        tilt=mix(.51,.37,ease(t,.02,.7))
        c,s=math.cos(angle),math.sin(angle)
        step=4.33
        rise=step*math.sqrt(1-tilt*tilt)
        m=step/self.ppm*np.array([[c,s],[-s*tilt,c*tilt]])
        origin=np.array([670.,588.])
        def project(p,y=0):
            return (p-self.origin)@m.T+origin-[0,rise*y]
        def box(pd):
            return project(self.border,pd)

        # Registration datum grid and a plumb line at each corner.
        poly(img,box(0),(14,42,49))
        for p in range(0,249,10):
            line(img,project(np.array([(p*4,0),(p*4,640)])),(25,63,68),1)
        for z in range(0,161,10):
            line(img,project(np.array([(0,z*4),(992,z*4)])),(25,63,68),1)
        base=[pts(project(r)) for r in self.rings]
        cv.polylines(img,base,True,(81,131,123),1,cv.LINE_AA,4)
        for low,high in zip(box(0),box(self.levels[-1])):
            line(img,[low,high],(50,95,93),1)
            circle(img,low,3,(113,186,168))
        line(img,box(0),(78,128,126),1,True)
        # A wire outline is a proposal. Keep the back and front edges visible.
        glow=np.zeros_like(img)
        visible=np.flatnonzero(self.picks<=height)
        for j in visible:
            age=height-self.picks[j]
            q=project(self.rings[j],self.picks[j])
            centre=project(self.centres[j],self.picks[j])
            flash=max(1-ease(age,0,6),k*.34)
            tint=blend((57,114,117),GOLD,flash)
            if self.areas[j]>1000:
                line(img,[project(self.centres[j]),centre],(41,81,84),1)
            line(img,q,tint,2 if flash>.58 else 1,True)
            if flash>.55:
                line(glow,q,(69,52,22),3,True)
                circle(img,centre,3,GOLD)
        if k<1:
            field=np.rint(self.volume[i].mean(axis=0)).astype(int)
            layer=self.color[100+field]
            layer[self.mask==0]=(13,49,62)
            a,b=layer.shape[:2]
            src=np.float32([[0,0],[b,0],[0,a]])
            dst=np.float32(project(2*src,height))
            mat=cv.getAffineTransform(src,dst)
            image=cv.warpAffine(layer,mat,(W,H))
            # Keep the datum visible through the gaps between outlines.
            region=np.zeros((H,W),np.uint8)
            cv.fillConvexPoly(region,pts(box(height)),1,shift=4)
            alpha=.64*(1-k)
            cv.copyTo(cv.addWeighted(img,1-alpha,image,alpha,0),region,img)
            rim=blend((25,62,66),MINT,1-k)
            line(img,box(height),rim,2,True)
            line(glow,box(height),blend((0,0,0),(20,75,60),1-k),4,True)
            for q in box(height):circle(img,q,4,rim)
        img=cv.add(img,cv.GaussianBlur(glow,(23,23),6))
        # Ruler reads absolute elevation, independent of the sloping street.
        px=1326
        for pd in range(0,71):
            y=778-8*pd
            major=pd%10==0
            line(img,[(px-18 if major else px-7,y),(px,y)],MINT if major else (48,96,99),1)
            if major:write(img,px+18,y,str(pd),21,WHITE,"mono")
        y=778-8*height
        poly(img,[(px-25,y),(px-44,y-10),(px-44,y+10)],GOLD)
        header(img,3,"Sweep for a match.","Test one elevation across the city.",True)
        write(img,W-54,50,f"PLANE    {i+1:03d} / {len(self.levels)}",24,MINT,"bold","rm")
        write(img,W-54,119,f"{height:.1f} mPD",57,WHITE,"title","rm")
        if k>.6:
            tag(img,691,82,f"{len(visible)}  UNCHECKED PICKS",GOLD,INK)
        else:
            write(img,695,50,"IMAGE AGREEMENT",21,WHITE,"bold")
            for j,col in enumerate(self.color[80:151]):
                cv.rectangle(img,(695+4*j,79),(699+4*j,89),tuple(map(int,col)),-1)
            write(img,695,115,"LOW",18,MINT)
            write(img,979,115,"HIGH",18,GOLD,"mono","rm")
        footer(img,"Half-metre steps above Principal Datum","1989  /  TWO VIEWS     +     1982  /  AERIAL",True)
        return img
