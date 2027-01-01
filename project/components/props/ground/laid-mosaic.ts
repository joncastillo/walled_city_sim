import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lightGraphics } from '../../../../engine/quality'

// An old glazed mosaic as hands set it and years left it (after P22), in real relief: each tile has its own rounded
// edge, seat and tilt. Sheets of tiles lie out of line with each other, a crack splits the tiles it crosses, some are
// lost to the mortar, one place is made good with odd tiles and another with cement. Metres. X runs from the front
// edge (-deep / 2) to the back (deep / 2), Z across. The bed is at y = 0. `bed` draws the mortar under the tiles
// on a canvas whose left edge is the front and whose top is -Z.

export type MosaicPlan = {
  deep: number, wide: number, seed: number
  front: number, back: number // bare strips left at the front (a nosing) and the back (a sill)
}

const tones = ['#c2bda8', '#aaac9c', '#cbc3aa', '#8b958f', '#a38e6e', '#687a8e', '#54281f', '#2e353a']
const pitch = .0322

// Smooth value noise, 0 to 1.
const hash = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n) }
function noise(x: number, z: number) {
  const i = Math.floor(x), k = Math.floor(z), ease = (t: number) => t * t * (3 - 2 * t), a = ease(x - i), b = ease(z - k)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}

// Where the damage lies, shared by the tiles and the bed under them.
function damage({ deep, wide, front, back }: MosaicPlan) {
  // The crack wanders from the front edge to the back.
  // Join the same fracture points on the mortar and on each row of tiles.
  const from = -deep / 2 + front
  const run = deep - front - back, step = run / Math.max(1, Math.floor(run / pitch))
  const joint = (i: number) => from + i * step
  const segment = (path: (x: number) => number) => (x: number) => {
    const row = (x - from) / step, i = Math.floor(row)
    return T.MathUtils.lerp(path(joint(i)), path(joint(i + 1)), row - i)
  }
  const crack = segment(x => -wide * .085 + x * .2 + (noise(x * 14, 3) - .5) * .07 + (noise(x * 55, 9) - .5) * .018)
  const start = joint(Math.round((-deep * .06 - from) / step))
  const branch = segment(x => -(x - start) * .7 + noise(x * 40, 17) * .022 + noise(x * 140, 23) * .007)
  const fork = (x: number) => crack(start) + branch(x) - branch(start)
  const forked = (x: number) => x >= start && x < start + deep * .3
  const ragged = (x: number, z: number, at: [number, number], far: number, seed: number) =>
    Math.hypot(x - at[0], z - at[1]) < far * (.55 + .9 * noise(x * 28 + seed, z * 28 - seed))
  const lost = (x: number, z: number) => ragged(x, z, [deep * .12, -wide * .24], .075, 4)
  const odd = (x: number, z: number) => ragged(x, z, [-deep * .14, wide * .23], .11, 17)
  const mendAt: [number, number] = [deep * .2, -wide * .37]
  const mendEdge = (a: number) => .068 * (.7 + .6 * noise(Math.cos(a) * 2.4 + 5, Math.sin(a) * 2.4 + 5))
  return { crack, fork, forked, lost, odd, mendAt, mendEdge }
}

