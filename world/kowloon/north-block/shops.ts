import { lots } from './lots'
import { fromPlan, type Plan } from './plan'
import { walkable } from '../studies/hairdresser/layout'
import * as T from 'three'
import { salon, barberSpot } from '../kwong-ming/workshop/salon'
import { foldGate } from '../kwong-ming/workshop/fold-gate'

// Shops carved into the ground floor of road-facing lots. Each has a frame on the road face: origin at the middle of
// the opening, +z (nx, nz) into the lot and +x (tx, tz) along the facade.
export type Shop = { lot: number, kind: 'cycle' | 'barber' | 'store' | 'dentist' | 'provisions', x: number, z: number, nx: number, nz: number, tx: number, tz: number, edge: number, width: number, depth: number }

export const shopSites: { lot: number, kind: Shop['kind'], at: number }[] = [
  { lot: 2, kind: 'cycle', at: .5 },
  // The hairdresser and Uncle Keung's provisions share the building left of alley B's mouth.
  { lot: 1, kind: 'barber', at: .7 },
  { lot: 12, kind: 'store', at: .5 },
  { lot: 14, kind: 'dentist', at: .5 },
  { lot: 1, kind: 'provisions', at: .29 },
]
const sizes = { cycle: [3.4, 3.9], barber: [4.0, 2.85], store: [3.2, 3.8], dentist: [3.0, 3.6], provisions: [2.8, 5.9] } as const

// Frontage line and centre line of the provisions model (kwong-ming/workshop/provisions.ts).
export const keung = { front: 1.07, middle: 1.22 }

function inside(p: Plan, poly: Plan[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j]
    if (zi > p[1] !== zj > p[1] && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c
  }
  return c
}

export function lotMetres(id: number): Plan[] {
  const found = lots.find(l => l.id === id)!
  let poly = found.poly.map(fromPlan)
  const area = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
  if (area < 0) poly = poly.reverse()
  return poly
}

export const shops: Shop[] = shopSites.map(({ lot, kind, at }) => {
  const poly = lotMetres(lot)
  // The road face is the longest edge whose middle is nearest the road.
  let best = -1, score = 1e9
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 5) return
    const s = (a[1] + b[1]) / 2 - L * .05
    if (s < score) { score = s; best = i }
  })
  const a = poly[best], b = poly[(best + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1])
  const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L
  let nx = -tz, nz = tx
  const mid: Plan = [a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at]
  if (!inside([mid[0] + nx * .3, mid[1] + nz * .3], poly)) { nx = -nx; nz = -nz }
  return { lot, kind, x: mid[0], z: mid[1], nx, nz, tx, tz, edge: best, width: sizes[kind][0], depth: sizes[kind][1] }
})

// Is (x, z) inside a shop room, with a clearance of r?
export function insideShop(x: number, z: number, r: number) {
  return shops.some(s => {
    const dx = x - s.x, dz = z - s.z
    const along = dx * s.tx + dz * s.tz, into = dx * s.nx + dz * s.nz
    // The north block salon is mirrored (mirrorSalon), so its own collision is read with the sideways axis flipped.
    if (s.kind === 'barber') {
      const x = salon.advance - into, z = -along
      if (Math.hypot(x - (barberSpot.x - salon.x), z - (barberSpot.z - salon.z)) < barberSpot.radius + r) return false
      return into > -.3 && into <= -.05 && Math.abs(along) < 1.6 || walkable(x, z, r, salon.advance)
    }
    if (s.kind === 'provisions') {
      // The shop model's own frame: x runs in from the frontage at 1.07, z across it. Shelves line z < .4, the counter z > 1.28.
      const x = into + keung.front, z = -dx * s.nz + dz * s.nx + keung.middle
      if (x > .6 && x < 1.5) return z > .1 + r && z < 1.14 - r
      return x >= 1.5 && x < 4.4 - r && z > .38 + r && z < 1.27 - r
    }
    return Math.abs(along) < s.width / 2 - r - .12 && into > -.3 && into < s.depth - r - .1
  })
}

// The pleated steel shutter across a road shop, in the shop's frame (origin mid-opening, +z into the lot). It folds sideways to one jamb
// and its top band is cut through with diamonds (study-4, study-14). The cycle shop leaves it half shut; the barber pushes it right back.
export function shopGate(s: Shop) {
  const gate = new T.Group()
  // The barber's gate folds to the other jamb, clear of the doorway.
  const side = s.kind === 'barber' ? 1 : -1
  foldGate(gate, side, 0, 2.5, s.width - .1, s.kind === 'cycle' ? .6 : .85, s.kind === 'cycle' ? '#9aa19a' : '#6b7a70')
  gate.position.set(0, 0, -.1 - 1.43)
  gate.rotation.y = -side * Math.PI / 2
  return gate
}
