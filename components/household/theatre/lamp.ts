// A broad surgical lamp on a jointed, spring-balanced arm from the ceiling, as the section drawing shows. The dome
// hangs over the origin, the ceiling plate .55 m to -x, heights above the floor built in.
import * as T from 'three'
import { glow } from '../../../engine/objects'
import { material, Parts, type XYZ } from '../../props/parts'
import { dull, enamel, rubber, rust, steel } from './finishes'

// The bowl is seen from below, and catches some of its own bulbs' light.
const mirror = () => material('or-mirror', () => new T.MeshStandardMaterial({ color: '#cfd2c8', roughness: .28, metalness: .35, side: T.DoubleSide, flatShading: true, emissive: '#3a372c' }))
const bulb = () => material('or-bulb', () => glow('#fff0d0', 1.1))

function spring(p: Parts, from: XYZ, to: XYZ, r: number) {
  const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a)
  const side = new T.Vector3(0, 0, 1), up = side.clone().cross(along).normalize()
  p.cord(dull(), Array.from({ length: 101 }, (_, i): XYZ => {
    const t = i / 100, turn = t * Math.PI * 2 * 16, wound = t > .08 && t < .92 ? r : .001
    return a.clone().addScaledVector(along, t).addScaledVector(up, Math.cos(turn) * wound).addScaledVector(side, Math.sin(turn) * wound).toArray()
  }), .0022)
}
function joint(p: Parts, at: XYZ, r: number) {
  p.add(enamel('#a9ada3'), new T.CylinderGeometry(r, r, .07, 24).rotateX(Math.PI / 2), at)
  for (const s of [-1, 1]) {
    p.add(steel(), new T.CylinderGeometry(r * .45, r * .55, .016, 16).rotateX(s * Math.PI / 2), [at[0], at[1], at[2] + s * .042])
    for (let i = 0; i < 8; i++) p.ball(rubber(), [.01, .01, .012], [at[0] + Math.cos(i * .785) * r * .46, at[1] + Math.sin(i * .785) * r * .46, at[2] + s * .046], 6)
  }
}

export function lamp() {
  const p = new Parts()
  // Ceiling plate, bolted through, with the drop tube and its swivel.
  p.add(enamel('#a9ada3'), new T.CylinderGeometry(.09, .09, .022, 24), [-.55, 2.709, 0])
  for (let i = 0; i < 4; i++) p.ball(rust(), [.016, .01, .016], [-.55 + Math.cos(i * 1.57 + .8) * .065, 2.697, Math.sin(i * 1.57 + .8) * .065], 8)
  p.bar(enamel('#a9ada3'), [-.55, 2.7, 0], [-.55, 2.4, 0], .028)
  p.add(steel(), new T.TorusGeometry(.03, .008, 8, 24).rotateX(Math.PI / 2), [-.55, 2.47, 0])
  joint(p, [-.55, 2.4, 0], .045)
  // Two parallel tubes to each reach, with a spring between.
  for (const [from, to] of [[[-.55, 2.4, 0], [-.3, 2.03, 0]], [[-.3, 2.03, 0], [-.02, 2.16, 0]]] as [XYZ, XYZ][]) {
    for (const s of [-1, 1]) p.bar(enamel('#c6c8bc'), [from[0], from[1] + s * .028, from[2] + .022], [to[0], to[1] + s * .028, to[2] + .022], .012)
    p.bar(enamel('#c6c8bc'), [from[0], from[1], -.026], [to[0], to[1], -.026], .016)
    spring(p, [from[0] + (to[0] - from[0]) * .12, from[1] + (to[1] - from[1]) * .12 + .055, 0], [from[0] + (to[0] - from[0]) * .85, from[1] + (to[1] - from[1]) * .85 + .05, 0], .013)
  }
  joint(p, [-.3, 2.03, 0], .058)
  joint(p, [-.02, 2.16, 0], .036)
  p.bar(steel(), [-.01, 2.15, 0], [0, 2.02, 0], .017)
  // The black flex looped along the arm.
  p.cord(rubber(), [[-.6, 2.72, -.05], [-.58, 2.45, -.06], [-.42, 2.16, -.07], [-.3, 1.93, -.06], [-.18, 2.04, -.055], [-.05, 2.13, -.04], [-.01, 2.02, -.02]], .006)

  // The head: a deep enamel dome, rolled steel rim, mirrored bowl with a ring of bulbs and a sterile handle.
  p.turned(enamel(), [[.345, 1.842], [.34, 1.865], [.31, 1.9], [.26, 1.945], [.18, 1.985], [.09, 2.005], [.05, 2.012], [.045, 2.035], [0, 2.04]], [0, 0, 0], 48)
  p.add(dull(), new T.TorusGeometry(.345, .012, 10, 64).rotateX(Math.PI / 2), [0, 1.843, 0])
  p.add(rubber(), new T.TorusGeometry(.358, .006, 8, 64).rotateX(Math.PI / 2), [0, 1.843, 0])
  for (let i = 0; i < 10; i++) p.box(rubber(), [.03, .004, .007], [Math.cos(2.4 + i * .1) * .2, 1.977 - (i % 2) * .002, Math.sin(2.4 + i * .1) * .2], .001)
  const bowl = new T.LatheGeometry([[.335, 0], [.24, .045], [.12, .085], [.001, .1]].map(([x, y]) => new T.Vector2(x, y)), 24).toNonIndexed()
  // Facets: each flat of the mirror takes the light on its own.
  bowl.computeVertexNormals()
  p.add(mirror(), bowl, [0, 1.842, 0])
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a) * .15, z = Math.sin(a) * .15
    p.add(steel(), new T.CylinderGeometry(.035, .042, .025, 20), [x, 1.905, z])
    p.ball(bulb(), [.046, .036, .046], [x, 1.888, z], 14)
  }
  p.bar(steel(), [0, 1.94, 0], [0, 1.8, 0], .011)
  p.turned(rubber(), [[0, 0], [.02, .004], [.026, .016], [.014, .03], [.012, .05]], [0, 1.75, 0])
  // Yoke over the dome with a knob each side to set its tilt.
  p.cord(enamel('#c6c8bc'), [[0, 1.93, -.315], [0, 2.02, -.2], [0, 2.055, 0], [0, 2.02, .2], [0, 1.93, .315]], .013)
  for (const s of [-1, 1]) p.add(rubber(), new T.CylinderGeometry(.026, .026, .022, 16).rotateX(Math.PI / 2), [0, 1.925, s * .328])
  return p.group()
}
