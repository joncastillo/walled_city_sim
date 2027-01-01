"""Compare matched floor records with two dated views. Read-only except for the requested CSV."""

import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
from statistics import median

import cv2
import numpy as np
import shapely as sh
from shapely.affinity import affine_transform

from datum import level
from geodesy import metric
import elevation
from fit import RESTRICTED
from oblique import A, B, DATA, reading
from plan import WORLD, lots, ring
from planes import raster
import shells

# Calibration and units in project/docs/research/roof-and-plot-audit.md.
FIT = (.86002867, .39279051, -.41626478, .86811357, -54.5775752, -94.51666195)
Y = np.arange(2., 48.01, .25)
D_HASH = '265c829ebf3193b88aae7ed516d4b0321372a89280efa3537a15135901ec9be9'
BASE_HASH = 'd7b6d518fa25bd48f00ab7dffb7cc0520aaa1890639f17784951521869e0e26a'


def matches(external, floors, transform=FIT):
    plots = [affine_transform(sh.Polygon(row['poly']).buffer(0), transform) for row in external]
    tree = sh.STRtree(plots)
    for key in sorted(lots.keys() & floors.keys()):
        lot = ring(lots[key]['at']).buffer(0)
        if lot.intersects(RESTRICTED):
            continue
        for j in tree.query(lot):
            overlap = lot.intersection(plots[j]).area / max(lot.area, plots[j].area)
            if overlap >= .65:
                yield key, int(j), overlap


def choose(pool):
    # No model counts or differences enter the selection.
    ranked = sorted(pool, key=lambda row: (-row[2], row[0]))
    front = [r for r in ranked if r[0] in elevation.FRONTS]
    side = [r for r in ranked if r[0] in DATA['fronts']]
    other = {}
    for row in ranked:
        key = row[0]
        area = lots[key]['area']
        if area != 'lung-chun' and key not in elevation.FRONTS and key not in DATA['fronts']:
            other.setdefault(area, row)
    sample = front[:6] + side[:4] + [other[a] for a in sorted(other)]
    if len(sample) != 20 or any(len(set(col)) != 20 for col in zip(*[r[:2] for r in sample])):
        raise ValueError('Review sample design after a plan change')
    return sample


def roof_curve(uv, images):
    """Warp identical roof patches into A and B without looking at model heights.

    Use a padded grid at four samples per metre. Score only inside the
    footprint. Reject levels with poor coverage in either view. A parapet or neighbour can still win.
    """
    coords = np.array([metric(*p) for p in uv])
    left, top = coords.min(axis=0) - 3
    width, height = np.ceil(4 * (coords.max(axis=0) - [left, top] + 3)).astype(int)
    z, x = np.indices((height, width), dtype=np.float32) / 4
    x += left
    z += top
    mask = np.zeros(x.shape, np.uint8)
    cv2.fillPoly(mask, [np.rint((coords-[left, top])*4).astype(np.int32)], 1)
    base = median(level(*p) for p in uv)
    scores = []
    for h in Y:
        warped = {}
        valid = mask.copy()
        for name, cam in [('A', A), ('B', B)]:
            img = images[name]
            u, v, w = (a*(x-cam.eye[0]) + b*(base+float(h)-cam.eye[1]) + c*(z-cam.eye[2]) for a,b,c in cam.rows)
            col, row = cam.mid[0]+cam.f*u/w, cam.mid[1]+cam.f*v/w
            valid &= (col > 0) & (col < img.shape[1]-1) & (row > 0) & (row < img.shape[0]-1)
            warped[name] = cv2.GaussianBlur(cv2.remap(img, col, row, cv2.INTER_LINEAR), (0,0), 1)
        if valid.sum() < .9 * mask.sum():
            scores.append(-np.inf)
        else:
            first = correlation_ab(warped['A'], warped['B'])
            scores.append(float(first[valid.astype(bool)].mean()))
    return np.array(scores)


def correlation_ab(a, b):
    def mean(img):
        return cv2.blur(img, (19,19))
    ma, mb = mean(a), mean(b)
    return (mean(a*b)-ma*mb) / np.sqrt((mean(a*a)-ma*ma+36)*(mean(b*b)-mb*mb+36))


