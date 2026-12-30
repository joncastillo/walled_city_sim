"""Generate inspectable candidates without changing a single lot's height."""
import json
from pathlib import Path

import cv2
import numpy as np

import elevation
import oblique
from planes import DIGESTS, SOURCES, VIEWS
from plan import lots


def line_energy(profile):
    """Strength of sustained brightness steps, along a wall in a single view."""
    a=profile.astype(np.float32)
    step=np.zeros(a.shape[:2],np.float32)
    step[2:-2]=np.clip((a[4:]-a[:-4])/40,-1,1).mean(2)
    return np.sqrt(cv2.GaussianBlur(step**2,(1,0),3.8))


def edge_scores(path,levels,keys):
    section=np.load(path/"sections.npz")
    if not np.array_equal(section["keys"],keys):
        raise ValueError("Wall samples belong to a different plan")
    owner=section["owner"]
    space=section["free"]
    # Give preference to long, exposed, camera-facing sides. This does
    # not test visibility past an occluder in the next row.
    w=section["span"]*(space+.12)**2*(section["rate"][0]>1)
    weight=np.bincount(owner,w,minlength=len(keys))
    h=section["levels"]
    index=np.argmin(abs(h[None,:]-levels[:,None]),axis=1)
    curves=[]
    for view in VIEWS:
        profile=np.load(path/("section-"+view+".npy"),mmap_mode="r")
        values=line_energy(profile)[index]
        grouped=np.array([np.bincount(owner,r*w,minlength=len(keys)) for r in values])
        curves.append(grouped/np.maximum(weight,.001))
    return np.stack(curves,axis=1),len(w)


def peaks(levels,scores,grade,number=3):
    """Keep the same broad 2-48 m search per building in both trials."""
    eligible=(levels>=grade+2)&(levels<=grade+48)
    result=[]
    for _ in range(number):
        if not np.any(eligible):
            break
        j=np.argmax(np.where(eligible,scores,-np.inf))
        result.append(dict(pd=round(float(levels[j]),3),score=round(float(scores[j]),4)))
        eligible &= abs(levels-levels[j])>3
    return result


def hand_reading(key):
    if key in oblique.DATA["fronts"]:
        return "oblique",oblique.reading(key)
    if key in elevation.FRONTS:
        return "elevation",elevation.reading(key)
    return None,None


def summary(rows,method):
    errors=[abs(r[method][0]["pd"]-r["comparison"]["pd"]) for r in rows.values() if "comparison" in r]
    return dict(count=len(errors),within3m=sum(e<=3 for e in errors),
                medianErrorM=round(float(np.median(errors)),2),meanErrorM=round(float(np.mean(errors)),2))


def report(directory):
    path=Path(directory)
    data=np.load(path/"scores.npz")
    keys=data["keys"].tolist()
    levels=data["levels"]
    line,count=edge_scores(path,levels,keys)
    surface=data["ncc"]
    np.save(path/"line-scores.npy",line)
    rows={}
    for j,k in enumerate(keys):
        grade=float(data["grade"][j])
        raw=peaks(levels,surface[:,:,j].sum(1),grade)
        edges=peaks(levels,line[:,:,j].sum(1),grade)
        row=rows[k]=dict(gradePD=round(grade,3),surface=raw,edge=edges,
                         firstPeaksNear=abs(raw[0]["pd"]-edges[0]["pd"])<=3,
                         status="inspect",useForHeight=False)
        for method,values in [(raw,surface),(edges,line)]:
            for peak in method:
                index=np.argmin(abs(levels-peak["pd"]))
                peak["components"]=[round(float(v),4) for v in values[index,:,j]]
        label,pick=hand_reading(k)
        if pick:
            row["comparison"]=dict(basis=label,pd=round(pick["ground"]+pick["crown"],2),
                                   sources=[r["source"] for r in pick["records"] if r.get("used",True)])
    out=dict(units="Metres above Principal Datum. Subtract local grade for a rise.",
             status="Review proposals only. Neither method proves a clear line of sight or access.",
             views=SOURCES,sha256=DIGESTS,dates=dict(A="1989",B="1989-03-27",V="1982-10"),
             levels=[round(float(h),3) for h in levels],pairs=data["pairs"].tolist(),sides=list(VIEWS),
             eligible=len(rows),runs=count,reserved=sorted(set(lots)-set(keys)),
             separate=["mei-tung-house","mei-po-house"],
             comparison={m:summary(rows,m) for m in ("surface","edge")},
             buildings=rows)
    (path/"candidates.json").write_text(json.dumps(out,ensure_ascii=True,indent=2)+"\n",encoding="ascii")
    print(len(rows),"survey lots,",count,"runs,",out["comparison"])
    return out


if __name__=="__main__":
    import sys
    cv2.setNumThreads(1)
    report(sys.argv[1])
