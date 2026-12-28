import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Old sacking and cloth caught up on a wall hook, in metres. Each piece is let fall under its own weight when it
// is built, so its folds run from where it is caught, and it comes to rest on whatever is behind it: the wall,
// a pipe, or the pieces hung before it. The builder faces +z.
export type Sack = {
  // The head of the cloth, bunched on the hook.
  at: [number, number, number]
  wide: number, long: number, tone: string
  // The width the head is crushed into.
  gather: number
  // A point of the cloth hitched back up to the hook: across and down the piece (0 to 1), then where it is held.
  hitch?: [number, number, number, number]
  // Where the far end of the head is caught, when it is on a second nail: the head between them sags free.
  swag?: [number, number]
  // Open hessian weave, or closer cloth.
  hessian?: boolean
  // A foot corner that has folded back over the front: the left (-1) or the right (1).
  turned?: -1 | 1
}

// How far out from the wall the cloth must stay at x, y.
export type Behind = (x: number, y: number) => number

const across = 22, down = 34

// The flat piece as cut: no edge quite straight, the hem lower at one corner than the other.
function cut({ wide, long }: Sack, r: () => number) {
  const phase = [r() * 7, r() * 7, r() * 7, r() * 7], slant = (r() - .5) * .36
  // Each side is dragged in where the cloth has been wrung, at its own height and by its own amount.
  const waist = [0, 1].map(() => ({ v: .3 + r() * .5, reach: .08 + r() * .14, deep: .07 + r() * .12 }))
  const flat = new Float32Array(across * down * 3)
  // Creases set into old jute by years of being wrung out and stuffed away: ridges running aslant, each patch of
  // the cloth its own way. The threads are measured over them, so the piece cannot hang smooth.
  const creases = Array.from({ length: 9 }, () => ({ u: r(), v: .08 + r() * .9, turn: (r() - .5) * 2.4, long: .12 + r() * .22, high: (r() < .5 ? -1 : 1) * (.008 + r() * .012) }))
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const u = i / (across - 1), v = j / (down - 1)
    const side = Math.sin(v * 7 + phase[0]) * .045 + Math.sin(v * 17 + phase[1]) * .02
    const hem = v ** 4 * (slant * (u - .5) + Math.sin(u * 8 + phase[2]) * .035 + Math.sin(u * 21 + phase[3]) * .016)
    const w = waist[u < .5 ? 0 : 1], drawn = w.deep * Math.exp(-(((v - w.v) / w.reach) ** 2)) * Math.abs(u - .5) ** 1.5 * 2.8
    const x = (u - .5 + side * (u - .5) * 2 - Math.sign(u - .5) * drawn) * wide, y = -(v + hem) * long
    let z = 0
    for (const c of creases) {
      const dx = x - (c.u - .5) * wide, dy = y + c.v * long
      const along = dx * Math.sin(c.turn) + dy * Math.cos(c.turn), off = dx * Math.cos(c.turn) - dy * Math.sin(c.turn)
      z += c.high * Math.max(0, 1 - Math.abs(off) / .035) * Math.max(0, 1 - (along / c.long) ** 2)
    }
    flat.set([x, y, z], (j * across + i) * 3)
  }
  return flat
}

