"""Reproduce a height estimate and an inverse roof trace from a calibrated photograph."""
import math
from functools import lru_cache

from datum import level
from geodesy import drawing, metric, unrotate
from plan import lots, read

DATA = read("oblique")


class Camera:
    def __init__(self, view):
        self.source = view["id"]
        self.mid = [x/2 for x in view["size"]]
        a,t,r,self.f,x,z,d = view["pose"]
        c,s = math.cos,math.sin
        right = (c(a), 0, s(a))
        down = (-s(a)*s(t), -c(t), c(a)*s(t))
        axis = (s(a)*c(t), -s(t), -c(a)*c(t))
        self.rows = (tuple(c(r)*i+s(r)*j for i,j in zip(right,down)),
                     tuple(c(r)*j-s(r)*i for i,j in zip(right,down)),axis)
        self.eye = [v-d*n for v,n in zip((x,12,z),axis)]

    def camera(self, uv, pd):
        x,z = metric(*uv)
        ray = [a-b for a,b in zip((x,pd,z),self.eye)]
        return [sum(v*n for v,n in zip(ray,row)) for row in self.rows]

    def project(self, uv, pd):
        x,y,z = self.camera(uv,pd)
        return self.mid[0]+x*self.f/z,self.mid[1]+y*self.f/z

    def height(self, uv, mark):
        """Solve the vertical projection exactly. Use x as an independent residual."""
        base = level(*uv)
        _,y,z = self.camera(uv,base)
        slope = (mark[1]-self.mid[1])/self.f
        rise = (slope*z-y)/(self.rows[1][1]-slope*self.rows[2][1])
        return rise, self.project(uv,base+rise)[0]-mark[0]

    def plane(self, xy, pd):
        u,v = ((s-c)/self.f for s,c in zip(xy,self.mid))
        dx,dy,dz = (u*a+v*b+c for a,b,c in zip(*self.rows))
        distance = (pd-self.eye[1])/dy
        if distance <= 0:
            raise ValueError("Ray misses roof plane")
        return drawing(unrotate((self.eye[0]+dx*distance, self.eye[2]+dz*distance)))


A,B = (Camera(DATA[k]) for k in "AB")


@lru_cache(None)
def reading(key):
    uv,a,b,count,parapet,edge = DATA["fronts"][key]
    if uv not in lots[key]["at"]:
        raise ValueError("Lost survey corner of "+key)
    h1,e1 = A.height(uv,a)
    h2,e2 = B.height(uv,b)
    if abs(h1-h2)>5 or abs(e1)>14 or abs(e2)>7:
        raise ValueError("Check corner match for "+key)
    # A has the better pixel scale and steeper view. These bounds are a
    # working uncertainty envelope, not a statistical confidence interval.
    top = round((2*h1+h2)/3, 1)
    deck = round(top-parapet,2)
    low = math.floor((min(h1,h2,count*2.6)-parapet-1.25)*10)/10
    high = math.ceil((max(h1,h2,count*2.95)-parapet+1.25)*10)/10
    pd = level(*uv)+deck
    heads = []
    for item in DATA["additions"].get(key, []):
        shape = [A.plane(q,pd+item["rise"]) for q in item["at"]]
        heads.append(dict(item,uv=[[round(v,4) for v in p] for p in shape]))
    return dict(height=deck,limits=[low,high],crown=top,corner=uv,datum=round(pd,2),
                ground=round(level(*uv),2),storeys=count,parapet=parapet,
                records=[dict(source=cam.source,at=mark,metres=round(h,2),dx=round(e,2))
                         for cam,mark,h,e in [(A,a,h1,e1),(B,b,h2,e2)]],
                trace=edge,edgeUV=[[round(v,2) for v in A.plane(q,pd+parapet)] for q in edge],
                additions=heads)
