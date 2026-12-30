"""A small moving figure at a real scale in the paper street demonstration.

The figure and finishes are illustrations. They never enter the game or its
historical inventory. Ground contact is solved per pose in metres, projected
with the same view and sunlight as the building. No image warping.
"""
import math

import numpy as np
from PIL import Image

from study_model import Study, Y, plan, survey
from study_render import SIZE, VIEW, render

DENSITY = 103.
CELL = 224
FRAMES = 20
STRIDE = 1.18
LOT = survey["parcels"][-1]
DOOR = plan(LOT["doors"][0]["point"])
WALK = plan(LOT["outline"][3])-plan(LOT["outline"][2])
WALK /= np.linalg.norm(WALK)
FRONT = np.cross(Y,WALK)
CENTRE = DOOR - 1.05*WALK + 1.55*FRONT + 1.56*Y
PAN = np.array([SIZE*.5,SIZE*.5]) - VIEW[:2] @ CENTRE * DENSITY
ANCHOR = np.array([CELL*.5,CELL*.81])


def project(p):
    return (PAN + VIEW[:2] @ p * DENSITY).round(3).tolist()


def mannequin(phase):
    model = Study()
    skin, shirt, pants, hair = "edb483","cc5740","34475b","312826"

    def join(a,b,r,s,col):
        # Tapered elliptical sections, perpendicular to the bone.
        d = b-a
        u = np.cross(d,FRONT)
        u /= np.linalg.norm(u)
        v = np.cross(d,u)/np.linalg.norm(d)
        rings = []
        for centre,radius in ((a,r),(b,s)):
            rings.append([centre + radius*(math.sin(t)*u + math.cos(t)*v)
                          for t in np.arange(10)*math.pi/5])
        for i in range(10):
            model.face([rings[0][i-1],rings[1][i-1],rings[1][i],rings[0][i]],col)
        for ring in rings:
            model.face(ring,col)

    t = 0 if phase is None else phase
    level = .888 if phase is None else .866-.026*math.cos(4*math.pi*t)
    hip = level*Y
    shoulder = hip + .473*Y + .021*WALK
    join(hip-Y*.04, hip+Y*.13, .174, .139, pants)
    join(hip+.04*Y, shoulder-Y*.034,.155,.172,shirt)
    join(shoulder-.038*Y, shoulder+.02*Y,.17,.075,shirt)
    neck = shoulder+.024*WALK
    join(neck,neck+.132*Y,.056,.055,skin)
    chin = neck+.09*Y+.022*WALK
    join(chin,chin+.136*Y,.065,.099,skin)
    join(chin+Y*.129,chin+.245*Y,.106,.077,hair)
    join(chin+.245*Y,chin+.258*Y,.077,.026,hair)
    join(chin-.057*WALK+.041*Y,chin-.047*WALK+.187*Y,.075,.094,hair)
    join(chin-.112*WALK+.055*Y,chin-.135*WALK+.15*Y,.045,.062,hair)
    for side in [1,-1]:
        p = (t+(.5 if side==1 else 0.)) % 1
        # Foot fixed in world coordinates for the first half of the cycle.
        lift = 0.
        offset = STRIDE*(.25-p)
        if p>.5:
            swing = 2*p-1
            lift = .12*math.sin(math.pi*swing)
            offset += STRIDE*swing**2*(3-2*swing)
        if phase is None:
            offset = .048*side
        shoe = (lift+.048)*Y + WALK*offset + side*.09*FRONT
        ankle = shoe+.034*Y
        top = hip+.09*side*FRONT
        lower = ankle-top
        bend = np.cross(lower,FRONT)
        bend /= np.linalg.norm(bend)
        knee = (ankle+top)*.5 + bend*math.sqrt(max(.001,.409**2-lower@lower/4))
        join(top,knee,.093,.067,pants)
        join(knee,ankle,.07,.053,pants)
        model.box(shoe+.05*WALK,WALK*.255,Y*.092,FRONT*.102,"302c29")
        model.box(shoe+.05*WALK-Y*.035,WALK*.255,Y*.019,FRONT*.109,"e1ceab")
        root = shoulder+side*.172*FRONT-.034*Y
        elbow = root + .033*FRONT*side-.262*Y - .47*offset*WALK
        wrist = elbow + .011*FRONT*side-.212*Y + (.095-.43*offset)*WALK
        join(root,elbow,.067,.052,shirt)
        join(elbow,wrist,.047,.033,skin)
        join(wrist,wrist-Y*.102+WALK*.025,.036,.029,skin)
    return model.contents(4)


def actions(scene, save):
    # The close view is rendered anew, with the light and camera fixed.
    settings = dict(scale=DENSITY, origin=PAN, aim_at=CENTRE)
    for night in (False,True):
        board = Image.new("RGBA",(SIZE,SIZE),"#62594a" if night else "#dbccad")
        board.alpha_composite(render(*scene.contents(4),night=night,**settings))
        save("dusk" if night else "street",board)

    poses = Image.new("RGBA",(CELL*7,CELL*3))
    for i in range(FRAMES+1):
        person = mannequin(i/FRAMES if i<FRAMES else None)
        frame = render(*person,size=CELL,scale=DENSITY,origin=ANCHOR,aim_at=(0.,.9,0.))
        poses.paste(frame,(i%7*CELL,i//7*CELL))
    save("walk",poses)
    start = DOOR-4.36*WALK+FRONT*1.32
    return dict(cell=CELL, frames=FRAMES, anchor=ANCHOR.tolist(), start=project(start),
                stride=(VIEW[:2] @ WALK * STRIDE * DENSITY).round(3).tolist(),
                threshold=project(DOOR), door=project(DOOR+Y*1.22))
