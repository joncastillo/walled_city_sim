import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Plan } from './plan'

// Every ribbon built here, so the walker can ask how high the floor is under her feet.
const ribbons: { pts: { x: number, z: number, nx: number, nz: number, s: number }[], width: number, total: number, height: (s: number, o: number) => number }[] = []

// Height of the lane floor mesh at (x, z), or 0 off the ribbons. Where two lanes overlap the higher one is the surface seen.
export function laneFloorAt(x: number, z: number) {
  let best = 0, found = false
  for (const { pts, width, height } of ribbons) {
    // The points are 0.15 m apart, so the nearest one is within about 0.1 m of the true foot of the perpendicular.
    let k = 0, d2 = 1e9
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - x, dz = pts[i].z - z, d = dx * dx + dz * dz
      if (d < d2) { d2 = d; k = i }
    }
    const p = pts[k], o = (x - p.x) * p.nx + (z - p.z) * p.nz
    if (Math.abs(o) > width / 2) continue
    if (k === 0 || k === pts.length - 1) {
      const along = (x - p.x) * p.nz - (z - p.z) * p.nx
      if ((k === 0 && along < -.1) || (k > 0 && along > .1)) continue
    }
    const h = height(p.s, o)
    if (!found || h > best) best = h
    found = true
  }
  return best
}

