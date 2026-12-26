import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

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
  // Open hessian weave, or closer cloth.
  hessian?: boolean
}

// How far out from the wall the cloth must stay at x, y.
export type Behind = (x: number, y: number) => number

const across = 22, down = 34

// The flat piece as cut: no edge quite straight, the hem lower at one corner than the other.
function cut({ wide, long }: Sack, r: () => number) {
  const phase = [r() * 7, r() * 7, r() * 7, r() * 7], slant = (r() - .5) * .22
  const flat = new Float32Array(across * down * 2)
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const u = i / (across - 1), v = j / (down - 1)
    const side = Math.sin(v * 7 + phase[0]) * .045 + Math.sin(v * 17 + phase[1]) * .02
    const hem = v ** 4 * (slant * (u - .5) + Math.sin(u * 8 + phase[2]) * .035 + Math.sin(u * 21 + phase[3]) * .016)
    flat[(j * across + i) * 2] = (u - .5 + side * (u - .5) * 2) * wide
    flat[(j * across + i) * 2 + 1] = -(v + hem) * long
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
  // Crushed into the hook in uneven pleats.
  const pleat = Array.from({ length: 7 }, () => (r() - .5) * .07)
  for (let i = 0; i < across; i++) {
    const u = i / (across - 1), k = Math.min(5, Math.floor(u * 6)), t = u * 6 - k
    held.set(i, [hx + (u - .5) * sack.gather + (r() - .5) * .008, hy - Math.abs(u - .5) * .045 + (r() - .5) * .012,
      hz + pleat[k] * (1 - t) + pleat[k + 1] * t])
  }
  if (sack.hitch) {
    const [u, v, x, y] = sack.hitch
    const i = Math.round(u * (across - 1)), j = Math.round(v * (down - 1))
    for (const k of [0, 1]) held.set((j + k) * across + i, [x, y - k * .014, hz + .012])
  }
  for (let n = 0; n < count; n++) {
    p[n * 3] = hx + flat[n * 2]
    p[n * 3 + 1] = hy + flat[n * 2 + 1]
    p[n * 3 + 2] = hz + (r() - .5) * .025
  }
  was.set(p)
  const links: [number, number, number, number][] = []
  const link = (a: number, b: number, stiff: number) =>
    links.push([a, b, Math.hypot(flat[a * 2] - flat[b * 2], flat[a * 2 + 1] - flat[b * 2 + 1]), stiff])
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
    for (let n = 0; n < count * 3; n += 3) {
      const least = behind(p[n], p[n + 1])
      if (p[n + 2] < least) p[n + 2] = least
    }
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
        const z = a.z + (b.z - a.z) * s / 4 + (c.z - a.z) * t / 4 + .007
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
    c.fillStyle = 'rgba(40,26,12,.35)'; c.fillRect(0, 0, 14, h); c.fillRect(w - 14, 0, 14, h)
    c.fillStyle = 'rgba(224,204,160,.45)'
    for (let y = 0; y < h; y += 13) { c.fillRect(11 + r() * 2, y, 2, 7); c.fillRect(w - 14 + r() * 2, y, 2, 7) }
    // Frayed away at the foot, and worn through in a few places.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (let x = 0; x < w; x += 4 + r() * 5) c.fillRect(x, h - (3 + r() * r() * 34), 2 + r() * 4, 40)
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

// The rolled hem down both sides and the threads that have come loose at the foot.
function trim(points: Float32Array, r: () => number) {
  const at = (i: number, j: number) => new T.Vector3().fromArray(points, (j * across + i) * 3)
  const parts = [0, across - 1].map(i => tube(Array.from({ length: down - 1 }, (_, j) => at(i, j)), .0017, down * 2))
  for (let n = 0; n < 24; n++) {
    const from = at(Math.floor(r() * across), down - 2), long = .022 + r() * r() * .075
    parts.push(tube([from, from.clone().add(new T.Vector3((r() - .5) * .016, -long * .55, .002)),
      from.clone().add(new T.Vector3((r() - .5) * .028, -long, .001))], .0005 + r() * .0006, 6))
  }
  return mergeGeometries(parts)
}

// The head of the piece, rolled and crumpled where it lies over the hook.
function roll(points: Float32Array, r: () => number) {
  const head = Array.from({ length: 8 }, (_, k) => new T.Vector3().fromArray(points, (across + Math.round(k / 7 * (across - 1))) * 3))
  const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(head), 36, .011, 10)
  const at = geometry.attributes.position, normal = geometry.attributes.normal
  const phase = r() * 7
  for (let i = 0; i < at.count; i++) {
    const lump = Math.sin(at.getX(i) * 170 + phase) * Math.sin(at.getY(i) * 230 + at.getZ(i) * 190) * .0024
    at.setXYZ(i, at.getX(i) + normal.getX(i) * lump, at.getY(i) + normal.getY(i) * lump, at.getZ(i) + normal.getZ(i) * lump)
  }
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * .14 + .3, .93 - uv.getX(i) * .3)
  geometry.computeVertexNormals()
  return geometry
}

// Pieces are hung in the order given, each over the ones before it.
export function drapedSacking(o: T.Object3D, sacks: readonly Sack[], behind: Behind, seed = 61) {
  const room = stack(behind)
  sacks.forEach((sack, n) => {
    const points = fall(sack, room.at, seed + n * 17), geometry = sheet(points)
    room.add(geometry)
    const map = weave(sack, seed + n)
    const cloth = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: sack.hessian ? 2.4 : 1.4,
      roughness: .97, side: T.DoubleSide, alphaTest: .5 }))
    const thread = new T.Mesh(trim(points, random(seed + n + 100)),
      new T.MeshStandardMaterial({ color: new T.Color(sack.tone).multiplyScalar(.5), roughness: 1 }))
    o.add(cloth, new T.Mesh(roll(points, random(seed + n + 200)), cloth.material), thread)
  })
}
