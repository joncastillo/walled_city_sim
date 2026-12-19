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
      tube([wall(r() * .15, .03, y), wall(.14 + r() * .1, deep, y), wall(1.7 + r() * .1, deep, y - r() * .03), wall(1.86 + r() * .1, .03, y)], .007 + r() * .009, pick(['#eceee4', '#cfd2c6', '#a9ada4', '#f2eedc', '#a8714a']))
    }
    for (let k = 0; k < 4; k++) { const u = .15 + k * .42 + r() * .15; tube([wall(u, .15, 2.28), wall(u + (k % 2 ? .7 : -.4), .15, 3.2)], .018, '#d8c8a8') }
    // The big main: along under the rack, then up through a wide elbow.
    tube([wall(-.1, .21, 2.34), wall(.6, .21, 2.34), wall(1.2, .21, 2.35), wall(1.42, .21, 2.45), wall(1.5, .21, 2.7), wall(1.52, .2, 3.6)], .07, '#dfe2d6')
    // Flanged unions on the main, and a concrete ledge with its ragged lip over the rack.
    for (const u of [.12, 1.05]) { const p = wall(u, .21, 2.34); soup.add(new T.CylinderGeometry(.095, .095, .045, 12).rotateX(Math.PI / 2), '#8a5232', p.x, p.y, p.z, yawAt(s + u)) }
    for (let u = .1; u < 1.7; u += .2) { const p = wall(u, .08, 3.3 - r() * .03); soup.box(pick(['#8d8a80', '#77746a']), p.x, p.y, p.z, .16, .09 + r() * .05, .21, yawAt(s + u)) }
    const hub = wall(.62, .21, 2.34), yaw = yawAt(s + .62)
    soup.add(new T.CylinderGeometry(.105, .105, .22, 12).rotateX(Math.PI / 2), '#b4b8aa', hub.x, hub.y, hub.z, yaw)
    for (const u of [.5, .74]) { const p = wall(u, .21, 2.34); soup.add(new T.CylinderGeometry(.125, .125, .045, 12).rotateX(Math.PI / 2), '#9a9e92', p.x, p.y, p.z, yaw) }
    const wheel = wall(.62, .36, 2.36), stem = wall(.62, .31, 2.36)
    soup.add(new T.CylinderGeometry(.014, .014, .12, 6).rotateZ(Math.PI / 2), '#8a8e84', stem.x, stem.y, stem.z, yaw)
    soup.add(new T.TorusGeometry(.11, .017, 5, 18).rotateY(Math.PI / 2), '#c0402c', wheel.x, wheel.y, wheel.z, yaw)
    for (const turn of [0, Math.PI / 2]) soup.add(new T.BoxGeometry(.014, .2, .014).rotateX(turn), '#c0402c', wheel.x, wheel.y, wheel.z, yaw)
    // A bare tube lamp over the lane beside every other rack.
    const lamp = v(s + 2.1, side * .2, 3.02)
    for (let k = 0; k < 4; k++) tube([v(s + 1.7 + k * .17, side * (half - .04), 2.42 + k * .03), v(s + 2.6 + k * .17, -side * (half - .04), 3.25 + k * .05)], .05 - k * .006, pick(['#3c4650', '#56616a', '#6e4a34']))
    if (r() < .6 && takeSpace([[v(s + 1.7, side * .2, 3.02), v(s + 2.5, side * .2, 3.02), .04]])) lamps.push(new T.CylinderGeometry(.028, .028, .9, 8).rotateX(Math.PI / 2).rotateY(yawAt(s + 2.1)).translate(lamp.x, lamp.y, lamp.z))
  }
  return lamps
}
