import * as T from 'three'
import { box, rod, wire } from '../../../engine/objects'
import { metal } from './face'

const dark = '#1b1a17'
const bright = () => metal()

// A knurled knob on a skirt, with its pointer turned by `turn`.
export function knob(g: T.Group, x: number, y: number, front: number, radius: number, turn: number, cap = '#e4e2da') {
  rod(g, [x, y, front], [x, y, front + .004], radius * 1.22, dark, 20)
  const top = new T.Mesh(new T.CylinderGeometry(radius, radius * 1.06, .012, 22, 1), metal(cap, .34))
  top.rotation.x = Math.PI / 2
  top.position.set(x, y, front + .01)
  g.add(top)
  box(g, [x + Math.sin(turn) * radius * .5, y + Math.cos(turn) * radius * .5, front + .0163], [radius * .14, radius * .75, .001], dark).rotation.z = -turn
}

// A telescopic aerial: swivel, three thinning lengths and a ball tip. lean is the angle from upright.
export function aerial(g: T.Group, x: number, y: number, z: number, lean: number, length: number) {
  const at = (t: number): [number, number, number] => [x + Math.sin(lean) * length * t, y + .008 + Math.cos(lean) * length * t, z]
  rod(g, [x, y, z], at(0), .0055, bright(), 8)
  rod(g, at(0), at(.4), .003, bright(), 8)
  rod(g, at(.4), at(.72), .0022, bright(), 8)
  rod(g, at(.72), at(1), .0015, bright(), 6)
  rod(g, at(1), at(1.025), .0034, bright(), 8)
}

// A leather wrist strap between two lugs, sagging onto the top of the case. flat lays it down on the top,
// as it lies when something is stood on the set.
export function strap(g: T.Group, width: number, top: number, flat = false) {
  for (const s of [-1, 1]) box(g, [s * width / 2, top + .004, 0], [.012, .012, .016], bright())
  const up = flat ? 0 : 1, out = flat ? 2.6 : 1
  const points: [number, number, number][] = [[-width / 2, top + .007, 0], [-width * .32, top + .007 + .017 * up, .004 * out], [0, top + .007 + .021 * up, .006 * out], [width * .32, top + .007 + .017 * up, .004 * out], [width / 2, top + .007, 0]]
  for (const z of [-.004, .004]) wire(g, points.map(([x, y, at]) => [x, y, at + z] as [number, number, number]), .0042, '#4a3222')
}

// A square moulded carrying handle with a grip. folded swings it back to lie on the top of the case.
export function handle(g: T.Group, width: number, top: number, rise: number, color: string, folded = false) {
  const at = (x: number, up: number): [number, number, number] => folded ? [x, top + .004, -Math.max(up, 0)] : [x, top + up, 0]
  wire(g, [at(-width / 2, -.008), at(-width / 2, rise * .8), at(-width / 2 + .018, rise), at(width / 2 - .018, rise), at(width / 2, rise * .8), at(width / 2, -.008)], .006, color)
  rod(g, at(-width * .24, rise), at(width * .24, rise), .0105, dark, 12)
  for (const s of [-1, 1]) box(g, [s * width / 2, top + .002, 0], [.02, .008, .022], bright())
}

// Piano keys along the top of a recorder, one of them held down.
export function keys(g: T.Group, x: number, y: number, z: number, count: number) {
  box(g, [x + .06, y + .001, z + .022], [count * .022 + .008, .004, .036], dark)
  for (let i = 0; i < count; i++) box(g, [x + .005 + i * .022, y + (i === 2 ? .003 : .007), z + .024], [.019, .008, .03], i === count - 1 ? '#a53022' : bright())
}
