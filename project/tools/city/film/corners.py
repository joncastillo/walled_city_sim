"""Compare the same roof corner in the two published 1989 views."""
import json
import math
import numpy as np
import cv2 as cv
from PIL import Image
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient

from geodesy import metric
from oblique import A,B,reading
from plan import lots
from ink import (W,WHITE,INK,MINT,GOLD,FIRE,TEAL,line,poly,draw_to,
                 blend,ease,footer,header,mix,paper,sight,tag,write)

LOT="lung-chun-152-150"
PLATE=lots[LOT]["at"]


def tint(img,p,c):
    q=img.copy()
    poly(q,p,c)
    cv.addWeighted(q,.22,img,.78,0,img)


def photograph(img,source,left,centre,scale):
    mat=np.array([[scale,0,327-scale*centre[0]],[0,scale,247-scale*centre[1]]])
    img[202:704,left:left+654]=cv.warpAffine(source,mat,(654,502),flags=cv.INTER_CUBIC)
    def xy(points):
        return (np.array(points)-centre)*scale+[left+327,449]
    return xy


def model(img,left,r,t):
    # A separate axonometric diagram of the deck and the two raised roofs.
    # The cut is for illustration. No windows or internal doors are inferred.
    base=np.array([metric(*p) for p in PLATE])
    a=mix(.61,.22,ease(t,.64,1))
    xz=np.array([[math.cos(a),math.sin(a)],[-math.sin(a),math.cos(a)]])
    mid=base.mean(0)
    def point(points,h):
        vec=(np.array([metric(*p) for p in points])-mid)@xz.T
        return vec*[25,15]+[left+327,472-20*h]
    def prism(points,low,high,top):
        bottom,cap=point(points,low),point(points,high)
        for j,q in enumerate(cap):
            k=(j+1)%len(points)
            if q[0]<cap[k,0]:continue
            face=[bottom[j],bottom[k],cap[k],q]
            poly(img,face,(38,104,109) if q[1]<cap[k,1] else (30,74,80))
            line(img,face,(111,180,163),2,True)
        poly(img,cap,top)
        line(img,cap,MINT,2,True)
    prism(PLATE,-3,0,(50,132,130))
    # At this azimuth the east enclosure lies behind the west one.
    for index,item in enumerate(reversed(r["additions"])):
        rise=item["rise"]*ease(t,.7+.045*index,.877+.045*index)
        shape=orient(Polygon(item["uv"]).intersection(Polygon(PLATE)))
        prism(list(shape.exterior.coords[:-1]),0,rise,blend(TEAL,GOLD,rise/item["rise"]))
    line(img,point(PLATE[2:],r["parapet"]),WHITE,3)
    write(img,left+28,667,"Roof study   /   Returns estimated",21,MINT)


class Match:
    def __init__(self,directory,high,low):
        meta=json.loads((directory/"candidates.json").read_text())
        self.values=meta["buildings"][LOT]
        self.images=[np.array(Image.open(f).convert("RGB")) for f in (high,low)]
        self.pick=reading(LOT)

    def match(self,t):
        img=paper(True).copy()
        r=self.pick
        high=self.values["surface"][0]["pd"]
        actual=r["ground"]+r["crown"]
        switch=ease(t,.268,.455)
        detail=ease(t,.635,.755)
        title="Find the same corner."
        subtitle="Project the surface pick onto the two views."
        if t>.26:subtitle="Lower the line to the visible front edge."
        if t>.46:subtitle="Measure the rise from local street level."
        if t>.67:
            title="Separate the roof rooms."
            subtitle="Trace each raised outline above the main deck."
        header(img,4,title,subtitle,True)
        write(img,W-53,64,"LUNG CHUN ROAD",23,MINT,"bold","rm")
        write(img,W-53,131,"Nos. 152-150",48,WHITE,"title","rm")
        for j,(cam,mark,pic) in enumerate(zip((A,B),r["records"],self.images)):
            x=[54,732][j]
            zoom=ease(t,.02,.30)
            if not j:
                scale=mix(1.0,3.31,zoom)+.43*detail
                centre=mix(np.array([1028,965]),np.array([1027,1022]),zoom)
            else:
                scale=mix(2.65,7.32,zoom)
                centre=mix(np.array([445,294]),np.array([466,319]),zoom)
            xy=photograph(img,pic,x,centre,scale)
            pd=mix(high,actual,switch)
            pair=xy([cam.project(uv,pd) for uv in PLATE[3:1:-1]])
            dest=xy(mark["at"])
            estimated=xy(cam.project(r["corner"],mark["metres"]+r["ground"]))
            color=blend(FIRE,MINT,switch)
            if detail<1:
                shape=ease(t,.052,.148)
                draw_to(img,pair,shape,INK,8)
                draw_to(img,pair,shape,color,4)
                if t>.13:
                    sight(img,pair[0],ease(t,.13,.21),color)
                if t>.25:
                    sight(img,dest,ease(t,.25,.36),GOLD)
                    if switch==1:
                        line(img,[estimated,dest],GOLD,3)
                if t>.36 and j==0:
                    draw_to(img,xy(r["trace"]),ease(t,.36,.5),GOLD,3)
            if not j and detail:
                line(img,xy(r["trace"]),GOLD,3)
                for n,item in enumerate(r["additions"]):
                    outline=xy(item["at"])
                    amount=ease(t,.688+.076*n,.811+.076*n)
                    if amount==1:tint(img,outline,MINT)
                    draw_to(img,outline,amount,MINT,3,True)
            if j and detail:
                drawing=paper(True).copy()
                model(drawing,x,r,t)
                frame=img[202:704,x:x+654]
                cv.addWeighted(drawing[202:704,x:x+654],detail,frame,1-detail,0,frame)
            title=["A   /   HIGH VIEW","B   /   LOW VIEW"][j]
            if j and detail>.55:title="ROOF   /   DETAIL"
            tag(img,x+14,239,title,INK,WHITE)
            if t<.275:
                s=f"Surface pick   {high:.1f} mPD"
            elif t<.67:
                s=f"Rise to front edge   {mark['metres']:.1f} m"
            else:
                s=["Two separate outlines",f"Estimated rise   {r['additions'][0]['rise']:.1f} m"][j]
            write(img,x,756,s,31,GOLD if t>.26 else FIRE,"bold")
        footer(img,"1989    /    A   Ian Lambot    +    B   Jidanni","CROPS AND DRAWINGS    /    CC BY-SA 4.0",True)
        return img
