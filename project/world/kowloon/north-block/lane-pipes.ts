import * as T from 'three'
import { random } from '../../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { laneFan } from './lane-cables-fan'
import { lanePipesTight } from './lane-pipes-tight'
import { lanePipeRacks } from './lane-pipes-racks'
import { takeSpace, type Stretch } from './pipe-space'

// The pipe canopy overhead: racks of parallel pipe on angle-iron bearers, and swan necks that come down out of the
// dark, run a way and go back up (P22, P23, P37). Heights in metres; nothing here is below 2.4.
export function lanePipes(soup: Parts, lane: Lane) {
  const { at, total, half, skip, low } = lane
  const fans = laneFan((soup as Parts & { raw?: Parts }).raw ?? soup, lane) // Kept pale and dusty, not rusted.
  // The fan, then the near racks, take their room first.
  const { lamps, spots } = lanePipesTight(soup, lane, fans)
  lanePipeRacks(soup, lane)
  const r = random(3317)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const yawAt = (s: number) => { const p = at(s, 0); return Math.atan2(p.dx, p.dz) }
  const metals = ['#a8aba2', '#8f948a', '#71766d', '#8a6648', '#6a4632', '#b0aa98', '#62756a']
  // A pipe through the given corners with rounded elbows, put up only if all of it has room.
  const run = (corners: T.Vector3[], radius: number, color: string) => {
    const path = new T.CurvePath<T.Vector3>(), bend = .07 + radius * 2
    let from = corners[0]
    for (let i = 1; i < corners.length; i++) {
      const b = corners[i], next = corners[i + 1], length = from.distanceTo(b)
      if (!next) { path.add(new T.LineCurve3(from, b)); break }
      const cut = Math.min(bend, length * .45, b.distanceTo(next) * .45)
      const p = b.clone().lerp(from, cut / length), q = b.clone().lerp(next, cut / b.distanceTo(next))
      path.add(new T.LineCurve3(from, p))
      path.add(new T.QuadraticBezierCurve3(p, b, q))
      from = q
    }
    const parts = Math.ceil(path.getLength() / (low ? .16 : .08))
    const points = path.getSpacedPoints(parts)
    if (!takeSpace(points.slice(1).map((b, i): Stretch => [points[i], b, radius]))) return false
    soup.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), parts, radius, low ? 5 : 7), color)
    return true
  }
  // A screwed coupling or a wrap of lagging.
  const collar = (a: T.Vector3, b: T.Vector3, t: number, radius: number, color: string, long = .05) => {
    const g = new T.CylinderGeometry(radius, radius, long, low ? 6 : 8)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    const p = a.clone().lerp(b, t)
    soup.add(g, color, p.x, p.y, p.z)
  }

  for (let s0 = 10.4, gap = 0; s0 < total - 3; s0 += gap) {
    const length = 2.2 + r() * 2, deck = 2.66 + r() * .22
    gap = .4
    if (!open(s0) || !open(s0 + length / 2) || !open(s0 + length)) continue
    gap = length + (low ? 3 : .8) + r() * 1.5
    for (let s = s0 + .25; s < s0 + length; s += 1.3) {
      if (takeSpace([[v(s, half - .02, deck), v(s, -half + .02, deck), .018]])) { const c = at(s, 0); soup.box('#3a3029', c.x, deck, c.z, half * 2 - .04, .03, .03, yawAt(s)) }
    }
    // Laid side by side on the bearers, clear of the cable bundle low on the left wall (build.ts).
    let o = -half + .09
    for (let k = 0; k < (low ? 5 : 9) && o < half - .08; k++) {
      const radius = .016 + r() * r() * .03, color = pick(metals), y = deck + .02 + radius
      const start = s0 + r() * .4, end = s0 + length - r() * .6, mid = (start + end) / 2
      const corners = [v(start, o, y), v(mid, o + (r() - .5) * .03, y), v(end, o, y)]
      // Each end turns up into the dark, or bends away into the wall.
      if (r() < .65) corners.unshift(v(start - .05, o, y + .8 + r() * 1.4))
      if (r() < .65) corners.push(v(end + .05, o, y + .8 + r() * 1.4))
      else corners.push(v(end + .12, (o < 0 ? -1 : 1) * (half - .02), y))
      if (run(corners, radius, color)) for (let t = start + .5 + r(); t < end - .2; t += 1.1 + r()) collar(v(start, o, y), v(end, o, y), (t - start) / (end - start), radius * 1.35, r() < .2 ? '#c9c5b4' : '#4c4a42')
      o += radius + .035 + r() * .07
    }
  }

  // Thick swan necks, each down from above, along for a metre or so and up again, some with a lagged joint.
  for (let s = 10.6 + r(); s < total - 2.5; s += (low ? 4.5 : 2.3) + r() * 1.6) {
    if (!open(s)) continue
    const radius = .034 + r() * .022, color = pick(metals), o = (r() - .5) * (half * 2 - .5), y = 2.5 + r() * .5, long = .5 + r() * 1.1
    const a = v(s, o, y), b = v(s + long, o + (r() - .5) * .35, y + (r() - .5) * .1)
    if (!run([v(s - .1, o, 3.9 + r()), a, b, v(s + long + .1, o, 3.8 + r())], radius, color)) continue
    collar(a, b, .3 + r() * .4, radius * 1.3, r() < .4 ? '#c9c5b4' : '#46423a', r() < .3 ? .22 : .06)
  }
  return { lamps, fans, spots }
}
