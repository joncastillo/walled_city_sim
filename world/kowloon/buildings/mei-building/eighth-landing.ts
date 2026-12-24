// The 8/F landing: green oil dado under old limewash, quarry tiles, the wiring and water of two homes run up the
// walls, painted trade numbers, door papers and the earth god by the old resident's door. Room metres: x 0 to 3.35
// east, z 0 to 1.5 south. All inferred.
import * as T from 'three'
import { add, bar, block, broomAt, cord, doorFrame, finish, onWall, sandals, shrine } from './flat-kit'
import { doorCouplets, stamp } from './eighth-papers'
import type { Face } from './flat-shell'
import type { Shell } from './tenth-shell'

const north: Face = { from: [0, 0], to: [3.35, 0], seed: 811, holes: [{ u: [2.3, 3.2], h: [0, 2.05] }],
  marks: [{ kind: 'damp', u: 1.95, h: .5, w: .8, t: 1.0 }, { kind: 'soot', u: .9, h: 2.1, w: .7, t: .6 }, { kind: 'hands', u: 2.2, h: 1.15, w: .2, t: .6 }, { kind: 'rub', u: 1.2, h: .75, w: 1.6, t: .3 }] }
const east: Face = { from: [3.35, 0], to: [3.35, 1.5], seed: 812, holes: [{ u: [.35, 1.15], h: [.9, 2.15] }],
  marks: [{ kind: 'damp', u: .75, h: .55, w: 1.1, t: .7 }, { kind: 'damp', u: 1.3, h: 2.25, w: .5, t: .5 }] }
const south: Face = { from: [3.35, 1.5], to: [0, 1.5], seed: 813, holes: [{ u: [2.25, 3.1], h: [0, 2.05] }],
  marks: [{ kind: 'rub', u: 1.1, h: .7, w: 2, t: .35 }, { kind: 'damp', u: .35, h: .4, w: .7, t: .8 }, { kind: 'hands', u: 2.13, h: 1.15, w: .2, t: .6 }] }
const west: Face = { from: [0, 1.5], to: [0, 0], seed: 814, holes: [{ u: [.3, 1.15], h: [0, 2.05] }],
  marks: [{ kind: 'hands', u: 1.3, h: 1.1, w: .25, t: .6 }, { kind: 'soot', u: 1.35, h: .5, w: .3, t: .8 }] }

