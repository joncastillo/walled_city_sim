"""The plans for the packing shop's five people (components/characters/people/packers.ts).
Run python tools-project/motion/packing-plans.py, then tools-project/motion/gestures.py for each plan it names.
The game lays the hands on the things; these plans give the body, the head, the feet and the free gestures.
Places are in each character's own space: feet at zero, facing -Z, the right hand on +X, metres.
"""
import json
from math import cos, sin
from pathlib import Path

PEOPLE = Path(__file__).resolve().parents[2] / 'components/characters/people'


def write(name, base, poses, loop, **extra):
    plan = dict(rig={'hipHeight': .855}, contact=True, lock=True, sway=.6, lead=.12, **extra, base=base, poses=poses, loop=loop)
    (PEOPLE / f'{name}-plan.json').write_text(json.dumps(plan, separators=(', ', ': ')) + '\n')
    print(name, round(sum(travel + hold for _, travel, hold, _ in loop), 2), 's')


class Loop:
    def __init__(self):
        self.poses, self.steps = {}, []

    def add(self, name, travel, hold=0.0, **pose):
        """One key: the pose reached after travel seconds and held. A name already given keeps its pose."""
        if pose:
            key, n = name, 0
            while key in self.poses and self.poses[key] != pose:
                n += 1
                key = f'{name}{n}'
            self.poses[key] = pose
        else:
            key = name
        self.steps.append([key, round(travel, 3), round(hold, 3), name])


# ---- The two women at the table ----
SEATED = dict(hips=[0, .46, 0], footL=[-.11, .09, -.4], footR=[.11, .09, -.38], splay=.2, lean=.18, nod=.4,
              L=[-.11, .84, -.32], R=[.11, .84, -.32])