// Feet go in from the lane a little off the middle; dirt packs at the ends and the back.
const trodden = (z: number, wide: number) => Math.max(0, 1 - Math.abs(z - wide * .05) / (wide * .3))
function filth(x: number, z: number, { deep, wide }: MosaicPlan) {
  const ends = Math.max(0, 1 - (wide / 2 - Math.abs(z)) / .2), back = Math.max(0, 1 - (deep / 2 - x) / .24)
  const cloud = Math.max(0, noise(x * 9 + 2, z * 9) * .65 + noise(x * 31, z * 31) * .35 - .47) * 1.5
  // Spills that dried where they lay, darkest at the rim, and black spots of spat-out gum.
  const rough = (noise(x * 45, z * 45) - .5) * .5 + (noise(x * 130, z * 130) - .5) * .2
  const spill = ([[-.1, -.12, .16, .3], [.13, .17, .11, .38], [-.17, .34, .09, .3]] as const).reduce((most, [u, v, far, dark]) => {
    const d = Math.hypot(x - u * deep / .68, z - v * wide / 2) / far + rough
    return d < 1 ? Math.max(most, dark * (.45 + .55 * d ** 4)) : most
  }, 0)
  const gum = hash(Math.floor(x / .09), Math.floor(z / .09) + 40)
  const spot = gum < .16 && Math.hypot(x - (Math.floor(x / .09) + .25 + gum * 3) * .09, z - (Math.floor(z / .09) + .5) * .09) < .006 + gum * .05 + rough * .004 ? .6 : 0
  return Math.min(.82, ends * ends * .65 + back * back * .6 + cloud * (1 - trodden(z, wide) * .6) + spill + spot)
}

type Point = [number, number]

// The part of a convex outline where nx * x + nz * z is no more than `limit`.
function clip(outline: Point[], nx: number, nz: number, limit: number) {
  const out: Point[] = [], over = ([x, z]: Point) => limit - nx * x - nz * z
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length], p = over(a), q = over(b)
    if (p >= 0) out.push(a)
    if (p >= 0 !== q >= 0) out.push([a[0] + (b[0] - a[0]) * p / (p - q), a[1] + (b[1] - a[1]) * p / (p - q)])
  }
  return out
}

type Fragment = { outline: Point[], high: number, edge?: (x: number, z: number) => number }

// Fit the cut to the crack where it enters and leaves this tile. Leave chipped edges at different heights.
function splitTile(piece: Fragment, path: (x: number) => number, width: number, x: number) {
  const { outline, high, edge } = piece
  const left = Math.min(...outline.map(p => p[0])), right = Math.max(...outline.map(p => p[0]))
  if (right - left < .0005) return []
  const at = path(left), slope = (path(right) - at) / (right - left)
  const distance = (px: number, pz: number) => pz - at - slope * (px - left)
  const offsets = outline.map(([px, pz]) => distance(px, pz))
  if (Math.min(...offsets) > width || Math.max(...offsets) < -width) return [piece]
  const parts: Fragment[] = []
  for (const side of [-1, 1]) {
    const gap = width * (.45 + 1.1 * noise(x * 23 + side, 4))
    const shape = clip(outline, side * slope, -side, side * (slope * left - at) - gap)
    if (shape.length < 3) continue
    parts.push({
      outline: shape,
      high: side > 0 ? high : Math.max(.001, high * .5),
      edge: (px, pz) => Math.max(edge?.(px, pz) ?? 0, (1 - (side * distance(px, pz) - gap) / .0028) * .8)
    })
  }
  return parts
}

