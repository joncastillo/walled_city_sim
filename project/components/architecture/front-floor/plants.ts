// Plants households grew out over the street: bushy shrubs, trailing stems, planters and hanging wire baskets.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

type XYZ = [number, number, number]
let leafSkin: T.Material | undefined
const skin = () => leafSkin ??= new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .75 })

// One blade, a unit long: the stalk, three widths up each edge, the midrib and a drooping tip. Triples are x, y, z.
const blade: XYZ[] = [[0, 0, 0],
  [-.17, .2, .06], [0, .22, 0], [.17, .2, .06],
  [-.26, .46, .075], [0, .49, -.015], [.26, .46, .075],
  [-.15, .75, .01], [0, .76, -.07], [.15, .75, .01],
  [0, 1.04, -.19]]
const faces = [0, 1, 2, 0, 2, 3,
  1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3,
  4, 7, 8, 4, 8, 5, 5, 8, 9, 5, 9, 6,
  7, 10, 8, 8, 10, 9]

// Pointed leaves folded along the midrib, as one mesh.
function leaves(spots: { at: T.Vector3, size: number, seed: number }[], tones: string[]) {
  const positions: number[] = [], colors: number[] = [], index: number[] = []
  const m = new T.Matrix4(), v = new T.Vector3(), c = new T.Color()
  for (const [n, { at, size, seed }] of spots.entries()) {
    const r = random(seed)
    for (let i = 0; i < 3; i++) r()
    m.makeRotationFromEuler(new T.Euler(-.9 + r() * 1.8, r() * 6.28, -.6 + r() * 1.2, 'YXZ'))
    c.set(tones[Math.floor(r() * tones.length)]).multiplyScalar(.75 + r() * .5)
    // One leaf in nine has yellowed or dried.
    if (n % 9 === 4) c.lerp(new T.Color('#8a7438'), .55)
    const base = positions.length / 3, broad = .85 + r() * .4
    for (const [x, y, z] of blade) {
      v.set(x * size * broad, y * size * 1.12, z * size).applyMatrix4(m).add(at)
      positions.push(v.x, v.y, v.z)
      // A pale midrib and a darker heel.
      const shade = (x ? 1 : 1.22) * (.8 + .2 * Math.min(1, y * 2))
      colors.push(c.r * shade, c.g * shade, c.b * shade)
    }
    for (const t of faces) index.push(base + t)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, skin())
}

export const greens = ['#4c6a34', '#3d5a2e', '#5e7a3a', '#6e8440']
export const olive = ['#6a7038', '#545c2e', '#7c7e42', '#474f2a']

// A shrub: woody stems from one foot, leaves clumped at their ends and along them.
export function shrub(foot: XYZ, spread: XYZ, count: number, seed: number, tones = greens) {
  const g = new T.Group(), r = random(seed), from = new T.Vector3(...foot)
  const spots: { at: T.Vector3, size: number, seed: number }[] = []
  const stems = 13
  for (let s = 0; s < stems; s++) {
    const a = s * 2.4, up = .25 + (s + .5) / stems * .75
    const tip = new T.Vector3(Math.cos(a) * spread[0] * (.35 + r() * .5), spread[1] * up * (.7 + r() * .3), Math.sin(a) * spread[2] * (.35 + r() * .5)).add(from)
    const bend = from.clone().lerp(tip, .5).add(new T.Vector3((r() - .5) * .1, .1, (r() - .5) * .06))
    wire(g, [foot, bend.toArray() as XYZ, tip.toArray() as XYZ], .006, '#4a3c28')
    for (let i = 0; i < count / stems; i++) {
      const t = .45 + r() * .55, clump = .06 + .11 * t
      const at = from.clone().lerp(tip, t).add(new T.Vector3((r() - .5) * 2 * clump, (r() - .5) * 1.6 * clump, (r() - .5) * 1.4 * clump))
      spots.push({ at, size: .07 + r() * .055, seed: seed * 977 + s * 101 + i })
    }
  }
  g.add(leaves(spots, tones))
  return g
}