def packer(order, side, gx):
    """side: the hand that holds the bag (-1 left). gx: where the work is, to the right of the middle."""
    s, loop = side, Loop()
    hold, other = ('L', 'R') if s < 0 else ('R', 'L')

    def key(name, travel, hold_=0.0, h=None, o=None, **body):
        pose = dict(body)
        pose[hold] = h or [s * .1 + gx, .85, -.31]
        pose[other] = o or [-s * .12 + gx, .84, -.3]
        loop.add(name, travel, hold_, **pose)

    def cycle(n):
        sway = [0, .012, -.01][n]
        # The holding hand takes an empty bag off the stack; the eyes are there first.
        key('take', .75, .12, h=[s * .3, .77, -.3], lean=.26, nod=.42, turn=-s * .12, look=-s * .25, tilt=s * .03)
        key('open', .7, .5, h=[s * .12 + gx, .87, -.3], o=[s * .01 + gx, .88, -.3], lean=.14 + sway, nod=.42)
        for i in range(3):
            key('scoop', .55, .2, o=[-s * .08 + gx, .83, -.4], lean=.26 + sway + .015 * i, nod=.44, turn=s * (.1 - .03 * i), look=s * .12, tilt=s * .02 * (i - 1))
            key('pour', .55, .25, o=[s * .05 + gx, .97, -.31], lean=.16 + sway, nod=.4 - .02 * i, turn=-s * .04, look=-s * .06)
        key('shake', .45, 1.0, h=[s * .08 + gx, .9, -.3], o=[-s * .05 + gx, .9, -.3], lean=.07, nod=.3, tilt=-s * .05)
        key('fold', .6, 1.5, h=[s * .07 + gx, .86, -.3], o=[-s * .06 + gx, .86, -.3], lean=.2 + sway, nod=.47, tilt=s * .04)
        key('show', .55, .45, h=[s * .06 + gx, .93, -.3], o=[-s * .06 + gx, .93, -.3], lean=.08, nod=.24, tilt=s * .09)
        # Set down in the row on their right; the trunk goes with it.
        key('place', .85, .3, h=[.2, .8, -.4] if s > 0 else [-.04, .82, -.34], o=[.2, .8, -.4] if s < 0 else [-.2, .77, -.27], lean=.34, nod=.38, turn=-.2, look=-.22)
        key('home', .7, .25, lean=.15, nod=.3, turn=.02 * s, look=0)

    def talk(speaker):
        # She who speaks turns to the other; the listener's forearms rest on the table.
        d = speaker
        loop.add('look', .5, .15, lean=.1, nod=.12, look=d * .55, turn=d * .08, L=[-.12, .8, -.3], R=[.12, .8, -.3])
        return d

    def speak(d):
        talk(d)
        a, b = ('R', 'L') if d < 0 else ('L', 'R')
        x = 1 if a == 'R' else -1
        for i, (at, extra) in enumerate([([.22, .99, -.3], dict(nod=.02, tilt=.08 * x)), ([.26, .93, -.26], dict(nod=.14, tilt=.02 * x)),
                                        ([.17, 1.03, -.31], dict(nod=-.04, tilt=-.05 * x)), ([.21, .9, -.3], dict(nod=.1, tilt=.04 * x))]):
            loop.add('talk' + a, .55, .12, lean=.08 - .02 * i, turn=d * (.28 - .03 * i), look=d * (.75 - .05 * i),
                     **{a: [x * at[0], at[1], at[2]], b: [-x * .11, .79, -.3]}, **extra)
        loop.add('end', .65, .25, lean=.16, nod=.3, look=d * .2, L=[-.11, .82, -.31], R=[.11, .82, -.31])

    def hear(d):
        talk(d)
        rest = dict(L=[-.11, .76, -.28], R=[.11, .76, -.28])
        loop.add('hear', .5, .6, lean=.16, turn=d * .14, look=d * .66, nod=.1, tilt=-d * .12, **rest)
        loop.add('hear', .35, .35, lean=.18, turn=d * .15, look=d * .68, nod=.24, tilt=-d * .1, **rest)
        loop.add('hear', .4, .7, lean=.14, turn=d * .12, look=d * .62, nod=.05, tilt=-d * .07, **rest)
        loop.add('end', .65, .25, lean=.16, nod=.3, look=d * .2, L=[-.11, .82, -.31], R=[.11, .82, -.31])

    def clear():
        # The finished three go into the basket beside her, on the side away from the other.
        key_o = 'R' if s < 0 else 'L'
        x = 1 if key_o == 'R' else -1
        rest = {'L' if x > 0 else 'R': [-x * .12, .76, -.29]}
        loop.add('gather', .9, .35, lean=.36, nod=.4, turn=-.18, look=-.2, **{key_o: [.14, .84, -.45]}, **rest)
        loop.add('swing', .7, .1, lean=.16, nod=.3, turn=-x * .18, look=-x * .5, tilt=x * .08, **{key_o: [x * .34, .86, -.2]}, **rest)
        loop.add('drop', .7, .45, lean=.3, nod=.34, turn=-x * .42, look=-x * .55, tilt=x * .14, **{key_o: [x * .34, .55, -.08]}, **rest)
        loop.add('home', .9, .35, lean=.16, nod=.3, L=[-.11, .84, -.32], R=[.11, .84, -.32])

    def stretch():
        loop.add('lift', .8, .1, lean=.05, nod=.05, L=[-.28, .72, .02], R=[.28, .72, .02], poleL=[-1, -.2, .5], poleR=[1, -.2, .5])
        loop.add('back', .8, .9, lean=-.14, nod=-.26, L=[-.09, .66, .14], R=[.09, .66, .14], poleL=[-1, -.1, .4], poleR=[1, -.1, .4])
        loop.add('back', .7, .5, lean=-.17, nod=-.3, turn=.22, tilt=.14, L=[-.09, .65, .14], R=[.09, .65, .14], poleL=[-1, -.1, .4], poleR=[1, -.1, .4])
        loop.add('back', .8, .4, lean=-.1, nod=-.16, turn=-.2, tilt=-.12, L=[-.09, .66, .14], R=[.09, .66, .14], poleL=[-1, -.1, .4], poleR=[1, -.1, .4])
        loop.add('ease', .9, .2, lean=.1, nod=.1, L=[-.2, .76, -.14], R=[.2, .76, -.14])

    def brow():
        loop.add('brow', .8, .2, lean=.04, nod=.02, tilt=.1, L=[-.11, .77, -.28], R=[.06, 1.12, -.16], poleR=[1, -.6, 0])
        loop.add('brow', .7, .35, lean=.02, nod=-.05, tilt=-.06, L=[-.11, .77, -.28], R=[-.08, 1.13, -.15], poleR=[1, -.6, 0])
        loop.add('ease', .8, .4, lean=.12, nod=.16, L=[-.11, .78, -.29], R=[.13, .78, -.29])

    steps = dict(cycle0=lambda: cycle(0), cycle1=lambda: cycle(1), cycle2=lambda: cycle(2), clear=clear, stretch=stretch, brow=brow,
                 speakL=lambda: speak(-1), speakR=lambda: speak(1), hearL=lambda: hear(-1), hearR=lambda: hear(1))
    for name in order:
        steps[name]()
    return loop


