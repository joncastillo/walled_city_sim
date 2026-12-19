import * as T from 'three'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { curveStretches, takeSpace } from './pipe-space'

// Tight racks: thin pale pipes run close together over a soot-black stretch of wall, crossed by steep braces, with
// one big elbowed main and a flanged valve (P22, P37). Nothing here is below 2.25 m. Returns the lamp tubes (P23).
export function lanePipesTight(soup: Parts, { at, total, half, skip, low }: Lane, fans: { s: number }[]) {
  const plain = (soup as Parts & { raw?: Parts }).raw ?? soup // The thin pipes stay pale, so they read against the soot.
  const r = random(8117)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const yawAt = (s: number) => { const p = at(s, 0); return Math.atan2(p.dx, p.dz) }
  const lamps: T.BufferGeometry[] = []
  const tube = (points: T.Vector3[], radius: number, color: string) => {
    const curve = new T.CatmullRomCurve3(points, false, 'catmullrom', .12)
    if (!takeSpace(curveStretches(curve, radius, points.length * 6))) return
    ;(radius < .02 ? plain : soup).add(new T.TubeGeometry(curve, points.length * (low ? 6 : 14), radius, low ? 5 : 7), color)
  }
  for (let s = 11.4, gap = 0; s < total - 3; s += gap) {
    const side = r() < .5 ? -1 : 1
    gap = .4
    if (!open(s) || !open(s + .9) || !open(s + 1.8) || fans.some(f => s + 1.9 > f.s && s < f.s + 1.8)) continue // Clear of the fans.
    gap = (low ? 9 : 4.5) + r() * 2
    const wall = (u: number, deep: number, y: number) => v(s + u, side * (half - deep), y)
    for (const u of [.45, 1.35]) { const p = wall(u, .012, 2.75); soup.box('#14110e', p.x, p.y, p.z, .012, .9, .92, yawAt(s + u)) }
    for (let k = 0, y = 2.3; k < (low ? 7 : 15) && y < 3.15; k++, y += .034 + r() * .022) {
      const deep = .07 + (k % 3) * .012
      tube([wall(r() * .15, .03, y), wall(.14 + r() * .1, deep, y), wall(1.7 + r() * .1, deep, y - r() * .03), wall(1.86 + r() * .1, .03, y)], .007 + r() * .009, pick(['#c4c6bd', '#a9ada4', '#8c9188', '#d2d0c2', '#7a5a42']))
    }
    for (let k = 0; k < 4; k++) { const u = .15 + k * .42 + r() * .15; tube([wall(u, .15, 2.28), wall(u + (k % 2 ? .35 : -.12), .15, 3.2)], .011, '#4a3a2c') }
    // The big main: along under the rack, then up through a wide elbow.
    tube([wall(-.1, .21, 2.34), wall(.6, .21, 2.34), wall(1.2, .21, 2.35), wall(1.42, .21, 2.45), wall(1.5, .21, 2.7), wall(1.52, .2, 3.6)], .06, '#9da298')
    const hub = wall(.62, .21, 2.34), yaw = yawAt(s + .62)
    soup.box('#5c6058', hub.x, hub.y, hub.z, .15, .15, .18, yaw)
    for (const u of [.5, .74]) { const p = wall(u, .21, 2.34); soup.add(new T.CylinderGeometry(.1, .1, .035, 10).rotateX(Math.PI / 2), '#4a4c46', p.x, p.y, p.z, yaw) }
    const wheel = wall(.62, .21, 2.52)
    soup.add(new T.CylinderGeometry(.012, .012, .12, 6), '#3c403c', wheel.x, wheel.y - .05, wheel.z)
    soup.add(new T.TorusGeometry(.075, .012, 5, 16).rotateX(Math.PI / 2), '#a03222', wheel.x, wheel.y + .02, wheel.z)
    // A bare tube lamp over the lane beside every other rack.
    const lamp = v(s + 2.1, side * .2, 3.02)
    if (r() < .6 && takeSpace([[v(s + 1.85, side * .2, 3.02), v(s + 2.35, side * .2, 3.02), .04]])) lamps.push(new T.CylinderGeometry(.018, .018, .55, 6).rotateX(Math.PI / 2).rotateY(yawAt(s + 2.1)).translate(lamp.x, lamp.y, lamp.z))
  }
  return lamps
}
