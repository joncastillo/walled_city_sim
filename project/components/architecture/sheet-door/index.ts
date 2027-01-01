import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod, wire } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { hangPadlock } from './padlock'
import { dressJamb } from './jamb'
import { cementGrain, iron, RIBS, scrapTin, timber, zinc } from './textures'

// A door faced in pressed ribbed sheet, hung beside a woven wire panel and a dark timber jamb (P34).
// It faces +z, stands on y = 0 and stands about 8 cm proud of its back at z = 0.

// The leaf: its sides, foot and head, and the plane the sheet lies on.
const LEFT = .096, WIDE = .196, FOOT = .026, FACE = .0232

export function sheetDoor(o: T.Object3D, { height = 2.2, seed = 41, gap = true }: { height?: number, seed?: number, gap?: boolean } = {}) {
  const r = random(seed), low = tier === 'low'
  const head = height - .056, top = head - .006
  const straps = [.19, 1.0, top - .14]

  const paintedWood = timber(seed + 1)
  const wood = new T.MeshStandardMaterial({ map: paintedWood.colour, bumpMap: paintedWood.bump, bumpScale: 2.4, roughness: .68, metalness: .03 })
  const rustMap = iron(seed + 2)
  const rust = new T.MeshStandardMaterial({ map: rustMap, bumpMap: rustMap, bumpScale: 1, roughness: .55, metalness: .45 })
  const dark = new T.MeshStandardMaterial({ color: '#0d0c0a', roughness: .95 })
  // The posts carry their own tones over the paint: weathered at the foot, rubbed at the hand, black down each split.
  const sawnWood = wood.clone()
  sawnWood.vertexColors = true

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
    const splits = Array.from({ length: 14 }, () => ({ u: .1 + q() * .8, y: q() * up, long: .05 + q() * q() * .45, deep: .003 + q() * .007 }))
    const knots = Array.from({ length: 3 }, () => ({ u: .2 + q() * .6, y: .25 + q() * (up - .5), size: .007 + q() * .01 }))
    const shift = q(), bow = (q() - .5) * .004
    // Lengths torn out of an arris by trolleys and loads, ragged at the ends, showing paler wood.
    const breaks = Array.from({ length: 6 }, (_, i) => ({ left: q() < .5, y: i < 2 ? .08 + q() * .3 : from + q() * (up - from), long: .025 + q() * q() * .13, reach: .16 + q() * .3, in: .004 + q() * .006 }))
    // Uneven noise for where the paint has weathered right away, a few centimetres across and longer down the grain.
    const cell = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 17.3) * 43758.5453; return v - Math.floor(v) }
    const noise = (x: number, y: number) => {
      const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j
      const low = cell(i, j) * (1 - a) + cell(i + 1, j) * a, high = cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a
      return low * (1 - b) + high * b
    }
    const across = low ? 10 : 18
    // Cross-section, as parts of the width and depth: back, side, arris, face, arris, side, back.
    const section: [number, number, number][] = [[x0, 0, 0], [x0, deep - ease, 0], [x0 + ease * .3, deep - ease * .3, 0]]
    for (let i = 0; i <= across; i++) section.push([x0 + ease + (wide - ease * 2) * i / across, deep, i / across])
    section.push([x1 - ease * .3, deep - ease * .3, 1], [x1, deep - ease, 1], [x1, 0, 1])
    const n = section.length - 1
    const tints: number[] = []
    const sawn = grid(n, low ? 60 : 260, (u, v) => {
      const k = Math.round(u * n), y = from + v * (up - from)
      let [x, z] = section[k]
      const front = z > 0, wander = Math.sin(y * 4.1 + s) * .0012 + Math.sin(y * 11.3 + s * 2) * .0006
      for (const e of knocks) {
        const fade = Math.min(1, (1 - Math.abs(y - e.y) / e.long) * 2.5)
        if (fade <= 0 || (e.left ? k > 4 : k < n - 4) || !front) continue
        z -= e.in * fade
        x += (e.left ? 1 : -1) * e.in * fade * .2
      }
      let torn = 0
      if (front) for (const e of breaks) {
        const ragged = 1 + Math.sin(y * 190 + k * 2.1) * .25 + Math.sin(y * 71 + k) * .2
        const t = Math.abs(y - e.y) / (e.long * ragged), from = e.left ? (k < 3 ? 0 : section[k][2]) : (k > n - 3 ? 0 : 1 - section[k][2])
        const into = from / (e.reach * ragged)
        if (t >= 1 || into >= 1) continue
        const bite = Math.min(1, (1 - t) * 3) * (1 - into * into)
        torn = Math.max(torn, bite)
        z -= e.in * bite * (.8 + .2 * Math.sin(k * 5.3 + y * 40))
        if (k < 3 || k > n - 3) x += (e.left ? 1 : -1) * e.in * bite * .45
      }
      let split = 0, grain = 0
      if (front && k > 2 && k < n - 2) {
        const at = section[k][2]
        for (const e of splits) {
          const t = Math.abs(y - e.y) / e.long, off = Math.abs(at - e.u - Math.sin(y * 9 + e.u * 20) * .03 - Math.sin(y * 37) * .012)
          if (t < 1 && off < .05) split = Math.max(split, (1 - t * t) * (1 - off / .08) * e.deep)
        }
        // Soft summer wood has worn away between the hard grain, which bends round each knot.
        let bent = at
        for (const e of knots) {
          const du = (at - e.u) * wide, dy = (y - e.y) / 2.2, near = Math.exp(-(du * du + dy * dy) / (e.size * e.size))
          bent += Math.sign(du) * near * .12
          z -= near * .0012
        }
        grain = Math.sin(bent * 34 + Math.sin(y * 2.3 + s) * 2.2 + Math.sin(y * 7.7 + at * 5) * .5)
        z -= split + Math.max(0, grain) * .0009
      }
      if (front) {
        // Arrises rubbed round where shoulders and loads pass, and soft wood eaten out of the wet foot.
        const rubbed = Math.exp(-(((y - 1.05) / .34) ** 2)), rot = Math.max(0, 1 - (y - from) / .17) ** 1.5
        if (k < 4 || k > n - 4) z -= .004 * rubbed
        z -= rot * (.004 + .006 * Math.abs(Math.sin(k * 2.7 + s) * Math.sin(y * 70 + k)))
        x += bow * Math.sin(Math.PI * y / up)
      }
      // Paint has gone silver-brown where rain splashes, in tongues that climb the grain, and brown where hands pass.
      const climb = .2 + .11 * Math.sin(section[k][2] * 17 + s) + .05 * Math.sin(section[k][2] * 53 + y * 30)
      const bare = front ? Math.min(1, Math.max(0, (climb - (y - from)) * 9)) : 0
      const hand = front ? Math.exp(-(((y - 1.05) / .22) ** 2)) * (k < 6 || k > n - 6 ? 1 : .25) : 0
      const across = front ? section[k][2] * wide : 0
      const worn = front ? Math.min(1, Math.max(0, (noise(across * 55, y * 11) * .65 + noise(across * 170, y * 37) * .35 - .56) * 6)) : 0
      const lift = 1 + bare * (1.5 - grain * .7) + hand * .8 + worn * (1.1 - grain * .5) + torn * (2.4 - grain + Math.sin(k * 4.7 + y * 23) * .5), shut = 1 - Math.min(.85, split * 190)
      tints.push(lift * shut * (1 + hand * .25 + torn * .22), lift * shut, lift * shut * (1 - hand * .2 - bare * .06 - torn * .18))
      return [x + (front ? wander : 0), y, z + (front ? wander * .7 : 0)]
    })
    sawn.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    // Wrap the grain around the eased edges at the same scale as the face.
    // Otherwise the long returns stretch a few pixels across the full depth.
    const strip = [shift]
    for (let i = 1; i <= n; i++) {
      const dx = section[i][0] - section[i - 1][0]
      const dz = section[i][1] - section[i - 1][1]
      strip.push(strip[i - 1] + Math.hypot(dx, dz) / .18)
    }
    const uv = sawn.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, strip[i % (n + 1)])
    mesh(sawn, sawnWood)
  }

  // A rail or sill sawn square, its grain running along it, its top trodden hollow and its front edge chipped.
  const beam = (w: number, h: number, d: number, x: number, y: number, z: number, s: number, hollow = 0) => {
    const q = random(s), geometry = new T.BoxGeometry(w, h, d, 40, 3, 6)
    const chips = Array.from({ length: 7 }, () => ({ x: (q() - .5) * w, wide: .006 + q() * .03, in: .002 + q() * .004 }))
    const at = geometry.attributes.position, uv = geometry.attributes.uv, shift = q()
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i)
      let py = at.getY(i), pz = at.getZ(i)
      const top = py > h * .49, front = pz > d * .49
      if (top) py -= hollow * Math.exp(-((px / (w * .3)) ** 2)) * (.6 + .4 * (pz / d + .5))
      if (top && front) for (const e of chips) {
        const fade = Math.max(0, 1 - Math.abs(px - e.x) / e.wide)
        py -= e.in * fade; pz -= e.in * fade
      }
      if (top && front) { py -= .0015; pz -= .0015 }
      at.setXYZ(i, px, py + Math.sin(px * 23 + s) * .0004, pz + (pz > 0 ? Math.sin(px * 41 + s * 2) * .0004 : 0))
      // Along the beam runs down the canvas, with the grain.
      const along = uv.getX(i), across = uv.getY(i)
      uv.setXY(i, across * .4 + shift, along * w / 2.1 + shift)
    }
    geometry.computeVertexNormals()
    return mesh(geometry, wood, x, y, z)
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

  const strapIron = rust.clone()
  strapIron.vertexColors = true
  // A thin steel band, straight cut but buckled where it was screwed down.
  const band = (x0: number, x1: number, y: number, tall: number, z: number, s: number) => {
    const q = random(Math.imul(s, 7919)), phase = q() * 6, lean = (q() - .5) * .006, shift = q()
    const geometry = new T.BoxGeometry(x1 - x0, tall, .0022, 48, 10, 1)
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    const tint = new T.BufferAttribute(new Float32Array(at.count * 3), 3)
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), t = px / (x1 - x0)
      const v = at.getY(i) / tall
      // Scale takes bites out of the lower edge. Keep the adjoining faces together.
      const scale = Math.max(0, Math.sin(t * 43 + phase) * .6 + Math.sin(t * 113 + s) * .4)
      const loss = scale * (.5 - v) ** 5
      at.setY(i, at.getY(i) + loss * .0024)
      const light = 1 + .45 * v - .55 * loss
      tint.setXYZ(i, light + loss * .48, light, light * (1 - .42 * loss))
      at.setY(i, at.getY(i) + lean * t + Math.sin(t * 9 + phase) * .0005)
      at.setZ(i, at.getZ(i) + Math.sin(t * 17 + phase) * .0005)
      uv.setXY(i, uv.getX(i) * .6 + shift * .4, uv.getY(i) * .22 + shift * .78)
    }
    geometry.computeVertexNormals()
    geometry.setAttribute('color', tint)
    mesh(geometry, strapIron, (x0 + x1) / 2, y, z - .0011)
  }

  if (gap) block(.255, head, .004, -.345, head / 2, .002, dark, .1)

  // Frame: the broad dark jamb, the hanging stile, the latch post, a head and a worn sill.
  post(-.215, -.112, .06, head, seed + 11)
  post(.073, .0925, .046, head, seed + 12)
  post(.2955, .325, .048, head, seed + 13)
  beam(.542, .054, .064, .055, height - .0272, .032, seed + 15).rotation.z = .002
  beam(.181, .02, .05, -.0195, .0105, .025, seed + 16, .002)
  beam(.195, .017, .056, .194, .009, .028, seed + 17, .004)
  // The stop bead against the jamb, its own narrow shadow line.
  post(-.1095, -.0995, .042, head, seed + 14, .022)

  // Weathered boarding behind the wire.
  // Four boards of unequal width, shrunk apart so a black joint shows between each pair.
  let edge = -.0983
  for (const [wide, short, set] of [[.047, 0, 0], [.036, .004, .0012], [.051, .001, -.0006], [.034, .006, .0008]]) {
    const board = new T.BoxGeometry(wide - .0014, head - .026 - short, .009)
    const uv = board.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * wide * 4 + edge * 7)
    mesh(board, wood, edge + wide / 2, head / 2 + .009 - short / 2, .0072 + set)
    edge += wide
  }
  mesh(new T.PlaneGeometry(.171, head - .026), dark, -.0128, head / 2 + .009, .0015)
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
  // Behind the eaten edge it is black inside, not the wall showing through.
  mesh(new T.PlaneGeometry(WIDE, .056), dark, LEFT + WIDE / 2, .047, .0015)
  block(WIDE - .004, top + .007 - FOOT - .03, .012, LEFT + WIDE / 2, (top + .007 + FOOT + .03) / 2, .01, dark, .2)
  // Tacks hold the sheet's two edges between the straps, never quite evenly spaced.
  const tacks: [number, number][] = []
  for (const u of [.032, .968]) for (let y = .11; y < top - .08; y += .15 + r() * .09) {
    const taken = u < .5 ? [.34, 1.22, top - .28].some(h => Math.abs(y - h) < .07) : y > .8 && y < 1.2
    if (!taken && !straps.some(h => Math.abs(y - h) < .05)) tacks.push([u, y])
  }
  const dents = [[.5, 1.43, .12, .0036], [.45, .42, .06, .0042], [.8, .68, .035, .0038], [.3, 1.34, .08, .0032], [.62, .24, .04, .0045], [.9, 1.55, .035, .003], [.2, .83, .03, .003]]
  // Folds where something heavy has caught the facing: a place, a slope, a half length and a depth.
  const creases = [[.66, .74, -.55, .07, .0028], [.3, .56, .3, .09, .0022], [.55, 1.62, .8, .05, .002], [.78, 1.27, -.2, .06, .0018]]
  const eaten = Array.from({ length: RIBS * 2 + 1 }, () => r() * r() * .024)
  // No two ribs were pressed, or have been knocked, quite alike.
  const ribs = Array.from({ length: RIBS }, () => ({ high: .5 + r() * .7, phase: r() * 6, knock: .35 + r() * 1.2, share: .6 + r() * .24 }))
  // The pressing wandered: neighbouring ribs are wider or narrower, while the outer edges stay where they are.
  const set = Array.from({ length: RIBS + 1 }, (_, i) => i && i < RIBS ? (r() - .5) * .52 / RIBS : 0)
  // A diagonal blow above the waist strap crushed several crowns together.
  // Fade before the edge tacks. The sheet bends sideways most along the fold.
  const buckle = (u: number, y: number) => {
    const along = (u - .46) / .39
    const line = 1.105 + .035 * along - .012 * along * along
    const across = (y - line) / (.024 - .008 * Math.min(1, Math.abs(along)))
    return Math.max(0, 1 - along * along) * Math.exp(-across * across)
  }
  // How far the facing stands out at a place u across the pressing and y up.
  const press = (u: number, y: number) => {
    const k = Math.min(RIBS - 1, Math.floor(u * RIBS)), own = ribs[k]
    const phase = u * RIBS - k, rib = phase < own.share ? Math.sin(Math.PI * phase / own.share) ** .65 : 0
    // Crests are beaten flat at the height of carried loads.
    const flat = Math.exp(-(((y - own.knock) / .07) ** 2)) * .6
    let z = FACE + Math.min(rib * own.high, 1 - flat) * .0058
    const crushed = buckle(u, y)
    z -= crushed * (.002 + (z - FACE) * .93)
    const across = (u - .5) * WIDE
    for (const [du, dy, wide, depth] of dents) z -= depth * Math.exp(-(((u - du) * WIDE / wide) ** 2 + ((y - dy) / wide) ** 2) * 2)
    for (const [cu, cy, slope, long, depth] of creases) {
      const along = across - (cu - .5) * WIDE, off = y - cy - along * slope
      z -= depth * Math.max(0, 1 - (along / long) ** 2) * (Math.exp(-((off / .006) ** 2)) - .5 * Math.exp(-(((off - .012) / .008) ** 2)))
    }
    // The whole facing has rippled and belled between its straps.
    z += Math.sin(y * 13 + u * 5) * .0006 + Math.sin(y * 4.3 + u * 2) * .0008 + Math.sin(y * 29 + own.phase) * .00025
    // Kicked in low down and buckled across, where the sheet has folded over several ribs at once.
    const kick = Math.exp(-(((u - .38) / .26) ** 2))
    z -= kick * (.0045 * Math.exp(-(((y - .72 - u * .05) / .028) ** 2)) - .0018 * Math.exp(-(((y - .765 - u * .05) / .02) ** 2)))
    z = Math.max(z, .0172)
    return z + .013 * Math.max(0, u - .62) / .38 * Math.max(0, 1 - y / .2) ** 2
  }
  const place = (u: number, y: number): [number, number, number] => {
    // Bend the boundaries first. Interpolation keeps the sides of a narrow rib in order even at a nick.
    const boundary = (i: number) => {
      const x = LEFT + WIDE * (i / RIBS + set[i])
      if (i === 0 || i === RIBS) {
        const side = i === 0 ? 1 : -1
        const nick = Math.max(0, Math.sin(y * 23 + side) * Math.sin(y * 61 + side * 2) - .2)
        return x + side * nick * .0042
      }
      const phase = ribs[i].phase
      const deflection = buckle(i / RIBS, y) * (.003 + .001 * Math.sin(phase))
      return x + deflection + Math.sin(y * 5.1 + phase) * .0009 + Math.sin(y * 17 + phase * 2) * .0003
    }
    const k = Math.min(RIBS - 1, Math.floor(u * RIBS))
    return [T.MathUtils.lerp(boundary(k), boundary(k + 1), u * RIBS - k), y, press(u, y)]
  }
  const facing = zinc(seed + 4, top, FOOT, straps, tacks, ribs)
  const sheet = new T.MeshStandardMaterial({
    vertexColors: true, map: facing.colour, bumpMap: facing.gloss, bumpScale: .28,
    roughnessMap: facing.gloss, metalnessMap: facing.gloss, roughness: 1, metalness: .8
  })
  const skin = grid(RIBS * (low ? 4 : 8), low ? 70 : 180, (u, v) => {
    const foot = FOOT + eaten[Math.round(u * RIBS * 2)]
    // The head was cut by hand with shears, a little out of true.
    const head = top - .004 - u * .007 - .003 * Math.abs(Math.sin(u * 19))
    // Concentrate rows at the fold without increasing the mesh budget.
    const y = foot + (head - foot) * v
    const offset = y - 1.105
    const focus = head > 1.485 ? .62 : 0
    const weight = Math.max(0, 1 - (offset / .38) ** 2)
    return place(u, y - focus * offset * weight ** 3)
  })
  // Keep rust runs level with their fasteners despite the uneven cuts at both ends.
  const { position, uv } = skin.attributes
  const sheetTones = new T.BufferAttribute(new Float32Array(uv.count * 3), 3)
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), y = position.getY(i)
    uv.setY(i, (y - FOOT) / (top - FOOT))
    // Grime collects under the bands and in the fold. Its rubbed lip catches the light.
    const distance = Math.min(...straps.map(h => Math.abs(y - h)))
    const shade = 1 - .63 * Math.exp(-Math.max(0, distance - .018) / .012)
    const crease = buckle(u, y), lip = buckle(u, y - .026)
    const value = shade * (1 - .45 * crease + .32 * lip)
    sheetTones.setXYZ(i, value, value * (1 - .16 * crease), value * (1 - .28 * crease))
  }
  skin.setAttribute('color', sheetTones)
  mesh(skin, sheet)
  // A flattened tin nailed crooked over a hole. It rides on the highest ribs and is pulled in at its nails.
  const tinMap = scrapTin(seed + 6)
  const tin = new T.MeshStandardMaterial({ map: tinMap, bumpMap: tinMap, bumpScale: 1, roughness: .58, metalness: .4 })
  const patchFoot = .43, patchTall = .21
  const lie = (y: number) => {
    let z = 0
    for (let i = 0; i <= 40; i++) z = Math.max(z, press(.04 + i / 40 * .7, y))
    return z
  }
  const onTin = (u: number, v: number): [number, number, number] => {
    const x = LEFT + .012 + u * .118 + v * .007 + Math.sin(v * 17) * .0012
    const y = patchFoot + v * patchTall + (u - .5) * .016 + Math.sin(u * 13 + v) * .0022 * Math.abs(v - .5) * 2
    // The free corner has been caught and curled out.
    return [x, y, lie(y) + .0012 + Math.sin(u * 8 + v * 5) * .0004 + .006 * Math.max(0, u + v - 1.6) / .4]
  }
  mesh(grid(10, 24, onTin), tin)
  for (const [u, v] of [[.07, .05], [.5, .04], [.93, .07], [.06, .5], [.94, .46], [.08, .95], [.52, .96]]) {
    const [x, y, z] = onTin(u, v)
    nail(x, y, z - .0002, .0036)
  }
  for (const [u, y] of tacks) {
    const [x, , z] = place(u, y)
    nail(x, y, z - .0003, .0036)
  }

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
  hangPadlock(o, .301, lockY, .0526, rust, dark, seed + 7)
  const steel = new T.MeshStandardMaterial({ map: rustMap, color: '#c8c6ba', roughness: .36, metalness: .7 })
  // A bent bar pull below the lock, on two small plates.
  for (const y of [.845, .952]) { block(.022, .026, .005, .262, y, .0352, rust); nail(.262, y + (y < .9 ? -.008 : .008), .038, .0036) }
  wire(o, [[.262, .845, .037], [.262, .851, .05], [.261, .874, .057], [.261, .923, .057], [.262, .946, .05], [.262, .952, .037]], .0048, steel)

  dressJamb({ o, grid, mesh, block, nail, tin, rust, height, seed })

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
    if (x > -.14 || y + h > .32 && y < .63 || y + h > 1.6) continue
    // A curl carries only a scrap of the paint, not the whole post's worth.
    for (const part of [curl, twin]) {
      const uv = part.attributes.uv, at = r()
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * .05 + at, uv.getY(k) * .01 + at)
      mesh(part, wood, x, y, .0622)
    }
  }
  mesh(mergeGeometries(heads), rust)
  for (const h of heads) h.dispose()

  // A rough cement fillet once closed the frame to the wall. It has shrunk off the wood, cracked and dropped out in places.
  const grain = cementGrain(seed + 30)
  const cement = new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 3, vertexColors: true, roughness: .96 })
  const fillet = (inner: number, out: number, s: number) => {
    const q = random(s), rows = low ? 60 : 220, cols = 5, phase = q() * 6
    const gaps = Array.from({ length: 5 }, () => ({ y: q() * height, long: .02 + q() * .09 }))
    // Lumps a few centimetres long, rounded into one another.
    const knot = Array.from({ length: (cols + 1) * 80 }, () => q())
    const lumpAt = (i: number, y: number) => {
      const at = y / .032, j = Math.floor(at), t = (at - j) * (at - j) * (3 - 2 * (at - j))
      return knot[(j % 80) * (cols + 1) + i] * (1 - t) + knot[((j + 1) % 80) * (cols + 1) + i] * t
    }
    const tints: number[] = []
    const strip = grid(cols, rows, (u, v) => {
      // Columns run from left to right, so the surface faces out on either side of the frame.
      const t = out > 0 ? u : 1 - u, i = Math.round(u * cols), y = .001 + v * (height - .006), lump = lumpAt(i, y)
      const lost = gaps.reduce((most, g) => Math.max(most, 1 - ((y - g.y) / g.long) ** 2), 0)
      const crumbled = i === cols ? (lumpAt(1, y * 1.6) - .5) * .006 + Math.sin(y * 83 + phase) * Math.sin(y * 47) * .0012 : 0
      const wide = Math.min(.019, .0125 + .0025 * Math.sin(y * 9 + phase) + .0015 * Math.sin(y * 31 + phase * 2) + crumbled) * (1 - lost * .7)
      const x = inner + out * wide * t + (i && i < cols ? (lump - .5) * .002 : 0)
      const z = .0006 + (.019 + lump * .006) * (1 - t * t) * (1 - lost * .8)
      const damp = Math.max(0, 1 - y / (.45 + .1 * Math.sin(phase + t * 4)))
      const tone = new T.Color(lost > .4 && i < 3 ? '#39302a' : '#8d877a').multiplyScalar((1.2 + lump * .55) * (1 - damp * .55) * (i ? 1 : .6))
      tints.push(tone.r, tone.g, tone.b)
      return [x, y, z]
    })
    const uv = strip.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .35, uv.getY(i) * 28)
    strip.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    mesh(strip, cement)
  }
  // Where the dark gap is left beside the jamb there is no wall on that side to close against.
  if (!gap) fillet(-.2172, -1, seed + 31)
  fillet(.3272, 1, seed + 32)

  // Silt heaps against the foot, deepest at the posts, and grit, flaked paint and rust scale lie on and before it.
  const backAt = (x: number) => x < -.105 ? .0612 : x < .072 ? .0512 : x < .0925 ? .0475 : x < .2945 ? .0572 : .0495
  const reachAt = (x: number) => .0762 - .0046 * Math.abs(Math.sin(x * 23 + 1) + .7 * Math.sin(x * 71) + .5 * Math.sin(x * 173 + 2))
  const siltAt = (x: number, z: number) => {
    const back = backAt(x), t = Math.min(1, Math.max(0, (z - back) / (reachAt(x) - back)))
    const corner = Math.max(...[-.205, -.108, .083, .3].map(at => Math.exp(-(((x - at) / .03) ** 2))))
    const heap = (.0028 + corner * .009 + .0022 * Math.max(0, Math.sin(x * 89) + Math.sin(x * 37))) * (1 - t) ** 1.3 + .0003
    return z > .0662 ? Math.min(heap, .0036) : heap
  }
  const siltTint: number[] = [], q = random(seed + 33)
  const silt = grid(low ? 60 : 180, 6, (u, v) => {
    const x = -.214 + u * .537, back = backAt(x), z = reachAt(x) + (back - reachAt(x)) * v
    const tone = new T.Color('#342c22').multiplyScalar(1.1 + q() * .5)
    siltTint.push(tone.r, tone.g, tone.b)
    return [x, siltAt(x, z) + (v && v < 1 ? q() * .0008 : 0), z]
  })
  for (let i = 0; i < silt.attributes.uv.count; i++) silt.attributes.uv.setXY(i, silt.attributes.uv.getX(i) * 7, silt.attributes.uv.getY(i) * .3)
  silt.setAttribute('color', new T.Float32BufferAttribute(siltTint, 3))
  mesh(silt, cement)
  const scraps = ['#322d25', '#22221e', '#42291a', '#5a5448'].map(color => new T.MeshStandardMaterial({ color, roughness: .92 }))
  const heaps: T.BufferGeometry[][] = scraps.map(() => [])
  for (let i = 0; i < (low ? 160 : 520); i++) {
    const size = .0007 + r() * r() * r() * .0038, corner = [-.205, -.108, .083, .3][i % 4]
    const x = Math.max(-.21, Math.min(.318, i % 3 ? corner + (r() - .5) * r() * .1 : -.205 + r() * .51))
    const z = backAt(x) + .003 + r() * (.07 - backAt(x))
    const crumb = new T.DodecahedronGeometry(size * .75, 0)
    crumb.rotateY(r() * 6)
    crumb.rotateX((r() - .5) * .6)
    crumb.scale(1 + r(), .35 + r() * .35, 1)
    crumb.computeBoundingBox()
    crumb.translate(x, siltAt(x, z) - crumb.boundingBox!.min.y - .0003, z)
    heaps[Math.floor(r() * 4)].push(crumb)
  }
  heaps.forEach((heap, i) => {
    if (!heap.length) return
    mesh(mergeGeometries(heap), scraps[i])
    for (const crumb of heap) crumb.dispose()
  })
}