# A woman's speech and the other's listening take the same time, so the two loops stay in step.
# A sits nearer the front with B on her left; B has A on her right.
a = packer(['cycle0', 'speakL', 'cycle1', 'hearL', 'cycle2', 'brow', 'clear', 'stretch'], -1, 0)
b = packer(['cycle0', 'hearR', 'cycle1', 'speakR', 'cycle2', 'stretch', 'clear', 'brow'], 1, 0)
long = max(sum(t + h for _, t, h, _ in x.steps) for x in (a, b))
for x in (a, b):
    x.steps[-1][2] = round(x.steps[-1][2] + long - sum(t + h for _, t, h, _ in x.steps), 3)
write('pack-a', SEATED, a.poses, a.steps)
write('pack-b', SEATED, b.poses, b.steps)


# ---- The man with the sacks ----
# Their right is +x here, the crate ahead (-z), the floor stack to their right.
def stoop():
    loop = Loop()
    up = dict(hips=[0, .855, 0], footL=[-.15, .09, .03], footR=[.15, .09, -.03])
    # Turned to the stack with the right shoe stepped round.
    side = dict(footL=[-.16, .09, -.08], footR=[.14, .09, .17], yawL=-.55, yawR=-.95, heading=-.82, splay=.45)
    front = dict(footL=[-.19, .09, -.02], footR=[.19, .09, -.02], splay=.5)

    def stand(name, travel, hold=0.0, **body):
        loop.add(name, travel, hold, **{**up, 'lean': .08, 'nod': .1, 'L': [-.2, .9, -.12], 'R': [.2, .9, -.12], **body})

    def take_floor(n):
        high = .14 if n else 0
        stand('look', .7, .1, look=-.6, turn=-.2, nod=.25)
        loop.add('face', .75, 0, hips=[0, .83, .01], **side, lean=.14, nod=.3, L=[.02, .92, -.22], R=[.34, .88, -.1])
        loop.add('squat', .75, .1, hips=[-.03, .66, .08], **side, lean=.45, nod=.15, L=[.1, .62, -.38], R=[.46, .6, -.2])
        loop.add('grab', .6, .45, hips=[-.04, .47 + high, .1], **side, lean=.62, nod=.0, L=[.2, .22 + high, -.34], R=[.46, .22 + high, -.1])
        # Legs first: the hips come up under the sack while it is held close.
        loop.add('drive', .65, 0, hips=[-.02, .66 + high / 2, .06], **side, lean=.45, nod=.0, L=[.14, .56, -.34], R=[.42, .56, -.14])
        loop.add('carry', .7, .2, hips=[0, .84, .02], **side, lean=-.02, nod=.14, L=[-.02, .98, -.3], R=[.3, .98, -.2])

    def put_crate(n, high):
        stand('turn', .9, .1, **front, lean=.0, nod=.22, L=[-.15, .99, -.32], R=[.15, .99, -.32])
        loop.add('lower', .7, 0, hips=[0, .7, .03], **front, lean=.4, nod=.2, L=[-.16, .66 + high, -.44], R=[.16, .66 + high, -.44])
        loop.add('set', .65, .5, hips=[0, .53 + high * .9, .02], **front, lean=.72, nod=.0, L=[-.17, .31 + high, -.48], R=[.17, .31 + high, -.48])

    def take_crate(n, high):
        loop.add('over', .9, .1, hips=[0, .68, .03], **front, lean=.45, nod=.25, L=[-.2, .7, -.4], R=[.2, .7, -.4])
        loop.add('clasp', .6, .3, hips=[0, .53 + high * .9, .02], **front, lean=.72, nod=.0, L=[-.17, .31 + high, -.48], R=[.17, .31 + high, -.48])
        loop.add('drive', .65, 0, hips=[0, .68, .04], **front, lean=.4, nod=.05, L=[-.16, .65, -.4], R=[.16, .65, -.4])
        stand('carry', .7, .1, **front, lean=-.02, nod=.15, L=[-.15, .99, -.3], R=[.15, .99, -.3])

    def put_floor(n):
        high = .14 if n else 0
        loop.add('face', .9, .1, hips=[0, .83, .01], **side, lean=.0, nod=.2, look=-.15, L=[-.02, .98, -.3], R=[.3, .98, -.2])
        loop.add('lower', .7, 0, hips=[-.03, .66 + high / 2, .07], **side, lean=.45, nod=.12, L=[.14, .56, -.34], R=[.42, .56, -.14])
        loop.add('set', .65, .45, hips=[-.04, .47 + high, .1], **side, lean=.62, nod=.0, L=[.2, .22 + high, -.34], R=[.46, .22 + high, -.1])
        loop.add('free', .55, 0, hips=[-.03, .64, .07], **side, lean=.42, nod=.1, L=[.12, .6, -.34], R=[.44, .6, -.16])

    def tie(high):
        over = dict(hips=[0, .56 + high * .9, .02], **front)
        neck = .46 + high
        loop.add('gather', .8, .35, **over, lean=.68, nod=.14, L=[-.05, neck, -.47], R=[.06, neck, -.47])
        for i in range(3):
            loop.add('wind', .55, .45, **over, lean=.66 + .03 * (i % 2), turn=.06 * (i - 1), nod=.18, tilt=.05 * (1 - i), L=[-.05, neck, -.47], R=[.08, neck + .02, -.46])
        loop.add('draw', .5, .35, hips=[0, .58 + high * .9, .04], **front, lean=.58, nod=.2, L=[-.17, neck + .08, -.43], R=[.17, neck + .08, -.43])
        loop.add('pat', .55, .3, **over, lean=.68, nod=.2, tilt=.1, L=[-.1, neck - .08, -.45], R=[.08, neck - .02, -.45])

    def rise(name, travel, hold, **body):
        loop.add('push', .7, 0, hips=[0, .7, .03], **front, lean=.42, nod=.15, L=[-.14, .66, -.2], R=[.14, .66, -.2])
        stand(name, travel, hold, **body)

    highs = [0, 0, .18]
    for i in range(3):
        take_floor(1 if i == 0 else 0)
        put_crate(i, highs[i])
        tie(highs[i])
        if i == 0:
            rise('rise', .9, .4, footL=front['footL'], footR=front['footR'], lean=.02, nod=.02)
            loop.add('ease', .9, .7, hips=[0, .855, -.03], footL=front['footL'], footR=front['footR'], lean=-.2, nod=-.28, L=[-.11, 1.0, .12], R=[.11, 1.0, .12], poleL=[-.6, -.6, .7], poleR=[.6, -.6, .7])
            loop.add('ease', .7, .4, hips=[.02, .855, -.03], footL=front['footL'], footR=front['footR'], lean=-.16, nod=-.2, turn=.25, tilt=.1, L=[-.11, 1.0, .12], R=[.11, 1.0, .12], poleL=[-.6, -.6, .7], poleR=[.6, -.6, .7])
        else:
            rise('rise', .9, .5, footL=up['footL'], footR=up['footR'])
    stand('brow', .8, .2, nod=.04, tilt=-.12, lean=.05, R=[.07, 1.5, -.17], poleR=[1, -.6, 0])
    stand('brow', .7, .3, nod=-.04, tilt=.08, lean=.02, R=[-.08, 1.51, -.16], poleR=[1, -.6, 0])
    stand('rest', .9, 1.2, hips=[.05, .85, 0], L=[-.21, .96, .02], R=[.21, .96, .02], poleL=[-1, 0, .3], poleR=[1, 0, .3], look=.6, turn=.18, nod=0)
    stand('rest', .8, 1.0, hips=[-.04, .85, 0], L=[-.21, .96, .02], R=[.21, .96, .02], poleL=[-1, 0, .3], poleR=[1, 0, .3], look=-.2, turn=-.05, nod=.08)
    for i in (2, 1, 0):
        take_crate(i, highs[i])
        put_floor(1 if i == 0 else 0)
        rise('rise', .85, .35, footL=up['footL'], footR=up['footR'])
    stand('look', .9, 1.4, hips=[.04, .855, 0], look=.7, turn=.22, nod=-.02, lean=.04)
    return loop


