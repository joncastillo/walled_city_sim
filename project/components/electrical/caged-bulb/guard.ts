import * as T from 'three'
import { tier } from '../../../../engine/quality'

const wireRadius = .003
const hoopRadius = .0035
export const sideRadius = .106
const footRadius = .021
const footHeight = -.104

// In a radial section, bend the wire out from the clamp and back to the bottom eye.
const section = new T.CatmullRomCurve3([
  [.036, .069], [.062, .068], [.089, .058], [.103, .043],
  [sideRadius, .012], [.099, -.032], [.084, -.064], [.067, -.082],
  [.044, -.096], [.029, footHeight], [footRadius, footHeight],
].map(([r, y]) => new T.Vector3(r, y, 0)))

// Offset along the bend's normal so the bands sit outside the wires even under the bowl.
function seat(t: number, distance: number) {
  const tangent = section.getTangent(t)
  const normal = new T.Vector3(-tangent.y, tangent.x, 0)
  return { point: section.getPoint(t).addScaledVector(normal, distance), normal }
}

export function wireGuard(parent: T.Group, iron: T.MeshStandardMaterial) {
  const low = tier === 'low'
  const steel = iron.clone()
  steel.roughness = .54
  steel.bumpMap = steel.map
  steel.bumpScale = .00018

  // Keep the scale of the pitting similar round the hoops and along the shorter ribs.
  function fit(geometry: T.BufferGeometry, repeats: number, shift: number) {
    const { uv } = geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats + shift)
    parent.add(new T.Mesh(geometry, steel))
  }

  const steps = low ? 30 : 60
  const rib = new T.TubeGeometry(section, steps, wireRadius, low ? 6 : 10)
  for (let i = 0; i < 8; i++) {
    fit(rib.clone().rotateY(i * Math.PI / 4), section.getLength() / .085, i * .371)
  }

  // TubeGeometry samples by distance along the curve. Seat each hoop on a sample.
  for (const step of [9, 16, 22]) {
    const t = section.getUtoTmapping(step / 30, 0)
    const { point } = seat(t, wireRadius + hoopRadius)
    const hoop = new T.TorusGeometry(point.x, hoopRadius, low ? 6 : 10, low ? 48 : 80)
    fit(hoop.rotateX(Math.PI / 2).translate(0, point.y, 0), Math.round(2 * Math.PI * point.x / .085), step * .13)
  }

  // A rolled eye with a flat outer wall for the ends of the eight wires.
  const eye = new T.LatheGeometry([
    [.014, -.003], [.015, -.0045], [.02, -.0045], [footRadius, -.0035],
    [footRadius, .0035], [.02, .0045], [.015, .0045], [.014, .003], [.014, -.003],
  ].map(([r, y]) => new T.Vector2(r, footHeight + y)), 48)
  fit(eye, 2, 0)

  // The fallen moth lies on the lane-facing rib, belly towards the wire.
  const { point, normal } = seat(.8, -wireRadius - .001)
  return { point: point.applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI), normal: [normal.x, -normal.y, 0] as T.Vector3Tuple }
}
