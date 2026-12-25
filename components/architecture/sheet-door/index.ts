import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod, wire } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// A door faced in pressed ribbed sheet, hung beside a woven wire panel and a dark timber jamb (P34).
// It faces +z, stands on y = 0 and stands about 8 cm proud of its back at z = 0.

type Brush = CanvasRenderingContext2D
type Rand = () => number

// The leaf: its sides, foot and head, the plane the sheet lies on and how many ribs are pressed into it.
const LEFT = .096, WIDE = .196, FOOT = .026, FACE = .0232, RIBS = 15

// A soft-edged blot, drawn taller than wide where `tall` is more than one.
function blot(c: Brush, x: number, y: number, radius: number, tone: string, alpha: number, tall = 1) {
  c.save(); c.translate(x, y); c.scale(1, tall)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, radius)
  g.addColorStop(0, `rgba(${tone},${alpha})`); g.addColorStop(1, `rgba(${tone},0)`)
  c.fillStyle = g; c.fillRect(-radius, -radius, radius * 2, radius * 2)
  c.restore()
}

// A ragged patch, for flaked paint and lost zinc.
function flake(c: Brush, q: Rand, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * Math.PI * 2, out = .45 + q() * .75
    c.lineTo(x + Math.cos(a) * w * out, y + Math.sin(a) * h * out)
  }
  c.fill()
}

// Old galvanised sheet. Across the canvas is across the leaf, so grime keeps to the grooves and wear to the crests.
function zinc(seed: number, height: number, straps: number[]) {
  const W = 512, H = 2048, pitch = W / RIBS, at = (y: number) => H * (1 - (y - FOOT) / (height - FOOT))
  return canvasMap(W, H, c => {
    const q = random(seed)
    c.fillStyle = '#8d918a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 900; i++) flake(c, q, q() * W, q() * H, 5 + q() * 20, 5 + q() * 20, i % 2 ? 'rgba(196,202,196,.17)' : 'rgba(70,76,76,.18)')
    // Each rib has weathered a little differently; the groove beside it holds black dirt.
    for (let i = 0; i < RIBS; i++) {
      const x = i * pitch
      c.fillStyle = `rgba(${q() < .5 ? '40,38,32' : '190,192,184'},${q() * .13})`; c.fillRect(x, 0, pitch, H)
      // One unbroken run of dirt from head to foot, swelling and thinning.
      for (const [from, wide, alpha] of [[.73, .25, .34], [.8, .12, .45]]) {
        const edge: [number, number, number][] = []
        for (let y = 0; y <= H + 64; y += 64) edge.push([y, x + pitch * (from + (q() - .5) * .14), pitch * wide * (.45 + q())])
        c.fillStyle = `rgba(20,18,14,${alpha})`; c.beginPath()
        for (const [y, left] of edge) c.lineTo(left, y)
        for (let k = edge.length - 1; k >= 0; k--) c.lineTo(edge[k][1] + edge[k][2], edge[k][0])
        c.fill()
      }
      // Rubbed lengths of bright metal along the crest.
      for (let k = 0; k < 14; k++) {
        const at = x + pitch * (.3 + q() * .12), y = q() * H, long = 20 + q() * 90, g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, 'rgba(214,218,210,0)'); g.addColorStop(.5, `rgba(214,218,210,${.15 + q() * .3})`); g.addColorStop(1, 'rgba(214,218,210,0)')
        c.fillStyle = g; c.fillRect(at, y, 1.5 + q() * 3, long)
      }
    }
    // White bloom and soot in broad, unequal clouds.
    for (let i = 0; i < 40; i++) blot(c, q() * W, q() * H, 30 + q() * 110, '206,208,198', .08 + q() * .16, 1.6)
    for (let i = 0; i < 46; i++) blot(c, q() * W, q() * H, 24 + q() * q() * 170, '30,26,20', .12 + q() * .34, 2.2)
    blot(c, W * .86, at(1.02), 130, '36,28,18', .72, 1.7)
    blot(c, W * .8, at(1.4), 90, '40,32,22', .4, 1.5)
    // Rust weeps from the straps and their screws.
    for (const y of straps) for (let i = 0; i < 46; i++) {
      const x = q() * W, from = at(y - .028), long = 18 + q() * q() * q() * 440, g = c.createLinearGradient(0, from, 0, from + long)
      g.addColorStop(0, `rgba(112,54,20,${.5 + q() * .4})`); g.addColorStop(1, 'rgba(128,72,32,0)')
      c.fillStyle = g; c.fillRect(x, from, 1.5 + q() * q() * 9, long)
      if (i % 5 === 0) blot(c, x, at(y + .03), 8 + q() * 16, '104,52,20', .75)
    }
    // The foot has rotted: solid rust with an uneven edge, then freckles above it and thrown mud.
    for (let x = 0; x < W; x += 7) {
      const reach = 40 + q() * 100 + (x > W * .55 ? q() * 90 : 0)
      flake(c, q, x, H, 9, reach, 'rgba(96,48,20,.82)')
      flake(c, q, x, H, 7, reach * (.3 + q() * .3), 'rgba(42,22,12,.85)')
    }
    for (let i = 0; i < 2400; i++) {
      const up = q() * q() * q()
      c.fillStyle = ['rgba(124,66,28,.72)', 'rgba(48,32,18,.66)', 'rgba(132,116,90,.5)'][i % 3]
      c.beginPath(); c.arc(q() * W, H * (1 - up * .34), .6 + q() * q() * 5 * (1 - up), 0, 7); c.fill()
    }
    // Knocks and scrapes from loads carried past, mostly slanting.
    for (let i = 0; i < 90; i++) {
      const x = q() * W, y = H * (.38 + q() * .5), dx = (q() - .5) * 90, dy = (q() - .5) * 34
      c.strokeStyle = i % 3 ? 'rgba(206,208,200,.42)' : 'rgba(30,24,18,.6)'; c.lineWidth = .6 + q() * 1.6
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke()
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(14,12,8,.45)' : 'rgba(220,222,214,.2)'; c.fillRect(q() * W, q() * H, 1.5, 1.5) }
  })
}

