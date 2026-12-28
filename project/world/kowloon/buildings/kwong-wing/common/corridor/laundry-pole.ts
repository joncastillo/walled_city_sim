import * as T from 'three'
import { suspend } from '../../../../../../../engine/cloth'
import { box, rod } from '../../../../../../../engine/objects'
import { bambooPole } from '../../../../../../components/props/bamboo-pole'

const start = -15.9, end = -9.4
export const cageZ = -12.65

// A bent strip under the cane. The two legs go up to a plate clear of
// the pipe runs, with a small gap between the plate and the soffit.
function strap(g: T.Group, z: number, radius: number, ceiling: number, iron: T.Material) {
  const inner = radius + .0004, outer = inner + .003
  const top = ceiling - .006
  const strip = new T.Shape()
  strip.moveTo(-outer, top)
  strip.lineTo(-outer, 0)
  strip.absarc(0, 0, outer, Math.PI, 2 * Math.PI, false)
  strip.lineTo(outer, top)
  strip.lineTo(inner, top)
  strip.lineTo(inner, 0)
  strip.absarc(0, 0, inner, 0, -Math.PI, true)
  strip.lineTo(-inner, top)
  strip.closePath()
  const bend = new T.ExtrudeGeometry(strip, { depth: .018, bevelEnabled: false, curveSegments: 10 })
  const hanger = new T.Mesh(bend, iron)
  hanger.position.z = z - .009
  g.add(hanger)
  box(g, [0, top + .0027, z], [.092, .005, .034], iron)
  for (const x of [-.035, .035]) {
    rod(g, [x, top - .002, z], [x, top - .0002, z], .009, iron, 14)
    rod(g, [x, top - .007, z], [x, top - .0022, z], .006, iron, 6)
  }
}

// The two towels fold over the cane. Keep the curved crown pinned while
// the unequal ends move together, with the old pale bands near the hems.
function towel(width: number, drop: number, color: string, z: number, radiusAt: (z: number) => number) {
  const cloth = new T.PlaneGeometry(width, 1, 32, 56)
  const p = cloth.attributes.position
  const colors = new Float32Array(p.count * 3)
  const dye = new T.Color(color), stripe = new T.Color('#d8d2c0'), tint = new T.Color()
  // Bridge the narrow ridges between columns so the cloth clears each node.
  const crown = Array.from({ length: 33 }, (_, column) => {
    const at = z + (column / 32 - .5) * width
    return Math.max(...[-2, -1, 0, 1, 2].map(k => radiusAt(at + k * .0026))) + .0013
  })
  for (let i = 0; i < p.count; i++) {
    const across = p.getX(i), u = across / width
    const row = Math.round(p.getY(i) * 56)
    const side = Math.sign(row), v = Math.max(0, Math.abs(row) - 4) / 24
    const angle = T.MathUtils.clamp(row, -4, 4) * Math.PI / 8
    const radius = crown[i % crown.length]
    const wave = Math.sin(17 * u + 2 * v + z) + .38 * Math.sin(36 * u - v)
    const length = drop * (side < 0 ? .77 : 1) + .014 * Math.sin(8 * u + z) + .025 * u
    const x = radius * Math.sin(angle) + v * (.012 * wave + side * .014)
    p.setXYZ(i, x, radius * Math.cos(angle) - length * v, across * (1 - .04 * v) + .012 * v)
    const hem = length * (1 - v)
    const band = hem < .007 || (hem > .033 && hem < .074)
    tint.copy(dye).lerp(stripe, band ? .76 : 0).multiplyScalar(.88 + .08 * wave + .03 * Math.cos(90 * u))
    tint.toArray(colors, 3 * i)
  }
  cloth.setAttribute('color', new T.BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  const sheet = new T.Mesh(cloth, new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: T.DoubleSide }))
  sheet.position.z = z
  suspend(sheet, width, drop, .065, .035, 1.5)
  return sheet
}

// Provisional 1/F fitting in metres. The P64 bamboo-wash study gives
// the material and the fold over the pole, not this corridor's fixings.
export function laundryPole(parent: T.Group, x: number, high: number, ceiling: number, iron: T.Material) {
  const g = new T.Group()
  g.position.set(x, high, 0)
  parent.add(g)
  const cane = bambooPole(g, [0, 0, start], [0, 0, end], .016, { seed: 10 })
  // Fit each contact to the actual taper. Give the fibres a consistent
  // length through the closely spaced rings at each bamboo joint.
  const skin = cane.children.find(o => o instanceof T.Mesh && o.geometry instanceof T.LatheGeometry)
  if (!(skin instanceof T.Mesh) || !(skin.geometry instanceof T.LatheGeometry)) throw new Error('Missing bamboo profile')
  const profile = skin.geometry.parameters.points
  const { uv, position } = skin.geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / .84)
  skin.material = skin.material.clone()
  skin.material.bumpScale = .0006
  function radiusAt(z: number) {
    const along = z - start
    const i = profile.findIndex(p => p.y >= along)
    const a = profile[i - 1], b = profile[i]
    return T.MathUtils.lerp(a.x, b.x, (along - a.y) / (b.y - a.y))
  }
  for (const z of [-15.83, -12.55, -9.5]) strap(g, z, radiusAt(z), ceiling - high, iron)

  // A loose ring takes the small cage hook across the thicker cane.
  const ring = new T.Mesh(new T.TorusGeometry(.03, .003, 8, 40), iron)
  ring.position.set(0, radiusAt(cageZ) - .0265, cageZ)
  g.add(ring)
  return {
    cageHeight: high + ring.position.y - .03 + .0079,
    shirtHeight: (z: number) => high + radiusAt(z) - .017,
    hang: (z: number, width: number, drop: number, color: string) => g.add(towel(width, drop, color, z, radiusAt)),
  }
}