// One tile or piece of one: a skirt down into the joint, a rounded glazed arris and a top that is not quite level.
function tile(outline: Point[], high: number, tilt: Point, colour: T.Color, grime: number, seed: number, broken?: (x: number, z: number) => number) {
  const n = outline.length, cx = outline.reduce((s, p) => s + p[0], 0) / n, cz = outline.reduce((s, p) => s + p[1], 0) / n
  // Rings from the joint inward: how far in (metres), how high (share of the tile), how much dirt sticks.
  const rings = lightGraphics ? [[0, .15, .7], [.0009, 1, .1]] : [[0, .15, .8], [.00025, .7, .45], [.0009, .95, .12], [.0024, 1, 0]]
  const position: number[] = [], colours: number[] = [], index: number[] = [], dirt = new T.Color('#2f2a1c'), biscuit = new T.Color('#d8c9a2'), c = new T.Color()
  // Sample a different part of the glaze per tile. Broken halves keep the same scratches.
  const uv: number[] = [], u = hash(seed, 41), v = hash(seed, 43)
  const push = (x: number, z: number, share: number, stain: number) => {
    uv.push(x / .16 + u, z / .16 + v)
    // Crushed glaze falls away at the fracture. Keep its lip above the bed
    // even on narrow splinters that lean towards the low side.
    const chip = broken?.(x, z) ?? 0
    const level = Math.max(.0002, high + (x - cx) * tilt[0] + (z - cz) * tilt[1])
    const loss = chip * (.18 + .52 * noise(x * 230, z * 230))
    position.push(x, .0004 + level * share * (1 - loss), z)
    c.copy(colour).lerp(dirt, Math.min(.92, stain + grime * (.7 + .6 * noise(x * 160 + seed, z * 160))))
    c.multiplyScalar(.9 + .2 * noise(x * 90, z * 90 + seed))
    // Where the glaze has broken away the pale body shows, dusty rather than clean.
    if (chip) {
      c.lerp(biscuit, chip * (.45 + .55 * noise(x * 420, z * 420)))
      c.lerp(dirt, chip * (1 - share * .78))
    }
    colours.push(c.r, c.g, c.b)
  }
  for (const [inset, share, stain] of rings) for (const [x, z] of outline) {
    const far = Math.hypot(x - cx, z - cz), k = far ? Math.max(.2, 1 - inset * 1.3 / far) : 1
    push(cx + (x - cx) * k, cz + (z - cz) * k, share, stain)
  }
  push(cx, cz, 1, 0)
  for (let ring = 0; ring < rings.length - 1; ring++) for (let i = 0; i < n; i++) {
    const a = ring * n + i, b = ring * n + (i + 1) % n
    index.push(a, a + n, b, b, a + n, b + n)
  }
  const top = (rings.length - 1) * n
  for (let i = 0; i < n; i++) index.push(top + i, rings.length * n, top + (i + 1) % n)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function laidMosaic(plan: MosaicPlan) {
  const { deep, wide, seed, front, back } = plan, r = random(seed), harm = damage(plan)
  const from = -deep / 2 + front, cols = Math.floor((deep - front - back) / pitch), rows = Math.floor((wide - .004) / pitch)
  const dx = (deep - front - back) / cols, dz = (wide - .004) / rows
  // Set every tile first, so each can then be trimmed where it would ride over a neighbour.
  const set = []
  for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
    // Each pasted sheet of tiles sits a little off from the next, and turns a little.
    const sheet = Math.floor(i / 9) * 7 + Math.floor((k + 4) / 9) * 3
    const sx = (i % 9 - 4) * dx, sz = ((k + 4) % 9 - 4) * dz, turn = (hash(sheet, 2) - .5) * .05
    // The setter's lines wander. A line bends as a whole, so its joints stay open.
    const gx = from + (i + .5) * dx, gz = -wide / 2 + .002 + (k + .5) * dz
    const x = gx + (noise(gz * 5.5, 1) - .5) * .024 + (hash(sheet, 5) - .5) * .0046 - sz * turn + (r() - .5) * .0022
    const z = gz + (noise(gx * 7, 6) - .5) * .02 + (hash(sheet, 8) - .5) * .0046 + sx * turn + (r() - .5) * .0022
    // Local settlement pulls short runs off the setter's line beside the split.
    const drift = Math.max(0, 1 - Math.abs(z - harm.crack(x)) / .11)
    const shift = drift * (noise(x * 19, z * 12) - .5)
    set.push({ i, k, sheet, turn: turn + shift * .32, x: x + shift * .009, z: z + shift * .018 })
  }
  const glazed: T.BufferGeometry[] = [], scuffed: T.BufferGeometry[] = [], mortar: T.BufferGeometry[] = []
  for (const { i, k, sheet, turn, x, z } of set) {
    const patch = harm.odd(x, z), mend = Math.atan2(z - harm.mendAt[1], x - harm.mendAt[0])
    const roll = r(), pick = r(), twisted = r() < .035
    const yaw = turn + (r() - .5) * (patch ? .26 : twisted ? .2 : .06), half = .0138 + r() * .0011
    // The bed has settled unevenly, so whole runs of tiles stand proud of or below their neighbours.
    const shade = r(), high = .0017 + noise(x * 11, z * 11) * .0016 + r() * .0006
    const tilt: Point = [(r() - .5) * .09, (r() - .5) * .09], broken = r()
    if (Math.hypot(x - harm.mendAt[0], z - harm.mendAt[1]) < harm.mendEdge(mend) + .02) continue
    const gone = harm.lost(x, z) || roll < .012
    // Mostly pale, a scatter of dark ones. The odd tiles are whatever came to hand.
    const colour = new T.Color(patch ? ['#8a4434', '#96573e', '#743429', '#8a4434', '#b0a68b', '#5d7268'][Math.floor(pick * 6)]
      : tones[Math.floor(pick * (shade < .86 ? 5 : 8))]).multiplyScalar(.74 + r() * .3)
    // One sheet came from a different firing than the next.
    colour.multiplyScalar(.9 + hash(sheet, 11) * .18)
    // Glaze crazed and stained brown in clouds; scoured pale where the feet go.
    colour.lerp(new T.Color('#6b5530'), Math.max(0, noise(x * 13, z * 13 + 8) - .42) * 1.1)
    colour.lerp(new T.Color('#d4cdb6'), trodden(z, wide) * noise(x * 40, z * 40) * .3)
    const size = patch ? half * .93 : half, clipped = .0009 + r() * .001
    const cos = Math.cos(yaw), sin = Math.sin(yaw)
    // A square with its corners eased; now and then one corner is knocked right off.
    const knocked = broken < .08 ? Math.floor(broken * 50) : -1
    let outline: Point[] = []
    for (const [q, [u, v]] of ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).entries()) {
      const bite = q === knocked ? .008 + r() * .007 : clipped
      // Order the two points of each corner so the outline runs one way round.
      const along: Point = [u * (size - bite), v * size], across: Point = [u * size, v * (size - bite)]
      for (const [a, b] of q % 2 ? [along, across] : [across, along]) {
        outline.push([x + a * cos - b * sin, z + a * sin + b * cos])
      }
    }
    // Trim against the bed without folding the corner bevels back over the face.
    outline = clip(clip(outline, -1, 0, -from), 1, 0, deep / 2 - back)
    outline = clip(clip(outline, 0, -1, wide / 2 - .002), 0, 1, wide / 2 - .002)
    // Both of a crowded pair stop short of the line half way between them.
    for (const other of set) {
      const ox = other.x - x, oz = other.z - z, far = Math.hypot(ox, oz)
      if (!far || far > pitch * 1.5) continue
      outline = clip(outline, ox / far, oz / far, (ox * x + oz * z) / far + far / 2 - .0005)
    }
    // Tiles at the edges are cut to fit; a sliver is left to the mortar.
    const span = (axis: 0 | 1) => Math.max(...outline.map(p => p[axis])) - Math.min(...outline.map(p => p[axis]))
    if (outline.length < 3 || span(0) < .007 || span(1) < .007) continue
    const grime = filth(x, z, plan)
    if (gone) {
      // A lifted tile leaves its print in the mortar. Where the bed broke out too, nothing is left.
      if (noise(x * 37, z * 37) < .62) mortar.push(tile(outline, .0006 + r() * .0005, tilt.map(t => t * .3) as Point,
        new T.Color('#7d735c').multiplyScalar(.7 + r() * .4), grime * .8, i * 61 + k))
      continue
    }
    const worn = r() < trodden(z, wide) * .75 + grime * .5
    let pieces: Fragment[] = [{ outline, high }]
    pieces = splitTile(pieces[0], harm.crack, .0023, x)
    // Both cuts can pass through the same tile at the fork.
    if (harm.forked(x)) pieces = pieces.flatMap(piece => splitTile(piece, harm.fork, .0012, x))
    const batch = worn ? scuffed : glazed
    for (const piece of pieces) batch.push(tile(piece.outline, piece.high, tilt, colour, grime, i * 61 + k, piece.edge))
  }
  const g = new T.Group(), glaze = glazeWear(seed)
  for (const [parts, roughness] of [[glazed, .2], [scuffed, .52], [mortar, .9]] as const) {
    if (!parts.length) continue
    const finish = parts === mortar ? {} : { ...glaze, roughness: roughness * 1.45 }
    const material = new T.MeshStandardMaterial({ vertexColors: true, color: '#e6e4d8', roughness, ...finish })
    const m = new T.Mesh(mergeGeometries(parts), material)
    m.receiveShadow = true
    g.add(m)
  }
  g.add(cementMend(plan))
  g.traverse(o => { o.userData.excludeFromBake = true })
  return g
}

