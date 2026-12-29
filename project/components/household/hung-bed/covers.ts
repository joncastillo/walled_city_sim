import * as T from 'three'
import { asCloth } from '../../../materials/grain'
import { print } from './cloth'

const top = .165
const rollLane = (width: number) => width / 2 - .09

// Bend both sides of a single padded sheet around the rails. Keep the flat cut's UVs
// through the bends. The room finisher can dress this BoxGeometry like the old flaps.
export function quilt(g: T.Group, width: number, length: number) {
  const flat = width / 2 - .012, bend = .052, arc = bend * Math.PI / 2
  const half = flat + arc + .092, depth = length * .7
  const geo = new T.BoxGeometry(half * 2, .016, depth, 88, 2, 72)
  const { position: p, uv, normal } = geo.attributes
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const side = Math.sign(x), distance = Math.abs(x) - flat
    const angle = T.MathUtils.clamp(distance / bend, 0, Math.PI / 2)
    const drop = Math.max(0, distance - arc), loose = drop / .092
    const fold = Math.sin(28 * z + side + 1.4 * Math.sin(z * 7)) + .38 * Math.sin(z * 62)
    const gather = loose * (.013 + .009 * fold)
    // Turn the last strip back into a thicker, faded hem with a pinched seam.
    const edge = Math.max(Math.abs(x) / half, Math.abs(z) / (depth / 2))
    const binding = T.MathUtils.smoothstep(edge, .97, 1)
    const seam = Math.exp(-(((edge - .965) / .014) ** 2))
    const wear = binding * (.14 + .055 * fold) - .17 * seam
    tint.setXYZ(i, 1 + wear, 1 + wear, 1 + wear * .85)
    const thickness = y + (y + .008) * (.075 * binding - .12 * seam)
    const hem = loose * (.013 * Math.sin(17 * z + side * 2) + .004 * fold)
    // Compress the batting where the tied roll rests.
    const free = T.MathUtils.smoothstep(Math.abs(x + rollLane(width)), .064, .1)
    const puff = .006 * (Math.sin(x * 20) * Math.sin(z * 20)) ** 2 + .0015 * Math.sin(32 * x + 24 * z)
    const loft = free * puff * (1 - T.MathUtils.smoothstep(distance, -.05, 0)) * (.5 + y / .016)
    const across = Math.min(Math.abs(x), flat) + (bend + thickness) * Math.sin(angle) + gather
    p.setXYZ(i, side * across, (bend + thickness) * Math.cos(angle) - bend - drop + hem + loft, z)
    const u = Math.abs(normal.getX(i)) > .5 ? half + y : x
    const v = Math.abs(normal.getZ(i)) > .5 ? depth / 2 + y : z
    uv.setXY(i, u / .45, v / .9)
  }
  geo.computeVertexNormals()
  geo.setAttribute('color', tint)
  const cover = print('peony').clone()
  cover.vertexColors = true
  const sheet = new T.Mesh(geo, cover)
  sheet.position.set(0, top - .008, -.12)
  g.add(sheet)
}

// Wind a thick strip three times. Both ends expose the cut edge of the same
// fabric. The last turn finishes underneath, with the tapes pulling it tight.
export function blanket(g: T.Group, width: number, length: number, quilted: boolean) {
  const span = width - .1, pitch = .016, turns = 3
  const roll = new T.Group()
  const tie = span * .29
  const geo = new T.BoxGeometry(turns, 1, span, 108, 2, 32)
  const { position: p, normal, uv } = geo.attributes
  const radius = (t: number) => .01 + pitch * t
  const pinch = (z: number) => .004 * Math.exp(-(((Math.abs(z) - tie) / .025) ** 2))
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) + turns / 2, layer = p.getY(i), z = p.getZ(i)
    const angle = (t + .5) * Math.PI * 2
    const edge = (2 * z / span) ** 8
    const r = radius(t) + .014 * layer - t / turns * (pinch(z) + .002 * edge)
    const ripple = .003 * Math.sin(2 * angle + t + z * 8) * edge
    p.setXYZ(i, r * Math.sin(angle), r * Math.cos(angle), z + ripple)
    const along = Math.PI * t * (radius(0) + radius(t))
    const end = Math.abs(normal.getZ(i)) > .5
    const lip = Math.abs(normal.getX(i)) > .5
    uv.setXY(i, (lip ? layer * .014 : along) / .45, (end ? layer * .014 : z) / .9)
  }
  geo.computeVertexNormals()
  roll.add(new T.Mesh(geo, print('roll')))

  const tape = asCloth(new T.MeshStandardMaterial({ color: '#c6b99a', roughness: .94 }))
  for (const s of [-1, 1]) {
    // Follow the final turn, bridging the step at the loose end.
    const band = new T.TorusGeometry(.06, .001, 8, 36)
    const at = band.attributes.position
    for (let i = 0; i < at.count; i++) {
      const t = band.attributes.uv.getX(i), angle = (t + .5) * Math.PI * 2
      const cross = -band.attributes.uv.getY(i) * Math.PI * 2
      const z = s * tie + .009 * Math.sin(cross)
      const outer = radius(turns - 1 + t) - pinch(z) * (2 + t) / turns
      const bridge = (pitch - pinch(z) / turns) * (1 - T.MathUtils.smoothstep(t, 0, .18))
      const r = outer + bridge + .0093 + .0012 * Math.cos(cross)
      at.setXYZ(i, r * Math.sin(angle), r * Math.cos(angle), z)
    }
    band.computeVertexNormals()
    roll.add(new T.Mesh(band, tape))
  }
  // Leave the middle clear for the sleeper. The double bed has its own cover
  // and leaves a strip of bare mattress across the foot instead.
  if (quilted) roll.position.set(-rollLane(width), top + .066, -.32)
  else {
    roll.rotation.y = Math.PI / 2
    roll.position.set(0, .214, -length / 2 + .2)
  }
  g.add(roll)
}