s = stoop()
write('stoop', dict(splay=.14, lean=.08, nod=.1, L=[-.2, .9, -.12], R=[.2, .9, -.12], hips=[0, .855, 0], footL=[-.15, .09, .03], footR=[.15, .09, -.03]),
      s.poses, s.steps, turns=True)


# ---- The two men by the ladder ----
# They talk and pass a delivery slip; then the younger climbs to see to the hung bundle while the elder holds
# the ladder. Shop metres are turned into each man's own space, from where he stands and the way he faces.
def own(origin, yaw):
    def point(x, z):
        dx, dz = x - origin[0], z - origin[1]
        return [round(dx * cos(yaw) - dz * sin(yaw), 3), round(dx * sin(yaw) + dz * cos(yaw), 3)]
    return point


def turned(x, z, h):
    return x * cos(h) + z * sin(h), -x * sin(h) + z * cos(h)


def stance(at, h, y=.855, **pose):
    """Standing with the middle of the feet at a point of his own space, facing h from where he began."""
    def foot(x, z):
        dx, dz = turned(x, z, h)
        return [round(at[0] + dx, 3), .09, round(at[1] + dz, 3)]

    def hand(x, up, z):
        dx, dz = turned(x, z, h)
        return [round(at[0] + dx, 3), up, round(at[1] + dz, 3)]
    made = dict(hips=[at[0], y, at[1]], heading=h, footL=foot(-.12, .02), footR=foot(.12, -.04),
                L=hand(-.21, .84, -.03), R=hand(.21, .84, -.03), lean=.03, nod=.05)
    made.update(pose)
    return made


