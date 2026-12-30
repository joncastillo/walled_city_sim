"""Measure agreement between images on a stack of candidate roof planes.

Run on original, private files. The output is a review aid. It cannot write
to the world, the database or any review scores.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import multiprocessing
import os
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


def score_levels(p,images,elevations,volume_path,offset):
    reduced=(p.size[0]//2,p.size[1]//2)
    valid=cv2.resize((p.mask>0).astype(np.uint8),reduced,interpolation=cv2.INTER_NEAREST)
    volume=np.lib.format.open_memmap(volume_path,mode="r+")
    ncc=np.empty((len(elevations),len(PAIRS),len(p.keys)),np.float32)
    for index,pd in enumerate(elevations):
        layers=low_pass(p.project(images,pd),p.ppm)
        for i,match in enumerate(correlation(layers,2*round(2.25*p.ppm)+1)):
            ncc[index,i]=p.average(match)
            small=cv2.resize(match,reduced,interpolation=cv2.INTER_AREA)
            volume[offset+index,i]=np.rint(100*small*valid).astype(np.int8)
    volume.flush()
    return ncc


def score_batch(sources,levels,volume_path,offset):
    cv2.setNumThreads(1)
    scores = score_levels(Plane(),source_images(*sources),levels,volume_path,offset)
    return scores,os.getpid()


def run(p,images,elevations,path,sources,workers=1):
    start=time.perf_counter()
    path.mkdir(parents=True,exist_ok=True)
    volume_path=path/"agreement.npy"
    width,height=p.size
    volume=np.lib.format.open_memmap(volume_path,mode="w+",dtype=np.int8,
                                     shape=(len(elevations),len(PAIRS),height//2,width//2))
    volume.flush()
    del volume
    if workers==1:
        ncc=score_levels(p,images,elevations,volume_path,0)
    else:
        # Write disjoint ranges and join the scores in elevation order.
        bounds=np.linspace(0,len(elevations),workers+1,dtype=int)
        with ProcessPoolExecutor(max_workers=workers,mp_context=multiprocessing.get_context("spawn")) as pool:
            jobs=[pool.submit(score_batch,sources,elevations[a:b],volume_path,a) for a,b in zip(bounds,bounds[1:])]
            results=[job.result() for job in jobs]
        ncc=np.concatenate([scores for scores,_ in results])
        print(f"{len({pid for _,pid in results})} separate processes completed roof-plane ranges",flush=True)
    np.savez(path/"scores.npz",keys=p.keys,levels=elevations,origin="mPD",ppm=p.ppm,grade=p.average(p.base),
             sources=[SOURCES[k] for k in VIEWS],areas=p.areas/p.ppm**2,pairs=PAIRS,ncc=ncc)
    print(f"{len(elevations)} levels with {workers} worker(s) in {time.perf_counter()-start:.2f} s",flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for view in VIEWS:
        parser.add_argument(view,help=SOURCES[view])
    parser.add_argument("output",type=Path)
    parser.add_argument("--step",type=float,default=.5)
    parser.add_argument("--workers",type=int,default=1,help="Separate processes for the roof planes")
    args=parser.parse_args()
    if not 1<=args.workers<=20:
        parser.error("Choose between 1 and 20 workers")
    if not .05<=args.step<=2:
        parser.error("Choose a step between 0.05 and 2 m")
    cv2.setNumThreads(1)
    from profiles import sections
    from sweep_report import report
    if args.output.exists() and any(args.output.iterdir()):
        parser.error("Use a new directory so previous trials remain available")
    p=Plane()
    sources=(args.A,args.B,args.V)
    images=source_images(*sources)
    run(p,images,np.arange(9,68.001,args.step),args.output,sources,args.workers)
    sections(p,images,args.output)
    report(args.output)


if __name__=="__main__":
    main()
