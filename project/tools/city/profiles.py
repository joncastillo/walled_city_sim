"""Sample vertical sections through every wall. Use the original camera pixels.

The top edge of an exposed wall makes a long, roughly horizontal mark
on its section. A street-facing window line can make the same mark.
Retain the response curve and the competing levels for review.
"""
import math
from pathlib import Path

import cv2
import numpy as np

from geodesy import COS, SIN, on_sheet, unrotate
from planes import A, B, VIEWS, X0, Z0, earlier, elevation_grid


def sides(plan):
    """Yield runs of roughly 6 m, with an outward vector, in survey space."""
    for i,key in enumerate(plan.keys):
        ring=plan.rings[key]/plan.ppm+[X0,Z0]
        end=np.roll(ring,-1,axis=0)
        sign=np.sign((ring[:,0]*end[:,1]-ring[:,1]*end[:,0]).sum())
        for j,(a,b) in enumerate(zip(ring,end)):
            length=math.dist(a,b)
            if length<1:
                continue
            dx,dz=sign*(b-a)/length
            count=max(1,round(length/6))
            for m in range(count):
                mid=a+(b-a)*(m+.5)/count
                yield i,j,mid[0],mid[1],dz,-dx,length/count


def projection(view,x,z,levels,base=None):
    """Camera coordinates for arrays of points, last axis along the wall."""
    if view=="V":
        u,v=on_sheet(unrotate((0,0)),earlier.SHEET)
        (cx,cy),alt=earlier.camera()
        s=(alt-(elevation_grid(x,z) if base is None else base))/(alt-levels)
        return cx+(u+10*(x*COS-z*SIN)-cx)*s,cy+(v+10*(x*SIN+z*COS)-cy)*s
    cam=A if view=="A" else B
    a,b,d=(i*(x-cam.eye[0])+j*(levels-cam.eye[1])+k*(z-cam.eye[2]) for i,j,k in cam.rows)
    return cam.mid[0]+cam.f*a/d,cam.mid[1]+cam.f*b/d


def sections(plan,images,path,step=.2):
    rows=np.array(list(sides(plan)),dtype=np.float32)
    owner,edge,x,z,nx,nz,span=rows.T
    # Fraction of the outside wall strip which opens on a gap in the plan.
    def gap(distance):
        u=(x+nx*distance-X0)*plan.ppm
        v=(z+nz*distance-Z0)*plan.ppm
        return cv2.remap(plan.mask,u,v,cv2.INTER_NEAREST).ravel()==0
    free=np.mean([gap(distance) for distance in (.6,1,2,3,5,8,14,20)],axis=0)
    h=np.arange(4,73.001,step,dtype=np.float32)
    t=span[:,None]*np.linspace(-.45,.45,16,dtype=np.float32)
    px=x[:,None]-nz[:,None]*t
    pz=z[:,None]+nx[:,None]*t
    # Signed motion normal to the projected edge per metre of height.
    # Near zero means a sweep is almost parallel to the edge.
    base=elevation_grid(px,pz)
    rates=[]
    path=Path(path)
    for view in VIEWS:
        m,n=projection(view,px,pz,40)
        dm,dn=projection(view,px,pz,41)
        du,dv=m[:,-1]-m[:,0],n[:,-1]-n[:,0]
        rates.append(((dn-n).mean(1)*du-(dm-m).mean(1)*dv)/np.maximum(np.hypot(du,dv),.001))
        profile=np.empty((len(h),*px.shape),np.uint8)
        for j,pd in enumerate(h):
            a,b=projection(view,px,pz,float(pd),base)
            profile[j]=np.rint(cv2.remap(images[view],a,b,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE))
        np.save(path/("section-"+view+".npy"),profile)
    np.savez(path/"sections.npz",owner=owner.astype(int),edge=edge.astype(int),x=x,z=z,
             nx=nx,nz=nz,span=span,free=free,rate=np.array(rates),levels=h,keys=plan.keys)


if __name__=="__main__":
    import sys
    from planes import Plane,source_images
    cv2.setNumThreads(1)
    sections(Plane(),source_images(*sys.argv[1:4]),sys.argv[4])
