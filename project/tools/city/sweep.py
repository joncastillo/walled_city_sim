"""Measure agreement between images on a stack of candidate roof planes.

Run on original, private files. The output is a review aid. It cannot write
to the world, the database or any review scores.
"""
import argparse
import time
from pathlib import Path

import cv2
import numpy as np

from planes import Plane, SOURCES, VIEWS, source_images

PAIRS=("AV","AB","BV")
BLUR={"A":.27,"B":.24,"V":.31}


def low_pass(images,ppm):
    return {k:cv2.GaussianBlur(v,(0,0),ppm*BLUR[k]) for k,v in images.items()}


def correlation(images,window):
    """Local brightness and contrast can differ between the exposures.

    Add a noise floor in grey levels so two blank panels never score a hit.
    Keep the sign. Do not reward a strong negative match.
    """
    def mean(img):
        return cv2.blur(img,(window,window))

    means={k:mean(v) for k,v in images.items()}
    scale={k:1/np.sqrt(np.maximum(mean(v*v)-means[k]**2,0)+36) for k,v in images.items()}
    for pair in PAIRS:
        a,b=pair
        cov=mean(images[a]*images[b])-means[a]*means[b]
        yield cov*scale[a]*scale[b]


def run(p,images,elevations,path):
    start=time.time()
    path=Path(path)
    path.mkdir(parents=True,exist_ok=True)
    meta=dict(keys=p.keys,levels=elevations,origin="mPD",ppm=p.ppm,grade=p.average(p.base),
              sources=[SOURCES[k] for k in VIEWS],areas=p.areas/p.ppm**2)
    reduced=(p.size[0]//2,p.size[1]//2)
    valid=cv2.resize((p.mask>0).astype(np.uint8),reduced,interpolation=cv2.INTER_NEAREST)
    volume=np.lib.format.open_memmap(path/"agreement.npy",mode="w+",dtype=np.int8,
                                     shape=(len(elevations),len(PAIRS),*reduced[::-1]))
    meta["pairs"]=PAIRS
    ncc=np.zeros((len(elevations),len(PAIRS),len(p.keys)),np.float32)
    for index,pd in enumerate(elevations):
        layers=low_pass(p.project(images,pd),p.ppm)
        for i,match in enumerate(correlation(layers,2*round(2.25*p.ppm)+1)):
            ncc[index,i]=p.average(match)
            small=cv2.resize(match,reduced,interpolation=cv2.INTER_AREA)
            volume[index,i]=np.rint(100*small*valid).astype(np.int8)
        if index%20==0 or index==len(elevations)-1:
            print(f"{index+1}/{len(elevations)}  {pd:.2f} mPD  {time.time()-start:.2f} s",flush=True)
    volume.flush()
    np.savez(path/"scores.npz",**meta,ncc=ncc)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for view in VIEWS:
        parser.add_argument(view,help=SOURCES[view])
    parser.add_argument("output",type=Path)
    parser.add_argument("--step",type=float,default=.5)
    args=parser.parse_args()
    if not .05<=args.step<=2:
        parser.error("Choose a step between 0.05 and 2 m")
    cv2.setNumThreads(1)
    from profiles import sections
    from sweep_report import report
    if args.output.exists() and any(args.output.iterdir()):
        parser.error("Use a new directory so previous trials remain available")
    p=Plane()
    images=source_images(args.A,args.B,args.V)
    run(p,images,np.arange(9,68.001,args.step),args.output)
    sections(p,images,args.output)
    report(args.output)


if __name__=="__main__":
    main()
