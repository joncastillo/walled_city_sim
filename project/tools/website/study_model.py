"""Build the illustrated facade in layers. Dimensions in metres, positive Y up."""
import math
import random
from pathlib import Path
import json

import numpy as np
from PIL import ImageColor
from shapely import constrained_delaunay_triangles, Polygon

survey = json.loads(Path(__file__).with_name("study.json").read_text(encoding="ascii"))
Y = np.array((0., 1., 0.))
walls = ("b1a585", "b98169", "a6ae9f", "cbb996", "b0a799")
paint = ("455d58", "7f563e", "455253", "515447", "796359")


def plan(point, y=0):
    u,v = point
    scale = survey["metresPerPixel"]
    return np.array(((u-203)*scale, y, (v-610)*scale))


def colour(value):
    return ImageColor.getrgb("#"+value) if isinstance(value, str) else value


def tint(value, k):
    return tuple(min(255, int(c*k)) for c in colour(value))


class Study:
    def __init__(self):
        self.triangles, self.colors, self.mats, self.layers = [], [], [], []
        self.layer = 0
        self.rng = random.Random(1989)

    def face(self, pts, col, mat=0):
        rgb = colour(col)
        for j in range(2,len(pts)):
            self.triangles.append([pts[0],pts[j-1],pts[j]])
            self.colors.append(rgb)
            self.mats.append(mat)
            self.layers.append(self.layer)

    def box(self, centre, x, y, z, col, mat=0):
        x,y,z = x*.5, y*.5, z*.5
        for u,v,w in ((x,y,z),(y,z,x),(z,x,y)):
            for s in (-1,1):
                c = centre+w*s
                self.face([c-u-v,c+u-v,c+u+v,c-u+v],col,mat)

    def beam(self, start, end, width, col):
        direction = end-start
        across = np.cross(direction, [1,.3,.55])
        across *= width/np.linalg.norm(across)
        side = np.cross(direction,across)/np.linalg.norm(direction)
        self.box((start+end)*.5, direction, across, side, col)

    def slab(self, points, y, height, col):
        outline = [plan(p,y) for p in points]
        for i,a in enumerate(outline):
            b = outline[(i+1)%len(points)]
            self.face([a,b,b+Y*height,a+Y*height],col,4)
        for triangle in constrained_delaunay_triangles(Polygon(points)).geoms:
            self.face([plan(p,y+height) for p in triangle.exterior.coords[:3]],"928a77",4)

    def window(self, centre, x, n, w, h, frame, door=False):
        rng = self.rng
        def box(u,v,d,width,height,depth,col,mat=0):
            self.box(centre+x*u+Y*v+n*d,x*width,Y*height,n*depth,col,mat)

        self.layer = 2
        box(0,0,.04,w+.18,h+.16,.1,"686050",4)
        glow = rng.random() < .16
        glass = rng.choice(("ffad45","f1cd83","e9b866")) if glow else rng.choice(
            ("2f3d40","1a2528","445354","4a4e49","44585e","192123"))
        box(0,0,.10,w,h,.06,glass,1 if glow else 3)
        for s in (-1,1):
            box(w*.49*s,0,.13,.065,h,.065,frame)
            box(0,h*.48*s,.13,w+.08,.079,.065,frame)
        box(0,h*.23,.14,w,.045,.05,frame)
        if not door:
            for k in (-.18,.18):
                box(k*w,0,.14,.047,h,.05,frame)
            box(0,-h/2-.05,.13,w+.22,.11,.32,"ad9d83",4)
        else:
            box(0,-h*.05,.125,w*.92,h*.89,.04,"261e17")
            box(0,.43*h,.18,w+.21,.18,.21,"e9c182",1)
            for k in range(3):
                box(0,-h/2+.08*k,.07+.052*(2-k),w,.095,.17,"958877",4)
            return

        self.layer = 3
        r = rng.random()
        # A sheet metal hood, a drying rack or an enclosed balcony.
        if r < .65:
            depth = .66 if r < .43 else .39
            iron = rng.choice(("76503c","59625c","878780","663c2d"))
            sheet = rng.choice(("856a55","9a5842","998d74","596d66","9a9a82"))
            shade = centre+Y*(h/2+.15)+n*.1
            self.box(shade+n*depth/2,x*(w+.4),Y*.046,n*depth-Y*.13,sheet,4)
            for k in range(9):
                a = shade+x*(k/8-.5)*(w+.37)+Y*.034
                self.beam(a,a+n*depth-Y*.13,.025,tint(sheet,1.2))
            if r < .43:
                box(0,-h/2-.14,.42,w+.34,.09,.78,"998977",4)
                for k in range(9):
                    box((w+.21)*(k/8-.5),0,.754,.029,h+.2,.029,iron)
                for k in (-.55,-.18,.46):
                    box(0,h*k,.752,w+.3,.04,.04,iron)
                for s in (-1,1):
                    for k in (.36,.58,.74):
                        box((w+.24)*s/2,0,k,.043,h+.21,.04,iron)
                if rng.random()<.32:
                    for k in (-.32,0,.35):
                        box(k,-.16,.82,.29,rng.uniform(.38,.8),.035,
                            rng.choice(("8c3530","437480","ddc8a0","769894","af7a62")),4)
        if rng.random() < .18:
            box(.2,-h/2+.16,.27,.66,.4,.52,"c9bf9e",4)
            for k in range(5):
                box(.2,-h/2+.035+.059*k,.542,.47,.027,.02,"534f46")

        self.layer = 4
        if rng.random() < .79:
            stain = rng.uniform(.22,1.04)
            for k in range(5):
                drop = rng.uniform(.1,stain)
                box(w*rng.uniform(-.47,.47),-h/2-.12-drop/2,.01,rng.uniform(.04,.23),drop,.016,
                    rng.choice(("82745e","706958","958670")),4)

    def elevation(self, row, i, a, b, col, frame):
        width = np.linalg.norm(b-a)
        x = (b-a)/width
        n = np.cross(Y,x)
        height = row["height"]
        pitch = height/row["floors"]
        centre = (a+b)*.5
        self.layer = 3
        self.box(centre+Y*(height+row["rim"]/2)-n*.09, x*width,Y*row["rim"],n*.2,col,4)
        if width < 1.5:
            return
        doors = [plan(door["point"]) for door in row["doors"] if door["edge"] == i]
        for p in doors:
            self.window(p+Y*1.22,x,n,1.13,2.4,frame,True)
        if np.dot(n,[-.38,0,.92]) < .085:
            return
        bays = max(1,round(width/2.34))
        bay = width/bays
        w = min(1.62,bay*.68)
        for floor in range(1,row["floors"]):
            for k in range(bays):
                p = a+x*((k+.5)*bay)+Y*(floor+.52)*pitch
                if self.rng.random()>.09:
                    self.window(p,x,n,w,pitch*.54,frame)
        self.layer = 2
        for k in range(bays):
            p = a+x*((k+.5)*bay)
            if any(np.linalg.norm(p-d)<bay*.53+.57 for d in doors):
                continue
            body = self.rng.choice(("635747","495857","6c5547","646364"))
            self.box(p+Y*1.18+n*.06,x*bay*.86,Y*2.34,n*.12,body,4)
            for t in range(15):
                self.box(p+Y*(.12+t*.146)+n*.14,x*bay*.85,Y*.035,n*.05,tint(body,.7))
            self.box(p+Y*2.38+n*.36,x*bay,Y*.12,n*.88-Y*.25,"884734",4)
        self.layer = 3
        for offset in (.12,width-.18):
            line = a+x*offset+n*.15
            self.beam(line,line+height*Y,.105,"6a5845")
            for k in range(row["floors"]):
                self.box(line+Y*(k+.32)*pitch,x*.164,Y*.08,n*.168,"322c22")
        self.layer = 4
        for floor in range(1,row["floors"]):
            self.box(centre+Y*floor*pitch+n*.032,x*width,Y*.09,n*.065,tint(col,.79),4)

    def building(self, index, row):
        self.layer = 1
        col,frame = walls[index],paint[index]
        self.slab(row["outline"],0,row["height"],col)
        outline = [plan(p) for p in row["outline"]]
        for i,a in enumerate(outline):
            self.elevation(row,i,a,outline[(i+1)%len(outline)],col,frame)
        self.layer = 3
        for room in row["rooms"]:
            self.slab(room["at"],row["height"],room["rise"],"9d9483")
        rng = self.rng
        mid = np.mean(outline,axis=0)+Y*row["height"]
        for p in outline[::2]:
            base = .67*(p+Y*row["height"])+.33*mid
            top = base+Y*rng.uniform(2.5,4.9)
            self.beam(base,top,.052,"665140")
            axis = rng.choice((np.array([1.,0.,.17]),np.array([.32,0.,1.])))
            bar = np.cross(Y,axis)
            for h in (top,top-Y*.8):
                self.beam(h-axis*.95,h+axis*.95,.049,"958c7b")
                for j in range(6):
                    centre = h+axis*(j-2.5)*.36
                    self.beam(centre-bar*.46,centre+bar*.46,.038,"777265")
        if index in (0,3):
            for i in range(16):
                def edge(k):
                    t=k*math.pi/8
                    return mid+np.array([math.cos(t)*1.03,.25,math.sin(t)*1.03])
                a,b = edge(i),edge(i+1)
                self.face([a,b,b+Y*1.6,a+1.6*Y],"837665",4)
                self.face([a+Y*1.6,b+Y*1.6,mid+Y*2.12],"a79e8a",4)
                for ring in (.1,.84,1.45):
                    self.beam(a+ring*Y,b+ring*Y,.052,"393731")

    def contents(self, layer):
        selected = np.array(self.layers) <= layer
        colors = np.asarray(self.colors,dtype=np.float64)
        material = np.asarray(self.mats)
        if layer < 4:
            colors = np.repeat((np.mean(colors,axis=1)*.73 + 67)[:,None],3,axis=1)
            colors[material==2] = [227,213,181]
            material = np.where(material==2,2,0)
        return np.asarray(self.triangles)[selected], colors[selected], material[selected]
