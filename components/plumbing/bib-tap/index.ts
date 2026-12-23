import * as T from 'three'
import { brass } from '../../../materials/brass'

// Cast brass tap fittings, in metres. Preview: ?area=lane, the washstand and the standpipe.
type XYZ = [number, number, number]

function piece(p: T.Object3D, geometry: T.BufferGeometry, at: XYZ) {
  const m = new T.Mesh(geometry, brass())
  m.position.set(...at)
  p.add(m)
  return m
}
// A turned part: [radius, height] pairs from the bottom up.
export function turned(p: T.Object3D, at: XYZ, profile: [number, number][], sides = 28) {
  return piece(p, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), at)
}
// A six sided union nut with its corners knocked off.
export function nut(p: T.Object3D, at: XYZ, radius: number, height: number) {
  const h = height / 2
  return turned(p, at, [[0, -h], [radius * .86, -h], [radius, -h * .66], [radius, h * .66], [radius * .86, h], [0, h]], 6)
}
function tube(p: T.Object3D, points: XYZ[], radius: number) {
  const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'centripetal')
  return piece(p, new T.TubeGeometry(path, 48, radius, 20), [0, 0, 0])
}

// A deck mounted swan neck over a basin. The mouth is 0.226 m toward -x from the pillar and 0.089 m above the deck.
export function swanTap(p: T.Object3D, [x, y, z]: XYZ) {
  turned(p, [x, y, z], [[0, 0], [.046, 0], [.047, .006], [.042, .013], [.031, .018], [.028, .03], [0, .03]])
  nut(p, [x, y + .041, z], .033, .024)
  turned(p, [x, y, z], [[.022, .05], [.022, .1], [.026, .104], [.022, .11], [.022, .13]])
  turned(p, [x, y, z], [[.022, .128], [.031, .136], [.031, .158], [.022, .168], [.015, .172], [.015, .19], [0, .19]])
  nut(p, [x, y + .112, z], .027, .016)
  tube(p, [[x - .012, y + .12, z], [x - .048, y + .151, z], [x - .13, y + .158, z],
    [x - .2, y + .137, z], [x - .226, y + .104, z]], .0135)
  turned(p, [x - .226, y + .089, z], [[.0125, 0], [.019, 0], [.02, .004], [.016, .007], [.018, .02], [.0135, .024]], 24)
}

// The cross head: four turned spokes on a domed boss, spanning about 0.11 m.
export function crossHead(p: T.Object3D) {
  turned(p, [0, 0, 0], [[0, -.016], [.009, -.016], [.009, -.007], [.017, -.006], [.018, .004], [.012, .011], [.006, .013], [0, .014]], 24)
  for (let i = 0; i < 4; i++) {
    const spoke = new T.Group()
    spoke.rotation.y = i * Math.PI / 2
    p.add(spoke)
    const arm = turned(spoke, [0, 0, 0], [[.0075, .012], [.0052, .026], [.0062, .038], [.0105, .045], [.0115, .051], [.0085, .056], [0, .058]], 16)
    arm.rotation.z = -Math.PI / 2
  }
}
