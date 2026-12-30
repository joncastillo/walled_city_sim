"""Small orthographic renderer for the animated model. No GPU or online service."""
import math

import numpy as np
from numba import njit
from PIL import Image

SIZE = 784
SCALE = 11.65
ORIGIN = np.array((392., 565.))
# The same view of the sheet is used throughout, including the moving blocks.
azimuth, elevation = -.39, .53
a, b, c, d = math.cos(azimuth), math.sin(azimuth), math.cos(elevation), math.sin(elevation)
VIEW = np.array(((a,0,-b), (b*d,-c,a*d), (b*c,d,a*c)))
SUN = np.array((-.68,.69,.25))
SUN /= np.linalg.norm(SUN)
axis = np.cross(SUN, [0,0,1])
axis /= np.linalg.norm(axis)
LIGHT = np.array((axis, np.cross(axis,SUN), SUN))
SS = 2


def project(vertices):
    return np.array(vertices) @ VIEW[:2].T * SCALE + ORIGIN


@njit(cache=True)
def raster(points, w, h):
    depth = np.full((h,w), -1000., np.float32)
    faces = np.full((h,w), -1, np.int32)
    for i in range(len(points)):
        x0, y0, z0 = points[i,0]
        x1, y1, z1 = points[i,1]
        x2, y2, z2 = points[i,2]
        dx, dy, ex, ey = x1-x0, y1-y0, x2-x0, y2-y0
        det = dx*ey-dy*ex
        if abs(det) < .00001:
            continue
        for y in range(max(0,math.ceil(min(y0,y1,y2))), min(h,math.floor(max(y0,y1,y2))+1)):
            for x in range(max(0,math.ceil(min(x0,x1,x2))), min(w,math.floor(max(x0,x1,x2))+1)):
                u = ((x-x0)*ey-(y-y0)*ex)/det
                v = ((y-y0)*dx-(x-x0)*dy)/det
                if min(u,v) >= -.00001 and u+v <= 1.00001:
                    z = z0 + (z1-z0)*u + (z2-z0)*v
                    if z >= depth[y,x]:
                        depth[y,x] = z
                        faces[y,x] = i
    return depth, faces


@njit(cache=True)
def tone(depth, faces, shift, cast, normals, finish, colours, rough, offsets, night):
    h,w = depth.shape
    out = np.zeros((h,w,4), np.uint8)
    for j in range(h):
        for i in range(w):
            index = faces[j,i]
            if index < 0:
                continue
            z = depth[j,i]
            s = 0
            u = shift[0,0]*i + shift[0,1]*j + shift[0,2]*z + shift[0,3]
            v = shift[1,0]*i + shift[1,1]*j + shift[1,2]*z + shift[1,3]
            p = shift[2,0]*i + shift[2,1]*j + shift[2,2]*z + shift[2,3]
            for dx in range(-1,2):
                x = round(u) + dx
                for dy in range(-1,2):
                    y = round(v) + dy
                    if 0 <= y < len(cast) and 0 <= x < len(cast) and cast[y,x] > p+.092:
                        s += 1
            shadow = 1-s/9
            sky, light, uphill, across = normals[index]
            material = finish[index]
            exposure = .45 + .21*sky + .61*light*shadow
            # Local contact darkening, ignoring foreground silhouettes.
            if material != 1 and material != 2:
                occlusion = 0.
                for dx, dy in offsets:
                    x,y = i+dx,j+dy
                    if 0 <= x < w and 0 <= y < h:
                        delta = depth[y,x] - z - across*dx - uphill*dy
                        if .06 < delta < 2.8:
                            occlusion += min(1, delta*6) * (1-delta/2.8)
                exposure *= 1 - .70*occlusion/len(offsets)
            if night:
                exposure = .19 + .14*sky + .11*light*shadow
            if material == 1:
                exposure = 1.12 if not night else 1.48
            if material == 2:
                # Retain the plan below the shadow of the model.
                out[j,i,3] = 9*s
                continue
            if material == 3:
                exposure *= .93 + .07*math.sin(j/11.+i/23.)
            if material == 4:
                exposure *= rough[j,i]
            for k in range(3):
                out[j,i,k] = min(255,max(0,round(colours[index,k]*exposure)))
            out[j,i,3] = 255
    return out


def render(tris, rgb, materials, *, size=SIZE, scale=SCALE, origin=ORIGIN, night=False,
           aim_at=(0.,14.,0.)):
    points = np.asarray(tris, dtype=np.float64)
    ns = np.cross(points[:,1]-points[:,0], points[:,2]-points[:,0])
    ns /= np.maximum(1.e-10,np.linalg.norm(ns,axis=1,keepdims=True))
    ns[(ns @ VIEW[2]) < 0] *= -1
    diff = np.maximum(0,ns @ SUN)
    ns = ns @ VIEW.T
    factor = -1 / (np.maximum(.001,ns[:,2])*scale*SS)
    slopes = np.column_stack(((1+ns @ VIEW[:,1])/2, diff, ns[:,1]*factor, ns[:,0]*factor))
    size = size * SS
    film = VIEW * np.array([[scale*SS],[scale*SS],[1.]])
    pan = np.append(origin * SS,0.)
    map_size = min(3040, 2 * size)
    density = max(38., scale)
    light = LIGHT * np.array([[density],[density],[1.]])
    aim = np.array((map_size/2,map_size/2,0.)) - light @ aim_at
    depth, faces = raster(points @ film.T + pan,size,size)
    solar, _ = raster(points @ light.T + aim,map_size,map_size)
    matrix = light @ np.linalg.inv(film)
    shift = np.column_stack((matrix,aim - matrix @ pan))
    offsets = np.asarray([(round(r*math.cos(a)), round(r*math.sin(a)))
                          for r in (3,8,21) for a in np.arange(8)*math.pi/4 + .2*r],np.int64)
    random = np.random.default_rng(1989)
    grain = np.ones((size,size),dtype=np.float32)
    for width,weight in ((1,.09),(4,.1),(13,.12),(38,.1)):
        grid = random.standard_normal((size//width,size//width),dtype=np.float32)
        grain += weight*np.array(Image.fromarray(grid).resize((size,size),Image.Resampling.BILINEAR))
    result = tone(depth,faces,shift,solar,slopes,np.array(materials),
                  np.asarray(rgb,dtype=np.float32),grain,offsets,night)
    image = Image.fromarray(result)
    return image.resize((size//SS,size//SS),Image.Resampling.LANCZOS)
