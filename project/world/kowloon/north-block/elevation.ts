import { alleyBMetres, alleyWidth } from './plan'

// Ground height in the block. The site was flat: the 1970 Lands Department sheet (HE08) shows no contours or spot heights
// across Kowloon City, so alley floors are level and the climbs in the photographs are stairs to upper levels (study-1,
// study-4, blue5) and sills a step above the lane. Floors dip to a drain channel (study-0, moma96, blue5).
export const storeyRise = 2.9

const line = alleyBMetres
const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]))
const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0))
export const alleyLength = lengths.reduce((a, b) => a + b, 0)

// A point on alley B at distance s, with its unit direction and left normal.
export function pointAt(s: number) {
  let i = 0
  while (i < lengths.length - 1 && s > starts[i] + lengths[i]) i++
  const a = line[i], b = line[i + 1], t = Math.max(0, Math.min(1, (s - starts[i]) / lengths[i]))
  const dx = (b[0] - a[0]) / lengths[i], dz = (b[1] - a[1]) / lengths[i]
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz, nx: -dz, nz: dx }
}

export function alongB(x: number, z: number) {
  let best = { s: 0, off: 0, dist: 1e9 }
  line.slice(1).forEach((b, i) => {
    const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
    const px = a[0] + dx * t, pz = a[1] + dz * t, dist = Math.hypot(x - px, z - pz)
    if (dist < best.dist) best = { s: starts[i] + t * lengths[i], off: ((x - px) * -dz + (z - pz) * dx) / Math.sqrt(l2), dist }
  })
  return best
}

// One wall stair up to a first-storey gallery, as in study-4 and blue5. It hugs the left wall of alley B.
// Up one flight, along a roofed passageway at first-storey level, and down a second flight (blue5, study-1).
export const stair = { s: 13, treads: 12, tread: .3, width: .7, edge: alleyWidth / 2 - .08, run: 11 }
export const stairRise = storeyRise / stair.treads

// The stair and gallery are switched off: no source places them in alley B (docs-project/research/map-block.md, Route evidence).
// The model is kept so it can return if a location match is found.
export const stairEnabled = false

// Height of the stair or gallery at (x, z), or -1 when the point is not on it.
export function stairAt(x: number, z: number) {
  if (!stairEnabled) return -1
  const b = alongB(x, z)
  const near = stair.edge - stair.width, far = stair.edge
  if (b.off < near || b.off > far) return -1
  const u = b.s - stair.s, flight = stair.treads * stair.tread
  if (u < 0 || u > 2 * flight + stair.run) return -1
  if (u < flight) return (Math.floor(u / stair.tread) + 1) * stairRise
  if (u < flight + stair.run) return storeyRise
  return Math.max(0, storeyRise - (Math.floor((u - flight - stair.run) / stair.tread) + 1) * stairRise)
}

// The surface under (x, z) nearest to the height y the walker is at. Level ground is 0.
export function floorAt(x: number, z: number, y = 0) {
  const h = stairAt(x, z)
  if (h >= 0 && Math.abs(h - y) <= stairRise + .2) return h
  return 0
}

// Is (x, z) open at height y? Above the lane a walker must stay on the stair and gallery.
export function standable(x: number, z: number, y: number) {
  if (y < .6) return true
  const h = stairAt(x, z)
  return h >= 0 && Math.abs(h - y) <= stairRise + .2
}
