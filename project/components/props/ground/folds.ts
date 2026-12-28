import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lightGraphics } from '../../../../engine/quality'
import { noise } from '.'

// Real folds and volume for litter. Metres, floor at y = 0.

type Rand = () => number

// Creases a flat-lying sheet right over, `count` times: everything past a line turns about it through a tight
// bend, so that the paper keeps its size and the flap stands up or lies back with its underside showing.
// No flap rises much further than `high`: a wide one is turned right over instead.
export function foldOver(geo: T.BufferGeometry, r: Rand, count: number, high = .028) {
  const p = geo.attributes.position
  for (let f = 0; f < count; f++) {
    geo.computeBoundingBox()
    const mid = geo.boundingBox!.getCenter(new T.Vector3()), floor = geo.boundingBox!.min.y
    const a = r() * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a)
    let far = 0
    for (let i = 0; i < p.count; i++) far = Math.max(far, (p.getX(i) - mid.x) * nx + (p.getZ(i) - mid.z) * nz)
    const at = far * (.2 + r() * .45), flap = far - at
    // Either stood up a little way, or doubled back to lie over the rest.
    const back = flap > high * 1.6 || r() < .4
    const turn = back ? 2.75 + r() * .25 : .5 + r() * Math.min(.8, Math.asin(Math.min(1, high / flap)))
    const radius = .0018 + r() * .0025
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) - floor, z = p.getZ(i), over = (x - mid.x) * nx + (z - mid.z) * nz - at
      if (over <= 0) continue
      const angle = Math.min(turn, over / radius), rest = over - angle * radius
      const along = radius * Math.sin(angle) + rest * Math.cos(angle) - y * Math.sin(angle)
      const up = radius * (1 - Math.cos(angle)) + rest * Math.sin(angle) + y * Math.cos(angle)
      p.setXYZ(i, x + nx * (along - over), floor + up, z + nz * (along - over))
    }
  }
  geo.computeBoundingBox()
  geo.translate(0, .0012 - geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  return geo
}

// An emptied, trodden snack bag `long` by `wide`: a front and a back that stand apart where air and folds are
// left in it, pressed together in two crimped end seals, pinched and twisted at the waist and sometimes with
// one end bent back. Its print runs along X.
export function crushedPacket(long: number, wide: number, r: Rand) {
  const along = lightGraphics ? 10 : 16, across = lightGraphics ? 5 : 8
  const s = r() * 90, puff = .006 + r() * .012, waist = .12 + r() * .3, pinch = (r() - .5) * .4
  const twist = (r() - .5) * 1.5, skew = (r() - .5) * .25
  const faces = [1, -1].map(face => {
    const geo = new T.PlaneGeometry(1, 1, along, across).rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i)
      const seal = T.MathUtils.smoothstep(Math.abs(u), .37, .43)
      const narrow = 1 - waist * Math.max(0, 1 - Math.abs(u - pinch) / .3) * (1 - seal)
      // The teeth of the cut ends.
      const tooth = Math.abs(u) > .49 ? (Math.round((v + .5) * across) % 2 ? .0022 : -.0012) * Math.sign(u) : 0
      let x = u * long + tooth + v * wide * skew * u, z = v * wide * narrow
      // Dents and ridges that both skins share, and the slack between them, which is each skin's own.
      const dent = (noise(x * 55 + s, z * 55) - .5) * .014 + (noise(x * 130, z * 130 + s) - .5) * .005
      const slack = puff * Math.max(0, 1 - 4 * v * v) * (1 - seal) * (.25 + 1.5 * noise(x * 38 + s + face * 7, z * 38))
      // The two skins never touch, so that neither shows through the other.
      let y = dent * (1 - seal * .7) + face * (slack * .5 + .0004)
      const angle = twist * u, c = Math.cos(angle), q = Math.sin(angle)
      ;[y, z] = [y * c + z * q * .55, z * c - y * q]
      p.setXYZ(i, x, y, z)
    }
    // The back faces down.
    if (face < 0) {
      const index = geo.index!
      for (let i = 0; i < index.count; i += 3) {
        const b = index.getX(i + 1)
        index.setX(i + 1, index.getX(i + 2)); index.setX(i + 2, b)
      }
    }
    return geo
  })
  const geo = mergeGeometries(faces)!
  // One end bent back over, on most of them.
  const p = geo.attributes.position
  if (r() < .65) {
    const end = r() < .5 ? -1 : 1, at = long * (.14 + r() * .2), turn = .7 + r() * 1.9, radius = .004
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * end, y = p.getY(i), over = x - at
      if (over <= 0) continue
      const angle = Math.min(turn, over / radius), rest = over - angle * radius
      p.setX(i, (at + radius * Math.sin(angle) + rest * Math.cos(angle) - y * Math.sin(angle)) * end)
      p.setY(i, radius * (1 - Math.cos(angle)) + rest * Math.sin(angle) + y * Math.cos(angle))
    }
  }
  geo.computeBoundingBox()
  geo.translate(0, .0012 - geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  return geo
}
