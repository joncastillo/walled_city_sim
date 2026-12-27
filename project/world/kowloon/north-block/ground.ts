import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { debris, lid, mosaic, paving, sheen, stone, studs, tileLength } from './paving'
import type { Plan } from './plan'

// Every ribbon built here, so the walker can ask how high the floor is under her feet.
const ribbons: { pts: { x: number, z: number, nx: number, nz: number, s: number }[], width: number, total: number, height: (s: number, o: number) => number }[] = []

// Height of the lane floor mesh at (x, z), or 0 off the ribbons. Where two lanes overlap the higher one is the surface seen.
export function laneFloorAt(x: number, z: number) {
  let best = 0, found = false
  for (const { pts, width, height } of ribbons) {
    // The points are 0.05 m apart, so the nearest one is within about 0.05 m of the true foot of the perpendicular.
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
    for (let t = 0; t < len; t += .05) pts.push({ x: ax + dx * t, z: az + dz * t, nx: -dz, nz: dx, s: s + t })
    s += len
  }
  const last = line[line.length - 1], prev = line[line.length - 2]
  const ll = Math.hypot(last[0] - prev[0], last[1] - prev[1])
  pts.push({ x: last[0], z: last[1], nx: -(last[1] - prev[1]) / ll, nz: (last[0] - prev[0]) / ll, s })
  const across = 41
  // Pits in (distance along, offset across) space: a few deep ones and many shallow pockmarks.
  const pits: { s: number, o: number, rad: number, depth: number }[] = []
  for (let i = 0; i < s * .55; i++) pits.push({ s: r() * s, o: (r() - .5) * width * .9, rad: .25 + r() * .32, depth: .012 + r() * .02 })
  // Large shallow dents that hold standing water, and many pockmarks and chips (study-0, moma96, blue5).
  for (let i = 0; i < s * .35; i++) pits.push({ s: r() * s, o: (r() - .5) * width * .7, rad: .45 + r() * .55, depth: .01 + r() * .015 })
  for (let i = 0; i < s * 14; i++) pits.push({ s: r() * s, o: (r() - .5) * width, rad: .04 + r() * .09, depth: .004 + r() * .012 })
  const height = (ss: number, o: number) => {
    let h = .01 * Math.sin(ss * .9 + seed) + .005 * Math.sin(ss * 2.3 + o * 3)
    h += .025 * (1 - Math.min(1, Math.abs(o) / (width / 2)) ** 2)
    // A drain channel along the right side, as in study-0 and blue5.
    const gutter = Math.abs(o + width * .3) < .09
    // Concrete broken into lumps, and a rough channel worn along the middle (P22).
    h += .006 * Math.sin(ss * 11.3 + o * 23) * Math.sin(ss * 7.1 - o * 31) + .004 * Math.sin(ss * 29 + o * 17)
    h -= .034 * Math.min(1, 2 * Math.max(0, 1 - Math.abs(o + width * .08 - .03 * Math.sin(ss * 1.7)) / .075))
    h += .007 * Math.sin(ss * 17 + o * 41 + Math.sin(o * 13)) * Math.sin(o * 29 - ss * 5)
    h += .011 * Math.sin(ss * 5.3 + o * 9 + 2 * Math.sin(o * 6 + ss * 2)) * Math.sin(ss * 3.7 - o * 13)
    h += .014 * Math.max(0, Math.sin(ss * 3.1 + 4 * o) * Math.sin(o * 8 - ss * 1.9) - .2)
    h += .016 * Math.sin(ss * 8.3 + 3 * Math.sin(o * 7)) * Math.sin(o * 15 + 2 * Math.sin(ss * 4.1)) * Math.max(0, Math.sin(ss * 2.2 + o * 3) + .4)
    h += .012 * (noise(ss * 5, o * 6) - .5) + .007 * (noise(ss * 13, o * 14) - .5) + .002 * (noise(ss * 29, o * 31) - .5)
    // Broken pieces of slab standing proud, with short sharp edges.
    h += .016 * Math.min(1, Math.max(0, (noise(ss * 6 + 31, o * 6 + 17) - .6) * 9)) - .012 * Math.min(1, Math.max(0, (noise(ss * 8 + 5, o * 8 + 53) - .66) * 9))
    if (gutter) return -.032 // A straight cut with flat bed and square sides.
    for (const p of pits) {
      const d = Math.hypot(p.s - ss, p.o - o) / p.rad
      if (d < 1) h -= p.depth * (1 - d * d) ** 1.4
    }
    return h
  }
  // Smooth random lumps, a hand or two across, so the concrete is not laid in even ridges.
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v)
    const at = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7 + seed) * 43758.5453; return n - Math.floor(n) }
    return (at(i, j) * (1 - su) + at(i + 1, j) * su) * (1 - sv) + (at(i, j + 1) * (1 - su) + at(i + 1, j + 1) * su) * sv
  }
  ribbons.push({ pts, width, total: s, height })
  const position: number[] = [], color: number[] = [], index: number[] = [], uv: number[] = []
  pts.forEach((p, i) => {
    for (let j = 0; j < across; j++) {
      const o = (j / (across - 1) - .5) * width
      const h = height(p.s, o)
      position.push(p.x + p.nx * o, h, p.z + p.nz * o)
      const shade = .82 + h * 2 + (r() - .5) * .08
      const damp = .55 + .9 * noise(p.s * 3.1 + 7, o * 4.3)
      color.push(shade * damp * .56, shade * damp * .49, shade * damp * .4)
      uv.push(o / width + .5, p.s / tileLength)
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
  const floor = paving(seed + 11)
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map: floor.map, roughnessMap: floor.rough, bumpMap: floor.bump, bumpScale: 1.4, vertexColors: true, roughness: 1, metalness: 0, envMap: sheen(), envMapIntensity: .35 })))
  g.add(...debris(seed, s, (at, o) => { const p = pts[Math.min(pts.length - 1, Math.round(at / .05))]; return [p.x + p.nx * o, height(p.s, o), p.z + p.nz * o, Math.atan2(p.nz, -p.nx)] }, width))
  // The things set into the floor: stone covers, a round drain lid, a strip of mosaic left from a doorway.
  for (let at = 2 + r() * 3, n = 0; at < s - 1; at += 3.5 + r() * 4, n++) {
    const p = pts[Math.round(at / .05)], turn = Math.atan2(p.nz, -p.nx), kind = n % 3
    const o = kind === 2 ? width * .34 : kind === 1 ? width * (.13 + r() * .01) : -width * (.05 + r() * .05) // Clear of the gutter; lids right of the channel.
    const piece = kind === 0 ? new T.Mesh(new T.BoxGeometry(.42 + r() * .2, .05, .5 + r() * .3), stone())
      : kind === 1 ? new T.Mesh(new T.CylinderGeometry(.2, .2, .03, 28), lid(seed))
      : new T.Mesh(new T.BoxGeometry(.24, .04, .7 + r() * .3), mosaic(seed))
    piece.position.set(p.x + p.nx * o, height(p.s, o) + (kind === 0 ? .004 : kind === 1 ? .022 : -.001), p.z + p.nz * o)
    piece.rotation.y = turn + (r() - .5) * .08
    if (kind === 1) piece.add(...studs(piece.material as T.Material))
    g.add(piece)
    // A step of old mosaic beside each drain lid (P22).
    if (kind === 1) {
      const step = new T.Mesh(new T.BoxGeometry(.24, .045, .62), mosaic(seed + 1)), so = o + width * .27, q = pts[Math.min(pts.length - 1, Math.round((at + .1) / .05))]
      step.position.set(q.x + q.nx * so, height(q.s, so) + .026, q.z + q.nz * so)
      step.rotation.y = turn + .06
      // Its worn nosing, ribbed, on the side towards the lid.
      for (let k = 0; k < 3; k++) {
        const rib = new T.Mesh(new T.BoxGeometry(.012, .016, .62), new T.MeshStandardMaterial({ color: '#8b8677', roughness: .4 }))
        rib.position.set(.13 + k * .022, .022 - k * .005, 0)
        step.add(rib)
      }
      g.add(step)
      // Just short of the lid the old pour has broken away and been capped higher: a ragged ledge to step over (P22).
      const ledge = new T.PlaneGeometry(width * .8, .5, 48, 16).rotateX(-Math.PI / 2), lv = ledge.getAttribute('position'), luv = ledge.getAttribute('uv')
      const mid = pts[Math.max(0, Math.round((at - 1.05) / .05))]
      for (let i = 0; i < lv.count; i++) {
        const u = lv.getX(i), v = lv.getZ(i), edge = .2 + .05 * Math.sin(u * 17 + at) + .03 * Math.sin(u * 43)
        const lift = Math.min(1, Math.max(0, (edge - Math.abs(v)) / .05)) * Math.min(1, Math.max(0, (width * .4 - Math.abs(u)) / .12))
        const lo = u + width * .08, on = pts[Math.max(0, Math.min(pts.length - 1, Math.round((mid.s + v) / .05)))]
        lv.setXYZ(i, on.x + on.nx * lo, height(on.s, lo) - .006 + lift * (.042 + .012 * Math.sin(u * 31 + v * 23) * Math.sin(v * 37)), on.z + on.nz * lo)
        luv.setXY(i, lo / width + .5, on.s / tileLength)
      }
      ledge.computeVertexNormals()
      g.add(new T.Mesh(ledge, new T.MeshStandardMaterial({ map: floor.map, color: '#5c5044', roughness: .75, metalness: 0, bumpMap: floor.bump, bumpScale: 1.4, envMap: sheen(), envMapIntensity: .25, side: T.DoubleSide })))
      // A dropped plastic bag and a stub of grey pipe in the silt below the lid.
      const lay = (mesh: T.Mesh, ds: number, lo: number, up: number) => {
        const a = pts[Math.max(0, Math.round((at - ds) / .05))]
        mesh.position.set(a.x + a.nx * lo, height(a.s, lo) + up, a.z + a.nz * lo)
        g.add(mesh)
      }
      // A clear plastic bag with faded pink print, creased and slumped.
      const print = canvasMap(128, 128, c => {
        const q = random(seed + 77)
        c.fillStyle = '#6f7574'; c.fillRect(0, 0, 128, 128)
        c.fillStyle = '#9c4a5a'
        for (let i = 0; i < 26; i++) c.fillRect(34 + q() * 50, 40 + q() * 40, 4 + q() * 18, 3 + q() * 8)
        for (let i = 0; i < 40; i++) { c.strokeStyle = q() < .5 ? '#d5dcdc' : '#565c5c'; c.lineWidth = 1 + q() * 2; c.beginPath(); const bx = q() * 128, by = q() * 128; c.moveTo(bx, by); c.lineTo(bx + (q() - .5) * 50, by + (q() - .5) * 50); c.stroke() }
      })
      const film = new T.SphereGeometry(.09, 30, 20), bv = film.getAttribute('position')
      for (let i = 0; i < bv.count; i++) {
        const x = bv.getX(i), y = bv.getY(i), z = bv.getZ(i), f = 1 + .14 * Math.sin(x * 60 + z * 25) * Math.sin(z * 48 - y * 30) + .1 * Math.sin(x * 140 - z * 120)
        // Pulled towards a squarish outline, as a bag is.
        bv.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x) / .09, .7) * .09 * f, y * f, Math.sign(z) * Math.pow(Math.abs(z) / .09, .7) * .09 * f)
      }
      film.computeVertexNormals()
      const bag = new T.Mesh(film, new T.MeshStandardMaterial({ map: print, roughness: .12, metalness: .1, transparent: true, opacity: .55, envMap: sheen(), envMapIntensity: .5 }))
      bag.scale.set(.85, .22, 1.2); bag.rotation.y = turn + .6
      lay(bag, .6, o - .08, .015)
      const stub = new T.Mesh(new T.CylinderGeometry(.03, .03, .34, 9).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#77776f', roughness: .2, metalness: .4 }))
      stub.rotation.y = turn + 1
      lay(stub, .65, o - .34, .025)
    }
  }
  // The service pipe lying in its worn groove down the middle, the whole length of the lane.
  const run = pts.filter((_, i) => i % 3 === 0).map(p => {
    const o = -width * .08 + .03 * Math.sin(p.s * 1.7)
    return new T.Vector3(p.x + p.nx * o, height(p.s, o) + .006, p.z + p.nz * o)
  })
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(run), run.length * 2, .022, 7), new T.MeshStandardMaterial({ color: '#35332c', roughness: .6, metalness: .3, envMap: sheen() })))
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
  const water = new T.MeshStandardMaterial({ color: '#2a2a26', roughness: .08, metalness: .2, transparent: true, depthWrite: false, alphaMap: edge })
  // Black water running in the gutter along the right side.
  const gp: number[] = [], gi: number[] = [], gu: number[] = []
  pts.forEach((p, i) => {
    for (const [side, o] of [-width * .3 - .125, -width * .3 + .125].entries()) {
      const ragged = o + .022 * Math.sin(p.s * 9 + side * 3) * Math.sin(p.s * 3.7 + side)
      gp.push(p.x + p.nx * ragged, -.014 + .007 * Math.sin(p.s * 6.3 + side), p.z + p.nz * ragged)
      gu.push(side * .25, p.s / tileLength)
    }
    if (i) gi.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  })
  const gutter = new T.BufferGeometry()
  gutter.setAttribute('position', new T.Float32BufferAttribute(gp, 3))
  gutter.setAttribute('uv', new T.Float32BufferAttribute(gu, 2))
  gutter.setIndex(gi)
  gutter.computeVertexNormals()
  g.add(new T.Mesh(gutter, new T.MeshStandardMaterial({ map: floor.map, color: '#4a443a', roughness: .65, metalness: 0 })))
  // Rusty bar gratings bridge the gutter every few steps, leaves and paper caught against them.
  const rust = new T.MeshStandardMaterial({ color: '#5a3d28', roughness: .62, metalness: .55, envMap: sheen(), envMapIntensity: .3 })
  const trash = ['#8a7a4a', '#b9b09a', '#5c6238'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, side: T.DoubleSide }))
  const chance = random(seed + 909)
  for (let at = 1.2; at < s - 1; at += 4.5 + chance() * 3) {
    const p = pts[Math.round(at / .05)], grate = new T.Group()
    grate.position.set(p.x - p.nx * width * .3, .004, p.z - p.nz * width * .3)
    grate.rotation.y = Math.atan2(p.nz, -p.nx)
    const bars: T.BufferGeometry[] = []
    const put = (w: number, d: number, x: number, z: number) => bars.push(new T.BoxGeometry(w, .014, d).translate(x, 0, z))
    for (const side of [-1, 1]) { put(.02, .46, side * .12, 0); put(.26, .02, 0, side * .22) }
    for (let k = -3; k <= 3; k++) put(.22, .018, 0, k * .056)
    grate.add(new T.Mesh(mergeGeometries(bars)!, rust))
    for (let k = 0; k < 7; k++) {
      const flake = new T.Mesh(new T.CircleGeometry(.012 + chance() * .022, 5), trash[Math.floor(chance() * 3)])
      flake.position.set((chance() - .5) * .2, .011 + k * .0006, .18 + chance() * .1)
      flake.rotation.set(-Math.PI / 2 + (chance() - .5) * .6, 0, chance() * 6)
      grate.add(flake)
    }
    g.add(grate)
  }
  // Cigarette ends, bottle caps and torn paper drift against both walls.
  const bits = random(seed + 1201), kinds: T.BufferGeometry[][] = [[], [], []]
  for (let i = 0; i < s * 9; i++) {
    const at = bits() * (s - .1), p = pts[Math.min(pts.length - 1, Math.round(at / .05))], o = (bits() < .5 ? -1 : 1) * (width / 2 - .04 - bits() * bits() * .3)
    const k = Math.floor(bits() * 3)
    const bit = k === 0 ? new T.CylinderGeometry(.005, .005, .03 + bits() * .025, 5).rotateZ(Math.PI / 2)
      : k === 1 ? new T.CylinderGeometry(.015, .016, .006, 10)
      : new T.PlaneGeometry(.025 + bits() * .05, .02 + bits() * .04).rotateX(-Math.PI / 2)
    kinds[k].push(bit.rotateY(bits() * 6).translate(p.x + p.nx * o, height(p.s, o) + .008, p.z + p.nz * o))
  }
  kinds.forEach((list, k) => { if (list.length) g.add(new T.Mesh(mergeGeometries(list)!, new T.MeshStandardMaterial({ color: ['#b8a888', '#8c8676', '#a9a492'][k], roughness: k === 1 ? .4 : .95, metalness: k === 1 ? .6 : 0, side: T.DoubleSide }))) })
  for (const p of pits) {
    if (p.rad < .45) continue
    const k = Math.min(pts.length - 1, Math.max(0, Math.round(p.s / .05)))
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
    disc.position.set(c.x + c.nx * p.o, height(p.s, p.o) + p.depth * .5 + .004, c.z + c.nz * p.o)
    disc.scale.z = .75 + r() * .5
    g.add(disc)
  }
  return g
}