// Pits catch dirt and scatter the reflection. Fine scuffs run in the direction of travel.
function glazeWear(seed: number) {
  const size = lightGraphics ? 192 : 384
  const surface = (rough: boolean) => canvasMap(size, size, c => {
    const r = random(seed + 71)
    c.scale(size / 384, size / 384)
    c.fillStyle = rough ? '#969696' : '#faf9f7'
    c.fillRect(0, 0, 384, 384)
    for (let i = 0; i < 2300; i++) {
      const x = r() * 384, y = r() * 384, cloud = i < 180
      const radius = cloud ? 4 + r() * 24 : .35 + r() ** 4 * 1.8
      c.globalAlpha = cloud ? .04 + r() * .09 : .12 + r() * .55
      c.fillStyle = rough ? '#ffffff' : cloud ? '#856d48' : '#422e17'
      c.beginPath()
      c.arc(x, y, radius, 0, Math.PI * 2)
      c.fill()
    }
    // Fine parallel cuts left by grit under a sliding sole. The same paths
    // interrupt the specular reflection and catch dirt in the colour map.
    for (let i = 0; i < 85; i++) {
      const x = r() * 384, y = r() * 384, length = 6 + r() ** 2 * 58, slope = (r() - .5) * .6
      c.strokeStyle = rough ? '#fff' : '#72624d'
      for (let k = 0; k < 5; k++) {
        const start = r() * length * .5, end = start + length * (.25 + r() * .75)
        const offset = y + r() * 9
        c.lineWidth = .35 + r() * .7
        c.globalAlpha = (.1 + r() * .32) * (rough ? 1.6 : .65)
        c.beginPath()
        c.moveTo(x + start, offset + slope * start)
        c.lineTo(x + end, offset + slope * end + r() - .5)
        c.stroke()
      }
    }
    c.lineWidth = 1
    for (let i = 0; i < 110; i++) {
      const x = r() * 384, y = r() * 384
      c.strokeStyle = rough ? '#fff' : '#897b67'
      c.globalAlpha = .12 + r() * .36
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 32, y + (r() - .5) * 14)
      c.stroke()
    }
  })
  const map = surface(false), roughnessMap = surface(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return { map, roughnessMap, bumpMap: map, bumpScale: .28 }
}

