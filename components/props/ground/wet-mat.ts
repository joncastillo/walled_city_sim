import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lightGraphics } from '../../../engine/quality'
import { lampSmears, puddle, scrap } from './index'

// A heavy black rubber standing mat (P26): coin studs inside a plain border, the studs rubbed grey where
// people stand, silt caught between them, water lying in patches, one corner torn off and one curled up.
// Metres, origin on the floor at the middle.

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15
const smooth = T.MathUtils.smoothstep

const THICK = .016, PITCH = .042, STUD = .0145

export function wetMat(wide = 1.1, long = .6, seed = 14) {
  const g = new T.Group(), r = random(seed)
  const step = lightGraphics ? .012 : .0052
  const geo = new T.PlaneGeometry(wide, long, Math.round(wide / step), Math.round(long / step))
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, colour: number[] = [], c = new T.Color()
  const rubber = new T.Color('#1b1b1a'), rubbed = new T.Color('#66635a'), silt = new T.Color('#4a4233')
  const wetAt = (x: number, z: number) => smooth(fbm(x * 4.2 + seed, z * 4.2) + (noise(x * 38, z * 38) - .5) * .1, .5, .58)
  const lift = (x: number, z: number) => Math.max(0, x / wide + z / long - .72) ** 2 * .55
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i)
    const inX = wide / 2 - Math.abs(x), inZ = long / 2 - Math.abs(z), inside = Math.min(inX, inZ)
    // Staggered rows of studs, none in the border.
    const row = Math.round(z / PITCH), sx = x - (row & 1) * PITCH / 2
    const far = Math.hypot(sx - Math.round(sx / PITCH) * PITCH, z - row * PITCH)
    const field = inside > .045 ? 1 : 0
    const stud = field * (1 - smooth(far, STUD - .004, STUD + .002))
    // Where people stand the crowns are flattened and polished.
    const walked = smooth(1 - Math.hypot((x + wide * .08) / (wide * .34), z / (long * .4)), 0, .5) * (.5 + fbm(x * 9, z * 9))
    const bevel = smooth(inside, -.001, .014)
    const rim = smooth(inside, .026, .03) * (1 - smooth(inside, .036, .04))
    const y = THICK * (.3 + .7 * bevel) + stud * .0052 * (1 - .55 * Math.min(1, walked)) + rim * .0035 + lift(x, z) + noise(x * 7, z * 7) * .002
    // Ragged, nibbled edges, and the near left corner torn away.
    if (inside < .002) { x *= 1 - noise(z * 23, seed) * .022; z *= 1 - noise(x * 23, seed) * .034 }
    const torn = -x / wide - z / long - .86 - (noise(x * 40, z * 40) - .5) * .05
    if (torn > 0) { x += torn * wide / 2; z += torn * long / 2 }
    p.setXYZ(i, x, y, z)
    c.copy(rubber).lerp(rubbed, Math.min(1, stud * walked * .9 + rim * .4 + (1 - smooth(inside, .004, .012)) * .5))
    // Silt trodden into the hollows, thickest along the border.
    const dirt = (1 - stud) * smooth(fbm(x * 8 + 3, z * 8 + seed) + (field ? 0 : .08), .5, .7)
    c.lerp(silt, dirt * .8)
    c.multiplyScalar((.82 + .36 * noise(x * 190, z * 190)) * (1 - .35 * wetAt(x, z)) * (field && !stud ? .72 + .28 * smooth(far, STUD, STUD + .01) : 1))
    colour.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  const gloss = canvasMap(512, 320, k => {
    const img = k.createImageData(512, 320)
    for (let j = 0; j < 320; j++) for (let i = 0; i < 512; i++) {
      const x = (i / 512 - .5) * wide, z = (j / 320 - .5) * long
      const v = 255 * T.MathUtils.lerp(.55 + .25 * noise(x * 60, z * 60), .07, wetAt(x, z))
      img.data.set([v, v, v, 255], (j * 512 + i) * 4)
    }
    k.putImageData(img, 0, 0)
  })
  gloss.colorSpace = T.NoColorSpace
  // Canvas rows run from -Z to +Z.
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, roughnessMap: gloss, metalness: .12, envMap: lampSmears(), envMapIntensity: .22 })
  const top = new T.Mesh(geo, skin)
  top.castShadow = top.receiveShadow = true
  g.add(top)
  // The cut sides, down to the floor.
  const edge = new T.MeshStandardMaterial({ color: '#121211', roughness: .6, side: T.DoubleSide })
  const across = geo.parameters.widthSegments + 1, down = geo.parameters.heightSegments + 1
  for (const [from, by, n] of [[0, 1, across], [across * (down - 1), 1, across], [0, across, down], [across - 1, across, down]]) {
    const points: number[] = [], index: number[] = []
    for (let i = 0; i < n; i++) {
      const v = from + by * i, x = p.getX(v), z = p.getZ(v)
      points.push(x, p.getY(v), z, x, lift(x, z), z)
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
    }
    const side = new T.BufferGeometry()
    side.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    side.setAttribute('uv', new T.Float32BufferAttribute(points.length / 3 * 2, 2))
    side.setIndex(index); side.computeVertexNormals()
    g.add(new T.Mesh(side, edge))
  }
  // Water spilt round its foot, darkening the concrete, and a few pools on top.
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, around = i < 6
    const pool = puddle(around ? .2 + r() * .24 : .08 + r() * .1, around ? .12 + r() * .14 : .05 + r() * .07, seed + i * 5, around ? .3 : .8)
    pool.position.set((r() - .5) * wide * (around ? 1.05 : .6), around ? -.003 : THICK + .0004, around ? side * long * (.44 + r() * .1) : (r() - .5) * long * .5)
    pool.rotation.y = r() * .6
    g.add(pool)
  }
  for (let i = 0; i < 4; i++) {
    const bit = scrap(i % 2 ? 'crumbs' : 'paper', seed * 9 + i)
    bit.scale.setScalar(.3)
    bit.position.set((r() - .4) * wide * .8, THICK + .003, (r() - .3) * long * .7)
    bit.rotation.y = r() * 6
    g.add(bit)
  }
  return g
}
