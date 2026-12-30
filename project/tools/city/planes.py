"""Project several registered photographs onto the same horizontal plane.

The frame uses metres in the unmodified survey. Do not rasterize game
coordinates or fit the sweep to the current provisional building heights.
"""
import hashlib

import cv2
import numpy as np
from PIL import Image

import earlier
from datum import ground
from fit import RESTRICTED
from geodesy import COS, SIN, metric, on_sheet, unrotate
from oblique import A, B
from plan import lots, ring

VIEWS=("A","B","V")
SOURCES={s:c.source for s,c in zip(VIEWS,(A,B))}
SOURCES["V"]=earlier.SOURCE
X0,Z0=-204,-124
WIDTH,DEPTH=248,160


DIGESTS={
    "A":"128b896e081c1ab723f8ac4c4f2468d626a4b028562774d67b0940d39da924fb",
    "B":"c5bbf34603047ae6ff469afdfdcffc28c8f265a8ee3d44deb891a28cb97086d4",
    "V":"459a514e9245077a5df7063ecb8a873574632e631c436a9b71c9ed7cdb00adfd",
}


def raster(view, path, size, crop=None):
    with open(path,"rb") as f:
        if hashlib.file_digest(f,"sha256").hexdigest()!=DIGESTS[view]:
            raise ValueError("Digest mismatch for "+SOURCES[view])
    with Image.open(path) as source:
        if source.size!=tuple(size):
            raise ValueError("Use the original image at the registered size")
        photo=source.crop(crop) if crop else source
        return np.asarray(photo.convert("L"),dtype=np.float32)


def source_images(high,low,vertical):
    return dict(A=raster("A",high,[2*i for i in A.mid]),B=raster("B",low,[2*i for i in B.mid]),
                V=raster("V",vertical,(7500,6000),(0,0,2900,2860)))


def elevation_grid(x,z):
    # Ground correction for relief in the earlier aerial. Sample a small
    # regular grid once. Only a fraction of the grade error affects position.
    spacing=2
    g=np.array([[ground(i,j) for i in range(X0,X0+WIDTH+spacing,spacing)]
                for j in range(Z0,Z0+DEPTH+spacing,spacing)],dtype=np.float32)
    return cv2.remap(g,(x-X0)/spacing,(z-Z0)/spacing,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)


class Plane:
    def __init__(self,ppm=4):
        self.ppm=ppm
        self.size=(ppm*WIDTH,ppm*DEPTH)
        i,j=np.indices(self.size[::-1],dtype=np.float32)
        self.x=x=X0+j/ppm
        self.z=z=Z0+i/ppm
        self.base=elevation_grid(x,z)
        self.uv={}
        for name,cam in (("A",A),("B",B)):
            u,w=cam.eye[0],cam.eye[2]
            self.uv[name]=[a*(x-u)+c*(z-w)-b*cam.eye[1] for a,b,c in cam.rows]
        u,v=on_sheet(unrotate((0,0)),earlier.SHEET)
        self.centre,self.alt=earlier.camera()
        cx,cy=self.centre
        self.vx=(u+10*(x*COS-z*SIN)-cx)*(self.alt-self.base)
        self.vy=(v+10*(x*SIN+z*COS)-cy)*(self.alt-self.base)
        self.mask=np.zeros(self.size[::-1],np.int32)
        self.rings={}
        self.keys=[]
        for key,lot in lots.items():
            if ring(lot["at"]).intersects(RESTRICTED):
                continue
            wall=np.array([metric(*p) for p in lot["at"]],dtype=np.float32)
            self.keys.append(key)
            p=self.rings[key]=(wall-[X0,Z0])*ppm
            cv2.fillPoly(self.mask,[np.rint(p).astype(np.int32)],len(self.keys))
        self.ids=np.flatnonzero(self.mask)
        self.owners=self.mask.ravel()[self.ids]
        self.areas=np.bincount(self.owners,minlength=len(self.keys)+1)[1:]

    def maps(self,name,pd):
        if name=="V":
            cx,cy=self.centre
            return cx+self.vx/(self.alt-pd),cy+self.vy/(self.alt-pd)
        cam=A if name=="A" else B
        a,b,d=(m+pd*r[1] for m,r in zip(self.uv[name],cam.rows))
        f=cam.f/d
        return cam.mid[0]+a*f,cam.mid[1]+b*f

    def project(self,images,pd):
        return {key:cv2.remap(image,*self.maps(key,float(pd)),cv2.INTER_LINEAR,
                             borderMode=cv2.BORDER_REPLICATE)
                for key,image in images.items()}

    def average(self,layer):
        values=layer.ravel()[self.ids]
        total=np.bincount(self.owners,values,minlength=len(self.areas)+1)[1:]
        return total/np.maximum(self.areas,1)
