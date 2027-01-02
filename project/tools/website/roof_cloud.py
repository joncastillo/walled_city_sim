"""Thin the measured park model to a small cloud for How we build the city.

Run: python tools/website/roof_cloud.py PARK_MODEL.ply progress/build-study/roofs.bin
Each point is six bytes: x, height, z in steps of 1/255 of the city's width, then red, green, blue.
"""
import sys
import numpy as np

POINTS = 9000
WEST, EAST, NORTH, SOUTH = -186, 20, -116, 26     # the city and its edge, in game metres

source, target = sys.argv[1:3]
raw = open(source,'rb').read()
start = raw.index(b'end_header\n') + 11
record = np.dtype([('at','<f4',3),('normal','<f4',3),('colour','u1',3)])
cloud = np.frombuffer(raw,record,offset=start)
x, y, z = cloud['at'].T
keep = cloud[(x > WEST) & (x < EAST) & (z > NORTH) & (z < SOUTH) & (y > 1) & (y < 60)]
# One point per cube keeps dense walls from hiding the roofs.
_, first = np.unique(np.floor(keep['at']/1.6).astype(int),axis=0,return_index=True)
keep = keep[first]
keep = keep[np.random.default_rng(3).permutation(len(keep))[:POINTS]]
place = (keep['at']-[WEST,0,NORTH])/(EAST-WEST)*255
# The bronze is dark, so lift it enough to read on a dark page.
colour = np.clip(keep['colour'].astype(float)*1.5+45,0,255)
np.hstack([place,colour]).round().astype('u1').tofile(target)
print(len(keep),'points')
