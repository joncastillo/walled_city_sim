import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { glossy } from '../../../materials/shop-reflection'

// Rubbish left in a passage. Metres, origin on the floor under each piece.

// A tied black refuse sack slumped on the floor, about 0.45 m across.
export function refuseSack(seed = 1) {
  const r = random(seed * 97), g = new T.Group()
  const profile = [[0, 0], [.17, .002], [.225, .045], [.235, .11], [.205, .185], [.14, .25], [.075, .29], [.03, .31], [.028, .325]]
  const body = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48)
  const at = body.attributes.position, phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x), rise = y / .325
    // Gathers run up into the tie; hard things inside push out corners below.
    const gather = .13 * Math.sin(a * 9 + Math.sin(a * 2) * 2) * rise * rise
    const lumps = .12 * Math.sin(a * 3 + phase + y * 17) * (1 - rise) + .06 * Math.sin(a * 7 - y * 41)
    const k = 1 + gather + lumps
    at.setXYZ(i, x * k, y + (y > .02 ? .018 * Math.sin(a * 5 + phase) * Math.sin(y * 29) : 0), z * k * 1.08)
  }
  body.computeVertexNormals()
  const ears = [-1, 1].map(side => {
    const ear = new T.ConeGeometry(.045, .13, 7, 3, true)
    ear.scale(1, 1, .35)
    ear.rotateZ(-side * .85)
    ear.translate(side * .05, .355, 0)
    return ear
  })
  const skin = glossy({ color: '#1d1e1f', side: T.DoubleSide, shininess: 45, specular: '#6d7174' }, .16)
  const knot = new T.TorusGeometry(.03, .014, 6, 14)
  knot.rotateX(Math.PI / 2)
  knot.translate(0, .318, 0)
  g.add(new T.Mesh(mergeGeometries([body, ...ears, knot])!, skin))
  return g
}