// Cement trowelled into a hole and left proud: a ragged edge feathering down to the bed, a lumpy gritty face.
function cementMend(plan: MosaicPlan) {
  const { mendAt, mendEdge } = damage(plan), around = lightGraphics ? 44 : 96, rings = lightGraphics ? 9 : 22
  const position: number[] = [], colours: number[] = [], index: number[] = [], c = new T.Color()
  for (let j = 0; j <= rings; j++) for (let i = 0; i < around; i++) {
    const a = i / around * Math.PI * 2, share = j / rings, far = mendEdge(a) * Math.max(.02, share)
    const x = T.MathUtils.clamp(mendAt[0] + Math.cos(a) * far, -plan.deep / 2 + plan.front, plan.deep / 2 - plan.back)
    const z = T.MathUtils.clamp(mendAt[1] + Math.sin(a) * far, -plan.wide / 2 + .002, plan.wide / 2 - .002)
    const lumps = noise(x * 70, z * 70) * .6 + noise(x * 260, z * 260) * .4
    // The trowel dragged the grit one way, and left pinholes.
    const drag = noise((x + z) * 190, (x - z) * 28), grain = hash(Math.round(x * 900), Math.round(z * 900))
    position.push(x, .0004 + (1 - share ** 3) * (.002 + lumps * .0015 + drag * .0009 - (grain < .07 ? .0009 : 0)), z)
    c.set('#6d675a').multiplyScalar(.4 + lumps * .7 + drag * .35 + (grain - .5) * .5 - filth(x, z, plan) * .4 - (grain < .07 ? .3 : 0))
    // Its thin edge has gone brown with what the mop leaves against it.
    c.lerp(new T.Color('#3b3220'), share ** 4 * .7)
    colours.push(c.r, c.g, c.b)
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < around; i++) {
    const a = j * around + i, b = j * around + (i + 1) % around
    index.push(a, b, a + around, b, b + around, a + around)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 }))
  m.receiveShadow = true
  return m
}