// Lets the piece fall: points joined by threads that hold their length, a little stiffness against folding flat,
// gravity, and nothing allowed behind `behind`.
function fall(sack: Sack, behind: Behind, seed: number) {
  const r = random(seed), flat = cut(sack, r), count = across * down
  const p = new Float32Array(count * 3), was = new Float32Array(count * 3)
  const held = new Map<number, [number, number, number]>()
  const [hx, hy, hz] = sack.at
  // Crushed into the hook in uneven pleats: some broad and slack, some pinched tight.
  const pleat = Array.from({ length: 7 }, () => (r() - .5) * .09)
  const spread = Array.from({ length: 6 }, () => .2 + r() * r() * 2)
  const total = spread.reduce((a, b) => a + b)
  const knots = spread.reduce((all, s) => [...all, all[all.length - 1] + s / total], [0])
  if (sack.swag) for (let i = 0; i < across; i++) {
    // Only the two ends of the head are held, each crushed into a little bunch.
    const end = i < 5 ? 0 : i > across - 6 ? 1 : -1
    if (end < 0) continue
    // The left end of the cloth goes to whichever point is further left, so the piece is not crossed over.
    const [x, y] = (end === 1) === (sack.swag[0] > hx) ? sack.swag : [hx, hy]
    held.set(i, [x + ((end ? across - 1 - i : i) - 2) * (end ? -.006 : .006), y + (r() - .5) * .012, hz + (i % 2 ? .012 : -.004)])
  }
  else for (let i = 0; i < across; i++) {
    const u = i / (across - 1), k = Math.min(5, Math.floor(u * 6)), t = u * 6 - k
    held.set(i, [hx + (knots[k] * (1 - t) + knots[k + 1] * t - .5) * sack.gather + (r() - .5) * .008, hy - Math.abs(u - .5) * .045 + (r() - .5) * .012,
      hz + pleat[k] * (1 - t) + pleat[k + 1] * t])
  }
  if (sack.hitch) {
    const [u, v, x, y] = sack.hitch
    const i = Math.round(u * (across - 1)), j = Math.round(v * (down - 1))
    for (const k of [0, 1]) held.set((j + k) * across + i, [x, y - k * .014, hz + .012])
  }
  for (let n = 0; n < count; n++) {
    p[n * 3] = hx + flat[n * 3]
    p[n * 3 + 1] = hy + flat[n * 3 + 1]
    p[n * 3 + 2] = hz + flat[n * 3 + 2] * 1.5 + (r() - .5) * .01
  }
  was.set(p)
  const links: [number, number, number, number][] = []
  const link = (a: number, b: number, stiff: number) =>
    links.push([a, b, Math.hypot(flat[a * 3] - flat[b * 3], flat[a * 3 + 1] - flat[b * 3 + 1], flat[a * 3 + 2] - flat[b * 3 + 2]), stiff])
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const n = j * across + i
    if (i + 1 < across) link(n, n + 1, 1)
    if (j + 1 < down) link(n, n + across, 1)
    if (i + 1 < across && j + 1 < down) { link(n, n + across + 1, .5); link(n + 1, n + across, .5) }
    if (i + 2 < across) link(n, n + 2, sack.hessian ? .22 : .1)
    if (j + 2 < down) link(n, n + across * 2, sack.hessian ? .18 : .08)
  }
  // Flat lists, so the many passes below stay quick while the lane loads.
  const ends = Int32Array.from(links.flatMap(([a, b]) => [a * 3, b * 3]))
  const rests = Float32Array.from(links, l => l[2]), stiffs = Float32Array.from(links, l => l[3])
  const pins = [...held]
  const steps = 90
  for (let step = 0; step < steps; step++) {
    for (let n = 0; n < count * 3; n++) {
      const move = (p[n] - was[n]) * .9
      was[n] = p[n]
      p[n] += move - (n % 3 === 1 ? .0042 : 0)
    }
    // The hook draws its points in over the first part of the fall.
    const pull = Math.min(1, (step + 1) / 24)
    for (let round = 0; round < 5; round++) {
      for (const [n, to] of pins) for (let a = 0; a < 3; a++) p[n * 3 + a] += (to[a] - p[n * 3 + a]) * pull
      for (let l = 0; l < rests.length; l++) {
        const a = ends[l * 2], b = ends[l * 2 + 1], rest = rests[l]
        const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2]
        const far = Math.sqrt(x * x + y * y + z * z) || 1e-6
        // A thread pulls hard when stretched and gives when it is slack.
        const k = (far - rest) / far * .5 * stiffs[l] * (far < rest ? .7 : 1)
        p[a] += x * k; p[a + 1] += y * k; p[a + 2] += z * k
        p[b] -= x * k; p[b + 1] -= y * k; p[b + 2] -= z * k
      }
    }
    // The cloth's weight drags on what is caught, so it is drawn home again: nothing slips off its hook.
    for (const [n, to] of pins) for (let a = 0; a < 3; a++) p[n * 3 + a] += (to[a] - p[n * 3 + a]) * pull
    for (let n = 0; n < count * 3; n += 3) {
      const least = behind(p[n], p[n + 1])
      if (p[n + 2] < least) p[n + 2] = least
    }
  }
  return p
}