def walk(loop, a, b, h0, h1, steps, lead, names='walk'):
    """Weight over one foot, then steps that turn from h0 to h1 on the way from a to b."""
    mix = lambda p, q, s: [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]
    first = stance(a, h0)
    feet = dict(L=first['footL'], R=first['footR'])
    other = dict(L='R', R='L')
    foot = lead
    over = feet[other[foot]]
    loop.add(names, .4, 0, **{**stance(a, h0), 'hips': [round((a[0] + over[0]) / 2, 3), .84, round((a[1] + over[2]) / 2, 3)],
                             'look': max(-.9, min(.9, h1 - h0))})
    for i in range(1, steps + 2):
        s = min(1, i / steps)
        h = round(h0 + (h1 - h0) * s, 3)
        goal = stance(mix(a, b, s), h)
        feet[foot] = goal['foot' + foot]
        still = feet[other[foot]]
        hips = [round((feet[foot][0] * .6 + still[0] * .4), 3), .835 if i <= steps else .855, round(feet[foot][2] * .6 + still[2] * .4, 3)]
        if i > steps:
            hips = goal['hips']
        swing = .07 if foot == 'L' else -.07
        arm = lambda side, fwd: [round(v, 3) for v in (hips[0] + turned((-.21 if side == 'L' else .21), fwd, h)[0], .85,
                                                       hips[2] + turned((-.21 if side == 'L' else .21), fwd, h)[1])]
        loop.add(names, round(.5 + .14 * abs(h1 - h0) / steps, 2), 0, hips=hips, heading=h, footL=list(feet['L']), footR=list(feet['R']),
                 yawL=h if foot == 'L' or i > steps else round(h - (h1 - h0) / steps * .5, 3),
                 yawR=h if foot == 'R' or i > steps else round(h - (h1 - h0) / steps * .5, 3),
                 lean=.07, nod=.16 if i <= steps else .05,
                 L=arm('L', swing if i <= steps else -.03), R=arm('R', -swing if i <= steps else -.03))
        foot = other[foot]


