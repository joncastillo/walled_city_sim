import * as T from 'three'
import { aged } from '../../../materials/oxidation'
import { rod, type XYZ } from '../../../engine/objects'

// Joints, clips and valves for services, in metres. Each takes the pipe's centre, its axis and its radius.
type Axis = 'x' | 'y' | 'z'

function frame(o: T.Object3D, at: XYZ, axis: Axis) {
  const g = new T.Group()
  g.position.set(...at)
  if (axis === 'x') g.rotation.z = -Math.PI / 2
  if (axis === 'z') g.rotation.x = Math.PI / 2
  o.add(g)
  return g
}
const iron = () => aged('#6f685a'), rust = () => aged('#75462a'), zinc = () => aged('#8f9289')

// A screwed coupling: a sleeve with a band at each mouth.
export function coupling(o: T.Object3D, at: XYZ, axis: Axis, radius: number, material: T.Material = iron()) {
  const g = frame(o, at, axis)
  rod(g, [0, -radius * 1.1, 0], [0, radius * 1.1, 0], radius * 1.2, material, 16)
  for (const s of [-1, 1]) rod(g, [0, s * radius * .8, 0], [0, s * radius * 1.3, 0], radius * 1.32, rust(), 8)
  return g
}

// Two bolted flanges with a gasket between.
export function flange(o: T.Object3D, at: XYZ, axis: Axis, radius: number) {
  const g = frame(o, at, axis), wide = radius * 1.75, thick = radius * .34
  for (const s of [-1, 1]) rod(g, [0, s * .003, 0], [0, s * (.003 + thick), 0], wide, iron(), 20)
  rod(g, [0, -.003, 0], [0, .003, 0], wide * .86, rust(), 20)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .3, x = Math.cos(a) * wide * .76, z = Math.sin(a) * wide * .76
    rod(g, [x, -thick - .012, z], [x, thick + .012, z], radius * .09, zinc(), 6)
    for (const s of [-1, 1]) rod(g, [x, s * (thick + .003), z], [x, s * (thick + .011), z], radius * .18, rust(), 6)
  }
  return g
}

// A strap round the pipe with two bolted ears, the ears toward the given angle about the axis.
export function saddle(o: T.Object3D, at: XYZ, axis: Axis, radius: number, angle = 0) {
  const g = frame(o, at, axis)
  g.rotateY(angle)
  const band = new T.Mesh(new T.CylinderGeometry(radius * 1.1, radius * 1.1, Math.max(.018, radius * .5), 20, 1, true), zinc())
  g.add(band)
  for (const s of [-1, 1]) {
    rod(g, [radius * 1.05, 0, s * .006], [radius * 1.65, 0, s * .006], Math.max(.006, radius * .12), zinc(), 6)
    rod(g, [radius * 1.45, 0, s * .012], [radius * 1.45, 0, s * .02], Math.max(.007, radius * .18), rust(), 6)
  }
  return g
}

// A brass bodied stopcock with a red hand wheel facing the given angle about the axis.
export function stopcock(o: T.Object3D, at: XYZ, axis: Axis, radius: number, angle = 0) {
  const g = frame(o, at, axis)
  g.rotateY(angle)
  const brassy = aged('#9b8048'), red = aged('#8c2a1e')
  rod(g, [0, -radius * 1.7, 0], [0, radius * 1.7, 0], radius * 1.3, brassy, 8)
  rod(g, [0, 0, 0], [radius * 2.4, 0, 0], radius * .75, brassy, 12)
  rod(g, [radius * 2.4, 0, 0], [radius * 3.4, 0, 0], radius * .22, zinc(), 8)
  const wheel = new T.Mesh(new T.TorusGeometry(radius * 1.55, radius * .2, 8, 24), red)
  wheel.rotation.y = Math.PI / 2
  wheel.position.x = radius * 3.3
  g.add(wheel)
  for (const a of [0, 2.094, 4.188]) rod(g, [radius * 3.3, 0, 0], [radius * 3.3, Math.cos(a) * radius * 1.5, Math.sin(a) * radius * 1.5], radius * .14, red, 6)
  return g
}

// A drop-rod hanger for a pipe along z: a clip round the pipe, threaded rod with lock nuts and a bolted plate on
// the soffit. `at` is the pipe's centre; `top` is the soffit's height in the same frame.
export function hanger(o: T.Object3D, [x, y, z]: XYZ, radius: number, top: number) {
  const g = new T.Group()
  o.add(g)
  const steel = zinc(), brown = rust()
  const band = new T.Mesh(new T.TorusGeometry(radius * 1.04, Math.max(.005, radius * .1), 6, 28), steel)
  band.position.set(x, y, z)
  band.scale.z = 3
  g.add(band)
  rod(g, [x - .016, y + radius * 1.12, z], [x + .016, y + radius * 1.12, z], .007, steel, 6)
  rod(g, [x, y + radius, z], [x, top, z], .0075, steel, 8)
  for (const at of [y + radius * 1.12 + .014, top - .03]) rod(g, [x, at - .007, z], [x, at + .007, z], .016, brown, 6)
  // Turns of thread show below the plate.
  for (let k = 0; k < 6; k++) {
    const turn = new T.Mesh(new T.TorusGeometry(.008, .0016, 4, 10), brown)
    turn.rotation.x = Math.PI / 2; turn.position.set(x, top - .045 - k * .008, z); g.add(turn)
  }
  rod(g, [x, top - .012, z], [x, top, z], .03, brown, 16)
  for (const s of [-1, 1]) rod(g, [x + s * .02, top - .019, z], [x + s * .02, top - .012, z], .006, steel, 6)
  return g
}
