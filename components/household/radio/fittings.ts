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

// A leather wrist strap between two lugs, sagging onto the top of the case.
export function strap(g: T.Group, width: number, top: number) {
  for (const s of [-1, 1]) box(g, [s * width / 2, top + .004, 0], [.012, .012, .016], bright())
  const points: [number, number, number][] = [[-width / 2, top + .007, 0], [-width * .32, top + .024, .004], [0, top + .028, .006], [width * .32, top + .024, .004], [width / 2, top + .007, 0]]
  for (const z of [-.004, .004]) wire(g, points.map(([x, y, at]) => [x, y, at + z] as [number, number, number]), .0042, '#4a3222')
}

// The same three fittings put away, as sets stand in stock: the aerial pushed home, the strap and handle let fall.
export function stowedAerial(g: T.Group, x: number, y: number, z: number, length: number) {
  rod(g, [x, y, z], [x - .012, y, z], .0055, bright(), 8)
  rod(g, [x, y, z], [x - length, y, z], .003, bright(), 8)
  rod(g, [x - length, y, z], [x - length - .008, y, z], .0034, bright(), 8)
}

export function stowedStrap(g: T.Group, width: number, top: number) {
  for (const s of [-1, 1]) box(g, [s * width / 2, top + .002, 0], [.012, .006, .016], bright())
  wire(g, [[-width / 2, top + .0045, 0], [-width * .3, top + .004, -.022], [width * .08, top + .004, -.012], [width * .32, top + .004, -.024], [width / 2, top + .0045, 0]], .0038, '#4a3222')
}

export function stowedHandle(g: T.Group, width: number, top: number, reach: number, color: string) {
  const y = top + .0055
  wire(g, [[-width / 2, y, 0], [-width / 2, y, -reach * .8], [-width / 2 + .018, y, -reach], [width / 2 - .018, y, -reach], [width / 2, y, -reach * .8], [width / 2, y, 0]], .0045, color)
  for (const s of [-1, 1]) box(g, [s * width / 2, top + .002, 0], [.02, .006, .022], bright())
}

// A square moulded carrying handle with a grip.
export function handle(g: T.Group, width: number, top: number, rise: number, color: string) {
  wire(g, [[-width / 2, top - .008, 0], [-width / 2, top + rise * .8, 0], [-width / 2 + .018, top + rise, 0], [width / 2 - .018, top + rise, 0], [width / 2, top + rise * .8, 0], [width / 2, top - .008, 0]], .006, color)
  rod(g, [-width * .24, top + rise, 0], [width * .24, top + rise, 0], .0105, dark, 12)
  for (const s of [-1, 1]) box(g, [s * width / 2, top + .002, 0], [.02, .008, .022], bright())
}

// Piano keys along the top of a recorder, one of them held down.
export function keys(g: T.Group, x: number, y: number, z: number, count: number) {
  box(g, [x + .06, y + .001, z + .022], [count * .022 + .008, .004, .036], dark)
  for (let i = 0; i < count; i++) box(g, [x + .005 + i * .022, y + (i === 2 ? .003 : .007), z + .024], [.019, .008, .03], i === count - 1 ? '#a53022' : bright())
}
