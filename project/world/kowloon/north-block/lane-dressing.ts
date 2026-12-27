import { laneFloorAt } from './ground'
import { laneWindows, reserveUpperWindows } from './lane-windows'
import { claimed, claimOpening } from './wall-claims'
import { wearPaint, wearSheet } from './paper-wear'
import { laneServices } from './lane-services'
import { weathered } from './lane-pipes-grime'
import { shops } from './shops'
import { lanePipes } from './lane-pipes'
import { lamp, shaft } from './lane-glow'
import { laneCables } from './lane-cables'
import { curveStretches, takeSpace } from './pipe-space'
// What the period lane photographs show and the lane lacked: a low mat of cables and crossing pipes overhead,
// unit numbers and chalk codes at head height, warning notices, a brushed advert, and wet ground.
// All wording, numbers and names here are invented.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts } from './fittings'

// Bags are thin film, not cut stone: corners that meet share one normal, so the creases shade softly.
function filmNormals(g: T.BufferGeometry) {
  g.computeVertexNormals()
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), sums = new Map<string, T.Vector3>()
  const keys = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(4)).join())
  keys.forEach((key, i) => { if (!sums.has(key)) sums.set(key, new T.Vector3()); sums.get(key)!.add(new T.Vector3().fromBufferAttribute(n, i)) })
  keys.forEach((key, i) => { const v = sums.get(key)!.clone().normalize(); n.setXYZ(i, v.x, v.y, v.z) })
}

