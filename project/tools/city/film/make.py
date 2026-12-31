"""Render four silent MP4s and posters from a saved city sweep.

Use the three original input files with sweep.py first. Only the two
credited 1989 views and the resident drawing appear as photo layers.
"""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys

import cv2 as cv
from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from corners import Match
from ink import H,W
from layers import Sweep
from planes import DIGESTS
from plans import Sheet

# At 24 fps every half-metre plane appears at least once.
FPS=24
CUTS={"register":(11,.95),"trace":(14,.52),"sweep":(15,.53),"match":(17,.96)}


def encode(folder,name,paint):
    duration,poster=CUTS[name]
    frames=duration*FPS
    target=folder/("kwc-"+name+".mp4")
    temporary=target.with_suffix(".part.mp4")
    cmd=["ffmpeg","-nostdin","-v","error","-y","-f","rawvideo","-vcodec","rawvideo",
         "-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-an",
         "-filter_threads","1","-vf","scale=1152:720:flags=lanczos,format=yuv420p",
         "-threads","2","-c:v","libx264","-preset","medium","-crf","22","-g",str(FPS*2),
         "-movflags","+faststart","-metadata","title=Kowloon field notes / "+name,str(temporary)]
    print(name,frames,"frames",flush=True)
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(frames):
            frame=paint(n/(frames-1))
            if n==round(poster*(frames-1)):
                poster_frame=Image.fromarray(cv.resize(frame,(1152,720),interpolation=cv.INTER_AREA))
                poster_frame.save(target.with_suffix(".webp"),quality=85,method=5)
            proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        if proc.wait()!=0:
            raise RuntimeError("Video encoder failed for "+name)
    temporary.replace(target)
    print(target,target.stat().st_size,flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ("trial","high","low","output"):
        parser.add_argument(arg,type=Path)
    parser.add_argument("--only",choices=CUTS)
    args=parser.parse_args()
    for view,source in [("A",args.high),("B",args.low)]:
        with source.open("rb") as f:
            if hashlib.file_digest(f,"sha256").hexdigest()!=DIGESTS[view]:
                raise ValueError("Use the original, registered view "+view)
    args.output.mkdir(exist_ok=True,parents=True)
    cv.setNumThreads(1)
    sheet=Sheet()
    sweep=Sweep(args.trial)
    match=Match(args.trial,args.high,args.low)
    for method in [sheet.register,sheet.trace,sweep.sweep,match.match]:
        if not args.only or method.__name__==args.only:
            encode(args.output,method.__name__,method)


if __name__=="__main__":
    main()