// What the fall alone leaves too straight. Stiff old jute keeps the buckles it dried in, running across the hang,
// and a foot corner can stay folded over. Cloth is only ever moved out from what is behind it, or clamped to it.
function set(p: Float32Array, sack: Sack, behind: Behind, seed: number) {
  const r = random(seed)
  const { wide, long } = sack
  const buckles = Array.from({ length: 8 }, (_, k) => ({
    u: r(), v: .2 + (k + r()) / 8 * .75, turn: (r() - .5) * 1.5, reach: .05 + r() * .11,
    half: .011 + r() * .014, high: (.011 + r() * .014) * (sack.hessian ? 1 : .65)
  }))
  // Creases dragged out from the hook, fanning unevenly and dying at different heights.
  const drags = Array.from({ length: 6 }, (_, k) => ({
    angle: -.62 + (k + .2 + r() * .6) / 6 * 1.24, half: .05 + r() * .07, from: .02 + r() * .2, to: .35 + r() * .55,
    bend: (r() - .5) * .5, high: .008 + r() * .014
  }))
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const u = i / (across - 1), v = j / (down - 1), n = (j * across + i) * 3
    let out = 0, drop = 0
    const angle = Math.atan2((u - .5) * wide, v * long + .12)
    for (const d of drags) {
      const span = (v - d.from) / (d.to - d.from)
      if (span <= 0 || span >= 1) continue
      const off = angle - d.angle - d.bend * (span - .5) ** 2
      out += d.high * Math.sin(span * Math.PI) * Math.exp(-((off / d.half) ** 2))
    }
    for (const b of buckles) {
      const dx = (u - b.u) * wide, dy = (b.v - v) * long
      const along = dx * Math.cos(b.turn) + dy * Math.sin(b.turn), off = dy * Math.cos(b.turn) - dx * Math.sin(b.turn)
      const fade = Math.exp(-((along / b.reach) ** 2))
      // A ridge with a soft back and a shorter face under it.
      const ridge = Math.exp(-((off / (b.half * (off < 0 ? .65 : 1.25))) ** 2)) * fade
      out += b.high * ridge
      drop += b.high * ridge * .6
    }
    // The head stays as the hook has it.
    const free = Math.min(1, Math.max(0, (v - .1) / .2))
    p[n] += Math.sin(v * 9 + u * 3 + seed) * .007 * free
    p[n + 1] += drop * free
    p[n + 2] = Math.max(behind(p[n], p[n + 1]), p[n + 2] + out * free)
  }
  if (!sack.turned) return p
  // Everything below a slanting line across the corner is laid back over the piece, mirrored in that line.
  const was = p.slice(), size = Math.min(wide * .55, long * .3)
  const at = (a: number, b: number, k: number) => {
    const i = Math.min(across - 1.001, Math.max(0, a / wide * (across - 1))), j = Math.min(down - 1.001, Math.max(0, (1 - b / long) * (down - 1)))
    const x = Math.floor(i), y = Math.floor(j), s = i - x, t = j - y
    const q = (dx: number, dy: number) => was[((y + dy) * across + x + dx) * 3 + k]
    return (q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t
  }
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const u = i / (across - 1), v = j / (down - 1), n = (j * across + i) * 3
    // Distances in from the turned side and up from the foot.
    const a = (sack.turned < 0 ? u : 1 - u) * wide, b = (1 - v) * long, past = size - a - b
    if (past <= 0) continue
    const a2 = size - b, b2 = size - a, col = sack.turned < 0 ? a2 : wide - a2
    p[n] = at(col, b2, 0)
    p[n + 1] = at(col, b2, 1)
    p[n + 2] = at(col, b2, 2) + .006 + Math.min(.014, past * .12)
  }
  return p
}

// The space already taken, in centimetre squares, so a later piece lies over an earlier one.
function stack(behind: Behind) {
  // The grid wraps every four metres, far wider than any one hook's load.
  const cell = .01, side = 400, taken = new Float32Array(side * side)
  const wrap = (n: number) => (n % side + side) % side
  const key = (i: number, j: number) => wrap(j) * side + wrap(i)
  const at: Behind = (x, y) => Math.max(behind(x, y), taken[key(Math.round(x / cell), Math.round(y / cell))] || 0)
  const add = (geometry: T.BufferGeometry) => {
    const p = geometry.attributes.position, index = geometry.index!
    const fresh = new Map<number, number>()
    for (let f = 0; f < index.count; f += 3) {
      const [a, b, c] = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, index.getX(f + k)))
      for (let s = 0; s <= 4; s++) for (let t = 0; s + t <= 4; t++) {
        const x = a.x + (b.x - a.x) * s / 4 + (c.x - a.x) * t / 4
        const y = a.y + (b.y - a.y) * s / 4 + (c.y - a.y) * t / 4
        const z = a.z + (b.z - a.z) * s / 4 + (c.z - a.z) * t / 4 + .01
        const i = Math.round(x / cell), j = Math.round(y / cell)
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const k = key(i + di, j + dj)
          if (z > (fresh.get(k) ?? 0)) fresh.set(k, z)
        }
      }
    }
    for (const [k, z] of fresh) if (z > taken[k]) taken[k] = z
  }
  return { at, add }
}