def bands(key, image, trim=2, margin=6):
    """Estimate the period of repeating facade texture, independent of marked slab rows."""
    item = elevation.FRONTS[key]
    x0, x1 = elevation.frontage(item)
    y0 = int(median(p[1] for p in item['edge']))
    y1 = round(elevation.FIT['street'][1] + (elevation.FIT['street'][0]-level(*item['uv'][0]))*elevation.SCALE)
    patch = image[y0+margin:y1-36, int(x0)+trim:int(x1)-trim]
    texture = patch - cv2.GaussianBlur(patch, (1,0), 8)
    def score(lag):
        a, b = texture[lag:], texture[:-lag]
        return float(np.sum(a*b) / max(1., np.linalg.norm(a)*np.linalg.norm(b)))
    lag = max(range(29,44), key=score)
    count = (y1-y0-item['rim']*elevation.SCALE)/lag
    # The hidden street line can be 14 px either side of the recorded row.
    # A common scale change cancels in a pixel ratio except for the ground and parapet correction.
    baseline, row = elevation.FIT['street']
    error = elevation.FIT['groundError']
    grades = [(baseline-level(*u)-item['rim'])*elevation.SCALE*factor for u in item['uv']
              for factor in (1-elevation.FIT['scaleError'], 1+elevation.FIT['scaleError'])]
    estimates = [(row+delta-edge+grade)/lag for delta in (-error, error)
                 for _, edge in item['edge'] for grade in grades]
    return dict(period_px=lag, repeat=round(score(lag),3), bands=round(count,2),
                band_low=round(min(estimates),2), band_high=round(max(estimates),2))


def run(reference, images, panorama):
    if sha256(reference.read_bytes().strip()).hexdigest() != BASE_HASH:
        raise ValueError('The comparison snapshot changed. Refit the alignment before running.')
    base = json.loads(reference.read_text(encoding='utf8'))['base']
    external = base['lots']
    path = WORLD/'ground/city/data/floors.json'
    floors = {row['lot']: row for row in json.loads(path.read_text())}
    pool = list(matches(external, floors))
    print(len(pool), 'eligible pairs')
    perturbations = []
    for dx, dz in [(1,0),(-1,0),(0,1),(0,-1)]:
        shifted = (*FIT[:4], FIT[4]+dx, FIT[5]+dz)
        perturbations.append({(k,j) for k,j,_ in matches(external, floors, shifted)})
    rows = []
    for key, j, overlap in choose(pool):
        uv = lots[key]['at']
        score = roof_curve(uv, images)
        if not np.isfinite(score).any():
            raise ValueError('Insufficient coverage for '+key)
        top = Y[score.argmax()]
        alt = Y[np.where(abs(Y-top)>3, score, -np.inf).argmax()]
        ours, theirs = floors[key], external[j]
        record = elevation.reading(key) if key in elevation.FRONTS else reading(key) if key in DATA['fronts'] else None
        source = shells.reading(key, ring(uv))[0]
        row = dict(lot=key, area=lots[key]['area'], public_id=theirs['id'], overlap=round(overlap,3),
                   basis=source, adjusted=key in shells.ROOFLINE, local_floors=ours['count'], public_floors=theirs['floors'],
                   local_m=ours['h'], peak_m=top, alternate_m=alt, correlation=round(score.max(),3))
        row['retained'] = sum((key,j) in p for p in perturbations)
        if record:
            row.update(photo_floors=record['storeys'], crown_m=record['crown'], deck_m=record['height'],
                       low_m=record['limits'][0], high_m=record['limits'][1])
        if key in DATA['fronts']:
            for name, observation in zip(('high_m','oblique_low_m'), record['records'], strict=True):
                row['view_'+name] = observation['metres']
        if key in elevation.FRONTS:
            row.update(bands(key, panorama))
            # Vary the crop without feeding the annotated slab rows or storey counts into the estimate.
            runs = [bands(key, panorama, t, m) for t in (2, 6, 10) for m in (6, 22, 38)]
            row.update(min_bands=min(v['bands'] for v in runs), max_bands=max(v['bands'] for v in runs),
                       stable=sum(round(v['bands']) == round(row['bands']) for v in runs))
        rows.append(row)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('reference', 'a', 'b', 'd', 'output'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    if sha256(args.d.read_bytes()).hexdigest() != D_HASH:
        parser.error('Use the original 1989 south panorama')
    photos = {n:raster(n,p,[2*m for m in cam.mid]) for n,p,cam in [('A',args.a,A),('B',args.b,B)]}
    rows = run(args.reference, photos, cv2.imread(str(args.d),0).astype(np.float32))
    with args.output.open('x', newline='', encoding='ascii') as f:
        writer = csv.DictWriter(f, fieldnames=list(dict.fromkeys(k for row in rows for k in row)))
        writer.writeheader()
        writer.writerows(rows)
    controls = [r for r in rows if 'crown_m' in r]
    errors = [abs(r['peak_m']-r['crown_m']) for r in controls]
    print('Controls within 3m:', sum(e <= 3 for e in errors), '/', len(errors), 'median miss:', round(median(errors),2))
    for group in (controls, [r for r in rows if 'crown_m' not in r]):
        delta = [r['public_floors']-r['local_floors'] for r in group]
        print('Equal / within one / median signed difference:', delta.count(0), sum(abs(d)<=1 for d in delta), median(delta))


if __name__ == '__main__':
    main()
