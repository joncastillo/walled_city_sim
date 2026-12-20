import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import type { Lane } from './lane-services'
import { holdSpace, takeSpace, type Stretch } from './pipe-space'
import { claimed } from './wall-claims'
import { shops } from './shops'
import { throughBoard } from './photo-signs'
import { age, skins } from './lane-trunk-skin'
import { pipeRack } from './lane-rack'
import { pipeFan } from './lane-fan'

// The service run overhead (P22, P11, P37): bays of rigid pipe on angle-iron wall brackets, with couplings, elbows
// into the wall, valves and junction boxes; dusty hose tied along them and sagging between brackets; and under one
// stretch, a corrugated roofing sheet bent into a trough round a knot of hose and wire, to catch the drips and shed them off its low edge (P11).
// Everything is above 2.2 m and merged into one mesh each for metal, hose and sheet.
export function laneTrunk(decals: T.Mesh[], { at, total, half, skip, low }: Lane) {
  const r = random(2909)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const up = new T.Vector3(0, 1, 0)
  const metal: T.BufferGeometry[] = [], rubber: T.BufferGeometry[] = [], zinc: T.BufferGeometry[] = []
  let pumped = false, caught = false
  const spots: { s: number, side: number }[] = [], drips: T.Vector3[] = []
  const paints = ['#8f938a', '#777d74', '#a39d8b', '#6d5a47', '#5d6a60', '#82786a', '#4c4d47']
  const hoses = ['#2a2a27', '#3a3936', '#6e3d34', '#566354', '#8d8262', '#9b978a', '#31414a']
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const yawAt = (s: number) => { const p = at(s, 0); return Math.atan2(p.dx, p.dz) }

  // Stretches the texture by length, ages the piece and puts it in its batch.
  const put = (list: T.BufferGeometry[], g: T.BufferGeometry, color: string, joints: T.Vector3[] = [], along = 1) => {
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * along)
    list.push(age(g, color, joints, list === zinc ? .35 : .8))
  }
  const box = (color: string, p: T.Vector3, sx: number, sy: number, sz: number, yaw: number) =>
    put(metal, new T.BoxGeometry(sx, sy, sz).rotateY(yaw).translate(p.x, p.y, p.z), color, [], .5)
  const bar = (a: T.Vector3, b: T.Vector3, radius: number, color: string, sides = 5) => {
    const d = b.clone().sub(a), length = d.length()
    const g = new T.CylinderGeometry(radius, radius, length, sides)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.normalize()))
    put(metal, g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color, [], .3)
  }
  // A short fat cylinder on a pipe: coupling, union, flange or tape patch.
  const sleeve = (list: T.BufferGeometry[], p: T.Vector3, dir: T.Vector3, radius: number, long: number, color: string, sides = 8) => {
    const g = new T.CylinderGeometry(radius, radius, long, low ? 6 : sides)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir.clone().normalize()))
    put(list, g.translate(p.x, p.y, p.z), color, [p], .3)
  }
  const clear = (points: T.Vector3[]) => !points.some(p => claimed(new T.Box3(p, p)))
  // Straight lengths joined by tight bends.
  const bent = (corners: T.Vector3[], bend: number) => {
    const path = new T.CurvePath<T.Vector3>()
    let from = corners[0]
    for (let i = 1; i < corners.length; i++) {
      const b = corners[i], next = corners[i + 1], length = from.distanceTo(b)
      if (!next) { path.add(new T.LineCurve3(from, b)); break }
      const p = b.clone().lerp(from, Math.min(bend, length * .45) / length), q = b.clone().lerp(next, Math.min(bend, b.distanceTo(next) * .45) / b.distanceTo(next))
      path.add(new T.LineCurve3(from, p))
      path.add(new T.QuadraticBezierCurve3(p, b, q))
      from = q
    }
    return path
  }
  const room = (curve: T.Curve<T.Vector3>, radius: number) => {
    const points = curve.getSpacedPoints(Math.ceil(curve.getLength() / .1))
    return clear(points) && !points.some(p => throughBoard(new T.Box3(p, p).expandByScalar(radius))) && takeSpace(points.slice(1).map((b, i): Stretch => [points[i], b, radius]))
  }

  // The knot: hose, wire and stray pipe wound together along a stretch of the run, and a corrugated sheet bent under
  // and up round it, hung by wire, to take the drips (P11).
  const catchment = (w: (u: number, deep: number, y: number) => T.Vector3, y: number, u0: number, wide: number, along: (u: number) => T.Vector3, bay: number) => {
    const q = random(4001 + bay * 13), cy = y - .05, cd = .3
    const tube = (list: T.BufferGeometry[], points: T.Vector3[], radius: number, color: string, sides = 6) => {
      const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
      const g = new T.TubeGeometry(curve, points.length * (low ? 4 : 9), radius, low ? 4 : sides), uv = g.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * curve.getLength() * 3)
      list.push(age(g, color, [], .2)) // Under the arms and each other, so they catch little dust.
    }
    for (let k = 0, n = low ? 22 : 78; k < n; k++) {
      const radius = k < n * .09 ? .022 + q() * .012 : k < n * .34 ? .01 + q() * .007 : .003 + q() * .0035
      const phase = q() * 6.3, twist = (q() - .5) * 9
      const points = [w(u0 - .22 - q() * .25, -.02, y + q() * .2), w(u0 - .08, cd * (.4 + q() * .5), cy + (q() - .5) * .1)]
      for (let i = 0; i <= 7; i++) {
        const f = i / 7, turn = phase + twist * f + (q() - .5) * 2.2, far = .25 + Math.sqrt(q()) * .75, swell = .75 + .25 * Math.sin(f * 7 + bay)
        points.push(w(u0 + wide * f + (q() - .5) * .2, cd + Math.cos(turn) * far * .18 * swell, cy + .01 + Math.sin(turn) * far * .15 * swell - Math.sin(f * Math.PI) * .04))
      }
      points.push(w(u0 + wide + .08, cd * (.4 + q() * .5), cy + (q() - .5) * .1), w(u0 + wide + .2 + q() * .25, -.02, y + q() * .2))
      tube(rubber, points, radius, pick(['#0d0d0c', '#0d0d0c', '#141413', '#1c1b18', '#27251f', '#34332d', '#2e1a16', '#55564e']), radius > .02 ? 8 : 5)
    }
    // Slack coils caught up in it, lashings round it and odd elbows of pipe through it.
    for (let k = 0; k < 7; k++) {
      const p = w(u0 + q() * wide, cd + (q() - .5) * .22, cy - .03 - q() * .09)
      put(rubber, new T.TorusGeometry(.05 + q() * .05, .006 + q() * .006, 5, 18).rotateX(q() * 3).rotateY(q() * 3).translate(p.x, p.y, p.z), pick(hoses), [], 3)
    }
    // Slack ends and loops spilling over the outer lip.
    for (let k = 0, n = low ? 4 : 12; k < n; k++) {
      const u = u0 + .08 + q() * (wide - .2), far = u + (q() - .5) * .3, low2 = y - .08 - q() * .2
      tube(rubber, [w(u, .42, cy + .06), w(u, .58, y + .05), w((u + far) / 2, .65, low2), w(far, .66, low2 + .04 + q() * .08), w(far + .06, .62, y + .02), w(far + .1, .44, cy + .08)], .0035 + q() * .004, '#0f0f0e', 5)
    }
    for (const f of [.16, .52, .84]) tube(metal, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => w(u0 + wide * f + (q() - .5) * .05, cd + Math.cos(i * .785) * (.15 + q() * .05), cy + Math.sin(i * .785) * (.12 + q() * .04))), .0045, '#8a7a5c', 4)
    for (const [f, radius] of [[.1, .022], [.45, .016], [.7, .028]]) {
      const u = u0 + wide * f
      const path = bent([w(u, -.02, cy), w(u, .4, cy), w(u + .3, .4, cy), w(u + .3, .4, y + .15), w(u + .3, -.02, y + .15)], .06)
      put(metal, new T.TubeGeometry(path, 60, radius, 8), pick(paints), [w(u, .4, cy), w(u + .3, .4, cy)], 3)
    }
    const hold: Stretch[] = []
    for (const [deep, dy] of [[.16, -.12], [.3, -.14], [.46, -.12], [.3, .03]]) for (let i = 0; i < 6; i++) hold.push([w(u0 + wide * i / 6, deep, cy + dy), w(u0 + wide * (i + 1) / 6, deep, cy + dy), .09])
    holdSpace(hold)

    // One corrugated roofing sheet, bent along its ridges into a trough under the knot (P11, P25). Its section follows
    // the knot: down the wall side, round underneath and up the outer side. The waves run across it, the ridges along.
    const section = new T.CatmullRomCurve3([[.01, y + .04], [.035, cy - .14], [.13, cy - .25], [.3, cy - .28], [.47, cy - .25], [.56, cy - .13], [.6, y + .02]].map(([d, h]) => new T.Vector3(d, h, 0)))
    const arc = section.getLength(), ridges = Math.round(arc / .076), across = ridges * (low ? 6 : 10), lengthwise = low ? 12 : 28
    // f runs along the lane, t round the trough; push moves off the middle of the metal toward the inside.
    const spot = (f: number, t: number, push = 0) => {
      const at2 = section.getPointAt(t), tan = section.getTangentAt(t)
      const lift = Math.sin(t * ridges * Math.PI * 2) * .016 + push
      // Each end is cut unevenly, ridge by ridge, and one corner is bent down.
      const jag = (e: number) => (hash(Math.floor(t * ridges * 3) + e) - .5) * .075
      const u = u0 + (jag(3) + wide * f) * 1 + (f === 1 ? jag(11) - jag(3) : 0)
      const bent2 = Math.max(0, f - .82) * Math.max(0, t - .7) * 1.6
      return w(u, at2.x - tan.y * lift, at2.y + tan.x * lift - Math.sin(f * Math.PI) * .045 - f * .03 - bent2)
    }
    const pos: number[] = [], uvs: number[] = [], shade: number[] = []
    const vertex = (f: number, t: number, push: number) => {
      const v = spot(f, t, push)
      pos.push(v.x, v.y, v.z)
      uvs.push(f * wide / .8, Math.min(1, Math.abs(t - .5) * 2))
      shade.push(.7 + .3 * Math.sin(t * ridges * Math.PI * 2) * Math.sign(push || 1))
    }
    const quad = (c: [number, number, number][]) => { for (const i of [0, 1, 2, 0, 2, 3]) vertex(...c[i]) }
    const thick = .0035
    for (let i = 0; i < lengthwise; i++) for (let j = 0; j < across; j++) {
      const f0 = i / lengthwise, f1 = (i + 1) / lengthwise, t0 = j / across, t1 = (j + 1) / across
      quad([[f0, t0, thick], [f1, t0, thick], [f1, t1, thick], [f0, t1, thick]])
      quad([[f0, t0, -thick], [f0, t1, -thick], [f1, t1, -thick], [f1, t0, -thick]])
      if (!i) quad([[0, t0, -thick], [0, t0, thick], [0, t1, thick], [0, t1, -thick]])
      if (i === lengthwise - 1) quad([[1, t0, thick], [1, t0, -thick], [1, t1, -thick], [1, t1, thick]])
      if (!j) quad([[f0, 0, thick], [f0, 0, -thick], [f1, 0, -thick], [f1, 0, thick]])
      if (j === across - 1) quad([[f0, 1, -thick], [f0, 1, thick], [f1, 1, thick], [f1, 1, -thick]])
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    g.computeVertexNormals()
    age(g, '#b4b8b2', [spot(0, .5), spot(1, .5), spot(1, .38), spot(.5, 0), spot(.3, 1)], .2)
    const tint = g.getAttribute('color')
    for (let i = 0; i < tint.count; i++) tint.setXYZ(i, tint.getX(i) * shade[i], tint.getY(i) * shade[i], tint.getZ(i) * shade[i])
    zinc.push(g)
    // Tied round with wire: under the sheet, up both sides and over the knot; then hung from the arms.
    for (const f of [.1, .5, .9]) {
      const loop = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => spot(f, i / 8, -.024))
      loop.push(w(u0 + wide * f, .45, y + .08), w(u0 + wide * f, .25, y + .13), w(u0 + wide * f, .07, y + .09), loop[0].clone())
      tube(metal, loop, .0042, '#35302a', 4)
      bar(spot(f, 1, 0), w(u0 + wide * f, .31, y + .24), .0035, '#35302a', 4)
      bar(spot(f, 0, 0), w(u0 + wide * f, .01, y + .26), .0035, '#35302a', 4)
    }
    // Water gathers in the belly and leaves by the low far end.
    for (let t = .36; t < .66; t += .035) drips.push(spot(1, t, -.012).addScaledVector(up, -.012))
  }

  // One bay on a wall: w gives the point u metres along it, deep metres out from it.
  const build = (w: (u: number, deep: number, y: number) => T.Vector3, L: number, bay: number, shop: boolean) => {
    const catches = !shop && !caught && L > 2.6 // The one bay with the knot and its sheet, so it rides higher.
    const y = (shop ? 3.16 : catches ? 2.68 : 2.5) + r() * (catches ? .06 : .14), posts: number[] = []
    for (let u = .28; u < L - .15; u += .95 + r() * .2) posts.push(u)
    const out = (u: number) => w(u, .2, y).sub(w(u, 0, y)).normalize()
    const along = (u: number) => w(u + .2, .1, y).sub(w(u - .2, .1, y)).normalize()
    const yawAt = (u: number) => { const d = along(u); return Math.atan2(d.x, d.z) }
    const straight = (a: number, b: number, deep: number, h: number) => {
      const list: T.Vector3[] = []
      for (let u = a; u < b - .25; u += .5) list.push(w(u, deep, h))
      list.push(w(b, deep, h))
      return list
    }

    // Rigid pipe: [out from the wall, height above the bracket arm, radius]. A lower shelf and an upper one.
    const lay: [number, number, number][] = [[.14, 0, .055], [.25, 0, .03], [.325, 0, .017], [.38, 0, .024], [.125, .24, .026], [.19, .24, .014], [.25, .24, .037], [.14, .44, .019]]
    let laid = 0
    for (const [k, [deep, lift, radius]] of lay.entries()) {
      if (low && k % 2) continue
      const h = y + .02 + lift + radius, a0 = .05 + r() * .22, b0 = L - .05 - r() * .22
      const color = pick(paints)
      // Each end turns into the wall, some after rising.
      const finish = (u: number, step: number) => {
        const rise = r() < .25 && lift > 0 ? .25 + r() * .5 : 0
        return rise ? [w(u + step, deep, h), w(u + step, deep, h + rise), w(u + step, -.02, h + rise)] : [w(u + step, -.02, h)]
      }
      // The bigger pipes rise from the floor at one end (the supply) and climb on to the flats above at the other.
      // Where an end would foul a riser or hose already on the wall, it is moved along and tried again.
      const big = !shop && radius > .022
      const plan = (a: number, b: number, from: boolean, to: boolean) => {
        const at1 = a + k * .045, at2 = b - k * .045
        const head = from ? [w(at1, -.02, .06), w(at1, .045, .06), w(at1, .045, h), w(at1, deep, h)] : finish(a, -.02).reverse()
        const tail = to ? [w(at2, deep, h), w(at2, .045, h), w(at2, .045, h + 2.2 + k * .2), w(at2, -.02, h + 2.2 + k * .2)] : finish(b, .02)
        const corners = [...head, ...straight(from ? at1 + .12 : a, to ? at2 - .12 : b, deep, h), ...tail]
        return { a, b, at1, f: from, corners, path: bent(corners, .05 + radius * 1.6) }
      }
      let found: ReturnType<typeof plan> | undefined
      for (const move of [0, .22, .47, .8]) {
        const a = a0 + move, b = b0 - move * .6
        if (b - a < 1.2) break
        found = (big ? [[true, true], [true, false], [false, true], [false, false]] : [[false, false]]).map(([f, t]) => plan(a, b, f, t)).find(c => room(c.path, radius))
        if (found) break
      }
      if (!found) continue
      const { corners, path, a, b, at1 } = found
      // A small electric pump stands at the foot of the first supply.
      if (found.f && !pumped) {
        pumped = true
        const yaw = yawAt(at1), motor = w(at1 + .2, .1, .16)
        box('#77746a', w(at1 + .2, .1, .04), .17, .08, .3, yaw)
        sleeve(metal, motor, along(at1 + .2), .075, .19, '#46685a', 14)
        sleeve(metal, w(at1 + .085, .1, .16), along(at1), .058, .07, '#5a5a50', 12)
        bar(w(at1 + .07, .1, .16), w(at1, .045, .16), .022, '#6d6a5e', 8)
      }
      laid++
      const ends = [corners[0], corners[corners.length - 1]].filter(p => p.y > 1), joints = [w(a, deep, h), w(b, deep, h)]
      const couplings: number[] = []
      for (let u = a + .35 + r() * .7; u < b - .25; u += 1 + r() * .7) couplings.push(u)
      for (const u of couplings) joints.push(w(u, deep, h))
      const parts = Math.ceil(path.getLength() / (low ? .14 : .07))
      const points = path.getSpacedPoints(parts)
      put(metal, new T.TubeGeometry(new T.CatmullRomCurve3(points), parts, radius, low ? 6 : 9), color, joints, path.getLength() * 2)
      for (const p of ends) sleeve(metal, p.clone().addScaledVector(out(a), .03), out(a), radius * 2.1, .018, '#55483a', 10)
      for (const p of [w(a, deep, h), w(b, deep, h)]) sleeve(metal, p, along(p.distanceTo(w(a, deep, h)) < .01 ? a : b), radius * 1.32, .06, '#5e5346')
      for (const u of couplings) {
        sleeve(metal, w(u, deep, h), along(u), radius * 1.3, .075, color)
        for (const d of [-.045, .045]) sleeve(metal, w(u + d, deep, h), along(u), radius * 1.45, .016, '#584638', 6)
      }
      // A clip over the pipe at each bracket.
      for (const u of posts) if (u > a && u < b) sleeve(metal, w(u, deep, h), along(u), radius + .006, .022, '#3d352c')
      // A gate valve with its red wheel hung out under the outer pipes.
      if ((k === 1 || k === 3) && r() < .4 && b - a > 1.4) {
        const u = a + .5 + r() * (b - a - 1), p = w(u, deep, h)
        sleeve(metal, p, along(u), radius * 1.9, .1, '#6b6a5c')
        for (const d of [-.065, .065]) sleeve(metal, w(u + d, deep, h), along(u), radius * 2.2, .02, '#4d463a')
        const hub = p.clone().addScaledVector(out(u), .085)
        bar(p, hub, .008, '#4a4a42')
        const yaw = yawAt(u) + Math.PI / 2
        put(metal, new T.TorusGeometry(.048, .008, 6, 16).rotateY(yaw).translate(hub.x, hub.y, hub.z), '#8c3022', [], 1)
        for (const turn of [0, Math.PI / 2]) put(metal, new T.BoxGeometry(.096, .009, .009).rotateZ(turn).rotateY(yaw).translate(hub.x, hub.y, hub.z), '#8c3022')
      }
    }
    if (!laid) return false

    // Brackets: a plate on the wall, an arm for each shelf and a brace under the lower arm.
    for (const u of posts) {
      if (!clear([w(u, .04, y), w(u, .3, y)])) continue
      const yaw = yawAt(u)
      box('#4b3a2b', w(u, .012, y + .16), .024, .84, .07, yaw)
      for (const [h, deep] of [[y, .44], [y + .24, .31]]) box('#4b3a2b', w(u, deep / 2, h), deep, .03, .035, yaw)
      bar(w(u, .38, y - .02), w(u, .02, y - .24), .01, '#4b3a2b', 4)
      for (const h of [y - .22, y + .54]) bar(w(u, 0, h), w(u, .034, h), .012, '#6a4b34', 6)
    }

    // Junction boxes on the wall at both ends of the upper shelf, and the wires that run between them.
    const jy = y + .44, a = .16, b = L - .16
    if (clear([w(a, .05, jy), w(b, .05, jy)])) {
      for (const u of [a, b]) {
        const yaw = yawAt(u)
        box('#77786c', w(u, .035, jy + .12), .07, .17, .14, yaw)
        box('#4e5048', w(u, .073, jy + .12), .008, .13, .1, yaw)
        for (const d of [-.04, .04]) sleeve(metal, w(u + d, .04, jy + .03), up, .012, .03, '#2e2b26', 6)
      }
      for (let k = 0, n = low ? 2 : 6; k < n; k++) {
        const points = [w(a, .045, jy + .04), w(a + .12, .06 + r() * .2, y + .1 + r() * .3)]
        for (const u of posts) points.push(w(u, .14 + r() * .24, y + .03 + r() * .1), w(u + .45, .1 + r() * .25, y + (r() - .6) * .16))
        while (points.length > 2 && points[points.length - 1].distanceTo(w(0, 0, points[points.length - 1].y)) > w(0, 0, 0).distanceTo(w(b - .2, 0, 0))) points.pop()
        points.push(w(b - .12, .08, y + .2 + r() * .2), w(b, .045, jy + .04))
        const radius = .0035 + r() * .003
        put(rubber, new T.TubeGeometry(new T.CatmullRomCurve3(points, false, 'centripetal'), points.length * (low ? 4 : 8), radius, 4), pick(['#1b1b19', '#1b1b19', '#8a867a', '#7a3128']), [], L * 4)
      }
    }

    // Hoses: tied at every bracket, sagging in between, both ends let into the wall.
    for (let k = 0, n = low ? 3 : 7; k < n; k++) {
      const deep = .1 + r() * .28, h = y - .035 - r() * .035, radius = .014 + r() * r() * .02, sag = (.03 + r() * .14) * (catches ? .25 : 1)
      const points = [w(.04 + r() * .1, -.02, h + .1), w(.14 + r() * .06, deep * .7, h + .01)]
      let last = .2
      for (const u of [...posts, L - .12]) {
        if (u - last > .3) points.push(w((u + last) / 2, deep + (r() - .5) * .07, Math.max(2.24, h - sag * (.5 + r()))))
        if (u < L - .2) points.push(w(u, deep + (r() - .5) * .02, h - radius * .5))
        last = u
      }
      points.push(w(L - .12, deep * .7, h), w(L - .03 - r() * .08, -.02, h + .12))
      const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
      if (!room(curve, radius * .7)) continue
      const color = pick(hoses), parts = points.length * (low ? 5 : 12)
      put(rubber, new T.TubeGeometry(curve, parts, radius, low ? 5 : 8), color, [], curve.getLength() * 3)
      for (const p of [points[0], points[points.length - 1]]) sleeve(metal, p.clone().addScaledVector(out(.3), .03), out(.3), radius * 1.9, .022, '#3c342a')
      // Taped splits and spliced-in odd lengths, each with its clips.
      for (let m = 0, patches = Math.floor(r() * 3); m < patches; m++) {
        const t = .15 + r() * .7, long = .06 + r() * .14, odd = pick(['#b0a68a', '#2e4a5c', '#1c1c1a', '#8f8a7c'])
        const piece = new T.CatmullRomCurve3([0, 1, 2, 3, 4].map(i => curve.getPointAt(t + (i / 4 - .5) * long / curve.getLength())))
        put(rubber, new T.TubeGeometry(piece, 8, radius * 1.14, 8), odd, [], long * 6)
        for (const e of [0, 1]) sleeve(metal, piece.getPointAt(e), piece.getTangentAt(e), radius * 1.3, .012, '#8a8578')
      }
      // The tie that lashes it to the arm above.
      for (const u of posts) if (u < L - .2) bar(w(u, deep, h - radius * 1.6), w(u, deep, y + .025), .004, '#b9ae8c', 4)
    }

    // One short span of cable across to a hook on the far wall.
    if (!shop && L > 2.2) {
      const u = posts.length > 1 ? posts[1] : L / 2, h = y + .56
      if (clear([w(u, .02, h), w(u, half * 2 - .02, h)])) {
        for (let k = 0; k < 3; k++) {
          const span = new T.CatmullRomCurve3([w(u + k * .03, -.02, h), w(u + k * .03, half, h - .09 - k * .025), w(u + k * .03, half * 2 + .02, h)])
          if (room(span, .006)) put(rubber, new T.TubeGeometry(span, 20, .004 + k * .0015, 4), '#1b1b19', [], 4)
        }
        for (const deep of [.015, half * 2 - .015]) box('#3b332b', w(u + .03, deep, h), .03, .05, .12, yawAt(u))
      }
    }

    if (catches && posts.length > 1) caught = true
    if (catches && posts.length > 1) catchment(w, y, posts[0] - .1, Math.min(2.2, L - posts[0] - .1), along, bay)
    return true
  }

  // The braced rack across the lane (lane-rack.ts) goes up first, at the first stretch with both walls bare, and the bays keep off it.
  let rack = -9, rackSide = 1
  // Tried first near the lane's lamps (cross-lights.ts), so the rack is seen; then anywhere.
  const kit = { metal, rubber, put, bar, box, sleeve, bent, free: (points: T.Vector3[], radius: number) => clear(points) && !points.some(p => throughBoard(new T.Box3(p, p).expandByScalar(radius))), low }
  const frame = (s: number, side: number, turn: number) => (u: number, d: number, y: number) => { const p = at(s + u * turn, side * (half - d)); return new T.Vector3(p.x, y, p.z) }
  const sites: number[] = []
  for (let s = 15.6; s > 12; s -= .2) sites.push(s)
  for (let s = 35; s < total - 4; s += .25) sites.push(s)
  site: for (const s of sites) {
    let ok = true
    for (let t = s - 2.9; t <= s + .5; t += .1) ok &&= open(t)
    if (!ok) continue
    for (const side of [-1, 1]) {
      if (!pipeRack(kit, frame(s, side, -1), half * 2, yawAt(s))) continue
      rack = s
      rackSide = side
      break site
    }
  }
  // The fan (lane-fan.ts) spreads from one hole in the wall, in the far stretch of the lane.
  let fan = -9, fanSide = 1
  spread: for (let s = 41.5; s < total - 3; s += .25) {
    let ok = true
    for (let t = s - 2; t <= s + 2; t += .1) ok &&= open(t)
    if (!ok) continue
    for (const side of [1, -1]) {
      if (!pipeFan(kit, frame(s, side, -1), half * 2, yawAt(s))) continue
      fan = s; fanSide = side
      break spread
    }
  }
  if (fan > 0) spots.unshift({ s: fan - 1.3, side: fanSide }) // The characters go .65 m on from this (lane-dressing.ts): the fan's frame runs back along the lane.
  const off = (s: number) => (s < rack - 3 || s > rack + .6) && Math.abs(s - fan) > 2.1
  for (let s0 = 10.2, bay = 0; s0 < total - 2;) {
    let length = 3.2 + r() * 2.2
    length = Math.min(length, total - .6 - s0)
    let end = s0
    while (end < s0 + length && open(end + .2) && off(end + .2)) end += .2
    if (end - s0 < 1.8) { s0 = end + .4; continue }
    // Tried on one wall, then the other, then at half the length: doors and windows leave some stretches no room.
    const first = bay % 2 ? 1 : -1, full = end - s0
    let done: { from: number, side: number, length: number } | undefined
    for (const [side, from, length] of [[first, s0, full], [-first, s0, full], [first, s0, full / 2], [-first, s0, full / 2], [first, s0 + full / 2, full / 2], [-first, s0 + full / 2, full / 2]]) {
      if (length < 1.8) continue
      if (build((u, deep, y) => { const p = at(from + u, side * (half - deep)); return new T.Vector3(p.x, y, p.z) }, length, bay, false)) { done = { from, side, length }; break }
    }
    if (!done) { s0 = end + .4; continue }
    spots.push({ s: done.from + done.length / 2, side: done.side })
    end = done.from + done.length
    bay++
    s0 = end + .25 + (low ? 2.5 : r() * .7)
  }
  // Over the shop fronts, which stand on their lots' own walls: the same run, higher, above boards and shutters.
  const front = (kind: string) => shops.find(s => s.kind === kind)!
  const first = front('barber'), last = front('noodle'), store = front('store')
  const reach = (last.x - first.x) * first.tx + (last.z - first.z) * first.tz
  const lo = Math.min(-first.width / 2, reach - last.width / 2), hi = Math.max(first.width / 2, reach + last.width / 2)
  const rows: [typeof first, number, number][] = [[store, -store.width / 2 + .15, store.width - .3]]
  for (let k = 0, step = (hi - lo) / 3; k < 3; k++) rows.push([first, lo + k * step + .2, step - .4])
  for (const [n, [s, from, length]] of rows.entries()) {
    if (low && n % 2) continue
    build((u, deep, y) => new T.Vector3(s.x + s.tx * (from + u) - s.nx * deep, y, s.z + s.tz * (from + u) - s.nz * deep), length, 10 + n, true)
  }

  const skin = skins()
  for (const [list, material] of [[metal, skin.metal], [rubber, skin.rubber], [zinc, skin.zinc]] as const) {
    if (!list.length) continue
    const mesh = new T.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g))!, material)
    mesh.castShadow = mesh.receiveShadow = true
    decals.push(mesh)
  }
  if (drips.length) decals.push(...dripping(drips))
  if (typeof window !== 'undefined' && new URLSearchParams(location.search).get('debug')) Object.assign(window, { __lane: at, __spots: spots, __rack: { s: rack, side: rackSide, ...at(rack, 0) }, __fan: { s: fan, side: fanSide, ...at(fan, 0) } }) // For capture scripts.
  return spots
}

