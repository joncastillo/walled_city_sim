// The household of three with the washing machine: faded blue oil paint under cream over an older pink, vinyl tiles
// laid by hand, a hose run from the machine to the washroom and water standing by it. Room metres: x 0 to 3.35
// east, z 0 to 3.86 south, with the washroom box in the south-west corner and a screen wall by the door. All
// inferred.
import * as T from 'three'
import { add, bag, broomAt, carton, cord, doorFrame, doorLeaf, finish, hat, hookRail, onWall, papers, photo, riceBin, sandals, sheet, shirt, shrine,
  socket, splashback, switchRun, thermos } from './flat-kit'
import type { Face } from './flat-shell'
import type { Shell } from './tenth-shell'
import { tenthWindow } from './tenth-window'

const north: Face = { from: [0, 0], to: [3.35, 0], seed: 111, holes: [{ u: [.28, 1.14], h: [0, 2.05] }],
  marks: [{ kind: 'rub', u: 2.4, h: 1.5, w: 1.7, t: .35 }, { kind: 'damp', u: 3.0, h: 2.3, w: .7, t: .45 }, { kind: 'hands', u: .18, h: 1.1, w: .2, t: .5 }] }
const screenWest: Face = { from: [1.27, 0], to: [1.27, 1.02], seed: 112, marks: [{ kind: 'hands', u: .9, h: 1.15, w: .25, t: .5 }] }
const screenEast: Face = { from: [1.34, 1.02], to: [1.34, 0], seed: 113, marks: [{ kind: 'rub', u: .6, h: .7, w: .8, t: .4 }] }
const screenEnd: Face = { from: [1.27, 1.02], to: [1.34, 1.02], seed: 114, marks: [{ kind: 'hands', u: .035, h: 1.2, w: .08, t: .7 }] }
const east: Face = { from: [3.35, 0], to: [3.35, 3.86], seed: 115, holes: [{ u: [1.38, 2.04], h: [1.45, 2.08] }],
  marks: [{ kind: 'grease', u: 1.6, h: 1.25, w: 1, t: .9 }, { kind: 'soot', u: 1.3, h: 2.2, w: .9, t: .7 }, { kind: 'damp', u: 1.75, h: 1.25, w: .7, t: .35 }] }
const south: Face = { from: [3.35, 3.86], to: [1.2, 3.86], seed: 116, holes: [{ u: [.4, 1.92], h: [1.68, 2.23] }],
  marks: [{ kind: 'rub', u: 1, h: .65, w: 1.7, t: .3 }, { kind: 'damp', u: 1.3, h: 1.4, w: 1, t: .55 }] }
const washEast: Face = { from: [1.2, 3.86], to: [1.2, 2.61], seed: 117, marks: [{ kind: 'damp', u: .6, h: .3, w: 1.1, t: .7 }] }
const washNorth: Face = { from: [1.2, 2.61], to: [0, 2.61], seed: 118, holes: [{ u: [.24, .96], h: [0, 2.05] }],
  marks: [{ kind: 'damp', u: .12, h: .25, w: .3, t: .6 }, { kind: 'hands', u: 1.06, h: 1.1, w: .2, t: .4 }] }
const west: Face = { from: [0, 2.61], to: [0, 0], seed: 119,
  marks: [{ kind: 'rub', u: 1.1, h: .7, w: 1.1, t: .35 }, { kind: 'hands', u: 2.3, h: 1.2, w: .35, t: .6 }, { kind: 'damp', u: .3, h: .3, w: .6, t: .6 }] }