// A ribbon of alley floor along a centre line, uneven and pitted: a slow swell, a crown down the middle,
// many small pockmarks and a few deep pits, with water standing in the deepest. Metres.
export function alleyGround(line: Plan[], width: number, seed: number) {
  const r = random(seed)
  const g = new T.Group()
  // Resample the centre line every 0.3 m.
  const pts: { x: number, z: number, nx: number, nz: number, s: number }[] = []
  let s = 0
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1]
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len
    for (let t = 0; t < len; t += .15) pts.push({ x: ax + dx * t, z: az + dz * t, nx: -dz, nz: dx, s: s + t })
    s += len
  }
  const last = line[line.length - 1], prev = line[line.length - 2]
  const ll = Math.hypot(last[0] - prev[0], last[1] - prev[1])
  pts.push({ x: last[0], z: last[1], nx: -(last[1] - prev[1]) / ll, nz: (last[0] - prev[0]) / ll, s })
  const across = 17
  // Pits in (distance along, offset across) space: a few deep ones and many shallow pockmarks.
  const pits: { s: number, o: number, rad: number, depth: number }[] = []
  for (let i = 0; i < s * .55; i++) pits.push({ s: r() * s, o: (r() - .5) * width * .9, rad: .25 + r() * .32, depth: .07 + r() * .1 })
  // Large shallow dents that hold standing water, and many pockmarks and chips (study-0, moma96, blue5).
  for (let i = 0; i < s * .35; i++) pits.push({ s: r() * s, o: (r() - .5) * width * .7, rad: .45 + r() * .55, depth: .05 + r() * .05 })
  for (let i = 0; i < s * 14; i++) pits.push({ s: r() * s, o: (r() - .5) * width, rad: .04 + r() * .09, depth: .02 + r() * .05 })
  const height = (ss: number, o: number) => {
    let h = .03 * Math.sin(ss * .9 + seed) + .02 * Math.sin(ss * 2.3 + o * 3) + .018 * Math.cos(o * 2.4 + ss * .5)
    h += .025 * (1 - Math.min(1, Math.abs(o) / (width / 2)) ** 2)
    // A drain channel along the right side, as in study-0 and blue5.
    h -= .09 * Math.max(0, 1 - Math.abs(o + width * .3) / .13) ** .6
    for (const p of pits) {
      const d = Math.hypot(p.s - ss, p.o - o) / p.rad
      if (d < 1) h -= p.depth * (1 - d * d) ** 1.4
    }
    return h
  }
  ribbons.push({ pts, width, total: s, height })
  const position: number[] = [], color: number[] = [], index: number[] = [], uv: number[] = []
  pts.forEach((p, i) => {
    for (let j = 0; j < across; j++) {
      const o = (j / (across - 1) - .5) * width
      const h = height(p.s, o)
      position.push(p.x + p.nx * o, h, p.z + p.nz * o)
      const shade = .82 + h * 3.2 + (r() - .5) * .16
      color.push(shade * .66, shade * .68, shade * .68)
      uv.push(o / width + .5, p.s / width)
      if (i > 0 && j > 0) {
        const a = (i - 1) * across + j - 1, b = a + 1, c = i * across + j - 1, d = c + 1
        index.push(a, b, c, b, d, c)
      }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  // Stained, patched and cracked concrete: one tile covers a square of lane as wide as the lane.
  const concrete = canvasMap(512, 512, c => {
    const q = random(seed + 11)
    c.fillStyle = '#66645e'; c.fillRect(0, 0, 512, 512)
    for (let k = 0; k < 90; k++) {
      const x = q() * 512, y = q() * 512, rad = 12 + q() * q() * 110, tone = q() < .68 ? '18,17,15' : '150,147,136', fade = c.createRadialGradient(x, y, 0, x, y, rad)
      fade.addColorStop(0, 'rgba(' + tone + ',' + (.18 + q() * .35) + ')'); fade.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = fade; c.fillRect(0, 0, 512, 512)
    }
    for (let k = 0; k < 2600; k++) { c.fillStyle = q() < .7 ? 'rgba(14,13,11,.55)' : 'rgba(170,166,154,.35)'; const d = 1 + q() * q() * 5; c.fillRect(q() * 512, q() * 512, d, d) }
    c.strokeStyle = 'rgba(18,16,14,.8)'
    for (let k = 0; k < 14; k++) {
      let x = q() * 512, y = q() * 512, a = q() * 7
      c.lineWidth = .8 + q() * 2.4; c.beginPath(); c.moveTo(x, y)
      for (let i = 0; i < 12; i++) { a += (q() - .5) * 1.3; x += Math.cos(a) * 16; y += Math.sin(a) * 16; c.lineTo(x, y) }
      c.stroke()
    }
  })
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map: concrete, vertexColors: true, roughness: .3, metalness: .08 })))
  // Water standing in the deep pits.
  // Soft edged and ragged, so it reads as wet ground thinning out rather than a black shape laid on the floor.
  const edge = canvasMap(128, 128, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128)
    const q = random(seed + 3)
    for (let k = 0; k < 40; k++) {
      const a = q() * 7, d = q() * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, g = c.createRadialGradient(x, y, 0, x, y, 8 + q() * 20)
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(0, 0, 128, 128)
    }
  })
  edge.colorSpace = T.NoColorSpace
  const water = new T.MeshStandardMaterial({ color: '#3a4244', roughness: .06, metalness: .35, transparent: true, depthWrite: false, alphaMap: edge })
  // Black water running in the gutter along the right side.
  const gp: number[] = [], gi: number[] = []
  pts.forEach((p, i) => {
    for (const o of [-width * .3 - .085, -width * .3 + .085]) gp.push(p.x + p.nx * o, height(p.s, -width * .3) + .035, p.z + p.nz * o)
    if (i) gi.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  })
  const gutter = new T.BufferGeometry()
  gutter.setAttribute('position', new T.Float32BufferAttribute(gp, 3))
  gutter.setIndex(gi)
  gutter.computeVertexNormals()
  g.add(new T.Mesh(gutter, new T.MeshStandardMaterial({ color: '#15191a', roughness: .05, metalness: .5 })))
  for (const p of pits) {
    if (p.depth < .05 || p.rad < .25) continue
    const k = Math.min(pts.length - 1, Math.max(0, Math.round(p.s / .15)))
    const c = pts[k]
    // An irregular outline: perfect discs read as paint spots.
    const shape = new T.CircleGeometry(p.rad * (p.rad > .45 ? .85 : .72), 22), v = shape.getAttribute('position')
    const wobble = k * 1.7 + seed
    for (let i = 1; i < v.count; i++) {
      const a = Math.atan2(v.getY(i), v.getX(i))
      const f = .82 + .24 * Math.sin(a * 3 + wobble) + .14 * Math.sin(a * 5 + wobble * 2.3) + .08 * Math.sin(a * 9 - wobble)
      v.setXY(i, v.getX(i) * f, v.getY(i) * f)
    }
    const disc = new T.Mesh(shape, water)
    disc.rotation.x = -Math.PI / 2
    disc.position.set(c.x + c.nx * p.o, height(p.s, p.o) + p.depth * .5 * (1 - 0) * .6 + .004, c.z + c.nz * p.o)
    disc.scale.z = .75 + r() * .5
    g.add(disc)
  }
  return g
}
