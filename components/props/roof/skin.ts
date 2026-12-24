import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { tier } from '../../../engine/quality'
import { fbm, noise } from './noise'

// A patched flat roof: pale cement screed swept unevenly over black tar and water stain, newer mends,
// hairline cracks, and black grit banked along the edges. Metres, centred, the deck at y = 0.

const smooth = T.MathUtils.smoothstep

function paint(wide: number, long: number, size: number, tarred: number) {
  const w = size, h = Math.min(size * 2, Math.round(size * long / wide))
  const colour = new ImageData(w, h), relief = new ImageData(w, h)
  const screed = [192, 186, 172], old = [124, 118, 108], tar = [68, 64, 62], mend = [164, 162, 154]
  // Newer mends as [x, z, halfWidth, halfLength, turn].
  const mends = [[-.2, -.3, .42, .3, .2], [.28, .22, .26, .5, -.12], [-.3, .36, .2, .16, .5]]
    .map(([x, z, a, b, turn]) => [x * wide, z * long, a, b, Math.cos(turn), Math.sin(turn)])
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w - .5) * wide, z = (j / h - .5) * long, o = (j * w + i) * 4
    // Warped and stretched, so the patches sweep like broom strokes.
    const u = x * .82 + z * .57 + fbm(x * .9, z * .9) * .35, v = z * .82 - x * .57 + Math.sin(x * 1.3) * .14 + fbm(x * 1.2 + 9, z * 1.2 + 4) * .3
    const bristle = noise(u * 2.5, v * 55) - .5, speck = noise(x * 110, z * 110) - .5, fine = noise(x * 260, z * 260) - .5
    const edge = Math.min(wide / 2 - Math.abs(x), long / 2 - Math.abs(z))
    const black = smooth(fbm(u * .55 + 3, v * 1.5) + bristle * .2 + speck * .14 + (1 - smooth(edge, 0, .45)) * .14, .57, .68)
    const worn = smooth(fbm(u * 1.3 + 21, v * 3) + bristle * .28, .42, .62)
    const c = screed.map((s, k) => s + (old[k] - s) * worn)
    let high = 128 + bristle * 46 + speck * 34
    for (const [mx, mz, a, b, cos, sin] of mends) {
      const dx = x - mx, dz = z - mz, p = dx * cos + dz * sin, q = dz * cos - dx * sin
      const inside = 1 - smooth(Math.max(Math.abs(p) / a, Math.abs(q) / b) + (fbm(p * 9, q * 9) - .5) * .5, .94, 1)
      for (let k = 0; k < 3; k++) c[k] += (mend[k] - c[k]) * inside * (.86 + bristle * .2)
      high += inside * 30
    }
    // The stain lies in the old screed; a brown tide mark rings it.
    const tide = smooth(fbm(u * .55 + 3, v * 1.5) + speck * .1, .5, .57) * (1 - black)
    for (let k = 0; k < 3; k++) c[k] += (tar[k] - c[k]) * black * .93 * tarred - tide * [10, 18, 26][k]
    // Cracks wander where two noise fields cross.
    const crack = (1 - smooth(Math.abs(fbm(x * 1.7 + 31, z * 1.7) - .5) + speck * .004, .001, .006)) * smooth(noise(x * 2.3, z * 2.3 + 8), .4, .6)
    const chip = speck > .34 ? 1.28 : speck < -.34 ? .62 : 1
    for (let k = 0; k < 3; k++) colour.data[o + k] = c[k] * (1 - .4 * crack) * chip * (1 + fine * .22 + bristle * .1)
    colour.data[o + 3] = 255
    high -= crack * 90
    relief.data.set([high, high, high, 255], o)
  }
  const map = canvasMap(w, h, c => c.putImageData(colour, 0, 0))
  const bump = canvasMap(w, h, c => c.putImageData(relief, 0, 0))
  bump.colorSpace = T.NoColorSpace
  return { map, bump }
}

// 'tarred' weakens the black stains below 1. 'areas' limits the deck to rectangles [x0, x1, z0, z1] in the same centred metres, to leave a stair opening.
export function roofSkin(wide: number, long: number, seed = 531, areas: [number, number, number, number][] = [[-wide / 2, wide / 2, -long / 2, long / 2]], tarred = 1) {
  const all = new T.Group(), r = random(seed)
  const { map, bump } = paint(wide, long, tier === 'low' ? 384 : 896, tarred)
  // Each rectangle shows its own part of the one picture.
  const geo = mergeGeometries(areas.map(([a, b, c, d]) => {
    const part = new T.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, (c + d) / 2)
    const at = part.attributes.position, uv = part.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / wide + .5, .5 - at.getZ(i) / long)
    return part
  }))
  const open = (x: number, z: number) => !areas.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
  const deck = new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.4, roughnessMap: scan('concrete_floor_worn_001').roughnessMap, roughness: .95 }))
  deck.receiveShadow = true
  all.add(deck)
  // Loose grit: thick in the gutters and corners, thinning fast toward the middle.
  const stones: T.BufferGeometry[][] = [[], [], []]
  const stone = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < (tier === 'low' ? 500 : 1500); i++) {
    const side = Math.floor(r() * 4), along = r() - .5, off = r() ** 3 * .26, s = .004 + r() ** 3 * .022
    const x = side < 2 ? (side ? 1 : -1) * (wide / 2 - off) : along * wide
    const z = side < 2 ? along * long : (side === 2 ? 1 : -1) * (long / 2 - off)
    if (open(x, z)) continue
    stones[i % 7 === 0 ? 2 : i % 2].push(stone.clone().scale(s, s * .55, s * (.7 + r())).rotateY(r() * 6).translate(x, s * .3, z))
  }
  for (const [i, tone] of ['#3a3630', '#6e685c', '#a9a394'].entries())
    all.add(new T.Mesh(mergeGeometries(stones[i]), new T.MeshStandardMaterial({ color: tone, roughness: .9 })))
  return all
}
