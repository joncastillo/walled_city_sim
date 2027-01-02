"""Find candidate repeat photographs for a private visual check. Never merge from a score."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path

from review_index import OUT, library, select

QUERY = """select c.id,a.path,a.hash,o.photo,r.name from catalog c
join reference_sets r on c.id=r.id join assets a on c.asset=a.id
left join cutouts o on o.id=c.id where r.name in ('primary','comparison')
and c.id not like '%fable%' and a.path not like '%fable%' and a.status='ready'
and coalesce(o.photo,'') not like '%fable%' order by c.id"""


def originals():
    by_key = {}
    for key,path,digest,parent,category in select(QUERY):
        if Path(path).suffix.lower() in {".jpg",".jpeg",".png",".webp"}:
            by_key[key] = dict(path=path,hash=digest,cropOf=parent,set=category)
    return by_key


def file(r):
    storage = library().storage
    h = r["hash"]
    # The map checkout can use a private scene home. Reuse checked originals in
    # the shared cache before asking the scene service for the same asset.
    source = storage.locate(r["path"],h,fetch=False)
    if not source.is_file() and len(h)==64 and set(h)<=set("0123456789abcdef"):
        source = storage.MAIN/"database/cache"/(h+Path(r["path"]).suffix)
    if not source.is_file():
        source = storage.locate(r["path"],h)
    if storage.digest(source)!=h:
        raise ValueError("Register the changed photo before comparing")
    return source


def features(r,cache):
    import cv2 as cv
    import numpy as np
    from PIL import Image, ImageOps
    target = cache/(r["hash"]+".npz")
    if target.is_file():
        with np.load(target,allow_pickle=False) as item:
            return item["xy"],item["sift"]
    with Image.open(file(r)) as im:
        im.thumbnail((900,900))
        grey = ImageOps.exif_transpose(im).convert("L")
    pts,desc = cv.SIFT_create(nfeatures=850,contrastThreshold=.025).detectAndCompute(np.asarray(grey),None)
    xy = np.array([p.pt for p in pts],np.float32).reshape(-1,2)
    sift = np.empty((0,128),np.float32) if desc is None else desc
    np.savez_compressed(target,xy=xy,sift=sift)
    return xy,sift


def compare(keys,all_features):
    """Vote across the entire set, then fit the strongest shared patches."""
    import cv2 as cv
    import numpy as np
    usable = [i for i,(_,d) in enumerate(all_features) if len(d)>=8]
    if len(usable)<2:
        return []
    cv.setRNGSeed(7)
    matcher = cv.FlannBasedMatcher(dict(algorithm=1,trees=4),dict(checks=50))
    matcher.add([all_features[i][1] for i in usable])
    matcher.train()
    pairs = defaultdict(dict)
    for i in usable:
        for nearest in matcher.knnMatch(all_features[i][1],k=6):
            candidates = [m for m in nearest if usable[m.imgIdx]!=i]
            if len(candidates)<2:
                continue
            for m in candidates[:3]:
                j = usable[m.imgIdx]
                if m.distance>255 or m.distance>=.82*candidates[-1].distance:
                    continue
                a,b = (i,j) if i<j else (j,i)
                coords = (m.queryIdx,m.trainIdx) if i<j else (m.trainIdx,m.queryIdx)
                pairs[a,b][coords] = m.distance
    found = []
    for (i,j),votes in pairs.items():
        if len(votes)<8:
            continue
        # One vote for each feature on each side, then require a spread of points.
        left,right = set(),set()
        pairs_xy = []
        for a,b in sorted(votes,key=votes.get):
            if a not in left and b not in right:
                left.add(a)
                right.add(b)
                pairs_xy.append((a,b))
        if len(pairs_xy)<8:
            continue
        a,b = np.asarray(pairs_xy).T
        x,y = all_features[i][0][a],all_features[j][0][b]
        h,ok = cv.findHomography(x,y,cv.RANSAC,3.)
        if h is None or ok.sum()<8 or ok.mean()<.40:
            continue
        keep = ok.ravel().astype(bool)
        areas = [cv.contourArea(cv.convexHull(p[keep])) for p in (x,y)]
        if min(areas)<240:
            continue
        found.append([keys[i],keys[j],int(ok.sum()),len(keep)])
    return sorted(found,key=lambda r:(-r[2],r[0],r[1]))


def scan(rows):
    import cv2 as cv
    cv.setNumThreads(3)
    cache = OUT/"feature-v1"
    cache.mkdir(exist_ok=True,parents=True)
    by_hash = defaultdict(list)
    for k,r in rows.items():
        by_hash[r["hash"]].append(k)
    keys = [min(group,key=lambda k:(bool(rows[k]["cropOf"]),k)) for group in by_hash.values()]
    print("Records",len(rows),"original files",len(keys),"crop records",sum(bool(r["cropOf"]) for r in rows.values()),flush=True)
    data = []
    for i,k in enumerate(keys):
        data.append(features(rows[k],cache))
        if (i+1)%100==0:
            print("Prepared",i+1,flush=True)
    found = compare(keys,data)
    (OUT/"repeat-candidates.json").write_text(json.dumps(found,indent=1))
    print("Candidate pairs",len(found),"inliers",Counter(min(5,v[2]//10) for v in found))


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scan",action="store_true",help="Compare pixels and propose matches for private review")
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    rows = originals()
    (OUT/"repeat-assets.json").write_text(json.dumps(rows))
    if args.scan:
        scan(rows)
    else:
        print(len(rows),"image records")