// The mortar under the tiles, seen in the joints, the crack and where tiles are gone; and the cast stone of the front
// strip, under the nosing's ribs.
export function mosaicBed(c: CanvasRenderingContext2D, w: number, h: number, plan: MosaicPlan) {
  const { deep, wide, seed, front } = plan, r = random(seed + 1), { crack, fork, forked } = damage(plan)
  const px = (x: number) => (x + deep / 2) / deep * w, py = (z: number) => (z + wide / 2) / wide * h
  c.fillStyle = '#625b48'; c.fillRect(0, 0, w, h)
  c.fillStyle = '#8f8a7b'; c.fillRect(0, 0, front / deep * w, h)
  // Sand in the mix.
  for (let i = 0; i < w * h / 14; i++) {
    c.fillStyle = r() < .55 ? `rgba(30,25,14,${.15 + r() * .4})` : `rgba(178,168,142,${.1 + r() * .35})`
    const s = .7 + r() * r() * 2.6
    c.fillRect(r() * w, r() * h, s, s)
  }
  // Dirt packed where the mop and the feet do not reach, as on the tiles.
  for (let x = -deep / 2; x < deep / 2; x += .012) for (let z = -wide / 2; z < wide / 2; z += .012) {
    c.fillStyle = `rgba(24,19,9,${filth(x + .006, z + .006, plan) * .7})`
    c.fillRect(px(x), py(z), px(x + .012) - px(x) + .5, py(z + .012) - py(z) + .5)
  }
  // Black dirt lies in the grooves between the nosing's ribs.
  for (const at of [.0185, .0318, .045, .058]) for (let z = -wide / 2; z < wide / 2; z += .01) {
    c.fillStyle = `rgba(22,18,9,${.35 + noise(z * 23, at * 900) * .55})`
    c.fillRect(px(-deep / 2 + at - .0028), py(z), .0056 / deep * w, .0105 / wide * h)
  }
  c.lineJoin = c.lineCap = 'round'
  // Crushed mortar lies pale along the break; its depth is black.
  for (const [colour, broad] of [['#554532', 1.8], ['#120e08', 1]] as const) for (const [path, size] of [[crack, 1], [fork, .45]] as const) {
    c.strokeStyle = colour
    for (let x = -deep / 2 + front; x < deep / 2; x += .008) {
      if (path === fork && !forked(x)) continue
      c.lineWidth = (.0032 + noise(x * 40, 1) * .0048) * size * broad / wide * h
      c.beginPath(); c.moveTo(px(x), py(path(x))); c.lineTo(px(x + .009), py(path(x + .009))); c.stroke()
    }
  }
}
