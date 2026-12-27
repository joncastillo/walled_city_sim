import { curveStretches, takeSpace } from './pipe-space'
import { claimOpening } from './wall-claims'
import * as T from 'three'
import { random } from '../../../../engine/objects'

// Hoses and alley doors for the lane and road walls, merged into the block's one vertex-coloured soup so they add no draws.
// Both take an at(u, out) mapper: u runs along the wall, out runs from the wall face into the lane or road.
export interface Parts {
  box(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw?: number): void
  add(geo: T.BufferGeometry, color: string, x?: number, y?: number, z?: number, yaw?: number): void
  strap?(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw?: number): void
}
export type At = (u: number, out: number) => [number, number]

const hoseColors = ['#15171a', '#1b1d20', '#111315', '#1e231e']
const plankColors = ['#4a3a2b', '#3d3125', '#55412e', '#473a30']
const sheetColors = ['#5a6358', '#6a4a38', '#4f5a5c', '#5d5f58']

// A thick black rubber hose climbing the wall. It lies along the foot first, rises with a slight bow between clamps and
// ends by going into the wall (study-0, moma96, blue0). Stays within about 0.12 m of the lane wall so the 1.5 m width holds.
export function hose(p: Parts, at: At, yaw: number, u: number, top: number, seed: number, out = .035, low = false) {
  const r = random(seed), rad = .05 + r() * .02, side = r() < .5 ? -1 : 1
  const pts: [number, number, number][] = [[u - side * .7, rad, out], [u - side * .3, rad + .01, out], [u, .45, out]]
  const clamps: [number, number, number][] = []
  let du = 0
  for (let y = 1.2, i = 0; y < top; y += .7, i++) {
    du += (r() - .5) * .05
    const bow = i % 2 ? .02 : 0
    pts.push([u + du, y, out + bow])
    if (!bow) clamps.push([u + du, y, out])
  }
  pts.push([u + du, top, out - .02], [u + du, top + .5, out - .22])
  const v = pts.map(([pu, y, po]) => { const [x, z] = at(pu, po); return new T.Vector3(x, y, z) })
  const curve = new T.CatmullRomCurve3(v), shade = hoseColors[Math.floor(r() * hoseColors.length)]
  if (!takeSpace(curveStretches(curve, rad, v.length * 3))) return
  p.add(new T.TubeGeometry(curve, v.length * (low ? 2 : 3), rad, low ? 5 : 6), shade)
  for (const [cu, y, co] of clamps) { const [x, z] = at(cu, co); p.box(r() < .5 ? '#55524a' : '#6b4a35', x, y, z, rad * 2 + .035, .045, rad * 2 + .03, yaw) }
}

// A door in the wall: frame, dark recess, plank or sheet leaf hung on one side and swung inward when ajar, handle, hasp and
// padlock when shut, and a low step. The leaf swings into the wall, so nothing opens across the lane. base is where the wall face is.
export function door(p: Parts, at: At, yaw: number, u: number, seed: number, o: { sheet?: boolean, ajar?: number, base?: number } = {}) {
  const r = random(seed), w = .78 + r() * .14, sheet = !!o.sheet, ajar = o.ajar ?? 0, base = o.base ?? 0
  const hinge = r() < .5 ? 1 : -1, hu = u - hinge * w / 2, ft = sheet ? '#2f3331' : '#2e261e'
  const put = (c: string, du: number, y: number, out: number, sx: number, sy: number, sz: number) => { const [x, z] = at(u + du, base + out); p.box(c, x, y, z, sx, sy, sz, yaw) }
  claimOpening(at(u - w / 2, base + .05), at(u + w / 2, base + .05))
  // Step, then the two posts and the lintel standing proud of the wall by about 6 cm, and the dark recess behind the leaf.
  put('#55534c', 0, .045, .06, w + .22, .09, .16)
  for (const s of [-1, 1]) put(ft, s * (w / 2 + .04), 1.04, .0, .08, 2.08, .12)
  put(ft, 0, 2.06, .0, w + .16, .1, .12)
  put('#08090a', 0, 1.03, -.01, w, 1.98, .1)
  // The leaf, built along its own width from the hinge: u' = hinge + hinge side * d * cos(a), out = -d * sin(a).
  const ca = Math.cos(ajar), sa = Math.sin(ajar), y0 = .1, h = 1.92
  const leaf = (c: string, d0: number, d1: number, y: number, sy: number, th: number, extra = 0) => {
    const d = (d0 + d1) / 2, [x, z] = at(hu + hinge * d * ca, base + .05 - d * sa + extra)
    p.box(c, x, y, z, d1 - d0, sy, th, yaw + hinge * ajar)
  }
  if (sheet) {
    const c = sheetColors[Math.floor(r() * sheetColors.length)]
    leaf(c, 0, w, y0 + h / 2, h, .03)
    for (const y of [y0 + .5, y0 + 1.4]) leaf('#2b2e2d', .02, w - .02, y, .07, .03, .012)
    leaf('#6b4a35', .1 + r() * .3, w * .7, y0 + .2 + r() * .3, .22, .03, .006)
  } else {
    const n = 4, c = plankColors[Math.floor(r() * plankColors.length)]
    for (let k = 0; k < n; k++) leaf(r() < .35 ? plankColors[Math.floor(r() * plankColors.length)] : c, k * w / n + .004, (k + 1) * w / n - .004, y0 + h / 2 - r() * .03, h - r() * .06, .035)
    for (const y of [y0 + .35, y0 + 1.55]) leaf('#2e261e', .02, w - .02, y, .09, .03, .012)
  }
  leaf(sheet ? '#a5a8a2' : '#8a7a52', w - .13, w - .1, y0 + .92, .15, .03, .035)
  if (ajar === 0 && r() < .65) {
    leaf('#4a4a44', w - .26, w - .1, y0 + 1.06, .05, .02, .02)
    leaf('#9a7a3a', w - .23, w - .18, y0 + .98, .07, .03, .03)
  }
}

