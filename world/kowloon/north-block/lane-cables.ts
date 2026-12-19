import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { curveStretches, takeSpace } from './pipe-space'
import { lamp } from './lane-glow'
import { mottle } from './lane-pipes-grime'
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

  // Meter, floor and flat numbers, one to a row of the painted sheet.
  const names = ['\u{96fb}\u{9336} 37', '17\u{865f} A', '\u{56db}\u{6a13}', '\u{4fe1}\u{7bb1} 5', '2B', '\u{96fb}\u{9336} 112', '\u{4e09}\u{6a13} C', '9', '\u{9ec3}\u{5bd3}', '23\u{865f}', '\u{5831}\u{7d19}', '\u{674e}\u{8a18}', '5F B', '\u{6c34}\u{9336} 8', '\u{9673}\u{5b85}', '\u{52ff}\u{62cb}']
  const labels: T.BufferGeometry[] = []
  let lit = 0, daubed = 0
  // Meter cases bolted up in a huddle, lids askew, each with a conduit running up into the cables (U28).
  for (let s = 10.4, gap = 0; s < total - 3; s += gap) {
    let side = r() < .5 ? -1 : 1
    // Low on a bare stretch of wall where there is one, else up above the doors.
    const fits = (lift: number) => bare(s, s + .78, side, 1.5 + lift, 2.22 + lift)
    let lift = 0
    gap = .35
    if (!fits(0)) { side = -side; if (!fits(0)) { lift = .62; if (!fits(lift)) continue } }
    gap = (low ? 8 : 2.6) + r() * 2
    const big = lit === 1 ? 1.4 : 1 // The second huddle, under the lamp, is the large one (U28).
    if (lit++ === 1 && !low) lamp(decals, v(s - .35, side * (half - .8), 2.3 + lift), '#f2ecd8', 4.5, 2.8)
    for (let [du, low0, wide, tall] of [[.09, 2.03, .17, .42], [.36, 1.97, .32, .3], [.67, 2.08, .2, .2], [.13, 1.62, .24, .22], [.66, 1.7, .17, .46], [.37, 1.58, .3, .28], [.4, 2.22, .24, .12]]) {
      if (r() < .08) continue
      wide *= big; tall *= big
      const t = s + du * big, y = 1.95 + (low0 - 1.95) * big + lift, face = (deep: number) => v(t, side * (half - .04 - deep), y)
      if (!takeSpace([[v(t - wide / 2 + .06, side * (half - .045), y), v(t + wide / 2 - .06, side * (half - .045), y), .012]])) continue
      const yaw = yawAt(t), out = r() * r() * .11, c = face(.035 + out / 2), lid = face(.078 + out), dial = face(.088 + out)
      const iron = (p: T.Vector3, deep: number, h: number, w: number, color: string): void => {
        const g = new T.BoxGeometry(deep, h, w, 1, 14, 14)
        ;((soup as Parts & { raw?: Parts }).raw ?? soup).add(g, color, p.x, p.y, p.z, yaw)
        mottle(g, '#5a2e14', .55)
      }
      const knock = (r() - .5) * .06 * (big > 1 ? 1 : 0) // Hung at all heights, none quite square.
      c.y += knock
      iron(c, .07 + out, tall, wide, pick(['#1c1e1c', '#241a14', '#7a7c6e', '#2c2e28', '#141312']))
      iron(lid, .012, tall - .04, wide - .035, pick(['#262925', '#33241a', '#8a8774', '#383a32']))
      // Rows of holes pierced in the lower lid, a dial window, a hasp with its padlock and a number daubed in red.
      for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
        const p = v(t + (col - 2) * wide * .13, side * (half - .125 - out), y - tall * .08 - row * tall * .08)
        soup.box('#0c0b0a', p.x, p.y, p.z, .006, .011, .011, yaw)
      }
      const label = new T.PlaneGeometry(wide * .7, tall * .2), uv = label.getAttribute('uv'), line = daubed++ % names.length
      for (let i = 0; i < uv.count; i++) uv.setY(i, (names.length - 1 - line + uv.getY(i)) / names.length)
      const face2 = v(t, side * (half - .128 - out), y + tall * .33), n = at(t, 0)
      labels.push(label.rotateY(Math.atan2(n.nx * -side, n.nz * -side)).translate(face2.x, face2.y, face2.z))
      if (big > 1) {
        const p = v(t, side * (half - .132 - out), y - tall * .24)
        const second = labels[labels.length - 1].clone().translate(p.x - face2.x, p.y - face2.y, p.z - face2.z), w = second.getAttribute('uv')
        const next = daubed++ % names.length
        for (let i = 0; i < w.count; i++) w.setY(i, w.getY(i) + (line - next) / names.length)
        labels.push(second)
      }
      soup.box('#cfcab6', dial.x, y + tall * .2, dial.z, .006, .05, .07, yaw)
      soup.box('#171614', dial.x, y + tall * .08, dial.z, .008, .012, wide * .6, yaw)
      // A mail slot under a little hood, and on some a round meter glass.
      const slot = v(t, side * (half - .13 - out), y - tall * .4), hood = v(t, side * (half - .14 - out), y - tall * .37)
      soup.box('#050505', slot.x, slot.y, slot.z, .006, .016, wide * .66, yaw)
      soup.box('#8a8272', hood.x, hood.y, hood.z, .03, .008, wide * .72, yaw)
      const lock = v(t + wide * .36, side * (half - .13 - out), y)
      soup.add(new T.TorusGeometry(.016, .004, 4, 8).rotateY(yaw + Math.PI / 2), '#b9b4a2', lock.x, lock.y + .02, lock.z)
      soup.box('#8a7a46', lock.x, lock.y - .005, lock.z, .014, .032, .03, yaw)
      wire([v(t, side * (half - .07), y + tall / 2), v(t + (r() - .5) * .06, side * (half - .06), y + tall / 2 + .25), v(t + (r() - .5) * .3, side * (half - .1), y + tall / 2 + .45 + r() * .3)], .011, pick(['#8d9089', '#1b1c1e', '#5a4332']))
    }
    // A folding shutter drawn shut beside the cases: narrow pleats standing in and out, with its top and bottom rails.
    // Only where no hose or pipe already runs.
    const free = (u: number) => bare(s + u - .02, s + u + .42, side, 1.5 + lift, 2.22 + lift) && takeSpace([0, .1, .2, .3, .4].map(d => [v(s + u + d, side * (half - .06), 1.52), v(s + u + d, side * (half - .06), 2.24), .025] as [T.Vector3, T.Vector3, number]))
    const from = [.88, -.5].find(free)
    if (from !== undefined) {
      for (let k = 0; k < 11; k++) { const p = v(s + from + k * .04, side * (half - (k % 2 ? .075 : .045)), 1.88 + lift); soup.box(k % 2 ? '#8f938a' : '#555a52', p.x, p.y, p.z, .022, .74, .034, yawAt(s + from)) }
      for (const y of [1.52, 2.24]) { const p = v(s + from + .2, side * (half - .085), y + lift); soup.box('#4a3a2c', p.x, p.y, p.z, .02, .035, .46, yawAt(s + from + .2)) }
    }
    // Rust bleeding over the big cases, and a thick ragged bundle sagging just above them (U28).
    if (big > 1 && !low) {
      // A folding shutter drawn shut beside them: deep pleats, two rails and a row of cast lattice (U28).
      if (takeSpace([.1, .4, .7].map(d => [v(s - d, side * (half - .075), .2), v(s - d, side * (half - .075), 2.2), .02] as [T.Vector3, T.Vector3, number]))) {
        const iron = (s1: number, deep: number, y: number, thick: number, tall: number, long: number, color: string, wear: number) => {
          const p = v(s1, side * (half - deep), y), g = new T.BoxGeometry(thick, tall, long, 1, 60, 3)
          ;((soup as Parts & { raw?: Parts }).raw ?? soup).add(g, color, p.x, p.y, p.z, yawAt(s1))
          mottle(g, '#3a2414', wear)
        }
        // One unbroken sheet folded in deep pleats, streaked and pitted.
        const sheet = new T.PlaneGeometry(.79, 2.18, 72, 90), q = sheet.getAttribute('position')
        for (let i = 0; i < q.count; i++) {
          const x = q.getX(i), fold = Math.abs(((x + .395) / .088) % 2 - 1), p = v(s - .45 + x, side * (half - .048 - fold * .07), 1.14 + q.getY(i))
          q.setXYZ(i, p.x, p.y, p.z)
        }
        const flat = sheet.toNonIndexed()
        flat.computeVertexNormals()
        for (const g of [flat, flat.clone()]) {
          if (g !== flat) { const n = g.getAttribute('position'); for (let i = 0; i < n.count; i += 3) for (const key of ['position', 'normal']) { const at3 = g.getAttribute(key), x = at3.getX(i + 1), y = at3.getY(i + 1), z = at3.getZ(i + 1); at3.setXYZ(i + 1, at3.getX(i + 2), at3.getY(i + 2), at3.getZ(i + 2)); at3.setXYZ(i + 2, x, y, z) } }
          ;((soup as Parts & { raw?: Parts }).raw ?? soup).add(g, '#8f9184', 0, 0, 0)
          mottle(g, '#2e1c10', .95)
        }
        for (const y of [.07, 1.25, 2.24]) iron(s - .45, .106, y, .012, .05, .82, '#3c332a', .5)
        // The leading leaf, cast with a column of pierced rosettes.
        iron(s - .08, .135, 1.14, .02, 2.18, .16, '#b4b4a4', .7)
        for (let k = 0; k < 9; k++) for (const [radius, tube] of [[.032, .008], [.012, .006]]) { const p = v(s - .08, side * (half - .15), 2.08 - k * .1); soup.add(new T.TorusGeometry(radius, tube, 4, 8).rotateY(yawAt(s) + Math.PI / 2), '#1e1a16', p.x, p.y, p.z) }
      }
      // Heavy tattered strands sagging low off the pipes, in front of the shutter and the cases.
      for (let k = 0; k < 16; k++) {
        const o = side * (half - .2 - (k % 4) * .06), u = -.8 + (k * 7 % 16) * .08, low0 = 2.24 + (k % 4) * .05
        const points = [v(s + u, o, 2.95), v(s + u + .12, o, low0), v(s + u + .3 + (k % 3) * .14, o, 2.8)]
        wire(points, .006 + (k % 3) * .007, ['#1b1712', '#4a4236', '#77705f'][k % 3])
        const p = v(s + u + .12, o, low0 - .02)
        const tatter = new T.PlaneGeometry(.035 + (k % 3) * .018, .12 + (k % 5) * .035, 3, 7), w = tatter.getAttribute('position')
        for (let i = 0; i < w.count; i++) w.setXYZ(i, w.getX(i) * (.2 + Math.abs(Math.sin(i * 5 + k))), w.getY(i) + .025 * Math.sin(i * 11 + k), .02 * Math.sin(i * 3 + k))
        tatter.computeVertexNormals()
        for (const turn of [0, Math.PI]) soup.add(tatter.clone(), ['#57503f', '#7a7362', '#33291c'][k % 3], p.x, p.y, p.z, k + turn)
      }
      // Lagged pipes come down in a ragged knot over the alley, hung with torn scraps.
      for (let k = 0; k < 9; k++) {
        const u = .75 + (k % 3) * .05, o = side * (half - .2 - (k % 5) * .07)
        wire([v(s + u + .5, o, 3.6), v(s + u + (k % 4) * .06, o, 2.8), v(s + u - .1 + (k % 2) * .2, o - side * .05, 2.3 + (k % 3) * .06)], k < 3 ? .03 : .008, ['#6e685a', '#8d877a', '#3a342a'][k % 3])
      }
      for (let k = 0; k < 12; k++) {
        const p = v(s + .65 + (k * 7 % 13) * .03, side * (half - .2 - (k % 6) * .06), 2.26 + (k * 11 % 17) * .045)
        const rag = new T.PlaneGeometry(.04 + (k % 3) * .025, .1 + (k % 5) * .03, 3, 5), q = rag.getAttribute('position')
        for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (.4 + Math.abs(Math.sin(i * 7 + k))), q.getY(i) + .02 * Math.sin(i * 5 + k), .025 * Math.sin(i * 3 + k))
        rag.computeVertexNormals()
        for (const turn of [0, Math.PI]) soup.add(rag.clone(), ['#8d8878', '#6b6458', '#a79f8c'][k % 3], p.x, p.y, p.z, k + turn)
      }
      for (let k = 0; k < 14; k++) {
        const o = side * (half - .13 - (k % 5) * .045), y = 2.42 + lift + (k % 4) * .06
        wire([v(s - .3, o, y + .15), v(s + .25 + (k % 3) * .2, o, Math.max(2.27, y - .1 - (k % 5) * .03)), v(s + 1.2, o, y + .1)], .006 + (k % 4) * .006, ['#111214', '#5a5348', '#8a8474', '#3b2a1e'][k % 4])
        const p = v(s + (k * 5 % 14) * .075, o, y - .08)
        soup.add(new T.IcosahedronGeometry(.035 + (k % 3) * .02, 1).scale(.8, 1.5, .5), ['#8d8878', '#a79f8c', '#6b6458'][k % 3], p.x, p.y, p.z, k)
      }
    }
    // The ragged bundle drooping over the huddle, with scraps knotted into it.
    for (let k = 0; k < (low ? 5 : 16); k++) {
      const a = s - .15 + r() * .2, o = side * (half - .1 - r() * .12), y = 2.5 + lift * .6 + r() * .25
      wire([v(a, o, y + .12), v(a + .4 + r() * .2, o, Math.max(2.27, y - r() * .2)), v(a + .95 + r() * .2, o, y + .1)], .007 + r() * .018, pick(['#111214', '#5a5348', '#8a8474', '#3b2a1e']))
      if (k % 3 === 0) { const p = v(a + .5, o, y - .06); soup.add(new T.IcosahedronGeometry(.04 + r() * .04, 1).scale(1, .7 + r() * .8, .6), pick(['#8d8878', '#a79f8c', '#6b6458']), p.x, p.y, p.z) }
    }
  }

  if (labels.length) {
    // Flat numbers painted on the lids in red and white, all in one mesh.
    const map = canvasMap(256, 1536, c => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 54px serif'
      c.fillStyle = 'rgba(232,228,214,.95)'; names.forEach((text, i) => c.fillText(text, 128, 50 + i * 96))
      c.fillStyle = 'rgba(30,20,12,.6)'
      for (let i = 0; i < 1440; i++) c.fillRect((i * 97) % 256, (i * 53) % 1536, 2 + i % 5, 2 + i % 3)
    })
    decals.push(new T.Mesh(mergeGeometries(labels)!, new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })))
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
