import * as T from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { noise } from '.'
import { litterSkins } from './litter'

// Sodden sheets: newsprint and wrapping paper that has been crushed, half opened and left in the wet. Each
// is crumpled into small planes that meet in sharp creases, has its corners or a side rolled right back over
// itself, and is stained darker where the water has crept in. Metres, floor at y = 0.

type Rand = () => number
const crease = .5

// The crumple: the sheet is broken into cells round scattered points, each cell tilted its own way, and
// neighbouring planes are blended only close to where they meet.
function creased(w: number, d: number, r: Rand, high: number) {
  const size = Math.max(w, d)
  const cells = Array.from({ length: 14 }, () => ({ x: (r() - .5) * w, z: (r() - .5) * d, y: r() * high, sx: (r() - .5) * high * 9 / size, sz: (r() - .5) * high * 9 / size }))
  return (x: number, z: number) => {
    let sum = 0, weight = 0
    for (const c of cells) {
      const k = Math.exp(-Math.hypot(x - c.x, z - c.z) / (size * .035))
      sum += k * (c.y + (x - c.x) * c.sx + (z - c.z) * c.sz); weight += k
    }
    return sum / weight
  }
}

// Turns back everything past a line, round a bend of this radius: the paper rolls over without stretching.
function rollBack(p: T.BufferAttribute | T.InterleavedBufferAttribute, nx: number, nz: number, at: number, turn: number, radius: number) {
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), over = x * nx + z * nz - at
    if (over <= 0) continue
    const angle = Math.min(turn, over / radius), rest = over - angle * radius
    const along = radius * Math.sin(angle) + rest * Math.cos(angle) - y * Math.sin(angle)
    const up = radius * (1 - Math.cos(angle)) + rest * Math.sin(angle) + y * Math.cos(angle)
    p.setXYZ(i, x + nx * (along - over), up, z + nz * (along - over))
  }
}

// `high` is how far the creases stand, `rolls` how many edges are turned back and `lifted` how far round.
export function soddenGeometry(w: number, d: number, seed: number, { high = .014, rolls = 1, lifted = 2.7 } = {}) {
  const r = random(seed), n = lightGraphics ? 8 : 12
  const geo = new T.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2)
  const p = geo.attributes.position, s = r() * 90, crumple = creased(w, d, r, high)
  const stains = Array.from({ length: 3 }, () => ({ x: (r() - .5) * w, z: (r() - .5) * d, far: (.2 + r() * .35) * Math.max(w, d) }))
  const colour: number[] = []
  // Pulped edges are ragged at two sizes: long bites and a fine fringe.
  const bite = (along: number, side: number) => .22 * noise(along * 3 + s + side * 17, side * 3.1) ** 2 + .05 * noise(along * 17 + s, side * 5)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i)
    const x = w * (-.5 + bite(v, 0) + (u + .5) * (1 - bite(v, 0) - bite(v, 1)))
    const z = d * (-.5 + bite(u, 2) + (v + .5) * (1 - bite(u, 2) - bite(u, 3)))
    p.setXYZ(i, x, crumple(x, z), z)
    // Water soaks in from the low places and the edges and leaves a brown tide line.
    let wet = 0, tide = 0
    for (const stain of stains) {
      const far = Math.hypot(x - stain.x, z - stain.z) / stain.far + (noise(x * 60 + s, z * 60) - .5) * .45
      wet = Math.max(wet, 1 - T.MathUtils.smoothstep(far, .75, 1))
      tide = Math.max(tide, 1 - Math.min(1, Math.abs(far - 1) / .14))
    }
    const rim = Math.max(Math.abs(u), Math.abs(v)) > .43 ? .12 : 0
    const k = 1 - .3 * wet - .16 * tide - rim - .12 * noise(x * 130 + s, z * 130)
    colour.push(k, k * (1 - .06 * wet - .05 * tide), k * (1 - .14 * wet - .12 * tide))
  }
  let low = Infinity
  for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i))
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - low)
  for (let f = 0; f < rolls; f++) {
    const a = r() * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a)
    let far = 0
    for (let i = 0; i < p.count; i++) far = Math.max(far, p.getX(i) * nx + p.getZ(i) * nz)
    rollBack(p, nx, nz, far * (.3 + r() * .4), lifted * (.55 + r() * .45), .004 + r() * .007)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeBoundingBox()
  geo.translate(0, .0012 - geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  // Smooth over the rolls and gentle swells, hard along the creases.
  return toCreasedNormals(geo, crease)
}

let papers: T.MeshStandardMaterial[] | undefined
// The litter's own newsprint, wet: a little glossy and shaded by the stains on each sheet.
const soddenPapers = () => papers ??= litterSkins().paper.map((skin, i) => {
  const wet = skin.clone()
  wet.flatShading = false; wet.vertexColors = true; wet.roughness = .42 + i * .07
  return wet
})

// One sheet as a piece for a pile: see `settle`. `tone` picks which of the four papers it is.
export function soddenSheet(w: number, d: number, seed: number, tone: number, fold?: Parameters<typeof soddenGeometry>[3]) {
  const g = new T.Group()
  const sheet = new T.Mesh(soddenGeometry(w, d, seed, fold), soddenPapers()[tone % 4])
  // `settle` drapes the sheet and keeps its creases sharp.
  sheet.userData.crease = crease
  g.add(sheet)
  g.userData.lie = 'soft'
  return g
}