export function laneDressing(soup: Parts, decals: T.Mesh[], alley: [number, number][], width: number,
  skip: (x: number, z: number) => boolean, low: boolean) {
  const seg: { s: number, len: number }[] = []
  let total = 0
  for (let k = 0; k < alley.length - 1; k++) {
    const len = Math.hypot(alley[k + 1][0] - alley[k][0], alley[k + 1][1] - alley[k][1])
    seg.push({ s: total, len })
    total += len
  }
  // The point s metres along the lane, o metres left of travel.
  const at = (s: number, o: number) => {
    let k = 0
    while (k < seg.length - 1 && s > seg[k].s + seg[k].len) k++
    const [ax, az] = alley[k], [bx, bz] = alley[k + 1], t = Math.max(0, Math.min(1, (s - seg[k].s) / seg[k].len))
    const dx = (bx - ax) / seg[k].len, dz = (bz - az) / seg[k].len
    return { x: ax + (bx - ax) * t - dz * o, z: az + (bz - az) * t + dx * o, nx: -dz, nz: dx, dx, dz }
  }
  const half = width / 2, r = random(5150)
  const tube = (points: [number, number, number][], radius: number, color: string) => {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    if (takeSpace(curveStretches(curve, radius, points.length * 3))) soup.add(new T.TubeGeometry(curve, points.length * 4, radius, 4), color)
  }
  // Each shop front, with its rolled shutter and lintel, keeps its room: nothing may pass through it (shops.ts).
  for (const s of shops) {
    const end = (u: number) => new T.Vector3(s.x + s.tx * u - s.nx * .1, 2.42, s.z + s.tz * u - s.nz * .1)
    takeSpace([[end(-s.width / 2), end(s.width / 2), .22]])
  }
  const upperWindows = reserveUpperWindows({ at, total, half, skip })
  soup = weathered(soup) // Every pipe and cable put up from here on is rusted and sooted.
  const { lamps, fans, spots } = lanePipes(soup, { at, total, half, skip, low }) // The canopy takes its room before the looser cables.
  // Weak lamps at a few places, so the services catch a key light and the rest of the lane stays dim.
  if (!low) {
    const near = (s: number, side: number, inward: number, y: number) => { const p = at(s, side * (half - inward)); return new T.Vector3(p.x, y, p.z) }
    for (const [i, { s, side }] of spots.slice(-2).entries()) lamp(decals, near(s + .3, side, 1.05, 2.15), i ? '#ffe2bc' : '#b9d4ff', 4, 3)
    const fan = fans[1] ?? fans[0]
    if (fan) {
      lamp(decals, near(fan.s + 1.35, fan.side, 1, 2.05), '#fff2dc', 7.5, 3)
    }
    // The glaring lamp under the dark canopy further on (P23), with faint beams.
    const top = near(39.9, -1, .45, 2.85)
    lamp(decals, top, '#9cc4ff', 5, 4.5, 1.9)
    lamp(decals, top, '#ffffff', 0, 1, .2) // The hot core of the glare.
    lamp(decals, near(37.9, 1, .7, 2.2), '#5f84c0', 2.2, 3) // A faint blue fill, so the near walls are not blank.
    // Angle-iron braces in zigzag under both sides, and curled ends of fine wire.
    const brace = new T.MeshStandardMaterial({ color: '#232c36', roughness: .35, metalness: .65 })
    for (let k = 0; k < 16; k++) {
      const side = k % 2 ? 1 : -1, s = 38.1 + Math.floor(k / 2) * .24
      const line = new T.LineCurve3(near(s, side, .05, 2.55 + (k % 4 < 2 ? 0 : .5)), near(s + .24, side, .42, 2.55 + (k % 4 < 2 ? .5 : 0)))
      if (takeSpace(curveStretches(line, .014, 6))) decals.push(new T.Mesh(new T.TubeGeometry(line, 1, .014, 4), brace))
    }
    for (let k = 0; k < 90; k++) {
      const s = 37.9 + (k * 41 % 90) * .022, from = near(s, k % 2 ? 1 : -1, .12 + (k % 7) * .09, 2.45 + (k * 13 % 19) * .045)
      const points = [0, 1, 2, 3, 4].map(i => from.clone().add(new T.Vector3(Math.sin(k + i * 2.3) * .1, Math.cos(k * 3 + i * 1.7) * .08 - i * .02, Math.sin(k * 7 + i * 3.1) * .1)))
      const curve = new T.CatmullRomCurve3(points)
      if (takeSpace(curveStretches(curve, .0022, 8))) decals.push(new T.Mesh(new T.TubeGeometry(curve, 14, .0022, 3), brace))
    }
    // A black upper canopy that shuts out the sky, and heavy angle braces through the middle.
    const black = new T.MeshStandardMaterial({ color: '#080b0f', roughness: .6, metalness: .3 })
    for (let k = 0; k < 46; k++) {
      const s = 37.6 + k * .06, side = k % 2 ? 1 : -1, y = 3.28 + (k * 5 % 9) * .045, radius = .035 + (k % 4) * .012
      const line = new T.LineCurve3(near(s, side, .02, y), near(s + .2 + (k % 5) * .18, -side, .02, y + (k % 3) * .06))
      if (takeSpace(curveStretches(line, radius, 10))) decals.push(new T.Mesh(new T.TubeGeometry(line, 1, radius, 7), black))
    }
    for (let k = 0; k < 12; k++) {
      const s = 37.9 + k * .17, side = k % 2 ? 1 : -1
      const line = new T.LineCurve3(near(s, side, .04, 2.42), near(s + .45, side * (k % 3 ? -1 : 1), k % 3 ? .2 : .6, 3.15))
      if (takeSpace(curveStretches(line, .028, 10))) decals.push(new T.Mesh(new T.TubeGeometry(line, 1, .028, 4), black))
    }
    // Stiff thick lengths crossing straight under the glare.
    const iron = new T.MeshStandardMaterial({ color: '#1b222b', roughness: .3, metalness: .7 })
    for (let k = 0; k < 7; k++) {
      const s = 38.2 + k * .27, side = k % 2 ? 1 : -1, y = 2.34 + (k * 3 % 7) * .1, radius = .03 + (k % 3) * .009
      const line = new T.LineCurve3(near(s, side, .03, y), near(s + .25 + (k % 3) * .2, -side, .03, y + (k % 2 ? .25 : -.05)))
      if (takeSpace(curveStretches(line, radius, 10))) decals.push(new T.Mesh(new T.TubeGeometry(line, 1, radius, 10), iron))
    }
    // A second bare bulb hung in front of the dark mass, so the glare is seen from below.
    const bare = near(38.7, -1, .66, 2.45)
    lamp(decals, bare, '#e4efff', .15, 2)
    // Dense fine tangle under the canopy, and wet patches on the walls that catch the bulb (P23).
    const flex = new T.MeshStandardMaterial({ color: '#10141a', roughness: .3, metalness: .5 })
    for (let k = 0; k < 110; k++) {
      const s = 37.9 + (k * 37 % 100) * .022, y = 2.4 + (k * 17 % 29) * .032, side = k % 2 ? 1 : -1
      const b = near(s + (k * 13 % 11) * .09 - .35, k % 3 ? -side : side, .08 + (k % 5) * .09, y + (k % 7 - 3) * .09)
      const a = near(s, side, .04, y), m = a.clone().lerp(b, .5)
      m.y = Math.max(2.25, m.y - .08 - (k % 4) * .08)
      const curve = new T.CatmullRomCurve3([a, m, b]), radius = k % 13 ? .002 + (k % 6) * .0016 : .024 + (k % 3) * .008
      if (takeSpace(curveStretches(curve, radius, 8))) decals.push(new T.Mesh(new T.TubeGeometry(curve, 16, radius, 4), flex))
    }
    const damp = new T.MeshStandardMaterial({ color: '#33404c', roughness: .12, metalness: .55, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })
    for (let k = 0; k < 110; k++) {
      const side = k % 2 ? 1 : -1, p = near(38 + (k * 7 % 26) * .085, side, .012, 1.6 + (k * 11 % 17) * .1), n = at(38 + (k * 7 % 26) * .085, 0)
      const patch = new T.CircleGeometry(.08 + (k % 5) * .04, 9).scale(.6, 1.6, 1).rotateY(Math.atan2(-n.nx * side, -n.nz * side)).translate(p.x, p.y, p.z)
      decals.push(new T.Mesh(patch, damp))
    }
    for (const [s, inward] of [[38.9, 1], [39.5, .3]]) shaft(decals, top, near(s, -1, inward, 1.5), .3, '#5d8fe0')
    // The fierce bulbs themselves; their soft glare comes from the lamp halos.
    const hot = new T.MeshBasicMaterial({ color: '#ffffff' })
    for (const p of [near(39.25, -1, .72, 2.34)]) {
      decals.push(new T.Mesh(new T.SphereGeometry(.022, 10, 8).scale(1, 1, 1).translate(p.x, p.y, p.z), hot))
      lamp(decals, p, '#d8eaff', 0, 1, .6)
    }
    const wet = new T.MeshStandardMaterial({ color: '#27313c', roughness: .18, metalness: .75 })
    for (let k = 0; k < 22; k++) {
      const s = 38 + k * .083, side = k % 2 ? 1 : -1, y = 2.45 + (k * 7 % 11) * .07, radius = .016 + (k * 5 % 7) * .006
      const curve = new T.LineCurve3(near(s, side, .03, y), near(s + .35 + (k % 5) * .22, -side, .03, y + .15 + (k % 3) * .12))
      if (takeSpace(curveStretches(curve, radius, 8))) decals.push(new T.Mesh(new T.TubeGeometry(curve, 1, radius, 8), wet))
    }
  }
  if (lamps.length) decals.push(new T.Mesh(mergeGeometries(lamps)!, new T.MeshBasicMaterial({ color: '#dcebff' })))
  // Red characters brushed on the wall behind each fan of hose (U07), all in one mesh.
  const red = fans.map(({ s, side }) => { const p = at(s + .65, side * (half - .034)); return new T.PlaneGeometry(.8, 1.6).rotateY(Math.atan2(-p.nx * side, -p.nz * side)).translate(p.x, 2.55, p.z) })
  if (red.length) decals.push(new T.Mesh(mergeGeometries(red)!, new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(128, 340, c => {
    c.fillStyle = 'rgba(168,30,18,.92)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 104px serif'
    ;[...'\u{767c}\u{8a18}\u{884c}'].forEach((ch, i) => c.fillText(ch, 64, 60 + i * 110))
  }) })))

  const black = ['#141517', '#141517', '#26231f', '#4a4a44', '#7a7468']

  // Cables slung across from wall to wall, never below 2.3 m.
  for (let s = .6; s < total; s += (low ? 1.1 : .5) + r() * .4) {
    const y = 2.55 + r() * .75, a = at(s + r() * .5 - .25, half), m = at(s, (r() - .5) * .6), b = at(s + r() * .9 - .45, -half)
    tube([[a.x, y + r() * .2, a.z], [m.x, Math.max(2.32, y - .1 - r() * .25), m.z], [b.x, y + r() * .3 - .15, b.z]], .006 + r() * .012, black[Math.floor(r() * 5)])
  }
  // Loose runs that wander along the lane under the same height.
  for (let s0 = 1; s0 < total; s0 += low ? 5 : 2.2) {
    const points: [number, number, number][] = [], y = 2.6 + r() * .55
    let o = (r() - .5) * (width - .3)
    for (let s = s0; s <= Math.min(total, s0 + 5); s += 1) {
      o = Math.max(-half + .08, Math.min(half - .08, o + (r() - .5) * .45))
      const p = at(s, o)
      points.push([p.x, y + (r() - .5) * .22, p.z])
    }
    if (points.length > 2) tube(points, .007 + r() * .011, black[Math.floor(r() * 5)])
  }
  // Water pipes crossing overhead, with a collar at each wall and a tee here and there.
  for (let s = 3 + r() * 2; s < total; s += 2.6 + r() * 2.4) {
    const y = 2.45 + r() * .5, rad = .022 + r() * .022, a = at(s, half), b = at(s + r() * .3 - .15, -half)
    const paint = r() < .55 ? '#6b4a37' : '#77796f'
    tube([[a.x, y, a.z], [(a.x + b.x) / 2, y - .02, (a.z + b.z) / 2], [b.x, y, b.z]], rad, paint)
    for (const e of [a, b]) soup.box('#3b332b', e.x, y, e.z, .08, rad * 3.2, rad * 3.2, Math.atan2(e.dx, e.dz))
    if (r() < .5) {
      const p = at(s, (r() - .5) * .8)
      soup.add(new T.CylinderGeometry(rad * .9, rad * .9, .35, 6), paint, p.x, y + .17, p.z, 0)
    }
  }

  // Water pipe as in the postman photograph (P09): straight lengths with elbows, tees, collars, brackets and valves,
  // many to a wall, each household's own, dropping to the ground or turning into the wall at its end.
  const metal = ['#3f2c20', '#4c4e48', '#2c3630', '#1b1a18', '#5a5344', '#46301f']
  const up = new T.Vector3(0, 1, 0)
  const piece = (a: T.Vector3, b: T.Vector3, radius: number, color: string) => {
    const d = b.clone().sub(a), length = d.length()
    // Overhead lengths also stay off claimed wall, such as the casements upstairs.
    if (length < .01 || (Math.min(a.y, b.y) > 2.4 && claimed(new T.Box3().setFromPoints([a, b]))) || !takeSpace([[a.clone(), b.clone(), radius]])) return
    const g = new T.CylinderGeometry(radius, radius, length, low ? 5 : 7, 1, true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.divideScalar(length)))
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    soup.add(g, color)
  }
  const joint = (p: T.Vector3, radius: number, color: string) => soup.add(new T.SphereGeometry(radius * 1.45, 6, 5).translate(p.x, p.y, p.z), color)
  const spot = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const shut = (s: number, side: number) => { const p = at(s, side * (half - .05)); return skip(p.x, p.z) }
  for (const side of [-1, 1]) {
    for (let s0 = 1 + r() * 2; s0 < total - 2; s0 += (low ? 2.4 : 1.1) + r() * 1.3) {
      const radius = .014 + r() * r() * .042, color = metal[Math.floor(r() * metal.length)]
      const y = 2.22 + r() * .85, out = half - .06 - r() * .2
      // A drop down the wall where the run starts, then lengths that follow the lane.
      let here = spot(s0, side * out, y)
      if (r() < .6 && !shut(s0, side)) {
        const foot = spot(s0, side * (half - .05), 2.2), turn = spot(s0, side * (half - .05), y) // Never down into the walking space.
        piece(foot, turn, radius, color)
        piece(turn, here, radius, color)
        joint(turn, radius, color)
        joint(here, radius, color)
      }
      const end = Math.min(total, s0 + 2 + r() * 6)
      for (let s = s0; s < end; s += .9) {
        const next = spot(Math.min(end, s + .9), side * out, y)
        if (shut(s + .45, side) && y < 2.75) { here = next; continue }
        piece(here, next, radius, color)
        joint(here, radius * .85, '#3a3129')
        if (r() < .28) piece(next, spot(Math.min(end, s + .9), side * (half + .02), y - r() * .1), .012, '#33302a') // bracket
        if (r() < .05 && !claimed(new T.Box3(next, next))) soup.add(new T.TorusGeometry(.055, .011, 5, 10).rotateX(Math.PI / 2).translate(next.x, next.y + radius + .03, next.z), '#7d2a20')
        here = next
      }
    }
    // Cables tied in bunches along the top of the wall, sagging between ties, with a loop of slack here and there.
    for (let s0 = .5; s0 < total - 1; s0 += (low ? 5 : 2.6) + r() * 2) {
      const y = 2.45 + r() * .8, out = half - .05 - r() * .24, length = 3 + r() * 5
      for (let k = 0; k < (low ? 3 : 7); k++) {
        const points: [number, number, number][] = [], dy = (r() - .5) * .09, dout = (r() - .5) * .07
        for (let s = s0, i = 0; s <= Math.min(total, s0 + length); s += .65, i++) {
          const p = at(s, side * (out + dout))
          points.push([p.x, y + dy - (i % 2 ? .05 + r() * .09 : 0), p.z])
        }
        if (points.length > 2) tube(points, .005 + r() * .007, black[Math.floor(r() * 5)])
      }
      if (r() < .45 && !shut(s0, side)) {
        const p = at(s0, side * (half - .07)), q = at(s0 + .25, side * (half - .1))
        tube([[p.x, y, p.z], [q.x, y - .45 - r() * .5, q.z], [p.x, y - .1, p.z]], .007, '#141517')
      }
    }
  }

  // Grime. Black creeping up from the ground and runs of damp and rust down from the pipes, painted once and repeated.
  const stain = (seed: number, from: 'foot' | 'head') => new T.MeshLambertMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,    map: canvasMap(256, 512, c => {
      const q = random(seed)
      if (from === 'foot') {
        const g = c.createLinearGradient(0, 512, 0, 120)
        g.addColorStop(0, 'rgba(8,7,5,.97)'); g.addColorStop(.45, 'rgba(18,14,9,.68)'); g.addColorStop(1, 'rgba(24,18,12,0)')
        c.fillStyle = g; c.fillRect(0, 0, 256, 512)
        for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(12,10,8,' + (.08 + q() * .3) + ')'; c.beginPath(); c.arc(q() * 256, 512 - q() * q() * 260, 1 + q() * q() * 11, 0, 7); c.fill() }
      } else {
        for (let i = 0; i < 46; i++) {
          const x = 14 + q() * 228, len = 60 + q() * q() * 420, wide = 1 + q() * q() * 20
          const g = c.createLinearGradient(0, 0, 0, len), ink = q() < .3 ? '96,48,20' : q() < .5 ? '40,52,36' : '18,14,10'
          g.addColorStop(0, 'rgba(' + ink + ',' + (.5 + q() * .42) + ')'); g.addColorStop(1, 'rgba(' + ink + ',0)')
          c.fillStyle = g; c.fillRect(x, 0, wide, len)
        }
      }
    }),
  })
  const feet = [stain(11, 'foot'), stain(12, 'foot'), stain(13, 'foot')], heads = [stain(21, 'head'), stain(22, 'head'), stain(23, 'head')]
  // Peeled paint, patched render and soot: hard-edged ragged shapes at hand height and above.
  const scars = [31, 32, 33, 34].map(seed => new T.MeshLambertMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(256, 256, c => {
      const q = random(seed)
      for (let k = 0; k < 7; k++) {
        const x = 50 + q() * 156, y = 50 + q() * 156, rad = 14 + q() * q() * 62
        c.fillStyle = ['rgba(24,21,17,.82)', 'rgba(150,143,128,.7)', 'rgba(92,70,48,.7)', 'rgba(52,62,52,.7)'][Math.floor(q() * 4)]
        c.beginPath()
        for (let i = 0; i <= 18; i++) {
          const a = i / 18 * Math.PI * 2, f = rad * (.45 + q() * .7), px = x + Math.cos(a) * f * .75, py = y + Math.sin(a) * f
          if (i) c.lineTo(px, py); else c.moveTo(px, py)
        }
        c.fill()
      }
      for (let k = 0; k < 500; k++) { c.fillStyle = 'rgba(14,12,9,' + (.2 + q() * .5) + ')'; c.beginPath(); c.arc(40 + q() * q() * 176, 40 + q() * 176, .5 + q() * 1.8, 0, 7); c.fill() }
      // Cracks wandering out from the break, forking now and then.
      for (let k = 0; k < 7; k++) {
        let x = 70 + q() * 116, y = 70 + q() * 116, a = q() * 6.3
        c.strokeStyle = 'rgba(12,10,8,.85)'; c.lineWidth = .8 + q() * 1.8; c.beginPath(); c.moveTo(x, y)
        for (let i = 0; i < 12; i++) { a += (q() - .5) * 1.1; x += Math.cos(a) * 8; y += Math.sin(a) * 8; if (x < 6 || x > 250 || y < 6 || y > 250) break; c.lineTo(x, y); if (q() < .15) { c.lineTo(x + (q() - .5) * 26, y + (q() - .5) * 26); c.moveTo(x, y) } }
        c.stroke()
      }
    }),
  }))
  const patch = (material: T.Material, s: number, side: number, w: number, h: number, y: number) => {
    const p = at(s, side * (half - .045))
    if (skip(p.x, p.z)) return
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material)
    m.position.set(p.x, y, p.z)
    m.rotation.y = Math.atan2(-p.nx * side, -p.nz * side)
    decals.push(m)
  }
  for (const side of [-1, 1]) for (let s = 1; s < total - 1; s += low ? 1.8 : .95) {
    patch(feet[Math.floor(r() * 3)], s, side, 1.05, 1.7, .85)
    if (r() < .6) patch(scars[Math.floor(r() * 4)], s + .5, side, .6 + r() * .8, .6 + r() * .9, .9 + r() * 1.4)
    if (r() < .75) patch(heads[Math.floor(r() * 3)], s + .3, side, .7 + r() * .5, 1.4 + r() * 1.1, 1.7 + r() * .5)
  }

  // Underfoot: the litter nobody clears, kept to the edges (the open gutter is part of the ground).
  // Greyed and trodden, gathered in drifts against the walls rather than sprinkled evenly.
  const scraps = ['#8f8a7a', '#726d60', '#6d5538', '#7a3b40', '#3c5266', '#857340', '#44423a', '#a09c90']
  for (let drift = 1; drift < total - 1; drift += .8 + r() * 1.4) for (let k = 0, side = r() < .5 ? -1 : 1, count = (low ? 2 : 4) + Math.floor(r() * 6); k < count; k++) {
    const p = at(drift + (r() - .5) * .7, side * (half - .06 - r() * r() * .4))
    const color = scraps[Math.floor(r() * scraps.length)], kind = r()
    if (kind < .72) {
      const g = new T.PlaneGeometry(.04 + r() * .14, .03 + r() * .1, 2, 1)
      g.attributes.position.setZ(1, r() * .035) // crumpled
      g.rotateX(-Math.PI / 2).rotateY(r() * 7).translate(p.x, laneFloorAt(p.x, p.z) + .012 + r() * .006, p.z)
      g.computeVertexNormals()
      soup.add(g, color)
    } else if (kind < .8) soup.add(new T.CylinderGeometry(.033, .033, .11, 7).rotateZ(Math.PI / 2).rotateY(r() * 7).translate(p.x, laneFloorAt(p.x, p.z) + .035, p.z), color)
    else soup.add(new T.DodecahedronGeometry(.05 + r() * .09).scale(1.3, .55, 1).rotateY(r() * 7).translate(p.x, laneFloorAt(p.x, p.z) + .03, p.z), ['#2a2721', '#4a4438', '#1d1f22'][Math.floor(r() * 3)])
  }

  // Folding steel gates, shut across doorways down both sides (P22, P24): a frame, close set upright bars, a band of
  // small square piercings near the top and a sill.
  const steel = ['#34393a', '#4a4f4a', '#2c2a28', '#5b605c', '#3d332b']
  for (const side of [-1, 1]) for (let s = 4 + r() * 3 + (side > 0 ? 1.7 : 0); s < total - 3; s += (low ? 6 : 3.4) + r() * 3) {
    const wide = .9 + r() * .55, p = at(s, side * (half - .06)), q = at(s - wide / 2, side * (half - .06)), e = at(s + wide / 2, side * (half - .06))
    if (skip(p.x, p.z) || skip(q.x, q.z) || skip(e.x, e.z)) continue
    const yaw = Math.atan2(p.dx, p.dz), paint = steel[Math.floor(r() * steel.length)]
    const bar = (u: number, y: number, out: number, deep: number, tall: number, long: number, color = paint) => {
      const c = at(s + u, side * (half - out))
      soup.box(color, c.x, y, c.z, deep, tall, long, yaw)
    }
    claimOpening([q.x, q.z], [e.x, e.z])
    bar(0, 1.08, .012, .02, 2.1, wide, '#08090a')
    for (let u = -wide / 2; u <= wide / 2 + .001; u += low ? .13 : .075) bar(u, 1.08, .045, .03, 2.1, .03)
    for (const y of [.12, 1.05, 1.72, 2.12]) bar(0, y, .062, .02, .06, wide + .06)
    for (let u = -wide / 2 + .06; u < wide / 2; u += .09) bar(u, 1.88, .058, .012, .03, .05)
    for (const u of [-wide / 2 - .05, wide / 2 + .05]) bar(u, 1.1, .055, .11, 2.2, .07, '#221d18')
    bar(0, 2.23, .055, .11, .1, wide + .24, '#221d18')
    bar(0, .04, .08, .16, .08, wide + .2, '#4c4a43')
  }

  // Plain doors between the gates: a painted steel or plank leaf in a concrete frame, a lock plate and a worn step.
  const leaves = ['#3b4a44', '#4a4238', '#2f3a48', '#5a3b30', '#57584f']
  for (const side of [-1, 1]) for (let s = 6 + r() * 2 + (side > 0 ? 0 : 1.9); s < total - 2; s += (low ? 5 : 3.1) + r() * 2) {
    const p = at(s, side * (half - .04)), q = at(s - .5, side * (half - .04)), e = at(s + .5, side * (half - .04))
    if (skip(p.x, p.z) || skip(q.x, q.z) || skip(e.x, e.z)) continue
    const yaw = Math.atan2(p.dx, p.dz), leaf = leaves[Math.floor(r() * leaves.length)]
    const bar = (u: number, y: number, out: number, deep: number, tall: number, long: number, color: string) => {
      const c = at(s + u, side * (half - out))
      soup.box(color, c.x, y, c.z, deep, tall, long, yaw)
    }
    claimOpening([q.x, q.z], [e.x, e.z])
    bar(0, 1.0, .01, .02, 1.95, .8, leaf)
    const iron = '#2a2723', lip = '#6b675c'
    // Hinge knuckles and pins down one jamb, and a chipped raised lip at the foot (U27-01, U27-02).
    for (const hy of [.32, 1.02, 1.72]) { bar(-.38, hy, .03, .04, .16, .04, iron); bar(-.38, hy + .1, .03, .02, .05, .02, iron) }
    for (let k = 0; k < 5; k++) bar(-.32 + k * .16, .04 + r() * .015, .05, .09, .05 + r() * .04, .15, lip)
    for (let u = -.3; u <= .31; u += .15) bar(u, 1.0, .022, .008, 1.9, .012, '#1c1a17')
    for (const u of [-.46, .46]) bar(u, 1.03, .045, .09, 2.06, .12, '#45423a')
    bar(0, 2.11, .05, .1, .14, 1.06, '#4e4a41')
    bar(.27, 1.02, .03, .02, .16, .07, '#8a7a52')
    bar(0, .055, .1, .2, .11, 1.0, '#5a574e')
  }

  // Flexible hose slung in loose loops between anchored ends, bound into bundles here and there, with rags caught in
  // them, and pale sleeved joints on the straight runs (U07-01 to U07-03).
  for (let s = 10.5 + r() * 2; s < total - 2; s += (low ? 4.5 : 2.2) + r() * 1.8) {
    const side = r() < .5 ? -1 : 1, y = 2.55 + r() * .55, span = 1 + r() * 1.6, color = ['#101112', '#101112', '#2b2f2c', '#3b2a1e'][Math.floor(r() * 4)]
    for (let k = 0, strands = low ? 1 : 2 + Math.floor(r() * 3); k < strands; k++) {
      const o = side * (half - .08 - r() * .14), sag = .12 + r() * .4
      const a = at(s, o), m = at(s + span / 2, o - side * r() * .3), b = at(s + span, o)
      tube([[a.x, y + k * .03, a.z], [m.x, Math.max(2.28, y - sag), m.z], [b.x, y + r() * .2 - .1, b.z]], .008 + r() * .014, color)
    }
    const tie = spot(s + .08, side * (half - .13), y)
    soup.add(new T.TorusGeometry(.05, .014, 5, 9).rotateY(Math.atan2(at(s, 0).dx, at(s, 0).dz)).translate(tie.x, tie.y, tie.z), '#8b877a')
    soup.add(new T.CylinderGeometry(.04, .04, .22, 7).rotateX(Math.PI / 2).rotateY(Math.atan2(at(s, 0).dx, at(s, 0).dz)).translate(tie.x, tie.y + .12, tie.z), '#b9b6aa')
    if (r() < .35) soup.box(['#6e6a5e', '#4a5560', '#7a5a4a'][Math.floor(r() * 3)], tie.x, y - .14, tie.z, .02, .2 + r() * .18, .08 + r() * .1, r() * 3)
  }

  // Pale lagged pipes that run a way along one wall, then elbow up into the dark (U07-01).
  for (let s = 9 + r() * 4; s < total - 8; s += 9 + r() * 6) {
    const side = r() < .5 ? -1 : 1, y = 2.48 + r() * .5, pale = ['#b9b6aa', '#a9aca2', '#c4bda8'][Math.floor(r() * 3)], end = s + 2 + r() * 2.5
    let a = spot(s, side * (half - .1), y)
    for (let t = s + .8; t < end; t += .8) { const b = spot(t, side * (half - .1), y + (r() - .5) * .04); piece(a, b, .045, pale); a = b }
    piece(a, a.clone().setY(y + 1.2 + r()), .045, pale)
    soup.add(new T.SphereGeometry(.062, 8, 6), '#77756c', a.x, a.y, a.z, 0)
  }

  laneServices(soup, decals, { at, total, half, skip, low })

  laneWindows(soup, decals, { at, total, half, skip, r }, upperWindows)

  // Plank shelves slung overhead between brackets, loaded with tied sacks and boxes (U13-01).
  for (let s = 16 + r() * 4; s < total - 3; s += 15 + r() * 9) {
    const side = r() < .5 ? -1 : 1, p = at(s + .5, side * (half - .2)), turn = Math.atan2(p.dx, p.dz), y = 2.42
    if (skip(p.x, p.z)) continue
    soup.box('#6a5038', p.x, y, p.z, .34, .04, 1.1, turn)
    for (const d of [.05, .95]) { const q = at(s + d, side * (half - .12)); soup.box('#33302b', q.x, y - .05, q.z, .22, .05, .05, turn) }
    for (let k = 0; k < 3; k++) {
      const q = at(s + .2 + k * .32, side * (half - .2)), bag = new T.IcosahedronGeometry(.14, 1)
      bag.scale(.9, .8 + r() * .5, 1.05)
      if (r() < .7) soup.add(bag.translate(q.x, y + .14, q.z), ['#a89a7c', '#8f8672', '#6f7a6a'][k % 3])
      else soup.box('#8a6a48', q.x, y + .14, q.z, .24, .24, .28, turn + (r() - .5) * .3)
    }
  }

  // Electricity meter boards: a row of small boxes with dials, hung lids and tails of cable rising to the bundle (U12).
  for (let s = 8 + r() * 3; s < total - 3; s += 12 + r() * 7) {
    const side = r() < .5 ? -1 : 1, p = at(s + .3, side * (half - .04)), turn = Math.atan2(p.dx, p.dz)
    const e0 = at(s - .1, side * (half - .04)), e1 = at(s + .7, side * (half - .04))
    if (skip(p.x, p.z) || claimed(new T.Box3().setFromPoints([new T.Vector3(e0.x, 1.4, e0.z), new T.Vector3(e1.x, 2.05, e1.z)]))) continue // Not over a window or door.
    soup.box('#4a4134', p.x, 1.72, p.z, .025, .52, .72, turn)
    for (let k = 0, n = 2 + Math.floor(r() * 2); k < n; k++) {
      const q = at(s + .05 + k * .23, side * (half - .085)), y = 1.68 + (r() - .5) * .14
      soup.box(['#8b8f86', '#57534a', '#3f4a44'][Math.floor(r() * 3)], q.x, y, q.z, .09, .24 + r() * .08, .17, turn)
      const f = at(s + .05 + k * .23, side * (half - .133))
      soup.box('#d9d4c2', f.x, y + .04, f.z, .006, .07, .09, turn)
      if (r() < .35) soup.box('#6d6a5e', f.x, y - .19, f.z, .006, .13, .15, turn + .25)
      tube([[q.x, y + .14, q.z], [(q.x + p.x) / 2, 2.2 + r() * .15, (q.z + p.z) / 2], [p.x, 2.55 + r() * .3, p.z]], .006, '#101112')
    }
  }

  // Water points: a standpipe up the wall with its tap, black hose coiled on the floor below and a loose length running
  // off along the gutter with brass couplings (U17-02, U17-03).
  for (let s = 14 + r() * 3; s < total - 3; s += 13 + r() * 8) {
    const side = r() < .5 ? -1 : 1, p = at(s, side * (half - .07)), turn = Math.atan2(p.dx, p.dz)
    if (skip(p.x, p.z)) continue
    const c = spot(s + .1, side * (half - .24), 0), y = laneFloorAt(c.x, c.z)
    soup.add(new T.CylinderGeometry(.022, .022, 1.1, 6), '#7b807b', p.x, y + .55, p.z, 0)
    soup.box('#9a7a3a', p.x - p.nx * side * .05, y + 1.05, p.z - p.nz * side * .05, .05, .05, .08, turn)
    for (let k = 0; k < 3; k++) soup.add(new T.TorusGeometry(.17 - k * .012, .016, 5, 18).rotateX(Math.PI / 2 + (r() - .5) * .15), '#141516', c.x + (r() - .5) * .04, y + .02 + k * .028, c.z + (r() - .5) * .04, 0)
    const run = [0, .45, .9, 1.4, 1.9].map((d, k) => { const q = spot(s + .1 + d, side * (half - .24 - (k % 2) * .1), 0); return [q.x, laneFloorAt(q.x, q.z) + .02, q.z] })
    tube(run as [number, number, number][], .016, '#141516')
    soup.add(new T.CylinderGeometry(.024, .024, .07, 7).rotateX(Math.PI / 2), '#a98a42', run[2][0], run[2][1], run[2][2], turn)
  }

  // In a few stretches the services knot together low overhead (P22): pipes crossing at every angle with great bends,
  // and black rubber hose running up the walls into them.
  for (let knot = 11; knot < total - 4; knot += 13 + r() * 7) {
    for (let k = 0; k < (low ? 7 : 16); k++) {
      const s = knot + (r() - .5) * 3.2, y = 2.3 + r() * .7, rad = .014 + r() * r() * .05, color = metal[Math.floor(r() * metal.length)]
      const a = spot(s, half - .03, y), b = spot(s + (r() - .5) * 1.8, -(half - .03), y + (r() - .5) * .35)
      const bend = a.clone().lerp(b, .25 + r() * .5), rise = bend.clone().setY(bend.y + .2 + r() * .6)
      piece(a, bend, rad, color)
      piece(bend, b, rad, color)
      joint(bend, rad, color)
      if (r() < .6) { piece(bend, rise, rad * .85, color); joint(rise, rad * .85, color) }
    }
    for (let k = 0; k < (low ? 3 : 7); k++) {
      const side = r() < .5 ? -1 : 1, s = knot + (r() - .5) * 3, a = at(s, side * (half - .07)), m = at(s + (r() - .5) * .5, side * (half - .07)), e = at(s + (r() - .5) * 1.4, side * (half - .45 - r() * .5))
      if (skip(a.x, a.z)) continue
      tube([[a.x, .05, a.z], [m.x, 1.1 + r() * .5, m.z], [a.x, 2.1, a.z], [e.x, 2.55 + r() * .4, e.z]], .024 + r() * .018, '#101112')
    }
  }

  // What stands about: rusty drums, stacked boards and an iron drain cover.
  for (let s = 8; s < total - 3; s += 9 + r() * 8) {
    const side = r() < .5 ? -1 : 1, p = at(s, side * (half - .24))
    // Not in the water point, which stands on the first open ground past here (lane-services.ts).
    if (skip(p.x, p.z) || (s > total * .55 - 1.8 && s < total * .75)) continue
    const rust = ['#5e3a26', '#2f4b63', '#6a2f28'][Math.floor(r() * 3)], tall = .5 + r() * .35
    soup.add(new T.CylinderGeometry(.19, .19, tall, 14).translate(p.x, tall / 2, p.z), rust)
    for (const y of [.04, tall * .5, tall - .02]) soup.add(new T.TorusGeometry(.19, .012, 4, 16).rotateX(Math.PI / 2).translate(p.x, y, p.z), '#2a211b')
    const b = at(s + .7, side * (half - .1))
    for (let k = 0; k < 3; k++) soup.box(['#5a4731', '#6d5a40', '#43362a'][k], b.x - side * b.nx * k * .03, .55, b.z - side * b.nz * k * .03, .025, 1.1 - k * .12, .2, Math.atan2(b.dx, b.dz))
    const c = at(s + 2.5, (r() - .5) * .4)
    soup.add(new T.CylinderGeometry(.23, .23, .014, 20).translate(c.x, .022, c.z), '#24211d')
  }

  // Sacks, bags and sludge heaped against the foot of the walls.
  const sacks = ['#1d1e1c', '#2b2a25', '#6c6a60', '#4f4334', '#3a4650', '#8d897b']
  for (let s = 4; s < total - 2; s += (low ? 6 : 3.2) + r() * 3) {
    const side = r() < .5 ? -1 : 1
    for (let k = 0, n = 3 + Math.floor(r() * 5); k < n; k++) {
      const p = at(s + (r() - .5) * .8, side * (half - .1 - r() * .16))
      if (skip(p.x, p.z)) continue
      const size = .07 + r() * .12, g = new T.IcosahedronGeometry(size, 2), v = g.getAttribute('position')
      // Creases: each corner pushed in or out by where it is, so shared corners stay together.
      for (let i = 0; i < v.count; i++) {
        const f = .7 + .6 * Math.abs(Math.sin(v.getX(i) * 91 + v.getY(i) * 47 + v.getZ(i) * 73 + k))
        v.setXYZ(i, v.getX(i) * f, v.getY(i) * f * .75, v.getZ(i) * f)
      }
      filmNormals(g)
      soup.add(g.rotateY(r() * 7).translate(p.x, laneFloorAt(p.x, p.z) + size * .4 + (k > 3 ? .09 : 0), p.z), sacks[Math.floor(r() * sacks.length)])
    }
  }

  // Head height. Each mark is one painted canvas, reused along the lane.
  let marks = 0
  const mark = (w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, wear = wearPaint) => {
    const seed = 940 + marks++ * 13
    return new T.MeshLambertMaterial({
      map: canvasMap(256, Math.round(256 * h / w), c => { draw(c, 256, Math.round(256 * h / w)); wear(c, seed) }),
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    })
  }
  const hand = '"SignBrush", "KaiTi", "Comic Sans MS", cursive'
  const write = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, ink: string, max = 240) => {
    c.fillStyle = ink
    c.font = `bold ${size}px ${hand}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y, max)
  }
  const paper = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#d9d5c6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(120,100,60,.18)'
    c.fillRect(0, h * .72, w, h * .28)
  }
  const notices: [number, number, T.Material][] = [
    [.34, .24, mark(.34, .24, (c, w, h) => {
      paper(c, w, h)
      write(c, 'WARNING', w / 2, h * .18, 38, '#a8261c')
      write(c, 'RAT POISON LAID HERE', w / 2, h * .42, 20, '#222')
      write(c, '\u{8b66}\u{544a}', w / 2, h * .65, 34, '#a8261c')
      write(c, '\u{6b64}\u{8655}\u{653e}\u{6709}\u{9f20}\u{9925}', w / 2, h * .87, 22, '#222')
    }, wearSheet)],
    [.24, .32, mark(.24, .32, (c, w, h) => {
      paper(c, w, h)
      write(c, '\u{505c}\u{6c34}\u{901a}\u{77e5}', w / 2, h * .14, 46, '#a8261c')
      for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(30,30,30,.6)'; c.fillRect(24, h * (.3 + i * .09), w - 48 - (i % 3) * 30, 5) }
    }, wearSheet)],
  ]
  const numbers = ['17', '23\u{865f}', '5', '31', '2\u{6a13}', '46'].map(text =>
    [.3, .2, mark(.3, .2, (c, w, h) => write(c, text, w / 2, h / 2, 120, 'rgba(196,92,30,.92)'))] as [number, number, T.Material])
  const chalk = ['B14/07', 'C3 \u{221a}', 'A22/19', 'B9/112'].map(text =>
    [.42, .14, mark(.42, .14, (c, w, h) => write(c, text, w / 2, h / 2, 56, 'rgba(232,232,222,.75)'))] as [number, number, T.Material])
  // A tradesman's advert brushed straight on the plaster, with an arrow to the door and no real number.
  const advert: [number, number, T.Material] = [.42, 1.1, mark(.42, 1.1, (c, w, h) => {
    ;[...'\u{901a}\u{6e20}\u{88dc}\u{6f0f}'].forEach((g, i) => write(c, g, w / 2, h * (.1 + i * .17), 118, 'rgba(18,16,14,.9)'))
    write(c, '\u{4e8c}\u{6a13} \u{2193}', w / 2, h * .82, 64, 'rgba(18,16,14,.9)')
  })]
  const place = ([w, h, material]: [number, number, T.Material], s: number, side: number, y: number) => {
    // Clear of the wall's own few centimetres of unevenness, and skipped where a shop or the cross lane opens.
    const p = at(s, side * (half - .038))
    if (skip(p.x, p.z)) return
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material)
    m.position.set(p.x, y, p.z)
    m.rotation.y = Math.atan2(-p.nx * side, -p.nz * side)
    m.rotation.z = (r() - .5) * .06
    m.userData.paper = true
    decals.push(m)
  }
  // Trades and addresses brushed down the plaster between doors (P22), all invented.
  const inked = [['\u{8ca8}\u{5009}\u{7531}\u{6b64}\u{5165}', 'rgba(16,12,10,.88)'], ['\u{88fd}\u{8863}\u{5ee0}\u{4e8c}\u{6a13}', 'rgba(16,12,10,.85)'],
    ['\u{66ab}\u{505c}\u{4f9b}\u{6c34}', 'rgba(150,34,24,.88)'], ['\u{4fee}\u{7406}\u{6c34}\u{5589}\u{96fb}\u{9322}', 'rgba(18,14,11,.82)'],
    ['\u{8acb}\u{52ff}\u{5012}\u{5783}\u{573e}', 'rgba(140,40,26,.85)']].map(([text, ink]) =>
    [.3, 1.5, mark(.3, 1.5, (c, w, h) => [...text].forEach((g, i) => write(c, g, w / 2, h * (.08 + i * .84 / [...text].length), Math.min(190, h / [...text].length * .8), ink)))] as [number, number, T.Material])
  for (let s = 5; s < total - 2; s += 3.6 + r() * 4) place(inked[Math.floor(r() * inked.length)], s, r() < .5 ? -1 : 1, 1.35 + r() * .25)

  let i = 0
  for (let s = 2.5; s < total; s += 1.7 + r() * 1.5, i++) {
    const side = r() < .5 ? -1 : 1, kind = i % 6
    if (kind === 0 || kind === 3) place(numbers[Math.floor(r() * numbers.length)], s, side, 1.55 + r() * .35)
    else if (kind === 1 || kind === 4) place(chalk[Math.floor(r() * chalk.length)], s, side, 1.3 + r() * .45)
    else if (kind === 2) place(notices[Math.floor(r() * 2)], s, side, 1.5 + r() * .2)
    else place(advert, s, side, 1.35)
  }

  laneCables(soup, decals, { at, total, half, skip, low })

  // Standing water down the middle and along the walls: thin glossy patches that pick up the lamps.
  const wet = new T.MeshStandardMaterial({
    color: '#1d2224', roughness: .08, metalness: .2, opacity: .45, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    alphaMap: canvasMap(128, 128, c => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, 128, 128)
      const q = random(61)
      for (let k = 0; k < 14; k++) {
        const x = 34 + q() * 60, y = 34 + q() * 60, g = c.createRadialGradient(x, y, 0, x, y, 12 + q() * 20)
        g.addColorStop(0, 'rgba(255,255,255,.8)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = g
        c.fillRect(0, 0, 128, 128)
      }
    }),
  })
  for (let s = 1.5; s < total; s += 1.1 + r() * 1.6) {
    const p = at(s, (r() - .5) * .7)
    const m = new T.Mesh(new T.PlaneGeometry(.5 + r() * .5, .8 + r() * 1.4), wet)
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(p.dx, p.dz))
    m.position.set(p.x, .014, p.z)
    decals.push(m)
  }
}
