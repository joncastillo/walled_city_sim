import * as T from 'three'
import { random } from '../../../../engine/objects'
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
  const lamps: T.BufferGeometry[] = [], spots: { s: number, side: number }[] = []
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
    spots.push({ s, side })
    const wall = (u: number, deep: number, y: number) => v(s + u, side * (half - deep), y)
    for (const u of [.45, 1.35]) { const p = wall(u, .012, 2.75); soup.box('#14110e', p.x, p.y, p.z, .012, .9, .92, yawAt(s + u)) }
    for (let k = 0, y = 2.3; k < (low ? 7 : 15) && y < 3.15; k++, y += .034 + r() * .022) {
      const deep = .07 + (k % 3) * .012
      tube([wall(r() * .15, .03, y), wall(.14 + r() * .1, deep, y), wall(1.7 + r() * .1, deep, y - r() * .03), wall(1.86 + r() * .1, .03, y)], .007 + r() * .009, pick(['#8d9089', '#777b72', '#5c5f58', '#99968a', '#6e4a34']))
    }
    for (let k = 0; k < 4; k++) { const u = .15 + k * .42 + r() * .15; tube([wall(u, .15, 2.28), wall(u + (k % 2 ? .7 : -.4), .15, 3.2)], .018, '#6e6455') }
    // The big main: along under the rack, then up through a wide elbow.
    tube([wall(-.1, .21, 2.34), wall(.6, .21, 2.34), wall(1.2, .21, 2.35), wall(1.42, .21, 2.45), wall(1.5, .21, 2.7), wall(1.52, .2, 3.6)], .07, '#dfe2d6')
    // Flanged unions on the main, and a concrete ledge with its ragged lip over the rack.
    for (const u of [.12, 1.05]) { const p = wall(u, .21, 2.34); soup.add(new T.CylinderGeometry(.095, .095, .045, 12).rotateX(Math.PI / 2), '#8a5232', p.x, p.y, p.z, yawAt(s + u)) }
    for (let u = .1; u < 1.7; u += .2) { const p = wall(u, .08, 3.3 - r() * .03); soup.box(pick(['#8d8a80', '#77746a']), p.x, p.y, p.z, .16, .09 + r() * .05, .21, yawAt(s + u)) }
    const hub = wall(.62, .21, 2.34), yaw = yawAt(s + .62)
    soup.add(new T.CylinderGeometry(.105, .105, .22, 12).rotateX(Math.PI / 2), '#b4b8aa', hub.x, hub.y, hub.z, yaw)
    for (const u of [.5, .74]) { const p = wall(u, .21, 2.34); soup.add(new T.CylinderGeometry(.125, .125, .045, 12).rotateX(Math.PI / 2), '#9a9e92', p.x, p.y, p.z, yaw) }
    // The valve's bonnet and gland standing out from the body, rusted, with its bolts.
    for (const [deep, rad, long, color] of [[.33, .07, .08, '#8a4a26'], [.39, .05, .025, '#5a4636'], [.43, .03, .08, '#9a9e92']] as const) {
      const p = wall(.62, deep, 2.36)
      soup.add(new T.CylinderGeometry(rad, rad, long, 10).rotateZ(Math.PI / 2), color, p.x, p.y, p.z, yaw)
    }
    for (const u of [.5, .74]) for (let k = 0; k < 8; k++) { const p = wall(u, .21 + Math.cos(k * .785) * .11, 2.34 + Math.sin(k * .785) * .11); soup.box('#a08466', p.x, p.y, p.z, .024, .024, .06, yaw) }
    // Steep joined lengths crowding in front of the rack, each with sockets, leaning both ways (P37).
    for (let k = 0; k < (low ? 4 : 12); k++) {
      const u = .05 + r() * 1.6, deep = .24 + r() * .14, lean = (r() < .5 ? -1 : 1) * (.2 + r() * .5), y = 2.25 + r() * .15
      const points = [wall(u, deep, y), wall(u + lean, deep, y + .65 + r() * .3), wall(u + lean * 1.3, .03, y + 1.1 + r() * .3)]
      const radius = .012 + r() * r() * .022
      const color = pick(['#62665e', '#6a4630', '#4a2e20', '#80837a', '#3a3d37']), keep = k % 4 === 0 // Few, so the level racks read.
      if (keep) tube(points, radius, color)
      for (const f of [.15 + r() * .2, .65 + r() * .2]) {
        if (!keep) continue
        const p = points[0].clone().lerp(points[1], f), along = points[1].clone().sub(points[0]).normalize()
        const g = new T.CylinderGeometry(radius * 1.6, radius * 1.6, .05, 8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along))
        soup.add(g, '#7a4a2c', p.x, p.y, p.z)
      }
    }
    // Ragged fine wire hanging across the whole of it.
    for (let k = 0; k < (low ? 6 : 30); k++) {
      const u = r() * 1.7, deep = .28 + r() * .2, y = 2.75 + r() * .5
      const points = [wall(u, deep, y), wall(u + r() * .2, deep + r() * .1, Math.max(2.24, y - .2 - r() * .5)), wall(u + .2 + r() * .5, deep, y - r() * .3)]
      const radius = .002 + r() * .004, color = pick(['#15120f', '#15120f', '#3a2c20', '#2c2f2c'])
      if (k % 5 === 0) tube(points, radius, color)
    }
    // Cracks running through the ledge face.
    for (let k = 0, u = .2, y = 3.33; k < 26; k++, u += .05, y += (r() - .5) * .07) { const p = wall(u, .188, y); soup.box('#14110e', p.x, p.y, p.z, .006, .008 + r() * .012, .07, yawAt(s + u)) }
    // A bare tube lamp over the lane beside every other rack.
    const lamp = v(s + 2.1, side * .2, 3.02)
    for (let k = 0; k < 4; k++) tube([v(s + 1.7 + k * .17, side * (half - .04), 2.42 + k * .03), v(s + 2.6 + k * .17, -side * (half - .04), 3.25 + k * .05)], .05 - k * .006, pick(['#3c4650', '#56616a', '#6e4a34']))
    if (r() < .6 && takeSpace([[v(s + 1.7, side * .2, 3.02), v(s + 2.5, side * .2, 3.02), .04]])) lamps.push(new T.CylinderGeometry(.028, .028, .9, 8).rotateX(Math.PI / 2).rotateY(yawAt(s + 2.1)).translate(lamp.x, lamp.y, lamp.z))
  }
  return { lamps, spots }
}
