import * as T from 'three'
import { wearPaint } from './paper-wear'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import type { Parts } from './fittings'
import { laneFloorAt } from './ground'
import { lamp } from './lane-glow'
import { mottle } from './lane-pipes-grime'
import { curveStretches, takeSpace, type Stretch } from './pipe-space'
import { claimed } from './wall-claims'

// The pipe racks, cable mats, water point and dirty wet floor of the lane, from the private lane photographs
// (P11, P22 to P26, P37) and the photo guide (U07, U17, U28).
export interface Lane {
  at: (s: number, o: number) => { x: number, z: number, nx: number, nz: number, dx: number, dz: number }
  total: number
  half: number
  skip: (x: number, z: number) => boolean
  low: boolean
}

export function laneServices(soup: Parts, decals: T.Mesh[], { at, total, half, skip, low }: Lane) {
  const r = random(7741)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const floor = (s: number, o: number, lift = 0) => { const p = at(s, o); return new T.Vector3(p.x, laneFloorAt(p.x, p.z) + lift, p.z) }
  const yawAt = (s: number) => { const p = at(s, 0); return Math.atan2(p.dx, p.dz) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const up = new T.Vector3(0, 1, 0)
  // A run of rigid lengths, put up only if all of it has room.
  const chain = (points: T.Vector3[], radius: number, color: string) => {
    if (!takeSpace(points.slice(1).map((b, i): Stretch => [points[i], b, radius]))) return false
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], radius, color)
    return true
  }
  const rod = (a: T.Vector3, b: T.Vector3, radius: number, color: string) => {
    const d = b.clone().sub(a), length = d.length()
    if (length < .01) return
    const g = new T.CylinderGeometry(radius, radius, length, low ? 5 : 8, 1, false)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.divideScalar(length)))
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    soup.add(g, color)
  }
  const bend = (points: T.Vector3[], radius: number, color: string) => {
    const curve = new T.CatmullRomCurve3(points)
    if (!takeSpace(curveStretches(curve, radius, points.length * 3))) return false
    soup.add(new T.TubeGeometry(curve, points.length * (low ? 3 : 6), radius, low ? 4 : 6), color)
    return true
  }
  const knuckle = (p: T.Vector3, radius: number, color: string) => soup.add(new T.SphereGeometry(radius, 8, 6), color, p.x, p.y, p.z)

  // Racks of galvanised and rusty pipe cross the lane overhead, each pipe turning down a wall through an elbow, with
  // flanges and the odd valve wheel (P22, P37).
  const metals = ['#8d9089', '#6f736c', '#7a5a42', '#5a4332', '#9a988c', '#3c403c']
  for (let s = 10.8 + r(); s < total - 1; s += (low ? 6 : 3.6) + r() * 2) {
    if (!open(s)) continue
    for (let k = 0, n = low ? 2 : 4 + Math.floor(r() * 3); k < n; k++) {
      const t = s + k * .13 + (r() - .5) * .08, y = 2.5 + r() * .5, radius = .022 + r() * .03, color = pick(metals), lean = (r() - .5) * .7
      const rise = r() < .6 ? 3.6 + r() : 1.9 - r() * .4, drop = .7 + r(), tilt = (r() - .5) * .25
      // Try the chosen height first, then a little higher or lower, before giving the pipe up.
      let a!: T.Vector3, b!: T.Vector3, fits = false
      for (const shift of [0, .11, -.11, .22, -.22]) {
        a = v(t, half - .09, y + shift); b = v(t + lean, -half + .09, y + shift + tilt)
        fits = chain([v(t, half - .09, rise), a, b, v(t + lean, -half + .09, b.y + drop)], radius, color)
        if (fits) break
      }
      if (!fits) continue
      knuckle(a, radius * 1.25, color); knuckle(b, radius * 1.25, color)
      const f = a.clone().lerp(b, .25 + r() * .5), along = b.clone().sub(a).normalize()
      rod(f.clone().addScaledVector(along, -.02), f.clone().addScaledVector(along, .02), radius * 1.7, '#4c4a44')
      if (r() < .18) {
        const wheel = f.clone().setY(f.y - radius - .09)
        rod(f, wheel, .008, '#3c403c')
        soup.add(new T.TorusGeometry(.055, .009, 4, 12).rotateX(Math.PI / 2), '#8a2f22', wheel.x, wheel.y, wheel.z)
      }
    }
  }

  // Mats of thin cable, some hanging low, with rags and torn plastic caught in them (P11, P25, U07).
  const wire = ['#0e0f10', '#0e0f10', '#1c1a17', '#2c2f2c', '#5a2420', '#b8b4a6', '#24364a']
  for (let s = 10.6 + r(); s < total - 2; s += (low ? 4.5 : 2.4) + r() * 1.2) {
    if (!open(s)) continue
    const side = r() < .5 ? -1 : 1
    for (let k = 0, n = low ? 6 : 16; k < n; k++) {
      const a = v(s + (r() - .5) * .9, side * (half - .06), 2.6 + r() * .6), b = v(s + .6 + r() * 1.8, side * (r() < .5 ? -1 : .3) * (half - .06), 2.55 + r() * .65)
      const m = a.clone().lerp(b, .3 + r() * .4)
      m.y = Math.max(2.24, Math.min(a.y, b.y) - .08 - r() * r() * .55)
      bend([a, m, b], .004 + r() * r() * .011, pick(wire))
      if (r() < (low ? .01 : .025) && m.y > 2.45 && !claimed(new T.Box3(m, m))) {
        const tall = Math.min(.08 + r() * .12, (m.y - 2.2) / 1.1), yaw = r() * 3
        for (let j = 0; j < 3; j++) soup.box(pick(['#3f3c35', '#4a463c', '#34312b', '#3b312a']), m.x + Math.cos(yaw) * (j - 1) * .045, m.y - tall / 2 + (j % 2) * .03, m.z - Math.sin(yaw) * (j - 1) * .045, .05, tall * (.6 + r() * .6), .006, yaw)
      }
    }
  }

  // Clusters of upright pipe on the walls, clamped, with black hose swinging out of them to coil on the floor (P24).
  for (let s = 11.5 + r() * 2; s < total - 2; s += (low ? 9 : 5) + r() * 3) {
    const side = r() < .5 ? -1 : 1
    if (!open(s)) continue
    const n = 3 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) chain([floor(s + k * .08, side * (half - .06)), v(s + k * .08, side * (half - .06), 2.9 + r())], .016 + r() * .016, pick(metals))
    for (const y of [.5, 1.6, 2.5]) { const p = at(s + (n - 1) * .04, side * (half - .085)); soup.strap?.('#2b2a26', p.x, y, p.z, .02, .045, n * .08 + .06, yawAt(s)) }
    for (let k = 0; k < 2; k++) {
      const t = s + .1 + k * .1
      bend([v(t, side * (half - .07), 2.4 - k * .2), v(t + .12, side * (half - .07), 1.1), floor(t + .25 + r() * .3, side * (half - .16), .03), floor(t + .7 + r() * .4, side * (half - .12), .02)], .018, '#121314')
    }
  }

  let waterS = total * .55
  while (waterS < total - 2 && !open(waterS)) waterS += .5
  // One water point as photographed (U17, P26): a concrete post, a galvanised manifold with brass taps, hoses all over
  // the floor, a blue bucket, a perforated mat and the notice painted in red on the wall.
  {
    const s = waterS
    const o = half - .2, yaw = yawAt(s)
    const base = floor(s, o)
    const clean = (soup as Parts & { raw?: Parts }).raw ?? soup // Its own colours, not rusted over.
    // A pale stone tank with a lid, ringed low and at the middle by galvanised pipe on short stubs.
    const tank = new T.BoxGeometry(.23, .72, .5, 8, 24, 18)
    clean.add(tank, '#b9b5a2', base.x, base.y + .36, base.z, yaw)
    mottle(tank, '#4e4a34', .85)
    soup.add(new T.BoxGeometry(.26, .06, .51, 2, 1, 4), '#8c887a', base.x, base.y + .75, base.z, yaw)
    // Black, red and grey hose lying in loops over the floor in front.
    for (let k = 0; k < (low ? 8 : 26); k++) {
      const a = s - .55 + r() * .5, far = .3 + r() * .45, out = () => half - .3 - r() * .55
      bend([floor(a, half - .12, .03), floor(a + far * .3, out(), .02), floor(a + far * .7, out(), .035), floor(a + far, half - .14, .02)], [.009, .016, .025][k % 3], pick(['#121314', '#121314', '#4a1c16', '#4c4e44']))
    }
    for (const y of [.2, .46]) {
      const rail = [v(s - .42, o - .15, base.y + y), v(s + .42, o - .15, base.y + y)]
      rod(rail[0], rail[1], .034, '#a4aaa2')
      for (const [i, end] of rail.entries()) { rod(end, v(s + (i ? .42 : -.42), half - .05, base.y + y), .034, '#a4aaa2'); knuckle(end, .046, '#8d928a') }
      for (const d of [-.3, -.08, .14, .34]) rod(v(s + d - .02, o - .15, base.y + y), v(s + d + .02, o - .15, base.y + y), .045, '#70746c')
    }
    const top = base.y + .86
    takeSpace([[v(s - .46, o, top), v(s + .46, o, top), .05]])
    rod(v(s - .42, o, top), v(s + .42, o, top), .022, '#9aa09a')
    for (const [i, d] of [-.38, -.16, .06, .28, .4].entries()) {
      const tap = v(s + d, o - .04, top - .02)
      for (const [a, b, rad] of [[v(s + d, o, top), tap, .025], [tap, tap.clone().setY(top - .09), .022], [tap.clone().setY(top + .02), tap.clone().setY(top + .07), .009]] as const)
        clean.add(new T.CylinderGeometry(rad, rad, a.distanceTo(b), 8).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), '#c29a45')
      for (const [p, rad] of [[tap, .036], [tap.clone().setY(top + .075), .022]] as const) clean.add(new T.SphereGeometry(rad, 10, 8), '#b8903c', p.x, p.y, p.z)
      bend([tap.clone().setY(top - .09), v(s + d + (r() - .5) * .2, o - .14, top - .4), floor(s + d + (r() - .5) * .5, o - .2, .02), floor(s + (i - 2) * .45 + (r() - .5) * .5, o - .26 - r() * .14, .015)], .014, pick(['#121314', '#121314', '#8a8a72', '#2e5a78']))
    }
    for (const d of [-.42, .42]) rod(floor(s + d, o), v(s + d, o, top), .016, '#9aa09a')
    // Hose left in loose loops on the wet floor.
    for (let k = 0; k < 5; k++) {
      const c = floor(s - .45 + k * .22, o - .34 - (k % 2) * .14, .025 + k * .006)
      soup.add(new T.TorusGeometry(.11 + (k % 3) * .035, .016, 6, 24).rotateX(Math.PI / 2).scale(1.25, 1, .85), ['#1b1c1e', '#5c2018', '#4a4c44'][k % 3], c.x, c.y, c.z, k)
    }
    // Ragged muck trodden into the wet round the tank.
    for (let k = 0; k < 90; k++) {
      const p = floor(s - .9 + (k * 37 % 90) * .02, o - .2 - (k * 23 % 41) * .017, .019)
      clean.add(new T.CircleGeometry(.004 + (k % 7) * .003, 5).rotateX(-Math.PI / 2).scale(1.5, 1, 1), ['#3b2f1e', '#57503c', '#262a22', '#6a604a'][k % 4], p.x, p.y, p.z, k)
    }
    for (let k = 0; k < 4; k++) {
      const p = floor(s - .6 + k * .36, o - .42 - (k % 2) * .12, .02 + k * .004)
      soup.add(new T.TorusGeometry(.17 + (k % 3) * .04, [.012, .028, .019, .009][k], 6, 30).rotateX(Math.PI / 2).scale(1.3, 1, .8), '#0d0e10', p.x, p.y, p.z, k * 1.7)
    }
    const bucket = floor(s - .5, o - .46, .09)
    clean.add(new T.CylinderGeometry(.095, .075, .18, 14, 1, true), '#2f6f9e', bucket.x, bucket.y, bucket.z)
    clean.add(new T.CircleGeometry(.088, 14).rotateX(-Math.PI / 2), '#1d3c52', bucket.x, bucket.y + .05, bucket.z)
    clean.add(new T.TorusGeometry(.095, .006, 5, 20).rotateX(Math.PI / 2), '#5c92b4', bucket.x, bucket.y + .09, bucket.z)
    // Black wet and green slime behind the tank and along the foot of the wall.
    const slime = new T.MeshStandardMaterial({ color: '#0b100c', roughness: .08, metalness: .65, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }) // -5 showed it through the clinic's paving
    for (let k = 0; k < 120; k++) {
      const p = floor(s - 1.2 + (k * 29 % 120) * .02, half - .05 - (k * 13 % 17) * .028, .022)
      decals.push(new T.Mesh(new T.CircleGeometry(.03 + (k % 5) * .022, 9).rotateX(-Math.PI / 2).scale(1.4, 1, .8).rotateY(k).translate(p.x, p.y, p.z), slime))
    }
    // A pale drain mat pierced in rows.
    for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { const p = floor(s - .5 + i * .05, o - .2 - j * .045, .018); soup.box((i * 7 + j) % 11 ? '#6e6850' : '#57533f', p.x, p.y, p.z, .036, .012, .042, yaw) }
    // A warm bulb over the taps, and light on the wet.
    lamp(decals, v(s - .35, o - .5, 1.9), '#ffc98a', 5.5, 3.2)
    const red = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(256, 384, c => {
      c.clearRect(0, 0, 256, 384)
      c.fillStyle = 'rgba(128,26,18,.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'
      for (const [x, text, size] of [[200, '\u{6b64}\u{4e95}\u{6c34}', 58], [134, '\u{4e0d}\u{9069}\u{5b9c}', 58], [72, '\u{98f2}\u{7528}', 58], [24, '\u{5e02}\u{653f}\u{7e3d}\u{7f72}', 30]] as const)
        [...text].forEach((ch, i) => { c.font = '900 ' + size + 'px serif'; c.fillText(ch, x, 48 + i * (size + 14)) })
      wearPaint(c, 977)
    }) })
    const p = at(s, half - .03), note = new T.Mesh(new T.PlaneGeometry(.56, .84), red)
    note.position.set(p.x, base.y + 1.45, p.z)
    note.rotation.y = Math.atan2(-p.nx, -p.nz)
    note.userData.paper = true
    decals.push(note)
  }

  // A blue drum and a brown crock on a box, against alternate walls (P11).
  for (const [frac, side, kind] of [[.3, -1, 0], [.72, 1, 1], [.88, -1, 0]] as const) {
    let s = total * frac
    while (s < total - 2 && (!open(s) || Math.abs(s - waterS) < 1.6)) s += .5
    const b = floor(s, side * (half - .2))
    if (kind) soup.box('#6a5a44', b.x, b.y + .16, b.z, .32, .32, .34, yawAt(s))
    const h = kind ? .46 : .34, y = b.y + (kind ? .32 : 0)
    soup.add(new T.CylinderGeometry(.15, .13, h, 14), kind ? '#6e3426' : '#1f5a8c', b.x, y + h / 2, b.z)
    for (const k of [.12, .88]) soup.add(new T.TorusGeometry(.148, .01, 4, 16).rotateX(Math.PI / 2), kind ? '#4a2218' : '#16405f', b.x, y + h * k, b.z)
  }

  // The floor: broken slabs, loose boards, rubble banked along the walls, bright wrappers and paper (P22 to P24, P33).
  for (let s = 10.4; s < total - .5; s += low ? .5 : .2) {
    if (!open(s)) continue
    const side = r() < .5 ? -1 : 1, edge = floor(s, side * (half - .08 - r() * r() * .3), .012)
    soup.add(new T.DodecahedronGeometry(.018 + r() * r() * .07, 0).scale(1.2, .55, 1), pick(['#3b3933', '#55524a', '#2a2823', '#6a5a48']), edge.x, edge.y, edge.z, r() * 3)
    if (r() < .7) {
      const p = floor(s + r() * .2, (r() < .7 ? side * (half - .1 - r() * .22) : (r() - .5) * half), .008 + r() * .006)
      soup.box(pick(['#6c685c', '#55524a', '#77725f', '#70541f', '#5c231c', '#22404f', '#2b452f']), p.x, p.y, p.z, .03 + r() * .09, .004, .02 + r() * .07, r() * 3)
    }
    if (r() < .06) { const p = floor(s, side * (half - .24), .02); soup.box(pick(['#57544b', '#66625a']), p.x, p.y, p.z, .24 + r() * .2, .035, .2 + r() * .3, r() * 3) }
    if (r() < .02) { const p = floor(s, side * (half - .3), .03); soup.box('#5d4a35', p.x, p.y, p.z, .12, .025, .9, yawAt(s) + (r() - .5) * .35) }
  }
  // Round iron drain covers and lengths of slotted grating set in the floor (P22).
  for (let s = 12 + r() * 2; s < total - 2; s += 6 + r() * 3) {
    if (!open(s)) continue
    const p = floor(s, (r() - .5) * .3, .006)
    soup.add(new T.CylinderGeometry(.16, .16, .012, 18), '#2e2b27', p.x, p.y, p.z)
    for (let k = -2; k <= 2; k++) soup.box('#0b0c0c', p.x + Math.cos(yawAt(s)) * k * .05, p.y + .007, p.z - Math.sin(yawAt(s)) * k * .05, .018, .002, .2 - Math.abs(k) * .03, yawAt(s))
    for (let k = 0; k < 12; k++) { const g = floor(s + 1 + k * .07, half - .3, .008); soup.box('#201e1b', g.x, g.y, g.z, .26, .014, .028, yawAt(s)) }
  }
  // A glossy skin of water and slime in ragged patches, which catches the tubes (P22, P24).
  const blot = canvasMap(256, 256, c => {
    const q = random(33)
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      const a = q() * 6.3, d = q() * q() * 92, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, size = 8 + q() * 30
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const slick = new T.MeshStandardMaterial({ color: '#17150f', roughness: .1, metalness: .25, transparent: true, opacity: .5, alphaMap: blot, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
  for (let s = 10.8; s < total - 1; s += low ? 1.8 : .9) {
    if (!open(s)) continue
    const p = floor(s + r() * .5, (r() - .5) * half, .007)
    const g = new T.PlaneGeometry(.45 + r() * .7, .6 + r() * 1.1).rotateX(-Math.PI / 2).rotateY(yawAt(s) + (r() - .5) * .5)
    const patch = new T.Mesh(g, slick)
    patch.position.copy(p)
    decals.push(patch)
  }
}