// Jute or cotton woven by the thread, with slubs, old stains, a darned patch and a hem worn to a fringe.
function weave({ tone, hessian, wide, long }: Sack, seed: number) {
  const r = random(seed), w = 512, h = Math.min(1024, Math.round(512 * long / wide / 64) * 64)
  return canvasMap(w, h, c => {
    c.fillStyle = tone; c.fillRect(0, 0, w, h)
    const pitch = hessian ? 5 : 3
    // Over and under, thread by thread, each one a shade and a thickness of its own.
    for (const upright of [true, false]) {
      const runs = upright ? w : h, length = upright ? h : w
      for (let a = 0, n = 0; a < runs; a += pitch, n++) {
        const thick = pitch * (.45 + r() * .35), shade = r()
        for (let b = (n % 2) * pitch; b < length; b += pitch * 2) {
          c.fillStyle = shade < .5 ? `rgba(34,22,10,${.14 + r() * .24})` : `rgba(240,218,170,${.08 + r() * .2})`
          if (upright) c.fillRect(a + (r() - .5), b, thick, pitch * 1.3)
          else c.fillRect(b, a + (r() - .5), pitch * 1.3, thick)
        }
      }
    }
    // The dark of the holes in an open weave.
    if (hessian) for (let y = 0; y < h; y += pitch) for (let x = 0; x < w; x += pitch) {
      if (r() < .45) { c.fillStyle = `rgba(16,10,4,${.2 + r() * .4})`; c.fillRect(x + pitch - 1.5, y + pitch - 1.5, 1.5, 1.5) }
    }
    // Slubs: a lump of thicker yarn here and there.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 2 ? 'rgba(232,212,166,.4)' : 'rgba(46,30,14,.45)'
      const x = r() * w, y = r() * h, l = 6 + r() * 22
      c.fillRect(x, y, i % 3 ? l : 3, i % 3 ? 3 : l)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, R = 14 + r() * r() * 150, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(44,30,16,.42)', 'rgba(214,200,166,.16)', 'rgba(22,18,12,.34)'][i % 3]); g.addColorStop(1, 'rgba(70,52,30,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Creases pressed in from being balled up: a dark trough beside a rubbed pale ridge, which the relief follows.
    for (let i = 0; i < 26; i++) {
      let x = r() * w, y = r() * h, turn = (r() - .5) * 2.6
      const path = [[x, y]]
      for (let k = 0; k < 5; k++) path.push([x += Math.sin(turn += (r() - .5) * .7) * 22, y += Math.cos(turn) * 22])
      for (const [shift, tone, thick] of [[0, 'rgba(22,13,5,.34)', 5], [5, 'rgba(244,222,176,.2)', 4]] as const) {
        c.strokeStyle = tone; c.lineWidth = thick; c.lineCap = 'round'; c.beginPath()
        for (const [a, b] of path) c.lineTo(a + shift, b)
        c.stroke()
      }
    }
    // A patch, stitched on round its edge.
    const px = w * (.18 + r() * .4), py = h * (.42 + r() * .25), pw = w * .26, ph = h * .11
    c.save(); c.translate(px, py); c.rotate((r() - .5) * .3)
    c.fillStyle = 'rgba(40,30,20,.3)'; c.fillRect(0, 0, pw, ph)
    c.strokeStyle = 'rgba(28,18,8,.75)'; c.lineWidth = 3; c.setLineDash([9, 8]); c.strokeRect(7, 7, pw - 14, ph - 14)
    c.restore()
    // Dirt taken up at the foot, and the turned hem along each side.
    const foot = c.createLinearGradient(0, h * .62, 0, h)
    foot.addColorStop(0, 'rgba(28,20,10,0)'); foot.addColorStop(1, 'rgba(28,20,10,.55)')
    c.fillStyle = foot; c.fillRect(0, h * .62, w, h * .38)
    // Frayed away at the foot, and worn through in a few places.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    // Slits between the trailing threads, each narrowing to nothing.
    for (let x = 0; x < w; x += 4 + r() * 6) {
      const deep = 3 + r() * r() * 34, half = 1 + r() * 2.5
      c.beginPath(); c.moveTo(x - half, h); c.lineTo(x + (r() - .5) * 4, h - deep); c.lineTo(x + half, h); c.fill()
    }
    // The cut sides have unravelled too: a wandering, ragged line with a bite out here and there.
    for (const edge of [0, w]) {
      const inward = edge ? -1 : 1, phase = r() * 7
      c.beginPath(); c.moveTo(edge - inward * 4, 0)
      for (let y = 0; y < h; y += 3 + r() * 6) {
        const deep = 4 + Math.sin(y * .021 + phase) * 3 + r() * r() * 9 + (r() < .03 ? 13 : 0)
        c.lineTo(edge + inward * deep, y)
      }
      c.lineTo(edge - inward * 4, h); c.fill()
    }
    for (let i = 0; i < 5; i++) {
      const x = 40 + r() * (w - 80), y = h * (.3 + r() * .65)
      c.beginPath()
      for (let a = 0; a < 9; a++) { const d = 3 + r() * r() * 14; c.lineTo(x + Math.cos(a * .7) * d, y + Math.sin(a * .7) * d * .7) }
      c.fill()
    }
    c.globalCompositeOperation = 'source-over'
  })
}

function sheet(points: Float32Array) {
  const uv: number[] = [], index: number[] = []
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) uv.push(i / (across - 1), 1 - j / (down - 1))
  for (let j = 0; j + 1 < down; j++) for (let i = 0; i + 1 < across; i++) {
    const a = j * across + i, b = a + across
    index.push(a, b, a + 1, a + 1, b, b + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

const tube = (points: T.Vector3[], radius: number, parts: number) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points), parts, radius, 5)

// The threads that have come loose at the foot.
function trim(points: Float32Array, r: () => number) {
  const at = (i: number, j: number) => new T.Vector3().fromArray(points, (j * across + i) * 3)
  const parts: T.BufferGeometry[] = []
  for (let n = 0; n < 34; n++) {
    const from = at(Math.floor(r() * across), down - 2), long = .018 + r() * r() * .08
    parts.push(tube([from, from.clone().add(new T.Vector3((r() - .5) * .022, -long * .55, .002)),
      from.clone().add(new T.Vector3((r() - .5) * .036, -long, .001))], .0004 + r() * .0006, 6))
  }
  return mergeGeometries(parts)
}

// The head of the piece, wrung into a twist where it is jammed over the hook: a thick, creased roll that sags
// between its ends and swallows the cut edge.
// A free, swagged edge only turns over on itself, so it is given a much slimmer twist.
function roll(points: Float32Array, r: () => number, thick: number) {
  const head = Array.from({ length: 8 }, (_, k) => {
    // Midway between the cut edge and the first row under it, so the twist covers both.
    const i = Math.round(k / 7 * (across - 1))
    const at = new T.Vector3().fromArray(points, i * 3).lerp(new T.Vector3().fromArray(points, (across + i) * 3), .5)
    at.y += (r() - .5) * .014
    return at
  })
  const curve = new T.CatmullRomCurve3(head), parts = 72, round = 22
  const geometry = new T.TubeGeometry(curve, parts, .018 * thick, round)
  const at = geometry.attributes.position, normal = geometry.attributes.normal
  const phase = r() * 7
  for (let i = 0; i < at.count; i++) {
    const s = Math.floor(i / (round + 1)) / parts, a = i % (round + 1) / round * Math.PI * 2
    // Folds spiral round the twist, and both ends draw down to nothing.
    const fold = Math.sin(a * 3 + s * 13 + phase) * .0032 + Math.sin(a * 5 - s * 23 + phase * 2) * .0012
    const thin = -.012 * (1 - Math.min(1, Math.sin(Math.PI * s) * 2.2))
    const out = (fold + thin) * thick
    at.setXYZ(i, at.getX(i) + normal.getX(i) * out, at.getY(i) + normal.getY(i) * out, at.getZ(i) + Math.max(-.004, normal.getZ(i) * out))
  }
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * .3 + .3, .93 - uv.getX(i) * .4)
  geometry.computeVertexNormals()
  return geometry
}

// Pieces are hung in the order given, each over the ones before it.
export function drapedSacking(o: T.Object3D, sacks: readonly Sack[], behind: Behind, seed = 61) {
  const room = stack(behind)
  sacks.forEach((sack, n) => {
    const points = set(fall(sack, room.at, seed + n * 17), sack, room.at, seed + n * 29), geometry = sheet(points)
    room.add(geometry)
    const map = weave(sack, seed + n)
    const cloth = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: sack.hessian ? 2.4 : 1.4,
      roughness: .97, side: T.DoubleSide, alphaTest: .5 }))
    const thread = new T.Mesh(trim(points, random(seed + n + 100)),
      new T.MeshStandardMaterial({ color: new T.Color(sack.tone).multiplyScalar(.5), roughness: 1 }))
    o.add(cloth, new T.Mesh(roll(points, random(seed + n + 200), sack.swag ? .22 : .72), cloth.material), thread)
  })
}