function fitOut(g: T.Group) {
  const n = onWall(g, north), e = onWall(g, east), s = onWall(g, south), w = onWall(g, west)
  const iron = finish('#3a342d', .5, .6), galvanised = finish('#777a72', .5, .65), lead = finish('#5d5a52', .6, .5)
  const black = finish('#1d1b18', .55), grey = finish('#8d8a7c', .6), board = finish('#4a3320', .6, 0, 'wood')
  const china = finish('#cfc8b0', .35, 0, 'china'), rust = finish('#6b3f22', .85, .3)

  doorFrame(n, 2.3, 3.2, 2.05, '#54594a')
  doorFrame(s, 2.25, 3.1, 2.05, '#6a3228', 'right')
  doorFrame(w, .3, 1.15, 2.05, '#4f6453', 'right')
  doorCouplets(w, .3, 1.15)

  // The meter board's feed: porcelain fuses on a board, cables up to the ceiling.
  block(n, [.95, 1.62, .012], [.46, .3, .022], board)
  for (const [i, x] of [.82, .95, 1.08].entries()) {
    block(n, [x, 1.6, .04], [.085, .12, .036], china)
    block(n, [x, 1.62, .062], [.05, .05, .012], black)
    cord(n, [[x, 1.66, .045], [x + .01, 1.95, .02], [x + .04 - i * .02, 2.2, .018], [x + .1, 2.44, .016]], .006, i === 1 ? grey : black)
    cord(n, [[x, 1.54, .045], [x - .02, 1.38, .03], [x - .3 + i * .05, 1.3, .018], [.45 + i * .02, 1.6, .016], [.4 + i * .025, 2.44, .016]], .0045, black)
  }
  // Two water risers in the corner by the stair door, strapped, rusting at the joints, one with a tap.
  for (const [x, r, m] of [[2.0, .019, galvanised], [2.09, .013, lead]] as const) {
    bar(n, [x, .0, .04], [x, 2.52, .04], r, m)
    for (const h of [.2, 1.15, 2.1]) block(n, [x, h, .025], [r * 2 + .034, .024, .05], iron)
    for (const h of [.62, 1.72]) bar(n, [x, h - .025, .04], [x, h + .025, .04], r + .006, rust)
  }
  bar(n, [2.0, .48, .04], [2.0, .48, .11], .011, galvanised)
  bar(n, [2.0, .49, .11], [2.0, .445, .115], .008, galvanised)
  bar(n, [1.975, .515, .085], [2.025, .515, .085], .005, rust)
  stamp(n, 0, 1.52, 1.45, .34)
  stamp(n, 4, .9, 1.05, .42)
  shrine(n, .24, 0)

  stamp(s, 1, 1.75, 1.55, .5)
  stamp(s, 3, .9, 1.78, .46)
  stamp(s, 2, .7, 1.22, .4)
  broomAt(s, .26)
  // A lidded rubbish pail and a folded stool leaning on the wall.
  const pail = finish('#6b3b30', .55)
  add(s, new T.CylinderGeometry(.105, .085, .3, 24), pail, [.8, .15, .13])
  add(s, new T.CylinderGeometry(.115, .115, .022, 24), pail, [.8, .31, .13])
  add(s, new T.SphereGeometry(.018, 10, 8), black, [.8, .332, .13])
  for (const x of [1.22, 1.46]) {
    bar(s, [x, .01, .15], [x, .6, .03], .011, iron)
    bar(s, [x, .01, .04], [x, .5, .075], .011, iron)
  }
  block(s, [1.34, .56, .055], [.3, .24, .022], board).rotation.x = -.2
  sandals(g, .66, 1.28, 1.45, '#8c4a5a')

  // The old resident's folding gate, pushed back to one side of the door.
  for (let i = 0; i < 5; i++) bar(w, [1.37 + i * .019, .03, .035 + (i % 2) * .022], [1.37 + i * .019, 2.0, .035 + (i % 2) * .022], .005, iron)
  for (const h of [.12, 1.02, 1.92]) block(w, [1.408, h, .046], [.1, .016, .04], rust)
  // Doormat, worn through in the middle.
  block(w, [.72, .008, .2], [.56, .012, .3], finish('#6b5a34', 1, 0, 'braid'))
  block(w, [.72, .0145, .19], [.24, .002, .13], finish('#4c4330', 1, 0, 'braid'))

  // A pot of spring onions under the window.
  const clay = finish('#8a4c32', .9, 0, 'china'), leaf = finish('#55702f', .7)
  add(e, new T.CylinderGeometry(.085, .062, .14, 20), clay, [.72, .07, .11])
  add(e, new T.TorusGeometry(.085, .009, 6, 24).rotateX(Math.PI / 2), clay, [.72, .14, .11])
  add(e, new T.CircleGeometry(.078, 20).rotateX(-Math.PI / 2), finish('#2b1f14', 1), [.72, .134, .11])
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = .012 + i % 4 * .014, x = .72 + Math.cos(a) * r, z = .11 + Math.sin(a) * r
    bar(e, [x, .13, z], [x + Math.cos(a) * .035, .25 + i % 5 * .022, z + Math.sin(a) * .025], .004, leaf, 5)
  }

  // Under the slab: the conduit and the neighbours' cables, clipped, one sagging.
  for (const [z, r, m] of [[.05, .012, grey], [.1, .006, black], [1.44, .007, black]] as const) bar(g, [0, 2.47, z], [3.35, 2.47, z], r, m)
  for (let x = .2; x < 3.3; x += .55) for (const z of [.075, 1.44]) block(g, [x, 2.49, z], [.018, .05, z < 1 ? .085 : .03], iron)
  cord(g, [[0, 2.46, .16], [.8, 2.36, .19], [1.7, 2.45, .15], [2.6, 2.38, .2], [3.33, 2.46, .14]], .0045, black)
  cord(g, [[1.3, 2.47, .1], [1.38, 2.4, .6], [1.34, 2.47, 1.43]], .004, black)
}

export const landingShell: Shell = {
  faces: [north, east, south, west],
  scheme: { upper: '#b8b296', dado: '#53685a', rail: 1.12, old: '#9a9c7c', render: '#76726a' },
  area: { size: [3.35, 1.5], rects: [[0, 3.35, 0, 1.5]] },
  floor: { kind: 'tiles', seed: 821, broken: 1, colours: ['#76503f', '#684536'], path: [[2.75, .05], [2.3, .7], [.7, .8], [2.3, .8], [2.65, 1.45]],
    spills: [[2, .15, .3, '#14100a'], [.3, .2, .35, '#2a1c0c'], [3.1, .8, .3, '#181810']] },
  leaks: [[2.9, .3, .45], [.8, 1.2, .35]], soot: [[.9, .15, .6], [.3, .2, .4]],
  switchTop: [0, 0], fitOut,
}
