import * as T from 'three'
import { aged } from '../../../materials/oxidation'
import { random, type XYZ } from '../../../engine/objects'

// A loose length of old pipe in metres, hollow at both ends: a socket at the first end and a ragged,
// hand sawn second end. An optional slight bend keeps it from reading as a rule.
export function scrapPipe(o: T.Object3D, from: XYZ, to: XYZ, radius: number, { tone = '#6c6a60', sag = 0, seed = 3 } = {}) {
  const r = random(seed), a = new T.Vector3(...from), b = new T.Vector3(...to), length = a.distanceTo(b)
  const g = new T.Group()
  g.position.copy(a)
  g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  o.add(g)
  const metal = aged(tone), rust = aged('#6e4329')
  const bore = new T.MeshStandardMaterial({ color: '#0b0907', roughness: .9, side: T.DoubleSide })
  const wall = radius * .18
  const add = (geometry: T.BufferGeometry, material: T.Material, y = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.y = y
    g.add(mesh)
    return mesh
  }
  const bend = (geometry: T.BufferGeometry, offset: number) => {
    const at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + sag * Math.sin(Math.PI * T.MathUtils.clamp((at.getY(i) + offset) / length, 0, 1)))
    geometry.computeVertexNormals()
    return geometry
  }
  const barrel = new T.CylinderGeometry(radius, radius, length, 24, 16, true).translate(0, length / 2, 0)
  const at = barrel.attributes.position
  for (let i = 0; i < at.count; i++) if (at.getY(i) > length - 1e-4) at.setY(i, length - r() * radius * .5)
  add(bend(barrel, 0), metal)
  add(bend(new T.CylinderGeometry(radius - wall, radius - wall, length * .98, 20, 16, true).translate(0, length / 2, 0), 0), bore)
  // The cut lips, bright with rust.
  for (const [y, inner, outer] of [[0, radius - wall, radius * 1.3], [length - radius * .3, radius - wall, radius]])
    add(new T.RingGeometry(inner, outer, 24).rotateX(y ? -Math.PI / 2 : Math.PI / 2), rust, y)
  // Screwed socket: a short sleeve with a knurled band at each edge.
  add(new T.CylinderGeometry(radius * 1.3, radius * 1.3, radius * 3, 24, 1, true), metal, radius * 1.5)
  for (const y of [radius * .25, radius * 2.75]) add(new T.TorusGeometry(radius * 1.3, radius * .11, 6, 24).rotateX(Math.PI / 2), rust, y)
  return g
}
