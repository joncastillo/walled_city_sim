import { random } from '../../../../engine/objects'
import type { At, Parts } from './fittings'

// The floor slabs showing on a road face, the streaks below the sills and a few tin awnings over windows, so the
// storeys read from the street. Heights follow the block's 2.9 m storey and window spacing; wear is inferred.
export function floorEdges(p: Parts, at: At, yaw: number, L: number, floors: number, clear: number, seed: number, low: boolean) {
  const r = random(seed * 13 + 5)
  const slab = ['#8d877a', '#9a9283', '#756f62', '#a39a86'][Math.floor(r() * 4)]
  const put = (color: string, u: number, y: number, out: number, w: number, h: number, d: number) => {
    const [x, z] = at(u, out)
    p.box(color, x, y, z, w, h, d, yaw)
  }
  for (let f = 1; f < floors; f++) {
    const y = f * 2.9
    if (y < clear + .2) continue
    // The edge is cast in lengths that never quite line up; one in eight has spalled away.
    for (let u = -L / 2; u < L / 2 - .2;) {
      const w = Math.min(L / 2 - u, 1.1 + r() * 1.6)
      if (r() > .12) {
        const drop = (r() - .5) * .025
        put(slab, u + w / 2, y + drop, .04, w - .015, .11, .08)
        put('#3f3a31', u + w / 2, y + drop - .068, .025, w - .03, .026, .05)
      } else put('#6a4a35', u + w / 2, y - .02, .012, w - .1, .03, .024)
      u += w
    }
  }
  // Water and rust run down from the sills.
  for (let f = 1; f < floors; f++) for (let u = -L / 2 + 1.2; u < L / 2 - .5; u += 2.4) {
    if (r() > (low ? .15 : .4)) continue
    const long = .25 + r() * .55, x = u + (r() - .5) * 1.1
    if (f * 2.9 + .6 - long < clear) continue
    put(r() < .3 ? '#6e4a30' : '#554f43', x, f * 2.9 + .6 - long / 2, .004, .025 + r() * .045, long, .006)
  }
  // Corrugated sheets on two struts over some windows.
  for (let f = 1; f < Math.min(floors, 6); f++) for (let u = -L / 2 + 1.2; u < L / 2 - .9; u += 2.4) {
    if (r() > .09) continue
    const y = f * 2.9 + 2.06, color = ['#7a8a84', '#8c5a3e', '#98968a', '#5f7d68'][Math.floor(r() * 4)], w = 1.35 + r() * .3
    for (let k = 0; k < 4; k++) put(color, u, y - k * .045, .08 + k * .13, w, .022, .14)
    for (let k = 0; k <= 8; k++) put(color, u - w / 2 + k * w / 8, y - .112, .47, .04, .05, .02)
    for (const s of [-1, 1]) put('#38352e', u + s * (w / 2 - .06), y - .2, .12, .025, .28, .025)
  }
}
