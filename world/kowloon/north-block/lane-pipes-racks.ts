import * as T from 'three'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { curveStretches, takeSpace } from './pipe-space'
import { claimed } from './wall-claims'

// The near racks: pipes of every gauge stacked on wall brackets above head height, with flanged valves and rags,
// steep lengths slanting across overhead (P22, P37) and the curtain of hose behind the water point (P26).
export function lanePipeRacks(soup: Parts, { at, total, half, skip, low }: Lane) {
  const r = random(6071)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const yawAt = (s: number) => { const p = at(s, 0); return Math.atan2(p.dx, p.dz) }
  const up = new T.Vector3(0, 1, 0)
  const metals = ['#d6d9cf', '#b9beb4', '#989d94', '#c49468', '#8a5638', '#e2ddcb', '#7f9488', '#5b5f58']
  const rags = ['#cfc8b2', '#a59d88', '#9a7a6a', '#d8d4c4', '#7d8a92', '#8c4a3e']
  // A cylinder along the line from a to b, centred t of the way.
  const disc = (a: T.Vector3, b: T.Vector3, t: number, radius: number, long: number, color: string) => {
    const g = new T.CylinderGeometry(radius, radius, long, low ? 6 : 10)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()))
    const p = a.clone().lerp(b, t)
    soup.add(g, color, p.x, p.y, p.z)
  }
  const tube = (points: T.Vector3[], radius: number, color: string, tension = .5) => {
    const curve = new T.CatmullRomCurve3(points, false, 'catmullrom', tension)
    if (!takeSpace(curveStretches(curve, radius, points.length * 6))) return false
    soup.add(new T.TubeGeometry(curve, points.length * (low ? 6 : 14), radius, low ? 5 : 7), color)
    return true
  }
  // A crumpled rag hung by its top edge, seen from both sides.
  const rag = (p: T.Vector3, wide: number, tall: number, yaw: number) => {
    const g = new T.PlaneGeometry(wide, tall, 3, 3), q = g.getAttribute('position')
    for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (.6 + r() * .6), q.getY(i) - tall / 2 - r() * .03, (r() - .5) * .07)
    g.computeVertexNormals()
    const color = pick(rags)
    soup.add(g.clone(), color, p.x, p.y, p.z, yaw)
    soup.add(g, color, p.x, p.y, p.z, yaw + Math.PI)
  }

  for (let s0 = 10.3, gap = 0; s0 < total - 2.5; s0 += gap) {
    const length = 1.8 + r() * 1.8, side = r() < .5 ? -1 : 1
    gap = .35
    if (!open(s0) || !open(s0 + length / 2) || !open(s0 + length)) continue
    gap = (low ? 4.5 : 2.3) + r()
    const wall = (s: number, deep: number, y: number) => v(s, side * (half - deep), y)
    let y = 2.27 + r() * .08
    for (let s = s0 + .15; s < s0 + length; s += .9) {
      const arm = wall(s, .11, y - .03), c = wall(s, .025, y + .34)
      soup.box('#4a3628', arm.x, arm.y, arm.z, .2, .025, .03, yawAt(s))
      soup.box('#4a3628', c.x, c.y, c.z, .025, .75, .035, yawAt(s))
      // A flat brace from the arm's end back down to the wall.
      tube([wall(s, .2, y - .045), wall(s, .025, y - .2)], .008, '#3a2c22')
    }
    for (let k = 0, n = low ? 3 : 7; k < n && y < 3.25; k++) {
      const radius = .011 + r() * r() * .045, color = pick(metals), deep = .095 + r() * .05
      y += radius
      const a = s0 + r() * .25, b = s0 + length - r() * .25, end = r()
      const points = [wall(a, deep, y), wall((a + b) / 2, deep, y - r() * .015), wall(b, deep, y)]
      // Most leave upward at a slant, some turn into the wall.
      if (end < .5) points.push(wall(b + .12, deep, y + .06), wall(b + .45 + r() * .4, deep, y + .7 + r() * .7))
      else points.push(wall(b + .1, .035, y))
      if (r() < .4) points.unshift(wall(a - .3, deep, y + .7 + r() * .5), wall(a - .07, deep, y + .05))
      if (tube(points, radius, color, .15)) {
        const from = wall(a, deep, y), to = wall(b, deep, y)
        for (let t = .12 + r() * .2; t < .95; t += .16 + r() * .18) disc(from, to, t, radius * (1.25 + r() * .25), .025 + r() * .04, pick(['#4c4a42', '#6b4a35', '#c9c5b4']))
        if (radius > .028 && r() < .8) {
          const t = .3 + r() * .4, p = from.clone().lerp(to, t)
          disc(from, to, t, radius * 1.45, .13, '#6a6d66')
          for (const d of [-.075, .075]) disc(from, to, t + d / (b - a), radius * 1.9, .022, '#45443e')
          const out = wall((a + b) / 2, deep + .09, y).sub(wall((a + b) / 2, deep, y)).normalize()
          const hub = p.clone().addScaledVector(out, radius * 1.45 + .05)
          disc(p, hub, .5, .01, p.distanceTo(hub), '#3c403c')
          soup.add(new T.TorusGeometry(.055, .01, 5, 14).rotateY(yawAt(s0) + Math.PI / 2), '#a8382a', hub.x, hub.y, hub.z)
        }
        if (y > 2.5 && r() < .35) { const t = a + r() * (b - a); rag(wall(t, deep + radius + .006, y + radius), .07 + r() * .12, Math.min(.12 + r() * .25, y - 2.24), yawAt(t) + Math.PI / 2) }
      }
      y += radius + .02 + r() * .05
    }
  }

  // Steep lengths slanting from one wall up to the other, two or three side by side.
  for (let s = 10.9 + r(), gap = 0; s < total - 2.5; s += gap) {
    const side = r() < .5 ? -1 : 1
    gap = .4
    if (!open(s) || !open(s + 1.2)) continue
    gap = (low ? 4 : 1.1) + r() * .8
    const color = pick(metals), radius = .016 + r() * .026, rise = .7 + r() * .9
    for (let k = 0, n = 3 + Math.floor(r() * 4); k < n; k++) {
      const t = s + k * (radius * 2 + .06), y = 2.35 + r() * .2
      tube([v(t, side * (half - .03), y), v(t + .45, 0, y + rise / 2), v(t + .9, -side * (half - .03), y + rise)], radius * (.7 + r() * .5), r() < .7 ? color : pick(metals), 0)
    }
  }

  // Fine pale wire looped over everything, wall to wall and along.
  for (let s = 10.4; s < total - 2; s += (low ? .8 : .22) + r() * .2) {
    if (!open(s)) continue
    const o = (r() - .5) * half * 1.8, y = 2.45 + r() * .9, far = .3 + r() * 1.1, p = (r() < .5 ? -1 : 1) * (half - .03)
    tube([v(s, o, y), v(s + far / 2, (o + p) / 2 + (r() - .5) * .2, y - .08 - r() * .12), v(s + far, p, y + (r() - .5) * .3)], .0025 + r() * .002, pick(['#d8d6c8', '#c4c0ae', '#b8b4a6', '#8a2a22', '#7f9488']))
  }

  // The hose curtain either side of the water point, red and black, down the wall to the floor (lane-services.ts).
  let s = total * .55
  while (s < total - 2 && !open(s)) s += .5
  const hoses = ['#8c2a22', '#15161a', '#15161a', '#15161a', '#2b2c2a', '#8a8a72']
  for (let k = 0, n = low ? 10 : 40; k < n; k++) {
    const a = s + (k % 2 ? .36 + r() * .55 : -.45 - r() * .45), o = half - .035 - r() * .08, x = (r() - .5) * .3
    const points = [v(a + x, o, 3 + r() * .5), v(a, o, 2.2 + r() * .3), v(a + (r() - .5) * .18, o, 1.1 + r() * .4), v(a + (r() - .5) * .22, o, .25 + r() * .35), v(a + (r() - .5) * .5, o - r() * .08, .05)]
    if (points.some(p => claimed(new T.Box3(p, p)))) continue
    tube(points, .009 + r() * r() * .022, pick(hoses))
  }
}