const hash = (i: number) => { const n = Math.sin(i * 91.7) * 43758.5; return n - Math.floor(n) }

// Beads hanging on the low edge, drops falling from them and the wet patch each makes: three instanced meshes.
function dripping(edge: T.Vector3[]) {
  const water = new T.MeshStandardMaterial({ color: '#c4d4d8', emissive: '#26333a', roughness: .05, metalness: .2, transparent: true, opacity: .8 })
  const shape = new T.SphereGeometry(.0075, 6, 5), dummy = new T.Object3D()
  const beads = new T.InstancedMesh(shape, water, edge.length), falling = new T.InstancedMesh(shape, water, edge.length)
  const wet = new T.InstancedMesh(new T.CircleGeometry(.075, 12).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#0d0f10', roughness: .04, metalness: .5, transparent: true, opacity: .6, depthWrite: false }), edge.length)
  edge.forEach((p, i) => {
    dummy.position.copy(p); dummy.scale.set(1, 1.3 + hash(i) * 1.4, 1); dummy.updateMatrix(); beads.setMatrixAt(i, dummy.matrix)
    dummy.position.set(p.x, .012, p.z); dummy.scale.setScalar(.5 + hash(i + 7)); dummy.updateMatrix(); wet.setMatrixAt(i, dummy.matrix)
  })
  falling.frustumCulled = false
  falling.onBeforeRender = () => {
    const now = performance.now() / 1000
    edge.forEach((p, i) => {
      const t = (now + hash(i) * 3) % (1.3 + hash(i + 3))
      dummy.position.set(p.x, p.y - 4.9 * t * t, p.z)
      dummy.scale.set(.8, dummy.position.y > .03 ? 1.2 + t * 4 : 0, .8)
      dummy.updateMatrix()
      falling.setMatrixAt(i, dummy.matrix)
    })
    falling.instanceMatrix.needsUpdate = true
  }
  return [beads, falling, wet]
}