BY = dict(splay=.12, lean=.02, nod=.02, hips=[0, .855, 0], footL=[-.12, .09, .02], footR=[.12, .09, -.04], L=[-.2, .84, -.03], R=[.2, .84, -.03])
ELBOWS = dict(poleL=[-1, 0, .3], poleR=[1, 0, .3])
HANDS = dict(
    rest=dict(lean=.02, nod=.02), open=dict(lean=.06, turn=.15, L=[-.3, 1.08, -.3], R=[.3, 1.04, -.28]),
    point=dict(lean=0, turn=.05, nod=-.04, R=[.28, 1.2, -.36]), chop=dict(lean=.08, turn=.1, nod=.06, L=[-.16, 1.04, -.32], R=[.16, 1.12, -.32]),
    hips=dict(lean=-.04, tilt=-.08, L=[-.2, .96, .02], R=[.2, .96, .02], **ELBOWS), nod=dict(lean=.08, nod=.22, L=[-.04, .93, -.2], R=[.04, .93, -.2]),
    chin=dict(lean=.04, nod=.12, tilt=.1, L=[-.03, 1.06, -.28], R=[.06, 1.36, -.23]), arms=dict(lean=-.02, L=[-.05, .94, -.2], R=[.05, .94, -.2]),
    laugh=dict(lean=-.08, nod=-.08, L=[-.18, 1.0, -.22], R=[.24, .92, -.1]))


def talk(loop, name, travel, hold, look, **change):
    pose = {**BY, **HANDS.get(name, {}), 'look': look, **change}
    for key in ('rig',):
        pose.pop(key, None)
    loop.add(name, travel, hold, **pose)


def together(first, second):
    """Pads the shorter so that both men come round at the same moment."""
    total = lambda x: sum(t + h for _, t, h, _ in x.steps)
    long = max(total(first), total(second))
    for x in (first, second):
        x.steps[-1][2] = round(x.steps[-1][2] + long - total(x), 3)