// Doors and hoses along both walls of alley B, placed by distance along the lane (its segments are only about 2 m long).
// skip(x, z) says where nothing may stand (the cross lane).
export function alleyFittings(p: Parts, alley: [number, number][], alleyWidth: number, skip: (x: number, z: number) => boolean, low: boolean) {
  const segs: { s: number, len: number }[] = []
  let total = 0
  for (let k = 0; k < alley.length - 1; k++) { const len = Math.hypot(alley[k + 1][0] - alley[k][0], alley[k + 1][1] - alley[k][1]); segs.push({ s: total, len }); total += len }
  for (const side of [-1, 1]) {
    const lr = random(7700 + (side > 0 ? 1 : 0))
    let n = 0
    for (let s = 2 + lr() * 3 + (side > 0 ? 1.5 : 0); s < total - 2; s += (low ? 4.5 : 2.4) + lr() * 3, n++) {
      let k = 0
      while (k < segs.length - 1 && s > segs[k].s + segs[k].len) k++
      const [ax, az] = alley[k], [bx, bz] = alley[k + 1], len = segs[k].len, dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx
      const isDoor = lr() < .5, margin = isDoor ? .6 : .1
      if (len < 2 * margin + .1) continue
      const u = Math.max(margin, Math.min(len - margin, s - segs[k].s)), px = ax + dx * u, pz = az + dz * u
      if (pz < 6 || skip(px, pz)) continue
      const f = alleyWidth / 2 + .02, nn: [number, number] = [-side * nx, -side * nz], t: [number, number] = [nn[1], -nn[0]]
      const fx = px + nx * side * f, fz = pz + nz * side * f, yaw = Math.atan2(nn[0], nn[1])
      const at: At = (a, out) => [fx + t[0] * a + nn[0] * out, fz + t[1] * a + nn[1] * out]
      if (isDoor) door(p, at, yaw, 0, 8800 + n * 7 + (side > 0 ? 3 : 0), { sheet: lr() < .4, ajar: lr() < .35 ? .25 + lr() * .35 : 0 })
      else hose(p, at, yaw, 0, 6 + lr() * 7, 8900 + n * 5 + (side > 0 ? 2 : 0), .02, low)
    }
  }
}

// Hoses up a lot wall on the road or the cross lane, kept clear of the shop opening at the middle of a road face.
export function wallHoses(p: Parts, at: At, yaw: number, L: number, seed: number, top: number, out: number, clear: number, low: boolean) {
  const r = random(seed)
  for (let k = 0; k < (L > 6 ? 2 : 1); k++) {
    if (r() < (low ? .45 : .25)) continue
    const u = (r() - .5) * (L - 1.4)
    if (Math.abs(u) < clear) continue
    hose(p, at, yaw, u, top * (.5 + r() * .5), seed * 3 + k, out, low)
  }
}
