// The west wall of the 4/F neighbour's flat, from the washroom box to the door corner: oil paint over old plaster,
// damp coming through from the washroom, a cement skirting, the wiring and what the family hangs there. It stands
// behind the shoe rack, the child's desk and the high shelf that rooms/neighbours-flat places. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { add, bag, block, broomAt, finish, hookRail, onWall, papers, photo, sheet, shirt, socket, switchRun } from './flat-kit'
import { height, wallFace, type Face, type Scheme } from './flat-shell'

const scheme: Scheme = { upper: '#c2bda3', dado: '#71877a', rail: .98, old: '#a9b0a0', render: '#857a67' }

// x is the wall, south the washroom box and north the corner by the door.
export function neighbourWestWall(parent: T.Object3D, x: number, south: number, north: number, floor: number) {
  const g = new T.Group()
  g.position.y = floor
  parent.add(g)
  // Looked at from inside the room, the wall runs from the washroom on the left to the door on the right.
  const long = south - north, at = (z: number) => south - z
  const face: Face = { from: [x, south], to: [x, north], seed: 417, marks: [
    // Water from the washroom creeps in low down and shows again under the slab.
    { kind: 'damp', u: .16, h: .3, w: .7, t: .75 }, { kind: 'damp', u: .1, h: 2.2, w: .34, t: .4 },
    // Heads and shoulders at the desk, school bags along the dado, and hands reaching for the switch.
    { kind: 'rub', u: at(.62), h: .86, w: .7, t: .24 }, { kind: 'rub', u: at(.1), h: .55, w: .62, t: .3 },
    { kind: 'hands', u: long - .12, h: 1.27, w: .24, t: .42 }, { kind: 'soot', u: long / 2, h: 2.42, w: 1.6, t: .3 },
  ] }
  wallFace(g, face, scheme)
  const w = onWall(g, face)

  skirting(w, long)
  lifted(w)

  // The washroom end: a broom in the angle, then a shirt and a marketing bag on iron hooks.
  broomAt(w, .22)
  const hooks = hookRail(w, .68, 1.62, .52, 3)
  shirt(w, hooks[0], '#8d97a0', .58)
  bag(w, hooks[2], '#7a4a3c')

  // Over the desk: the child's drawing and a family photograph, and a socket for the desk lamp.
  sheet(w, at(.77), 1.74, .22, .17, .045, papers.drawing, .02)
  photo(w, at(.42), 1.7, .19, .14, 3, -.02)
  socket(w, at(.33), .94)
  // The lamp's flex hangs from the socket to the table top.
  const flex = new T.CatmullRomCurve3([[at(.33), .92, .024], [at(.35), .82, .045], [at(.4), .75, .03], [at(.46), .752, .07]]
    .map(p => new T.Vector3(...p as [number, number, number])))
  add(w, new T.TubeGeometry(flex, 24, .0035, 6), finish('#2b241c', .6), [0, 0, 0])

  // A shop print above the shoes, and the switch within reach of the door.
  sheet(w, at(.02), 1.56, .42, .3, -.012, papers.scenery, .016)
  switchRun(w, long - .12, 1.3, height - .012)

  // Old nails, some still holding a loop of string.
  const nail = finish('#3a2a1e', .7, .5)
  for (const [u, y] of [[.36, 1.93], [1.2, 1.9], [1.58, 1.34], [1.93, 1.78], [long - .3, .72]]) {
    add(w, new T.CylinderGeometry(.0032, .0032, .026, 7).rotateX(Math.PI / 2 - .25), nail, [u, y, .01])
    add(w, new T.SphereGeometry(.0052, 8, 6), nail, [u, y + .0033, .023])
  }
  add(w, new T.TorusGeometry(.028, .0022, 5, 20).scale(.55, 1, 1), finish('#a88f62', .95), [1.2, 1.873, .016])

  g.traverse(o => { o.userData.excludeFromBake = true })
}

// A trowelled cement skirting, laid in lengths that never quite line up, knocked at the top and black at the foot.
function skirting(w: T.Object3D, long: number) {
  const r = random(418), cement = ['#6d685c', '#736e61', '#676256']
  const dirt = finish('#2a241c', 1)
  for (let u = 0, i = 0; u < long - .001; i++) {
    const run = Math.min(long - u, .28 + r() * .3), tall = .092 + r() * .016, deep = .012 + r() * .005
    block(w, [u + run / 2, tall / 2, deep / 2], [run - .002, tall, deep], finish(cement[i % 3], .92))
    block(w, [u + run / 2, .009, deep + .001], [run - .004, .018, .003], dirt)
    u += run
  }
}

// Paint curling away from the damp end, and the flakes it has already shed along the skirting.
function lifted(w: T.Object3D) {
  const r = random(419)
  const paint = new T.MeshStandardMaterial({ color: '#8b9a89', roughness: .7, side: T.DoubleSide })
  const chalk = new T.MeshStandardMaterial({ color: '#b9b29a', roughness: .95, side: T.DoubleSide })
  const flake = (wide: number, curl: number) => {
    const outline = new T.Shape()
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, far = wide * (.3 + r() * .25)
      if (i) outline.lineTo(Math.cos(a) * far, Math.sin(a) * far * .75)
      else outline.moveTo(far, 0)
    }
    const shape = new T.ShapeGeometry(outline), p = shape.attributes.position
    // Still stuck along the top, standing off the wall toward the bottom.
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(0, .5 - p.getY(i) / wide) ** 2 * curl)
    shape.computeVertexNormals()
    return shape
  }
  for (let i = 0; i < 16; i++) {
    const u = .07 + r() ** 1.6 * .42, y = .16 + r() * .56
    add(w, flake(.022 + r() * .04, .008 + r() * .012), y < .5 && i % 3 === 0 ? chalk : paint, [u, y, .001]).rotation.z = (r() - .5) * .8
  }
  for (let i = 0; i < 22; i++) {
    const chip = add(w, flake(.008 + r() * .022, .003), i % 3 ? paint : chalk, [.03 + r() * .55, .004 + r() * .002, .025 + r() * .09])
    chip.rotation.set(-Math.PI / 2, 0, r() * 6)
  }
}