def porter():
    loop, L = Loop(), .63
    origin = (-.82, -3.3)
    p = own(origin, -1.5)
    for name, travel, hold, look in [('open', 1.2, 1.8, .65), ('chop', .9, 1.6, .65), ('point', 1.1, 2.4, .5), ('open', 1.0, 1.4, .65), ('rest', 1.2, 1.0, .6),
                                     ('arms', 1.2, 2.8, .65), ('nod', .7, .8, .65), ('nod', .8, 1.0, .65), ('chin', 1.3, 2.6, .4), ('rest', .6, 1.8, .6)]:
        talk(loop, name, travel, hold, look)
    talk(loop, 'fetch', 1.0, .4, .4, nod=.28, L=[-.14, .9, -.06], turn=-.05)
    talk(loop, 'offer', 1.2, .8, .6, lean=.07, turn=.14, nod=.1, L=[-.175, 1.1, -.21])
    talk(loop, 'wait', 1.2, 3.0, .6, nod=.08, L=[-.2, .9, -.04], R=[.25, 1.04, -.28])
    talk(loop, 'back', 1.1, .8, .6, lean=.07, turn=.14, nod=.1, L=[-.175, 1.1, -.21])
    talk(loop, 'stow', 1.1, .4, .5, nod=.24, L=[-.14, .9, -.06])
    talk(loop, 'laugh', 1.1, 1.8, .5)
    talk(loop, 'nod', 1.3, 1.6, .65)
    talk(loop, 'hips', 1.2, 2.0, .6)
    # "That bundle wants seeing to": a look up and a hand towards it.
    talk(loop, 'open', .9, .9, -.7, nod=-.3, turn=-.2, L=[-.2, .84, -.03], R=[.34, 1.42, -.2])
    near = p(-.74, -2.77)
    face_z, face_x = -1.64, -3.21
    walk(loop, [0, 0], p(-.79, -3.05), 0, face_z, 2, 'R')
    walk(loop, p(-.79, -3.05), near, face_z, face_x, 2, 'R')
    rail = lambda y: -.98 - .4 * y / 2.2

    def climb(name, travel, hold, hips, left, right, hands, **body):
        """hips (x, y, z) and ankles (x, y, z) in shop metres; hands: heights on the two side rails."""
        def shop(q):
            x, z = p(q[0], q[2])
            return [x, q[1], z]
        grips = dict(L=shop([rail(hands[0]) + .02, hands[0], -2.57]), R=shop([rail(hands[1]) + .02, hands[1], -2.93]))
        pose = dict(hips=shop(hips), footL=shop(left), footR=shop(right), heading=face_x, splay=.34, lean=.1, nod=.1, **grips)
        pose.update({k: (shop(v) if k in 'LR' else v) for k, v in body.items()})
        loop.add(name, travel, hold, **pose)

    floorL, floorR = [-.76, .09, -2.65], [-.76, .09, -2.87]
    one, two = .417, .727
    l1, r1, r2 = [-.93, one, -2.65], [-.93, one, -2.86], [-.985, two, -2.86]
    climb('mount', .8, .5, [-.72, .845, -2.76], floorL, floorR, (1.2, 1.12), lean=.12, nod=-.3)
    climb('shift', .4, 0, [-.76, .85, -2.82], floorL, floorR, (1.3, 1.12), lean=.14, nod=.3)
    climb('step1', .65, .1, [-.77, .9, -2.82], l1, floorR, (1.3, 1.22), lean=.2, nod=.34)
    climb('push1', .7, 0, [-.86, 1.09, -2.73], l1, floorR, (1.42, 1.32), lean=.16, nod=.05)
    climb('step2', .6, .35, [-.85, 1.16, -2.8], l1, r1, (1.42, 1.32), lean=.08, nod=-.2)
    climb('step3', .7, .1, [-.87, 1.17, -2.74], l1, r2, (1.42, 1.36), lean=.14, nod=.25)
    climb('push2', .7, .2, [-.89, 1.21, -2.84], l1, r2, (1.45, 1.4), lean=.06, nod=-.1)
    bundle = [-.97, 1.6, -2.66]
    climb('reach', .9, .5, [-.89, 1.22, -2.83], l1, r2, (1.45, 1.4), lean=.02, nod=-.12, look=.55, turn=.18, L=bundle)
    for i in range(2):
        climb('feel', .5, .35, [-.89, 1.23 - .01 * i, -2.83], l1, r2, (1.45, 1.4), lean=.03, nod=-.08 + .1 * i, look=.6, turn=.22, tilt=.08, L=bundle)
    climb('hail', .7, .9, [-.88, 1.2, -2.83], l1, r2, (1.45, 1.4), lean=.08, nod=.42, look=-.75, turn=-.15)
    climb('leave', .7, .2, [-.87, 1.19, -2.81], l1, r2, (1.42, 1.36), lean=.1, nod=.3)
    climb('down1', .75, .15, [-.87, 1.15, -2.73], l1, r1, (1.42, 1.3), lean=.12, nod=.4)
    climb('down2', .75, .05, [-.82, .95, -2.83], l1, floorR, (1.35, 1.2), lean=.2, nod=.45)
    climb('down3', .7, .2, [-.75, .845, -2.76], floorL, floorR, (1.2, 1.12), lean=.1, nod=.2)
    climb('release', .6, .5, [-.73, .85, -2.76], floorL, floorR, (1.2, 1.12), lean=.0, nod=-.3)
    walk(loop, near, p(-.79, -3.05), face_x, face_z, 2, 'L', 'return')
    walk(loop, p(-.79, -3.05), [0, 0], face_z, 0, 2, 'L', 'return')
    talk(loop, 'nod', .8, .8, .65)
    return loop