// Stems hanging over a ledge.
export function trailing(x0: number, x1: number, y: number, z: number, drop: number, seed: number, tones = olive) {
  const g = new T.Group(), r = random(seed), spots: { at: T.Vector3, size: number, seed: number }[] = []
  for (let s = 0, n = Math.max(3, Math.round((x1 - x0) / .07)); s < n; s++) {
    const x = x0 + (x1 - x0) * (s + r() * .7) / n, long = drop * (.3 + r() * .7)
    const pts: XYZ[] = [[x, y, z - .08], [x + (r() - .5) * .08, y - long * .15, z + .02], [x + (r() - .5) * .12, y - long * .6, z + .03], [x + (r() - .5) * .16, y - long, z + .015]]
    wire(g, pts, .003, '#4a4228')
    const path = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)))
    for (let i = 0; i < long * 34; i++) spots.push({ at: path.getPoint(r()).add(new T.Vector3((r() - .5) * .05, (r() - .5) * .04, r() * .02)), size: .04 + r() * .045, seed: seed + s * 97 + i })
  }
  g.add(leaves(spots, tones))
  return g
}

// A timber or cement trough filled with soil, its top at y. With arms it hangs off the wall on two angle irons.
export function planter(x0: number, x1: number, y: number, z0: number, z1: number, color: string, arms = true) {
  const g = new T.Group(), w = x1 - x0, mid = (x0 + x1) / 2, d = z1 - z0, side = aged(color), iron = aged('#453a30')
  box(g, [mid, y - .09, z1 - .014], [w, .18, .026], side)
  box(g, [mid, y - .09, z0 + .014], [w, .18, .026], side)
  for (const x of [x0 + .014, x1 - .014]) box(g, [x, y - .092, z0 + d / 2], [.026, .172, d - .058], side)
  box(g, [mid, y - .17, z0 + d / 2], [w - .056, .016, d - .056], side)
  box(g, [mid, y - .05, z0 + d / 2], [w - .056, .02, d - .056], '#33281c')
  if (arms) for (const x of [x0 + .08, x1 - .08]) {
    rod(g, [x, y - .192, .006], [x, y - .192, z1], .012, iron, 6)
    rod(g, [x, y - .34, .006], [x, y - .196, z1 - .08], .01, iron, 6)
  }
  return g
}

// A rusty wire basket on two brackets fixed at depth back, holding dry earth and a few starved plants. Its rim is at y.
export function hangingBasket(mid: number, y: number, z0: number, z1: number, w: number, seed: number, back = 0) {
  const g = new T.Group(), r = random(seed), iron = aged('#6a4630'), x0 = mid - w / 2, x1 = mid + w / 2, low = y - .24
  for (const [ry, inset] of [[y, 0], [y - .12, .012], [low, .04]]) {
    const ring: XYZ[] = [[x0 + inset, ry, z0 + inset], [x1 - inset, ry, z0 + inset], [x1 - inset, ry, z1 - inset], [x0 + inset, ry, z1 - inset]]
    for (let i = 0; i < 4; i++) rod(g, ring[i], ring[(i + 1) % 4], .007, iron, 6)
  }
  for (let i = 0, n = Math.round(w / .07); i <= n; i++) {
    const x = x0 + w * i / n, x2 = x0 + .04 + (w - .08) * i / n
    rod(g, [x, y, z1], [x2, low, z1 - .04], .004, iron, 5)
    rod(g, [x, y, z0], [x2, low, z0 + .04], .004, iron, 5)
    rod(g, [x2, low, z0 + .04], [x2, low, z1 - .04], .004, iron, 5)
  }
  for (const x of [x0, x1]) {
    rod(g, [x, y, back + .006], [x, y, z0], .01, iron, 6)
    rod(g, [x, y - .34, back + .006], [x, low, z1 - .06], .009, iron, 6)
    box(g, [x, y - .18, back + .008], [.035, .42, .012], iron)
  }
  box(g, [mid, low + .06, (z0 + z1) / 2], [w - .12, .1, z1 - z0 - .11], '#4a3a26')
  for (let i = 0; i < 4; i++) g.add(shrub([x0 + .1 + (w - .2) * i / 3, low + .1, (z0 + z1) / 2], [.1, .2 + r() * .16, .08], 40, seed + i * 13,
    i % 2 ? ['#8a7a48', '#6e5c34', '#9a8a5a'] : olive))
  return g
}