// Black paint over softwood: grain, splits, lifted flakes down to grey wood, a hand-rubbed patch and a rotten foot.
function timber(seed: number) {
  const W = 256, H = 2048
  return canvasMap(W, H, c => {
    const q = random(seed)
    c.fillStyle = '#44443b'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 520; i++) { c.fillStyle = i % 2 ? 'rgba(8,8,6,.45)' : 'rgba(112,110,96,.2)'; c.fillRect(q() * W, q() * H, .8 + q() * 2.5, 30 + q() * q() * 360) }
    for (let i = 0; i < 60; i++) blot(c, q() * W, q() * H, 20 + q() * 70, i % 3 ? '10,9,7' : '108,106,92', .2 + q() * .25, 2.4)
    // Flakes come away along the grain, thickest low down and at hand height.
    for (let i = 0; i < 230; i++) {
      const y = i % 3 === 0 ? H * (.46 + (q() - .5) * .22) : i % 3 === 1 ? H * (1 - q() * q() * .3) : q() * H
      const x = q() < .55 ? (q() < .5 ? q() * 46 : W - q() * 46) : q() * W, w = 2 + q() * q() * 17, h = w * (1.6 + q() * 4)
      flake(c, q, x + 1.5, y + 2.5, w, h, 'rgba(6,5,3,.85)')
      flake(c, q, x, y, w * .86, h * .86, ['#6f6656', '#857a66', '#57503f', '#3f4a3c'][i % 4])
      for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(30,22,14,.55)'; c.fillRect(x + (q() - .5) * w, y - h * .5 + q() * h * .3, .9, h * .6) }
    }
    blot(c, W * .7, H * .5, 110, '152,128,96', .34, 2.6)
    // Splits down the grain.
    for (let i = 0; i < 16; i++) {
      let x = q() * W, y = q() * H
      c.strokeStyle = 'rgba(2,2,1,.9)'; c.lineWidth = .8 + q() * 2.2; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) c.lineTo(x += (q() - .5) * 6, y += 8 + q() * 26)
      c.stroke()
    }
    const damp = c.createLinearGradient(0, H * .86, 0, H)
    damp.addColorStop(0, 'rgba(30,26,16,0)'); damp.addColorStop(1, 'rgba(14,12,6,.85)')
    c.fillStyle = damp; c.fillRect(0, H * .86, W, H * .14)
    for (let i = 0; i < 1600; i++) { c.fillStyle = i % 3 ? 'rgba(130,108,76,.3)' : 'rgba(4,4,3,.55)'; c.fillRect(q() * W, H * (1 - q() * q() * .2), 1 + q() * 3, 1 + q() * 3) }
    for (let i = 0; i < 4200; i++) { c.fillStyle = i % 2 ? 'rgba(4,4,3,.5)' : 'rgba(176,166,142,.2)'; c.fillRect(q() * W, q() * H, 1.4, 1.4) }
  })
}

