import * as T from 'three'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { laneTrunk } from './lane-trunk'
import { curveStretches, takeSpace } from './pipe-space'
import { claimed } from './wall-claims'

// The pipes overhead: the bracketed service run first (lane-trunk.ts),
// and the curtain of hose at the water point (P26).
export function lanePipes(soup: Parts, decals: T.Mesh[], lane: Lane) {
  const { at, total, half, skip, low } = lane
  const plain = (soup as Parts & { raw?: Parts }).raw ?? soup // Hose brings its own dull colour.
  const spots = laneTrunk(decals, lane)
  const fans = spots.slice(0, 1) // The fan (lane-fan.ts) comes first: the red characters go on the wall beside it.
  const r = random(6071)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }

  // The hose curtain either side of the water point, red and black, down the wall to the floor (lane-services.ts).
  // Hose brings its own dull colour: rust and chips read as stripes on anything this thin.
  const hose = (points: T.Vector3[], radius: number, color: string) => {
    const curve = new T.CatmullRomCurve3(points)
    if (takeSpace(curveStretches(curve, radius, points.length * 6))) plain.add(new T.TubeGeometry(curve, points.length * (low ? 5 : 10), radius, low ? 5 : 6), color)
  }
  let s = total * .55
  while (s < total - 2 && !open(s)) s += .5
  const hoses = ['#8c2a22', '#15161a', '#15161a', '#15161a', '#2b2c2a', '#8a8a72']
  for (let k = 0, n = low ? 10 : 60; k < n; k++) {
    const a = s + (k % 2 ? .36 + r() * .55 : -.45 - r() * .45), o = half - .035 - r() * .08, x = (r() - .5) * .3
    const points = [v(a + x, o, 3 + r() * .5), v(a, o, 2.2 + r() * .3), v(a + (r() - .5) * .18, o, 1.1 + r() * .4), v(a + (r() - .5) * .22, o, .25 + r() * .35), v(a + (r() - .5) * .5, o - r() * .08, .05)]
    if (points.some(p => claimed(new T.Box3(p, p)))) continue
    hose(points, .009 + r() * r() * .022, pick(hoses))
  }
  return { fans, spots }
}
