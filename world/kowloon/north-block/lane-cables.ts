import * as T from 'three'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { curveStretches, takeSpace } from './pipe-space'
import { claimed } from './wall-claims'

// Bound sheaves of cable, iron meter cases with their conduits, hanks of spare cable and wires hanging down the wall
// (P11, P25, P26, U28). Call after the doors and windows are up.
export function laneCables(soup: Parts, decals: T.Mesh[], { at, total, half, skip, low }: Lane) {
  const r = random(9203)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const yawAt = (s: number) => { const p = at(s, 0); return Math.atan2(p.dx, p.dz) }
  // Bare wall: no door, window or pasted sheet within the patch.
  const bare = (s0: number, s1: number, side: number, y0: number, y1: number) => {
    if (!open(s0) || !open(s1)) return false
    // Sampled point by point: one box round a slanting wall would take in the doors across the lane.
    for (let s = s0; s <= s1 + .01; s += (s1 - s0) / 4) for (let y = y0; y <= y1 + .01; y += (y1 - y0) / 4) {
      const p = v(s, side * (half - .05), y)
      if (claimed(new T.Box3(p, p)) || decals.some(d => d.userData.paper && d.position.distanceTo(p) < .25)) return false
    }
    return true
  }
  const draw = (curve: T.Curve<T.Vector3>, parts: number, radius: number, color: string) =>
    soup.add(new T.TubeGeometry(curve, parts * (low ? 1 : 2), radius, low ? 3 : 4), color)
  const wire = (points: T.Vector3[], radius: number, color: string) => {
    const curve = new T.CatmullRomCurve3(points)
    if (takeSpace(curveStretches(curve, radius, points.length * 4))) draw(curve, points.length * 4, radius, color)
  }
  const dark = ['#111214', '#111214', '#24221e', '#34383a', '#7d2b22', '#c2beb0', '#2b4356']

  // Sheaves: many cables twisted together high on a wall, sagging between ties and wrapped in tape at each.
  for (let s0 = 10.5 + r() * 2; s0 < total - 3; s0 += (low ? 7 : 3.8) + r() * 2) {
    const side = r() < .5 ? -1 : 1, y = 2.72 + r() * .4, out = half - .11 - r() * .08, span = .7 + r() * .3, ties = 3 + Math.floor(r() * 3)
    if (!open(s0) || !open(s0 + ties * span)) continue
    const spine: T.Vector3[] = []
    for (let i = 0; i <= ties * 2; i++) spine.push(v(s0 + i * span / 2, side * out, y - (i % 2 ? .08 + r() * .1 : 0)))
    const curve = new T.CatmullRomCurve3(spine)
    if (!takeSpace(curveStretches(curve, .05, ties * 6))) continue
    for (let k = 0, n = low ? 4 : 9; k < n; k++) {
      const phase = k / n * 6.3, spread = .022 + r() * .025
      const points = curve.getPoints(ties * 5).map((p, i) => p.add(new T.Vector3(Math.cos(phase + i * .7) * spread, Math.sin(phase + i * .7) * spread - (i % 5 ? r() * .03 : 0), 0)))
      draw(new T.CatmullRomCurve3(points), ties * 6, .004 + r() * .007, pick(dark))
    }
    for (let i = 0; i <= ties; i++) {
      const p = spine[i * 2]
      soup.add(new T.TorusGeometry(.048, .012, 4, 8).rotateY(yawAt(s0 + i * span)), pick(['#8b877a', '#1b1c1e', '#b9b4a2']), p.x, p.y, p.z)
    }
  }

  // Meter cases bolted up in a huddle, lids askew, each with a conduit running up into the cables (U28).
  for (let s = 10.4, gap = 0; s < total - 3; s += gap) {
    let side = r() < .5 ? -1 : 1
    // Low on a bare stretch of wall where there is one, else up above the doors.
    const fits = (lift: number) => bare(s, s + .55, side, 1.55 + lift, 2.2 + lift)
    let lift = 0
    gap = .35
    if (!fits(0)) { side = -side; if (!fits(0)) { lift = .62; if (!fits(lift)) continue } }
    gap = (low ? 8 : 3.5) + r() * 3
    for (const [du, low0, wide, tall] of [[.08, 2.02, .18, .26], [.3, 1.9, .22, .3], [.5, 2.06, .14, .2], [.1, 1.68, .14, .22], [.44, 1.62, .18, .16]]) {
      if (r() < .15) continue
      const t = s + du, y = low0 + lift, face = (deep: number) => v(t, side * (half - .04 - deep), y)
      if (!takeSpace([[v(t - wide / 2 + .04, side * (half - .07), y), v(t + wide / 2 - .04, side * (half - .07), y), .04]])) continue
      const yaw = yawAt(t), c = face(.035), lid = face(.078), dial = face(.088)
      const iron = (p: T.Vector3, deep: number, h: number, w: number, color: string) => soup.add(new T.BoxGeometry(deep, h, w, 1, 6, 6), color, p.x, p.y, p.z, yaw)
      iron(c, .07, tall, wide, pick(['#6b6f62', '#74452c', '#8a8a7a', '#5e4a38']))
      iron(lid, .012, tall - .04, wide - .035, pick(['#8b8d7e', '#8f5a38', '#a09c88']))
      // Rows of holes pierced in the lower lid, a dial window, a hasp with its padlock and a number daubed in red.
      for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
        const p = v(t + (col - 2) * wide * .13, side * (half - .125), y - tall * .08 - row * tall * .08)
        soup.box('#0c0b0a', p.x, p.y, p.z, .006, .011, .011, yaw)
      }
      soup.box('#cfcab6', dial.x, y + tall * .2, dial.z, .006, .05, .07, yaw)
      soup.box('#171614', dial.x, y + tall * .08, dial.z, .008, .012, wide * .6, yaw)
      const lock = v(t + wide * .36, side * (half - .13), y)
      soup.add(new T.TorusGeometry(.016, .004, 4, 8).rotateY(yaw + Math.PI / 2), '#b9b4a2', lock.x, lock.y + .02, lock.z)
      soup.box('#8a7a46', lock.x, lock.y - .005, lock.z, .014, .032, .03, yaw)
      for (let k = 0; k < 3; k++) { const p = v(t - wide * .28 + k * .022, side * (half - .125), y + tall * .34); soup.box('#8c2a1c', p.x, p.y, p.z, .004, .03 - k % 2 * .012, .012, yaw) }
      wire([v(t, side * (half - .07), y + tall / 2), v(t + (r() - .5) * .06, side * (half - .06), y + tall / 2 + .25), v(t + (r() - .5) * .3, side * (half - .1), y + tall / 2 + .45 + r() * .3)], .011, pick(['#8d9089', '#1b1c1e', '#5a4332']))
    }
  }

  // Hanks of spare cable hung on a nail.
  for (let s = 10.6, gap = 0; s < total - 3; s += gap) {
    const side = r() < .5 ? -1 : 1, y = 2.05 + r() * .3, size = .09 + r() * .08
    gap = .35
    if (!bare(s - size, s + size, side, y - size * 1.5, y + size)) continue
    gap = (low ? 7 : 2.8) + r() * 2
    if (!takeSpace([[v(s - size, side * (half - .07), y), v(s + size, side * (half - .07), y), .035]])) continue
    const c = v(s, side * (half - .065), y), color = pick(['#141517', '#23241f', '#8a8a72', '#6a2a22'])
    for (let k = 0; k < 4; k++) soup.add(new T.TorusGeometry(size - k * .008, .008, 4, 16).scale(1, 1.35, 1).rotateZ((r() - .5) * .3).rotateY(yawAt(s) + Math.PI / 2), color, c.x, c.y - k * .012, c.z)
  }

  // Loose wires let down the wall in long uneven loops, thickest beside the water point (P26).
  for (const [frac, extra] of [[.55, .7], [.2, 0], [.38, 0], [.68, 0], [.84, 0]]) {
    const side = extra ? 1 : r() < .5 ? -1 : 1
    let s = total * frac + extra
    while (s < total - 2 && !bare(s - .05, s + .3, side, .7, 2.4)) s += .25
    if (s >= total - 2) continue
    for (let k = 0, n = low ? 5 : 11; k < n; k++) {
      const a = s + r() * .2, o = side * (half - .045 - r() * .06), foot = .6 + r() * 1.3
      wire([v(a, o, 2.8 + r() * .4), v(a + (r() - .5) * .14, o, 2.1), v(a + (r() - .5) * .18, o, foot), v(a + .05 + r() * .09, o, foot + .25 + r() * .3), v(a + (r() - .5) * .24, o, 2.5)],
        .006 + r() * .006, pick([...dark, '#8c2a22', '#8c2a22']))
    }
  }
}