def elder():
    loop = Loop()
    origin = (-.42, -3.68)
    p = own(origin, 2.8)
    for name, travel, hold, look in [('arms', 1.2, 2.8, .65), ('nod', .7, .8, .65), ('nod', .8, 1.0, .65), ('chin', 1.3, 2.6, .4), ('rest', .6, 1.8, .6),
                                     ('open', 1.2, 1.8, .65), ('chop', .9, 1.6, .65), ('point', 1.1, 2.4, .5), ('open', 1.0, 1.4, .65), ('rest', 1.2, 1.0, .6)]:
        talk(loop, name, travel, hold, -look, **({'turn': -HANDS[name]['turn']} if 'turn' in HANDS.get(name, {}) else {}))
    talk(loop, 'fetch', 1.0, .4, -.55, nod=.18)
    talk(loop, 'offer', 1.2, .8, -.6, lean=.07, turn=-.12, nod=.14, R=[.12, 1.1, -.25])
    talk(loop, 'wait', 1.2, 3.0, -.05, lean=.06, nod=.46, L=[-.07, 1.12, -.27], R=[.07, 1.12, -.27])
    talk(loop, 'back', 1.1, .8, -.6, lean=.07, turn=-.12, nod=0, R=[.12, 1.1, -.25])
    talk(loop, 'stow', 1.1, .4, -.6, nod=0)
    talk(loop, 'laugh', 1.1, 1.8, -.5)
    talk(loop, 'hips', 1.3, 1.6, -.6, tilt=.08)
    talk(loop, 'chin', 1.2, 2.0, -.4)
    talk(loop, 'nod', .9, 2.6, -.8, nod=-.2)
    # He follows once the other is at the ladder: round to its side, a shoe to its foot and both hands on the rail.
    mid, post = p(-.78, -3.44), p(-1.11, -3.2)
    way, face = -.6, .34
    walk(loop, [0, 0], mid, 0, way, 2, 'R', 'fetching')
    walk(loop, mid, post, way, face, 2, 'R', 'fetching')

    def shop(x, y, z):
        a, b = p(x, z)
        return [a, y, b]
    rail = lambda y: -.98 - .4 * y / 2.2
    brace = dict(hips=shop(-1.1, .835, -3.17), footL=shop(-.99, .09, -3.05), footR=shop(-1.22, .09, -3.25), heading=face,
                 L=shop(rail(.95), .95, -2.97), R=shop(rail(1.22), 1.22, -2.97), splay=.3)
    loop.add('steady', .8, 1.6, **brace, lean=.2, nod=-.38, look=.1)
    loop.add('steady', .6, 1.8, **{**brace, 'hips': shop(-1.08, .825, -3.16)}, lean=.24, nod=-.46, look=.0, tilt=.08)
    loop.add('steady', .8, 2.0, **{**brace, 'hips': shop(-1.12, .835, -3.18)}, lean=.18, nod=-.5, look=-.12, tilt=-.05)
    loop.add('steady', .7, 1.6, **brace, lean=.22, nod=-.4, look=.08)
    loop.add('steady', .8, 2.2, **{**brace, 'hips': shop(-1.09, .83, -3.16)}, lean=.2, nod=-.28, look=.15)
    loop.add('let', .7, .3, **stance(post, face), look=.4)
    walk(loop, post, mid, face, way, 2, 'L', 'returning')
    walk(loop, mid, [0, 0], way, 0, 2, 'L', 'returning')
    talk(loop, 'rest', .8, .8, -.6)
    return loop


first, second = porter(), elder()
together(first, second)
write('ladder-a', BY, first.poses, first.steps, turns=True, shift=.018)
write('ladder-b', BY, second.poses, second.steps, turns=True, shift=.016)