function fitOut(g: T.Group) {
  const n = onWall(g, north), sw = onWall(g, screenWest), e = onWall(g, east), s = onWall(g, south), we = onWall(g, washEast),
    wn = onWall(g, washNorth), w = onWall(g, west)

  // North: the front door, and the prints over the slung bed.
  doorFrame(n, .28, 1.14, 2.05, '#6a3b30')
  // The same door, standing open into the room: its painted inner face.
  doorLeaf(onWall(g, { from: [.357, .82], to: [.357, 0] }), 0, .82, 2.04, '#8a5a48')
  sheet(n, 1.75, 1.93, .42, .3, -.02, papers.scenery, .02)
  photo(n, 2.2, 1.9, .2, .15, 3, .02)
  photo(n, 2.47, 1.97, .11, .15, 1, -.02)
  sheet(n, 2.86, 1.82, .2, .27, .05, papers.drawing, .03)
  for (const [u, turn, seed] of [[1.7, -.02, 9], [2.16, .025, 10], [2.66, -.03, 11], [3.1, .02, 12]] as const) sheet(n, u, .9, .44, .56, turn, papers.newsprint(seed), .025)

  // The screen: the red diamond facing whoever comes in, the earth god at its foot.
  sheet(sw, .5, 1.6, .26, .26, Math.PI / 4, papers.fortune, 0)
  shrine(sw, .62, 0)
  switchRun(sw, .9, 1.3, 2.52)

  // East: stove tiles under the window, the calendar by the drawers.
  splashback(e, .92, 2.08, .76, 1.4, 23)
  tenthWindow(e, { u: [1.38, 2.04], h: [1.45, 2.08], cloth: ['#3f6478', '#d9cfae'], paint: '#8a8a72', hinge: 'right', seed: 1057 })
  sheet(e, 3.2, 1.62, .22, .34, -.015, papers.calendar)
  socket(e, 2.98, .98)
  const hooks = hookRail(e, 3.6, 1.74, .34, 2)
  bag(e, hooks[0], '#8a4a58')
  bag(e, hooks[1], '#5a6a3c')

  // South: the window over the bunk.
  tenthWindow(s, { u: [.4, 1.92], h: [1.68, 2.23], cloth: ['#56704a', '#e0d2a8'], paint: '#8a8a72', hinge: 'left', seed: 1063 })
  for (const [u, turn, seed] of [[.45, .02, 13], [.93, -.03, 14], [1.4, .015, 15]] as const) sheet(s, u, .9, .45, .56, turn, papers.newsprint(seed), .025)

  // The washroom box: its door, the hat by it, and a broom behind.
  doorFrame(wn, .24, .96, 2.05, '#5d6b58', 'none')
  hat(wn, 1.08, 1.72)
  broomAt(we, 1.1)

  // West: the coats by the door and the household's papers.
  const coats = hookRail(w, 2.14, 1.7, .66, 3)
  shirt(w, coats[0], '#3f5468', .66)
  shirt(w, coats[2], '#7a6a50', .6)
  bag(w, coats[1], '#a58d5c')
  sheet(w, 1.05, 1.62, .1, .66, .005, papers.couplet('出入平安'), 0)
  sheet(w, .42, 1.55, .3, .22, .04, papers.award)

  // Shoes inside the door, rice and what will not fit the drawers.
  sandals(g, .52, 1.02, .1, '#2f5d74')
  sandals(g, .86, .92, -.25, '#a4484a')
  riceBin(g, 3.13, 3.12)
  thermos(g, 3.14, 0, 2.02, '#2f6a58')
  carton(g, [.24, 0, .98], [.4, .26, .3], Math.PI / 2 + .08)
  carton(g, [.24, .262, .98], [.3, .18, .24], Math.PI / 2 - .12)
  // The machine's drain hose to the washroom, its lead to the socket, and the wet it leaves.
  const hose = finish('#6f7b78', .4)
  cord(g, [[1.4, .34, 2.82], [1.3, .1, 2.84], [1.22, .022, 2.66], [1.0, .02, 2.48], [.74, .02, 2.5], [.66, .022, 2.72], [.64, .012, 2.95]], .019, hose)
  cord(g, [[1.82, .7, 2.82], [2.05, .03, 2.9], [2.5, .012, 3.0], [3.1, .012, 2.98], [3.33, .2, 2.99], [3.342, .98, 2.98]], .006, finish('#2a2622', .5))
  const wet = new T.MeshStandardMaterial({ color: '#241c12', roughness: .06, metalness: .1, transparent: true, opacity: .42, depthWrite: false })
  for (const [x, z, r] of [[1.14, 2.55, .2], [.98, 2.42, .12], [1.28, 2.3, .07], [.7, 2.56, .09]]) {
    const shape = new T.CircleGeometry(r, 36), at = shape.attributes.position
    for (let i = 1; i < at.count; i++) {
      const a = Math.atan2(at.getY(i), at.getX(i)), k = 1 + .25 * Math.sin(a * 3 + x * 9) + .14 * Math.sin(a * 7 + z * 5)
      at.setXY(i, at.getX(i) * k, at.getY(i) * k)
    }
    add(g, shape.rotateX(-Math.PI / 2), wet, [x, .006 + r * .002, z])
  }
}

export const washShell: Shell = {
  faces: [north, screenWest, screenEast, screenEnd, east, south, washEast, washNorth, west],
  scheme: { upper: '#c9c0a2', dado: '#557884', rail: 1.08, old: '#c4948a', render: '#8d887c' },
  area: { size: [3.35, 3.86], rects: [[0, 3.35, 0, 2.61], [1.2, 3.35, 2.61, 3.86]] },
  floor: { kind: 'tiles', seed: 211, colours: ['#5f7a6c', '#a5a083'], path: [[.7, .1], [.85, 1.4], [2.4, 1.6], [.9, 1.6], [.6, 2.6]],
    spills: [[1.15, 2.45, .45, '#14201c'], [1.6, 1.25, .35, '#1c2420'], [2.95, 1.6, .4, '#2c1a06']] },
  leaks: [[2.9, .4, .5], [1.6, 3.4, .45]], soot: [[3.05, 1.55, .85]],
  switchTop: [1.25, .9], fitOut,
}