// Rusty, sooted iron for straps, hinges, hasp and nails.
function iron(seed: number) {
  return canvasMap(256, 256, c => {
    const q = random(seed)
    c.fillStyle = '#4c4a43'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 130; i++) blot(c, q() * 256, q() * 256, 5 + q() * q() * 46, ['116,60,26', '22,18,12', '138,136,122', '82,40,18'][i % 4], .35 + q() * .5)
    for (let i = 0; i < 2200; i++) { c.fillStyle = i % 2 ? 'rgba(10,8,5,.5)' : 'rgba(176,124,78,.35)'; c.fillRect(q() * 256, q() * 256, 1.5, 1.5) }
  })
}

export function sheetDoor(o: T.Object3D, { height = 2.2, seed = 41, gap = true }: { height?: number, seed?: number, gap?: boolean } = {}) {
  const r = random(seed), low = tier === 'low'
  const head = height - .056, top = head - .006
  const straps = [.19, 1.0, top - .14]

  const paintedWood = timber(seed + 1)
  const wood = new T.MeshStandardMaterial({ map: paintedWood, bumpMap: paintedWood, bumpScale: 1.8, roughness: .66, metalness: .04 })
  const rustMap = iron(seed + 2)
  const rust = new T.MeshStandardMaterial({ map: rustMap, bumpMap: rustMap, bumpScale: 1, roughness: .55, metalness: .45 })
  const dark = new T.MeshStandardMaterial({ color: '#0d0c0a', roughness: .95 })

  const mesh = (geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    o.add(m)
    return m
  }
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material, soft = .25) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * soft), m, x, y, z)

  // A surface laid out row by row from the foot up, facing +z.
  const grid = (cols: number, rows: number, point: (u: number, v: number) => [number, number, number]) => {
    const at: number[] = [], uv: number[] = [], index: number[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      at.push(...point(i / cols, j / rows))
      uv.push(i / cols, j / rows)
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + cols + 1
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    return geometry
  }

  // A sawn post: eased arrises, knocked corners, a slight wander and open splits down its face.
  const post = (x0: number, x1: number, deep: number, up: number, s: number, from = 0) => {
    const q = random(s), wide = x1 - x0, ease = Math.min(.009, wide * .2)
    const knocks = Array.from({ length: 16 }, () => ({ left: q() < .5, y: q() * q() * up * 1.1, long: .008 + q() * .05, in: .0015 + q() * .004 }))
    const splits = Array.from({ length: 4 }, () => ({ u: .2 + q() * .6, y: q() * up, long: .08 + q() * .3 }))
    const across = 10
    // Cross-section, as parts of the width and depth: back, side, arris, face, arris, side, back.
    const section: [number, number, number][] = [[x0, 0, 0], [x0, deep - ease, 0], [x0 + ease * .3, deep - ease * .3, 0]]
    for (let i = 0; i <= across; i++) section.push([x0 + ease + (wide - ease * 2) * i / across, deep, i / across])
    section.push([x1 - ease * .3, deep - ease * .3, 1], [x1, deep - ease, 1], [x1, 0, 1])
    const n = section.length - 1
    mesh(grid(n, low ? 50 : 110, (u, v) => {
      const k = Math.round(u * n), y = from + v * (up - from)
      let [x, z] = section[k]
      const front = z > 0, wander = Math.sin(y * 4.1 + s) * .0012 + Math.sin(y * 11.3 + s * 2) * .0006
      for (const e of knocks) {
        const fade = Math.min(1, (1 - Math.abs(y - e.y) / e.long) * 2.5)
        if (fade <= 0 || (e.left ? k > 4 : k < n - 4) || !front) continue
        z -= e.in * fade
        x += (e.left ? 1 : -1) * e.in * fade * .2
      }
      for (const e of splits) {
        const t = Math.abs(y - e.y) / e.long
        if (t < 1 && k > 2 && k < n - 2 && Math.abs(section[k][2] - e.u - Math.sin(y * 9) * .03) < .04) z -= .006 * (1 - t * t)
      }
      return [x + (front ? wander : 0), y, z + (front ? wander * .7 : 0)]
    }), wood)
  }

  // Domed heads, rusted in, their slots and sizes never quite alike.
  const heads: T.BufferGeometry[] = []
  const nail = (x: number, y: number, z: number, size = .005) => {
    const dome = new T.SphereGeometry(size * (.85 + r() * .3), 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
    dome.rotateX(Math.PI / 2)
    dome.scale(1, 1, .6)
    dome.translate(x + (r() - .5) * .003, y + (r() - .5) * .003, z)
    heads.push(dome)
  }

  // A thin steel band, buckled where it was screwed down.
  const band = (x0: number, x1: number, y: number, tall: number, z: number, s: number) => {
    const q = random(s), phase = q() * 6, lean = (q() - .5) * .008
    mesh(grid(24, 4, (u, v) => [
      x0 + (x1 - x0) * u,
      y + (v - .5) * tall * (1 - .08 * q()) + lean * (u - .5),
      z + Math.sin(u * 13 + phase) * .0006 + (v === 0 || v === 1 ? -.002 : 0),
    ]), rust)
  }

  if (gap) block(.255, head, .004, -.345, head / 2, .002, dark, .1)

  // Frame: the broad dark jamb, the hanging stile, the latch post, a head and a worn sill.
  post(-.215, -.112, .06, head, seed + 11)
  post(.073, .0925, .046, head, seed + 12)
  post(.2955, .325, .048, head, seed + 13)
  const lintel = block(.542, .054, .064, .055, height - .028, .032, wood, .14)
  lintel.rotation.z = .002
  block(.181, .02, .05, -.0195, .0105, .025, wood, .3)
  block(.195, .017, .056, .194, .009, .028, wood, .3)
  // The stop bead against the jamb, its own narrow shadow line.
  post(-.1095, -.0995, .042, head, seed + 14, .022)

  // Weathered boarding behind the wire.
  mesh(new T.BoxGeometry(.171, head - .026, .01), wood, -.0128, head / 2 + .009, .007)
  // Woven wire: every strand runs over and under its neighbours, sags, rusts in places and is broken near the foot.
  const strands: T.BufferGeometry[] = []
  const tones = ['#77766c', '#69675c', '#807a68', '#504c42', '#6e4a30'].map(tone => new T.Color(tone))
  const strand = (points: T.Vector3[], tone: T.Color) => {
    const tube = new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length - 1, .00145, low ? 3 : 4)
    const colours = new Float32Array(tube.attributes.position.count * 3)
    // Rust comes in patches across many strands, and heavily toward the wet foot.
    const spots = tube.attributes.position
    for (let i = 0; i < spots.count; i++) {
      const x = spots.getX(i), y = spots.getY(i), foot = Math.max(0, 1 - y / .55)
      const patch = Math.max(0, Math.sin(x * 61 + y * 9) * Math.sin(y * 17 - x * 23) - .25) * 1.2
      tone.clone().lerp(tones[4], Math.min(1, foot * .8 + patch)).toArray(colours, i * 3)
    }
    tube.setAttribute('color', new T.BufferAttribute(colours, 3))
    strands.push(tube)
  }
  const pitch = low ? .03 : .0165, wx = -.094, ww = .161, cols = Math.round(ww / pitch), rows = Math.floor((head - .08) / pitch)
  // The cloth bellies where it has been leaned on, and is pushed back round one broken place.
  const belly = (x: number, y: number) => .005 * Math.exp(-(((x + .03) / .07) ** 2 + ((y - .95) / .3) ** 2))
    - .006 * Math.exp(-(((x - .02) / .035) ** 2 + ((y - .36) / .07) ** 2))
  const wireAt = (x: number, y: number, over: number) => new T.Vector3(x + Math.sin(y * 7 + x * 40) * .0012, y + Math.sin(x * 31 + y * 5) * .0016, .0225 + belly(x, y) + over * .0016)
  const broken = (x: number, y: number) => Math.hypot((x - .025) / .03, (y - .36) / .055) < 1
  const run = (length: number, point: (k: number) => { at: T.Vector3, lost: boolean }, tone: () => T.Color) => {
    let piece: T.Vector3[] = []
    const close = () => {
      if (piece.length > 2) strand(piece, tone())
      piece = []
    }
    for (let k = 0; k <= length; k++) {
      const p = point(k)
      if (p.lost) { if (piece.length) piece[piece.length - 1].z += .006; close() } else piece.push(p.at)
    }
    close()
  }
  const tone = () => tones[Math.floor(r() * r() * 4)]
  for (let i = 0; i <= cols; i++) {
    const x = wx + i * ww / cols
    run(rows * 2, k => { const y = .04 + k * pitch / 2; return { at: wireAt(x, y, Math.cos((i + k / 2) * Math.PI)), lost: broken(x, y) } }, tone)
  }
  for (let j = 0; j <= rows; j++) {
    const y = .04 + j * pitch
    run(cols * 2, k => { const x = wx + k * ww / cols / 2; return { at: wireAt(x, y, -Math.cos((j + k / 2) * Math.PI)), lost: broken(x, y) } }, tone)
  }
  mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .5 }))
  for (const s of strands) s.dispose()
  // Battens pin the cloth at head, waist and foot.
  for (const [y, s] of [[.052, 1], [1.17, 2], [head - .035, 3]]) {
    band(-.0975, .0715, y, .03, .0305, seed + s)
    for (const x of [-.082, -.02, .055]) nail(x, y, .0312)
  }

  // The leaf: a dark core, faced with one pressed sheet. It has dents, a kicked corner and an eaten lower edge.
  block(WIDE - .004, top - FOOT - .03, .012, LEFT + WIDE / 2, (top + FOOT + .03) / 2, .01, dark, .2)
  const zincMap = zinc(seed + 4, top, straps)
  const sheet = new T.MeshStandardMaterial({ map: zincMap, bumpMap: zincMap, bumpScale: .7, roughness: .5, metalness: .42 })
  const dents = [[.45, .42, .09, .0036], [.8, .68, .06, .003], [.3, 1.34, .12, .0022], [.62, .24, .05, .004], [.9, 1.55, .05, .0025]]
  const eaten = Array.from({ length: RIBS * 2 + 1 }, () => r() * r() * .024)
  mesh(grid(RIBS * (low ? 4 : 8), low ? 70 : 140, (u, v) => {
    const foot = FOOT + eaten[Math.round(u * RIBS * 2)], y = foot + (top - foot) * v
    const phase = (u * RIBS) % 1, rib = phase < .72 ? Math.sin(Math.PI * phase / .72) ** .65 : 0
    let z = FACE + rib * .0062
    for (const [du, dy, wide, depth] of dents) z -= depth * Math.exp(-(((u - du) * WIDE / wide) ** 2 + ((y - dy) / wide) ** 2) * 2)
    // Press marks never run dead straight, and the whole facing has rippled.
    z += Math.sin(y * 13 + u * 5) * .00055 + Math.sin(y * 4.3 + u * 2) * .0007
    z += .013 * Math.max(0, u - .62) / .38 * Math.max(0, 1 - y / .2) ** 2
    return [LEFT + WIDE * u + Math.sin(y * 3.1) * .0009 * Math.sin(u * Math.PI), y, z]
  }), sheet)

  // Screwed straps across head, waist and foot hold the facing to the leaf.
  straps.forEach((y, k) => {
    band(LEFT + .001, LEFT + WIDE - .001, y, .042, .0352, seed + 20 + k)
    for (let i = 0; i < 5; i++) nail(LEFT + .016 + i * .041, y + (i % 2 ? .009 : -.009), .0358)
  })
  // Butt hinges: a leaf on the stile, one on the door, and a knuckled pin between.
  for (const y of [.34, 1.22, top - .28]) {
    block(.015, .086, .004, .0822, y, .0482, rust)
    block(.02, .086, .004, .108, y, .0335, rust)
    for (let k = 0; k < 5; k++) rod(o, [.0945, y - .043 + k * .0176, .0485], [.0945, y - .043 + k * .0176 + .0158, .0485], .0065, rust, 10)
    for (const dy of [-.027, 0, .027]) { nail(.08, y + dy, .0502, .0036); nail(.111, y + dy, .0355, .0036) }
  }
  // A hasp hinged on the leaf closes over a staple on the latch post, with a padlock through it.
  const lockY = 1.14
  block(.03, .036, .016, .262, lockY, .04, rust)
  block(.062, .026, .004, .279, lockY, .0506, rust)
  rod(o, [.249, lockY - .016, .051], [.249, lockY + .016, .051], .0045, rust, 8)
  for (const x of [.258, .271]) nail(x, lockY, .0526, .0036)
  wire(o, [[.301, lockY + .006, .0525], [.301, lockY + .004, .063], [.301, lockY - .008, .061], [.301, lockY - .006, .0525]], .003, rust)
  const steel = new T.MeshStandardMaterial({ map: rustMap, color: '#c8c6ba', roughness: .36, metalness: .7 })
  wire(o, [[.291, lockY - .034, .062], [.291, lockY - .012, .063], [.295, lockY - .001, .064], [.303, lockY - .001, .064], [.311, lockY - .012, .063], [.311, lockY - .034, .062]], .0032, steel)
  block(.034, .032, .016, .301, lockY - .046, .062, new T.MeshStandardMaterial({ map: rustMap, color: '#c9a45c', roughness: .42, metalness: .72 }), .3)
  rod(o, [.301, lockY - .052, .0695], [.301, lockY - .052, .0712], .0035, dark, 8)
  // A bent bar pull below the lock, on two small plates.
  for (const y of [.845, .952]) { block(.022, .026, .005, .262, y, .0352, rust); nail(.262, y + (y < .9 ? -.008 : .008), .038, .0036) }
  wire(o, [[.262, .845, .037], [.262, .851, .05], [.261, .874, .057], [.261, .923, .057], [.262, .946, .05], [.262, .952, .037]], .0048, steel)

  // Old nails left in the jamb, a few rusty staples of bare wire, and a twist where something once hung.
  for (const y of [.21, .77, 1.31, 1.72, 2.04]) nail(-.19 + r() * .055, y * height / 2.2, .0605, .004)
  for (const x of [-.18, -.02, .12, .27]) nail(x, height - .028, .0642, .0045)
  wire(o, [[-.17, 1.58, .06], [-.166, 1.575, .07], [-.156, 1.55, .069], [-.162, 1.52, .066], [-.152, 1.51, .066]], .0012, rust)

  // Lifted paint: small curls standing off the jamb where the wood has swelled.
  for (let i = 0; i < 26; i++) {
    const w = .004 + r() * .009, h = w * (1.5 + r() * 2), y = r() * r() * height * .8 + .03
    const curl = grid(3, 3, (u, v) => [(u - .5) * w * (1 - .5 * v), v * h, v * v * w * (.25 + r() * .2)])
    const twin = curl.clone()
    twin.setIndex(Array.from(curl.index!.array).reverse())
    twin.computeVertexNormals()
    twin.translate(0, 0, -.0004)
    const x = -.2 + r() * .075
    mesh(curl, wood, x, y, .0622)
    mesh(twin, wood, x, y, .0622)
  }
  mesh(mergeGeometries(heads), rust)
  for (const h of heads) h.dispose()

  // Grit, flaked paint and rust scale swept against the foot.
  const scraps = ['#3a342a', '#24241f', '#5a3620', '#6a6252'].map(color => new T.MeshStandardMaterial({ color, roughness: .9 }))
  // It lies in drifts: most in the corners of the posts, a few crumbs between.
  for (let i = 0; i < 64; i++) {
    const size = .0018 + r() * r() * r() * .006, corner = [-.205, -.108, .083, .3][i % 4]
    const x = i % 7 ? corner + (r() - .5) * r() * .07 : -.2 + r() * .5
    const grit = mesh(new T.DodecahedronGeometry(size, 0), scraps[Math.floor(r() * 4)], x, size * .35, .067 + r() * .007)
    grit.scale.set(1 + r(), .35 + r() * .3, 1)
    grit.rotation.y = r() * .6
  }
}
