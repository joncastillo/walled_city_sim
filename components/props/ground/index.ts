import * as T from 'three'
import { lightGraphics } from '../../../engine/quality'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Reusable ground pieces: wet slab, gutter, cover, stair landing, broken slabs, puddles, litter and the
// overhead grille that catches rubbish.
// Each builder returns a group centred on its own origin, floor at y = 0, length along Z. Nothing here
// knows where it goes in a map. Studied from the P22, blue lane and rubbish lane photographs.

type Rand = () => number
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15
const smooth = T.MathUtils.smoothstep

function dots(base: string, tones: string[], seed: number, n: number, max = 6) {
  return canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < n; i++) {
      c.fillStyle = tones[i % tones.length]
      c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() * r() * max, 0, 7); c.fill()
    }
  })
}

// Grit as a height map, for the broken glints on wet concrete.
function grit(seed: number, repeat: number) {
  const map = dots('#808080', ['rgba(60,60,60,.45)', 'rgba(190,190,190,.4)'], seed, 2200, 6)
  map.colorSpace = T.NoColorSpace
  map.repeat.setScalar(repeat)
  return map
}

// One material per look, so a placed piece merges into few draw calls.
const stones = new Map<string, T.MeshStandardMaterial>()
const stone = (colour: string, roughness: number, seed: number) => {
  const key = [colour, roughness, seed].join()
  let made = stones.get(key)
  if (!made) stones.set(key, made = new T.MeshStandardMaterial({
    color: colour, roughness, metalness: .08, bumpMap: grit(seed, 2), bumpScale: .7,
    map: dots('#b6b2a8', ['#8d887c', '#d6d2c6', '#6f6b60', '#a39d8d'], seed + 1, 2600) }))
  return made
}

const water = () => new T.MeshStandardMaterial({ color: '#0b0d0d', roughness: .025, metalness: .35, transparent: true, depthWrite: false, opacity: .82 })

// What standing water mirrors in a dim alley: the sky slot overhead and smears of lamps and lit doorways.
// MeshStandardMaterial turns this into its own environment map.
let lamps: T.Texture | undefined
export function lampSmears() {
  if (lamps) return lamps
  lamps = canvasMap(512, 256, c => {
    const r = random(91)
    c.fillStyle = '#0d1416'; c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#9fc0c8'; c.fillRect(0, 0, 512, 34)
    for (let i = 0; i < 46; i++) {
      c.fillStyle = i % 3 ? 'rgba(150,190,196,.75)' : 'rgba(255,196,128,.85)'
      c.fillRect(r() * 512, 42 + r() * 78, 5 + r() * 22, 4 + r() * 26)
    }
  })
  lamps.mapping = T.EquirectangularReflectionMapping
  return lamps
}

// Standing water with a ragged edge that fades into the wet ground round it. Where the scene has no
// reflections of its own, `glint` above 0 makes the water mirror lamp smears at that strength.
export function puddle(wide: number, long: number, seed: number, glint = 0) {
  const g = new T.Group()
  const sheet = water()
  if (glint) { sheet.envMap = lampSmears(); sheet.envMapIntensity = glint }
  sheet.alphaMap = canvasMap(256, 256, c => {
    const img = c.createImageData(256, 256)
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const dx = x / 128 - 1, dy = y / 128 - 1
      const far = Math.hypot(dx, dy) + (fbm(x / 34 + seed, y / 34) - .5) * .9
      const v = 255 * (1 - smooth(far, .66, .8)) * (.82 + .18 * smooth(noise(x / 9, y / 9 + seed), .2, .6))
      img.data.set([v, v, v, 255], (y * 256 + x) * 4)
    }
    c.putImageData(img, 0, 0)
  })
  sheet.alphaMap.colorSpace = T.NoColorSpace
  const m = new T.Mesh(new T.PlaneGeometry(wide, long), sheet)
  m.rotation.x = -Math.PI / 2; m.position.y = .004
  g.add(m)
  return g
}

// Poured concrete worn lumpy and wet. Pale humps stand out of dark water-logged hollows.
// hole(x, z) returns 0 where a gutter or cover needs the slab cut away.
export type SlabLook = { metal?: number, grain?: number, glare?: number, joints?: number[], res?: number, dark?: string, mid?: string, pale?: string, gloss?: [number, number], dry?: (x: number, z: number) => number }
export function wetSlab(wide: number, long: number, seed: number, hole: (x: number, z: number) => number = () => 1, look: SlabLook = {}) {
  const g = new T.Group()
  const res = look.res ?? 80, geo = new T.PlaneGeometry(wide, long, Math.round(wide * res), Math.round(long * res))
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, colour: number[] = []
  const dark = new T.Color(look.dark ?? '#1d1e1f'), mid = new T.Color(look.mid ?? '#403f3c'), pale = new T.Color(look.pale ?? '#6b6860'), c = new T.Color()
  const [shine, matte] = look.gloss ?? [.1, .55], dry = look.dry ?? (() => 0)
  // Cracked joints where one pour meets the next: a wandering dark groove across the slab.
  const jointAt = (x: number, z: number) => (look.joints ?? []).reduce((most, at) =>
    Math.max(most, (1 - smooth(Math.abs(z - at - (fbm(x * 4 + at, at) - .5) * .26 - (noise(x * 17, at) - .5) * .05), .004, .018)) * smooth(noise(x * 3.1 + at * 5, at), .34, .52)), 0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const rough = Math.max(smooth(Math.abs(x), wide * .28, wide * .48), smooth(z, long / 2 - .75, long / 2 - .4))
    const body = smooth(fbm(x * 2.3 + seed, z * 1.5) + rough * .12, .4, .56)
    const crumbs = noise(x * 41 + 3, z * 41), bumps = noise(x * 15, z * 15 + seed), open = hole(x, z)
    const stain = smooth(fbm(x * 5.5 + 11, z * 4.2 + seed), .5, .62)
    p.setY(i, -jointAt(x, z) * .012 + open * (.004 + body * (.008 + bumps * bumps * .016 * (.35 + rough) + crumbs * .004 * (.4 + rough))) - (1 - open) * .03)
    c.copy(dark).lerp(mid, body).lerp(pale, smooth(fbm(x * 3.7, z * 2.4 + seed) * .85 + crumbs * .15, .55, .72) * body)
    c.multiplyScalar(1 - .45 * stain * (1 - dry(x, z))).lerp(pale, dry(x, z) * (.6 + .4 * crumbs))
    // Fine aggregate: pale chips and dark pores.
    const chip = noise(x * 90 + seed, z * 90)
    c.multiplyScalar(chip > .78 ? 1.55 : chip < .2 ? .6 : 1).multiplyScalar(1 - .6 * jointAt(x, z))
    colour.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  // Gloss follows the water: mirror-like in hollows, broken on the humps.
  const gloss = canvasMap(256, 1024, ctx => {
    const img = ctx.createImageData(256, 1024)
    for (let y = 0; y < 1024; y++) for (let x = 0; x < 256; x++) {
      const wx = (x / 256 - .5) * wide, wz = (y / 1024 - .5) * long
      const wet = 1 - smooth(fbm(wx * 1.6 + seed * 2, wz * 1.1) + (noise(wx * 23, wz * 23) - .5) * .25, .44, .6)
      // Water sheets down the middle and glares where the far light strikes it.
      const sheet = (look.glare ?? 0) * (1 - smooth(Math.abs(wx) / wide, .16, .36)) * smooth(fbm(wx * 3 + 9, wz * .9 + seed) + (noise(wx * 30, wz * 30) - .5) * .3, .38, .55)
      const v = 255 * T.MathUtils.lerp(T.MathUtils.lerp(T.MathUtils.lerp(matte, shine, wet), .03, sheet), .85, dry(wx, wz))
      img.data.set([v, v, v, 255], (y * 256 + x) * 4)
    }
    ctx.putImageData(img, 0, 0)
  })
  gloss.colorSpace = T.NoColorSpace
  const bump = grit(seed + 40, 1)
  bump.repeat.set(wide * 2.5, long * 2.5)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, roughnessMap: gloss, metalness: look.metal ?? .22, bumpMap: bump, bumpScale: look.grain ?? .6 }))
  m.receiveShadow = true
  g.add(m)
  return g
}

// A broken piece of concrete, faceted, flattened and sunk into the floor.
export function lump(w: number, h: number, d: number, seed: number, material: T.Material = stone('#77736a', .3, 5)) {
  const geo = mergeVertices(new T.IcosahedronGeometry(1, w > .1 ? (lightGraphics ? 5 : 10) : (lightGraphics ? 0 : 2)).deleteAttribute('normal').deleteAttribute('uv'))
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i)
    const k = .65 + .55 * fbm(a * 2.2 + seed * 3, c * 2.2 + b) + .14 * noise(a * 9 + seed, c * 9 - b * 7)
    p.setXYZ(i, a * k * w, Math.min(b, .3 + .25 * noise(a * 5, c * 5 + seed)) * k * h, c * k * d)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) * 3, p.getZ(i) * 3]).flat(), 2))
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, material)
  m.position.y = -.012
  m.rotation.y = seed % .6
  return m
}

// A shallow channel with a worn lip each side and a grey pipe lying in it. Cut the slab under it
// with gutterHole.
export const gutterHole = (at: (z: number) => number) => (x: number, z: number) => smooth(Math.abs(x - at(z)), .05, .085)
export function gutter(long: number, seed: number, sway = .012) {
  const g = new T.Group()
  const bed = new T.MeshStandardMaterial({ color: '#0a0b0a', roughness: .04, metalness: .3 })
  const lip = stone('#807b70', .22, seed)
  const run = (off: number, y: number, radius: number, flat: number, material: T.Material) => {
    const points = Array.from({ length: 13 }, (_, i) => new T.Vector3(off + sway * Math.sin(i * Math.PI / 3 + off * 40), 0, long / 2 - i * long / 12))
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(points), 80, radius, 9)
    geo.scale(1, flat, 1)
    const m = new T.Mesh(geo, material)
    m.position.y = y
    g.add(m)
  }
  run(0, -.022, .06, .2, bed)
  run(-.075, -.004, .028, .55, lip)
  run(.075, -.005, .025, .5, lip)
  rod(g, [-.006, .004, long * .28], [.012, -.002, -long * .2], .024, new T.MeshStandardMaterial({ color: '#6d7370', roughness: .22, metalness: .35 }))
  return g
}

// Round cast iron cover: two raised rims and rings of studs rubbed bright on top.
export function ironCover(radius = .24) {
  const g = new T.Group()
  // Rusted cast iron: brown bloom and silt over dark metal. Only the tops of the lugs are rubbed back to it.
  const rusted = canvasMap(512, 512, c => {
    const r = random(29)
    c.fillStyle = '#46423e'
    c.fillRect(0, 0, 512, 512)
    for (const [n, size, tones] of [[260, 34, ['112,66,36', '80,46,28', '42,36,32']], [2600, 6, ['150,86,42', '96,58,34', '22,20,18', '128,112,90']]] as const)
      for (let i = 0; i < n; i++) {
        const x = r() * 512, y = r() * 512, far = 2 + r() * r() * size, spot = c.createRadialGradient(x, y, 0, x, y, far)
        const tone = tones[Math.floor(r() * tones.length)]
        spot.addColorStop(0, `rgba(${tone},${.35 + r() * .55})`)
        spot.addColorStop(1, `rgba(${tone},0)`)
        c.fillStyle = spot
        c.fillRect(x - far, y - far, far * 2, far * 2)
      }
  })
  const iron = new T.MeshStandardMaterial({ map: rusted, color: '#c4bcb4', roughness: .42, metalness: .55, bumpMap: grit(7, 3), bumpScale: 2.5 })
  const worn = new T.MeshStandardMaterial({ color: '#4c4742', roughness: .3, metalness: .7, bumpMap: grit(7, 3), bumpScale: 1 })
  const k = radius / .235
  const add = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geo, material); m.position.set(x, y, z); g.add(m); return m
  }
  add(new T.CylinderGeometry(radius, radius, .02, 48), iron, 0, -.002, 0)
  for (const [at, tube] of [[.232, .012], [.212, .006]]) add(new T.TorusGeometry(at * k, tube, 7, 56), iron, 0, .01, 0).rotation.x = Math.PI / 2
  const r = random(17)
  // Two families of crescent ridges, back to back (P22): nested arcs struck from either side of the middle,
  // cut off short of the flange so that plain iron parts them above and below. Rubbed lugs glint on each.
  for (const side of [-1, 1]) for (const [i, far] of [.035, .068, .101, .134, .167, .2].entries()) {
    const cx = side * .012, x = (reach: number) => cx + side * reach, span = 1.08 - i * .03
    if (i === 5) continue
    const ridge = add(new T.TorusGeometry(far * k, .0075 * k, 5, 28, span * 2), iron, cx * k, .009, 0)
    ridge.rotation.set(-Math.PI / 2, 0, (side > 0 ? 0 : Math.PI) - span)
    const lugs = Math.round(far * span * 2 / .026)
    for (let j = 0; j <= lugs; j++) {
      const a = -span + j / lugs * span * 2
      if (r() < .15) continue
      const lug = add(new T.SphereGeometry(.0085 * k, 7, 4), r() < .75 ? worn : iron, x(Math.cos(a) * far) * k, .0145, Math.sin(a) * far * k)
      lug.scale.set(1.5, .5 + r() * .4, .7 + r() * .3)
      lug.rotation.y = -side * a
    }
  }
  // Smaller rubbed studs, unevenly, over the wedges left above and below.
  for (let i = 0; i < 70; i++) {
    const x = (r() - .5) * .2, z = (i % 2 ? 1 : -1) * (.05 + r() * .12)
    if (Math.hypot(x, z) > .175 || Math.abs(x) > Math.abs(z) * .75) continue
    add(new T.SphereGeometry(.0062 * k, 6, 4), r() < .45 ? worn : iron, x * k, .0105, z * k).scale.set(1.3, .6, .8)
  }
  for (const z of [-.02, .02]) add(new T.BoxGeometry(.05 * k, .008, .01 * k), worn, 0, .0095, z * k)
  // Bedded in the concrete: grit and crumbs packed against the rim and thrown over the flange.
  const bed = stone('#55524a', .42, 12), pale = stone('#77746a', .3, 14)
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, far = radius + .002 + r() * r() * .05 - (i % 7 === 0 ? .03 : 0), size = .004 + r() * r() * .017
    const crumb = lump(size, size * .7, size, 300 + i, i % 5 ? bed : pale)
    crumb.position.set(Math.cos(a) * far, .0015, Math.sin(a) * far)
    g.add(crumb)
  }
  // Bigger broken stones heaped wet along the near-left of the rim.
  for (let i = 0; i < 22; i++) {
    const a = 2.3 + r() * 2, far = radius + .03 + r() * .09, size = .02 + r() * r() * .04
    const rock = lump(size, size * .6, size * .7, 640 + i, i % 6 ? stone('#3c3a36', .2, 16) : bed)
    rock.position.set(Math.cos(a) * far, -.006, Math.sin(a) * far)
    g.add(rock)
  }
  // The seating frame the lid drops into, a silted joint between them.
  add(new T.TorusGeometry((radius + .024 * k), .0075 * k, 6, 72), iron, 0, .003, 0).rotation.x = Math.PI / 2
  add(new T.RingGeometry(radius + .002, radius + .02 * k, 72), new T.MeshStandardMaterial({ color: '#2a2218', roughness: .9 }), 0, .0045, 0).rotation.x = -Math.PI / 2
  // Two lifting slots in the flange: black holes with a bar across each, packed with mud.
  const hole = new T.MeshStandardMaterial({ color: '#060504', roughness: 1 })
  for (const a of [.5, .5 + Math.PI]) {
    const x = Math.cos(a) * radius * .9, z = Math.sin(a) * radius * .9, turn = -a + Math.PI / 2
    add(new T.BoxGeometry(.05 * k, .004, .022 * k), hole, x, .0142, z).rotation.y = turn
    add(new T.BoxGeometry(.006 * k, .006, .022 * k), worn, x, .0165, z).rotation.y = turn
    for (const end of [-1, 1]) add(new T.BoxGeometry(.007 * k, .007, .03 * k), iron, x + Math.cos(turn) * end * .028 * k, .015, z - Math.sin(turn) * end * .028 * k).rotation.y = turn
  }
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2; add(new T.SphereGeometry((.004 + r() * .006) * k, 5, 4), worn, Math.cos(a) * radius * .97, .017, Math.sin(a) * radius * .97).scale.set(1.6, .35, .8) }
  // Water lies between the ridges.
  const film = water(); film.opacity = .22; film.color.set('#3a2c1c')
  add(new T.CircleGeometry(radius * .84, 40), film, 0, .0092, 0).rotation.x = -Math.PI / 2
  return g
}

// The foot of a stair in a doorway, not part of the road (P22): a raised mosaic landing with a grooved
// stone nosing toward the lane, a dark sill, and the next mosaic tread behind. Origin on the floor at the
// middle of the front edge; the stair climbs toward +X and its width runs along Z.
// Pass full = false for the landing alone, without the sill and the tread above it.
// 'laid' draws the tiles as hands set them and years left them: sheets out of line with each other, no two tiles
// quite square, some lost to the mortar and a patch made good with whatever came to hand.
export function stairLanding(wide = 1.05, deep = .34, rise = .09, full = true, laid = false) {
  const g = new T.Group()
  const mosaic = (cols: number, rows: number, nosing: number, seed: number) => {
    const w = nosing + cols * 24, h = rows * 24
    return canvasMap(w, h, c => {
      const r = random(seed), tones = ['#b9b4a0', '#a3a595', '#c4bca4', '#86918d', '#9d886c', '#66788c', '#4a2420', '#2b3236']
      c.fillStyle = '#57523f'; c.fillRect(0, 0, w, h)
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        c.fillStyle = tones[Math.floor(r() * (r() < .84 ? 5 : 8))]
        if (!laid) { c.fillRect(nosing + x * 24 + 2 + r(), y * 24 + 2 + r(), 20, 20); continue }
        // Each pasted sheet of tiles sits a little off from the next, and wanders along its run.
        const sheet = Math.floor(x / 9) * 7 + Math.floor(y / 9) * 3
        const at = [nosing + x * 24 + 12 + 3.2 * Math.sin(sheet * 2.3) + 1.6 * Math.sin(y * .7 + sheet) + (r() - .5) * 3,
          y * 24 + 12 + 3.2 * Math.cos(sheet * 1.7) + 1.6 * Math.sin(x * .55 + sheet) + (r() - .5) * 3]
        const lost = r() < .022 || Math.hypot(x - cols * .62, (y - rows * .3) * 1.4) < 2.6 + r() * 1.2
        const patched = Math.hypot(x - cols * .3, y - rows * .72) < 3.4 + r()
        // A gap shows the cement bed, filled out to its neighbours.
        if (lost) { c.fillStyle = r() < .5 ? '#77705d' : '#645d4b'; c.fillRect(at[0] - 13, at[1] - 13, 26, 26); continue }
        if (patched) c.fillStyle = ['#7d4436', '#8e5a44', '#6f3c30'][Math.floor(r() * 3)]
        c.save()
        c.translate(at[0], at[1])
        c.rotate((r() - .5) * (patched ? .24 : .1))
        const half = 9 + r() * 1.6
        c.beginPath()
        // A corner knocked off here and there.
        const bite = r() < .12 ? 5 + r() * 7 : 0
        c.moveTo(-half + bite, -half); c.lineTo(half, -half); c.lineTo(half, half); c.lineTo(-half, half); c.lineTo(-half, -half + bite); c.closePath()
        c.fill()
        if (r() < .06) { c.strokeStyle = '#3c3627'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-half, (r() - .5) * half); c.lineTo(half, (r() - .5) * half); c.stroke() }
        c.restore()
      }
      if (nosing) {
        c.fillStyle = '#98958a'; c.fillRect(0, 0, nosing, h)
        for (const x of [8, 24, 40]) { c.fillStyle = '#2a2924'; c.fillRect(x, 0, 6, h); c.fillStyle = '#c6c3b6'; c.fillRect(x + 6, 0, 2, h) }
      }
      for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, far = 14 + r() * 46, soft = c.createRadialGradient(x, y, 0, x, y, far); soft.addColorStop(0, 'rgba(22,18,10,.55)'); soft.addColorStop(1, 'rgba(22,18,10,0)'); c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2) }
      for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(30,24,12,${.1 + r() * .35})`; c.beginPath(); c.arc(r() * w, r() * h, .5 + r() * r() * 9, 0, 7); c.fill() }
    })
  }
  const tiled = (face: T.Texture) => new T.MeshStandardMaterial({ map: face, color: '#e6e4d8', bumpMap: face, bumpScale: 1.5, roughness: .24, metalness: .08 })
  const body = stone('#55503f', .34, 31), rows = Math.round(wide / .032)
  const tread = (x: number, y: number, d: number, nosing: number, seed: number) => {
    box(g, [x + d / 2, y / 2 - .005, 0], [d, y, wide], body)
    const top = new T.Mesh(new T.PlaneGeometry(d, wide), tiled(mosaic(Math.round((d - (nosing ? .06 : 0)) / .032), rows, nosing, seed)))
    top.rotation.x = -Math.PI / 2; top.position.set(x + d / 2, y + .001, 0)
    g.add(top)
  }
  tread(0, rise, deep, 56, 211)
  if (!full) return g
  // The sill, worn round, and the tread above it.
  box(g, [deep + .06, rise + .035, 0], [.12, .08, wide + .06], stone('#4c4738', .3, 33))
  rod(g, [deep + .004, rise + .07, wide / 2], [deep + .004, rise + .07, -wide / 2], .016, body, 8)
  tread(deep + .12, rise + .17, .24, 0, 97)
  return g
}

// Push every point about by its own position, so shared edges stay closed.
function ragged(geo: T.BufferGeometry, seed: number, side: number, up: number) {
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    p.setXYZ(i, x + (fbm(x * 14 + seed, z * 14 + y * 30) - .5) * side * 2, y + (fbm(x * 11, z * 11 + seed) - .5) * up * 2, z + (fbm(z * 14 + 5, x * 14 + y * 30 + seed) - .5) * side * 2)
  }
  geo.computeVertexNormals()
}

// The thick broken lip where a floor slab steps down: one rounded, knobbed mass running along X.
export function ledge(long: number, high: number, deep: number, seed: number) {
  const geo = new T.BoxGeometry(long, high, deep, Math.round(long * 60), 8, Math.round(deep * 60))
  const p = geo.attributes.position, colour: number[] = []
  const tones = [new T.Color('#2e2c26'), new T.Color('#6a655a')], c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const top = y / high + .5, lean = z / deep * 2
    // Knobs on the face and top, and a soft shoulder at the front edge.
    const knob = (fbm(x * 6 + seed, z * 6 + y * 10) - .5) * .7
    const ends = Math.sqrt(Math.max(.04, 1 - Math.abs(2 * x / long) ** 6)), edge = Math.sqrt(Math.max(.1, 1 - Math.abs(lean) ** 4))
    p.setXYZ(i, x + knob * .03, top * (high + knob * high * 1.1) * ends * edge - .015, z * (.45 + .55 * ends) + (fbm(x * 7, y * 20 + seed) - .5) * .09 * (z > 0 ? 1 : .3))
    c.copy(tones[0]).lerp(tones[1], smooth(fbm(x * 6 + seed, z * 8), .38, .66) * top)
    const chip = noise(x * 80, z * 80 + y * 80)
    c.multiplyScalar(chip > .77 ? 1.5 : chip < .22 ? .6 : 1)
    colour.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  const g = new T.Group()
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .06, bumpMap: grit(seed, 3), bumpScale: .8 })))
  return g
}

// A broken concrete kerb: angular chunks bedded end to end along Z.
export function kerb(long: number, wide: number, high: number, seed: number) {
  const g = new T.Group(), r = random(seed)
  const mat = stone('#55534b', .34, seed), dim = stone('#34332d', .45, seed + 2)
  for (let z = -long / 2; z < long / 2;) {
    const d = .12 + r() * .22
    const geo = new T.BoxGeometry(wide * (.8 + r() * .35), high * (.7 + r() * .5), d, 8, 6, 8)
    ragged(geo, seed + z * 9, .022, .022)
    const m = new T.Mesh(geo, r() < .65 ? mat : dim)
    m.position.set((r() - .5) * wide * .2, high * .32, z + d / 2)
    m.rotation.set((r() - .5) * .12, (r() - .5) * .18, (r() - .5) * .14)
    g.add(m)
    z += d + .006
  }
  return g
}

// Trodden earth and old cement: matt, grainy and cracked, for the dry lanes.
export function earthFloor(wide: number, long: number, seed: number, tone = '#5a4a4c') {
  const geo = new T.PlaneGeometry(wide, long, Math.round(wide * 50), Math.round(long * 50))
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, colour: number[] = [], base = new T.Color(tone), c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), lumps = fbm(x * 5 + seed, z * 5)
    p.setY(i, .002 + lumps * .022 + noise(x * 30, z * 30) * .006)
    const chip = noise(x * 70 + seed, z * 70)
    c.copy(base).multiplyScalar(.35 + 1.3 * smooth(fbm(x * 1.7, z * 1.3 + seed), .28, .72))
    c.multiplyScalar(chip > .76 ? 1.6 : chip < .24 ? .55 : 1)
    colour.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  const skin = canvasMap(512, 512, k => {
    const r = random(seed)
    k.fillStyle = '#808080'; k.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) { const v = r() < .5 ? 50 : 205; k.fillStyle = `rgba(${v},${v},${v},.5)`; k.beginPath(); k.arc(r() * 512, r() * 512, .5 + r() * r() * 5, 0, 7); k.fill() }
    k.strokeStyle = '#0c0c0c'
    for (let i = 0; i < 26; i++) {
      let x = r() * 512, y = r() * 512
      k.lineWidth = 1.2 + r() * 3; k.beginPath(); k.moveTo(x, y)
      for (let s = 0; s < 11; s++) k.lineTo(x += (r() - .5) * 44, y += r() * 22)
      k.stroke()
    }
  })
  skin.colorSpace = T.NoColorSpace
  skin.repeat.set(wide / 1.6, long / 1.6)
  // The same cracks and pocks drawn dark, so they read where no light rakes across them.
  const cracks = canvasMap(512, 512, k => {
    k.drawImage(skin.image as HTMLCanvasElement, 0, 0)
    k.globalAlpha = .62; k.fillStyle = '#ffffff'; k.fillRect(0, 0, 512, 512); k.globalAlpha = 1
  })
  cracks.repeat.copy(skin.repeat)
  const g = new T.Group()
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, bumpMap: skin, bumpScale: 3.6, map: cracks })))
  return g
}

// A cast slab broken loose and sitting proud of the floor, ragged all round, wet on top.
export function brokenSlab(wide: number, long: number, high: number, seed: number, tone = '#77746b', skin = .2, grit_ = 1) {
  const g = new T.Group(), r = random(seed)
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const outline: T.Vector2[] = []
  corners.forEach(([x, y], i) => {
    const [nx, ny] = corners[(i + 1) % 4]
    for (let s = 0; s < 9; s++) {
      const t = s / 9, k = 1 - r() * (s === 0 ? .09 : .036)
      outline.push(new T.Vector2((x + (nx - x) * t) * wide / 2 * k, (y + (ny - y) * t) * long / 2 * k))
    }
  })
  const geo = new T.ExtrudeGeometry(new T.Shape(outline), { depth: high, bevelEnabled: true, bevelThickness: .009, bevelSize: .012, bevelOffset: -.012, bevelSegments: 2 })
  geo.rotateX(-Math.PI / 2)
  ragged(geo, seed, .02, .007)
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 1.4)
  const m = new T.Mesh(geo, [stone(tone, skin, seed + 3), stone('#45423c', .5, seed + 5)])
  m.position.y = -.01
  g.add(m)
  // Grit and black wet silt packed into the joint round the slab.
  const silt = gatherer(), pebble = new T.TetrahedronGeometry(1)
  for (let i = 0; i < Math.round((wide + long) * 130 * grit_); i++) {
    const side = Math.floor(r() * 4), t = r() - .5, out = 1 + (r() - .5) * .14
    const s = .008 + r() * r() * .03
    silt.add(pebble, new T.Vector3(side < 2 ? (side ? .5 : -.5) * wide * out : t * wide, .004 + r() * high * .35, side < 2 ? t * long : (side === 2 ? .5 : -.5) * long * out),
      new T.Euler(r(), r() * 6, r()), new T.Vector3(s, s * .45, s), r() < .7 ? '#14141a' : '#4a4852')
  }
  g.add(silt.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .14, metalness: .25 })))
  const pool = puddle(wide * .7, long * .62, seed)
  pool.position.set((r() - .5) * wide * .2, high + .002, (r() - .5) * long * .2)
  g.add(pool)
  return g
}

// Bright beads of water and grit that catch the light on a wet floor.
export function droplets(wide: number, long: number, count: number, seed: number) {
  const r = random(seed), mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ color: '#c9ccc8', roughness: .06, metalness: .85 }), count)
  const at = new T.Object3D()
  for (let i = 0; i < count; i++) {
    // Clustered where the water lies.
    let x = 0, z = 0
    for (let k = 0; k < 6; k++) { x = (r() - .5) * wide; z = (r() - .5) * long; if (fbm(x * 3 + seed, z * 2) > .54) break }
    const s = .0028 + r() * r() * .007
    at.position.set(x, .024 + r() * .006, z); at.scale.set(s, s * .4, s); at.rotation.y = r() * 6; at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
  }
  const g = new T.Group(); g.add(mesh)
  return g
}

// A crumpled carrier bag or wad of paper, standing proud of the floor.
export function wad(size: number, tint: string, seed: number, clear = false) {
  const geo = mergeVertices(new T.IcosahedronGeometry(size, lightGraphics ? 4 : 10).deleteAttribute('normal').deleteAttribute('uv')), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / size, y = p.getY(i) / size, z = p.getZ(i) / size
    const k = .55 + .8 * fbm(x * 2.4 + seed, z * 2.4 + y * 1.7) + .25 * noise(x * 6 + y * 5, z * 6 + seed)
    p.setXYZ(i, x * k * size * 1.35, Math.max(-.12, y * .3) * k * size + size * .1, z * k * size * 1.05)
  }
  geo.computeVertexNormals()
  const g = new T.Group()
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color: tint, roughness: clear ? .14 : .7, metalness: clear ? .1 : 0, transparent: clear, opacity: clear ? .62 : 1 })))
  return g
}

// Stamped drain mat: a pale plate punched with rows of raised slots, its holes dark with water.
export function drainMat(wide = .9, long = .55) {
  const cols = Math.round(wide / .075), rows = Math.round(long / .045)
  const face = canvasMap(512, 320, c => {
    const r = random(61), w = 512 / cols, h = 320 / rows
    c.fillStyle = '#b9b29c'; c.fillRect(0, 0, 512, 320)
    for (let x = 0; x < cols; x++) {
      c.fillStyle = 'rgba(40,32,20,.8)'; c.fillRect(x * w, 0, 7, 320)
      for (let y = 0; y < rows; y++) {
        c.fillStyle = '#e1dbc4'; c.fillRect((x + .32) * w, (y + .14) * h, w * .4, h * .7)
        c.fillStyle = '#17140e'; c.fillRect((x + .39) * w, (y + .26) * h, w * .24, h * .44)
      }
    }
    for (let i = 0; i < 6; i++) { const x = r() * 512, y = r() * 320, far = 40 + r() * 80, wet = c.createRadialGradient(x, y, 0, x, y, far); wet.addColorStop(0, 'rgba(30,22,10,.55)'); wet.addColorStop(1, 'rgba(30,22,10,0)'); c.fillStyle = wet; c.fillRect(x - far, y - far, far * 2, far * 2) }
    for (let i = 0; i < 1100; i++) { c.fillStyle = `rgba(52,38,18,${.08 + r() * .3})`; c.beginPath(); c.arc(r() * 512, r() * 320, .5 + r() * r() * 14, 0, 7); c.fill() }
  })
  const g = new T.Group()
  const m = new T.Mesh(new T.PlaneGeometry(wide, long), new T.MeshStandardMaterial({ map: face, bumpMap: face, bumpScale: 3, roughness: .32, metalness: .2 }))
  m.rotation.x = -Math.PI / 2; m.position.y = .014
  g.add(m)
  // A raised stud stands in every cell and catches the light (P26). Merged, so it batches as one mesh.
  const studs: T.BufferGeometry[] = [], stud = new T.CylinderGeometry(.55, .9, 1, 8), cw = wide / cols, ch = long / rows
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++)
    {
    // Some studs are worn low or gone.
    const wear = hash(x * 7.3, y * 3.1)
    if (wear < .09) continue
    studs.push(stud.clone().scale(cw * (.16 + wear * .08), .004 + wear * .008, ch * (.24 + wear * .1)).translate((x + .82) * cw - wide / 2, .018, (y + .5) * ch - long / 2))
  }
  g.add(new T.Mesh(mergeGeometries(studs), new T.MeshStandardMaterial({ color: '#cfc8b0', roughness: .24, metalness: .3 })))
  return g
}

// A wire grille stretched over a courtyard to catch what the flats above throw out (P32). Origin at the
// courtyard floor; the mesh hangs at `high` between beams that run wall to wall along X. It sags between
// them, carries clumped rubbish with gaps the light gets through, and drips rags and film underneath.
export function rubbishGrille(wide: number, long: number, high: number, seed: number, clear: (x: number, z: number) => number = () => 0) {
  const g = new T.Group(), r = random(seed), span = long / Math.max(1, Math.round(long / .9))
  const yAt = (x: number, z: number) => {
    const t = ((z + long / 2) / span) % 1
    return high - .11 * Math.sin(Math.PI * t) * (1 - (2 * x / wide) ** 2) + (noise(x * 3 + seed, z * 3) - .5) * .035
  }
  const iron = new T.MeshStandardMaterial({ color: '#45423d', roughness: .42, metalness: .75, bumpMap: grit(seed, 4), bumpScale: 1 })
  const at = new T.Object3D(), along = new T.Vector3(1, 0, 0), way = new T.Vector3()
  const instanced = (geo: T.BufferGeometry, material: T.Material, count: number, place: (i: number, mesh: T.InstancedMesh) => void) => {
    const mesh = new T.InstancedMesh(geo, material, count)
    for (let i = 0; i < count; i++) { at.rotation.set(0, 0, 0); at.scale.set(1, 1, 1); place(i, mesh); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix) }
    g.add(mesh)
  }
  // Each wire is short straight pieces laid along the sag.
  const mesh = (cell: number, alongX: boolean) => {
    const across = Math.round((alongX ? long : wide) / cell), steps = Math.round((alongX ? wide : long) / cell)
    const step = (alongX ? wide : long) / steps
    instanced(new T.BoxGeometry(1, .008, .008), iron, (across + 1) * steps, i => {
      const line = -(alongX ? long : wide) / 2 + Math.floor(i / steps) * (alongX ? long : wide) / across
      const from = -(alongX ? wide : long) / 2 + (i % steps) * step, to = from + step
      const p = alongX ? [from, line] : [line, from], q = alongX ? [to, line] : [line, to]
      const py = yAt(p[0], p[1]), qy = yAt(q[0], q[1])
      way.set(q[0] - p[0], qy - py, q[1] - p[1])
      at.position.set((p[0] + q[0]) / 2, (py + qy) / 2, (p[1] + q[1]) / 2)
      at.scale.x = way.length() * 1.04
      at.quaternion.setFromUnitVectors(along, way.normalize())
    })
  }
  mesh(.062, true); mesh(.062, false)
  // Every few wires a heavier flat bar, rubbed bright on top.
  const bright = new T.MeshStandardMaterial({ color: '#8d8f8c', roughness: .28, metalness: .85 })
  for (let x = -wide / 2; x <= wide / 2; x += .248) for (let k = 0; k < 14; k++) {
    const z = -long / 2 + (k + .5) * long / 14
    box(g, [x, yAt(x, z) + .006, z], [.012, .006, long / 14 * 1.02], bright)
  }
  // Angle-iron beams, edge rails and the struts that carry them off the walls.
  for (let z = -long / 2; z <= long / 2 + .01; z += span) {
    box(g, [0, high - .035, z], [wide + .08, .055, .045], iron)
    for (const s of [-1, 1]) {
      rod(g, [s * wide / 2, high - .5, z], [s * (wide / 2 - .42), high - .06, z], .018, iron, 8)
      box(g, [s * (wide / 2 + .02), high - .3, z], [.03, .5, .06], iron)
    }
  }
  for (const x of [-wide / 2, wide / 2]) box(g, [x, high - .02, 0], [.045, .05, long], iron)

  // Rubbish: a few crumpled shapes repeated in many colours, heaped where it has caught.
  const tints = ['#a8a396', '#6f695e', '#c4c0b4', '#4a3d30', '#5e241f', '#353f4e', '#7e6c6e', '#4f573f', '#8a7026', '#26231f', '#6b5940', '#8f8a7c']
  const skin = new T.MeshStandardMaterial({ roughness: .68, side: T.DoubleSide, map: dots('#d8d4ca', ['rgba(80,60,30,.35)', 'rgba(20,16,10,.3)', 'rgba(255,255,255,.45)', 'rgba(130,40,30,.3)'], seed + 9, 520, 7) })
  const crumple = (flat: number, s: number) => {
    const geo = new T.PlaneGeometry(1, 1, 7, 7)
    geo.rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      p.setXYZ(i, x * (.6 + .8 * noise(x * 3 + s, z * 3)), (noise(x * 4 + s, z * 4) - .5) * flat, z * (.6 + .8 * noise(x * 3, z * 3 + s)))
    }
    geo.computeVertexNormals()
    return geo
  }
  const spot = () => {
    let x = 0, z = 0
    for (let k = 0; k < 12; k++) { x = (r() - .5) * (wide - .12); z = (r() - .5) * (long - .12); if (fbm(x * 1.5 + seed, z * 1.5) > .5 && r() > clear(x, z)) break }
    return [x, z, smooth(fbm(x * 1.5 + seed, z * 1.5), .5, .74)] as const
  }
  const area = wide * long
  for (const [flat, each, size, rise] of [[.16, 34, .15, 1], [.5, 30, .11, 1.2], [.9, 16, .09, 1.5], [.06, 14, .24, .5]]) {
    instanced(crumple(flat, flat * 37), skin, Math.round(area * each), (i, m) => {
      const [x, z, heap] = spot(), s = size * (.5 + r())
      at.position.set(x, yAt(x, z) + .012 + r() * r() * .2 * heap * rise, z)
      at.scale.setScalar(s)
      at.rotation.set((r() - .5) * .9, r() * 6.3, (r() - .5) * .9)
      m.setColorAt(i, new T.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(.72))
    })
  }
  // Rags and torn film caught in the wires and hanging below.
  const strip = new T.PlaneGeometry(1, 1, 3, 9)
  const p = strip.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - .5, x = p.getX(i)
    p.setXYZ(i, x * (1 + y * .7) + (noise(y * 7, x * 3) - .5) * .5, y, (noise(y * 5 + 3, x * 4) - .5) * .35)
  }
  strip.computeVertexNormals()
  instanced(strip, skin, Math.round(area * 7), (i, m) => {
    const [x, z] = spot(), long_ = .07 + r() * r() * .5
    at.position.set(x, yAt(x, z), z)
    at.scale.set(.025 + r() * .09, long_, .1)
    at.rotation.y = r() * 6.3
    m.setColorAt(i, new T.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(.7))
  })
  // The bigger things: boards, tins, bottles.
  const wood = new T.MeshStandardMaterial({ color: '#5a3a24', roughness: .75 })
  for (let i = 0; i < Math.round(area * 1.2); i++) {
    const [x, z] = spot()
    const plank = box(g, [x, yAt(x, z) + .07 + r() * .08, z], [.25 + r() * .45, .02, .05 + r() * .14], wood)
    plank.rotation.set((r() - .5) * .25, r() * 6.3, (r() - .5) * .25)
  }
  for (let i = 0; i < Math.round(area * 3); i++) {
    const [x, z] = spot(), thing = scrap(i % 2 ? 'bottle' : 'can', seed * 7 + i)
    thing.position.set(x, yAt(x, z) + .04 + r() * .06, z); thing.rotation.y = r() * 6.3
    g.add(thing)
  }
  return g
}

// A loose white wire shelf out of a fridge or cooker, lying flat.
export function wireShelf(wide = .42, long = .34) {
  const g = new T.Group()
  const paint = new T.MeshStandardMaterial({ color: '#c9c8bf', roughness: .34, metalness: .35 })
  for (let i = 0; i <= 14; i++) { const x = -wide / 2 + i * wide / 14; rod(g, [x, .012, -long / 2], [x, .012, long / 2], .0033, paint, 6) }
  for (const z of [-long / 2, 0, long / 2]) rod(g, [-wide / 2, .012, z], [wide / 2, .012, z], .007, paint, 8)
  for (const x of [-wide / 2, wide / 2]) rod(g, [x, .012, -long / 2], [x, .012, long / 2], .007, paint, 8)
  return g
}

// ---- Litter. Invented wrappers and papers; no real brand or copied print. ----

function sheet(w: number, d: number, crush: number, material: T.Material, r: Rand, cuts = 8) {
  const geo = new T.PlaneGeometry(w, d, cuts, cuts)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, s = r() * 40
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const fold = Math.abs(noise(x * 26 + s, z * 26) - .5) * 2, big = smooth(noise(x * 13, z * 13 + s), .3, .8)
    p.setXYZ(i, x * (.66 + .6 * noise(x * 31 + s, z * 31)), .004 + (fold * .6 + big * .9) * crush, z * (.66 + .6 * noise(x * 29, z * 29 + s)))
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

let skins: Record<'paper' | 'wrapper' | 'film' | 'card', T.Material[]> | undefined
function litterSkins() {
  if (skins) return skins
  const printed = (base: string, ink: string, band: string, seed: number) => new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .42, map: canvasMap(128, 96, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 128, 96)
    c.fillStyle = band; c.fillRect(0, 8 + r() * 14, 128, 18 + r() * 16)
    c.fillStyle = ink
    for (let i = 0; i < 26; i++) c.fillRect(8 + r() * 108, 50 + r() * 38, 3 + r() * 16, 2 + r() * 3)
    c.beginPath(); c.arc(34 + r() * 60, 28, 10 + r() * 8, 0, 7); c.fill()
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(40,30,18,.22)'; c.fillRect(r() * 128, r() * 96, 1 + r() * 6, 1 + r() * 4) }
  }) })
  const plain = (color: string, roughness: number, opacity = 1) => new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
  return skins = {
    paper: [plain('#beb292', .78), plain('#94805c', .82), plain('#c8c2ae', .68), plain('#6f6048', .86)].map((m, i) => {
      // Creases, print too faded to read, and brown water stains; flat facets catch the light like crushed paper.
    m.flatShading = true
    m.map = canvasMap(256, 192, c => {
      const r = random(40 + i)
      c.fillStyle = '#e8e4da'; c.fillRect(0, 0, 256, 192)
      for (let k = 0; k < 7; k++) {
        const x = r() * 256, y = r() * 192, far = 14 + r() * 60, stain = c.createRadialGradient(x, y, far * .6, x, y, far)
        stain.addColorStop(0, 'rgba(110,84,44,.34)'); stain.addColorStop(1, 'rgba(110,84,44,0)')
        c.fillStyle = stain; c.fillRect(x - far, y - far, far * 2, far * 2)
      }
      c.fillStyle = 'rgba(46,40,34,.42)'
      for (let row = 0; row < 11; row++) for (let x = 20; x < 230; x += 8 + r() * 30) c.fillRect(x, 24 + row * 13, 6 + r() * 22, 3)
      for (let k = 0; k < 40; k++) {
        c.strokeStyle = k % 2 ? 'rgba(70,56,36,.35)' : 'rgba(255,255,250,.55)'; c.lineWidth = 1 + r() * 2
        const x = r() * 256, y = r() * 192
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 70); c.stroke()
      }
      for (let k = 0; k < 500; k++) { c.fillStyle = 'rgba(30,22,12,.4)'; c.fillRect(r() * 256, r() * 192, 1 + r() * 3, 1 + r() * 2) }
    })
      return m
    }),
    wrapper: [printed('#d8b62c', '#8c2318', '#f1e3a0', 3), printed('#e4e0d2', '#27507c', '#b23a2a', 5), printed('#5f8a3c', '#f0ead0', '#d8c24a', 8), printed('#a93a63', '#f3dfe6', '#6f2a52', 13)],
    film: [plain('#b9bdbd', .14, .8), plain('#a88f90', .16, .85), plain('#d6d3c8', .34)],
    card: [plain('#6e5335', .85), plain('#85694a', .8)],
  }
}

// An empty carton, flaps sprung, lying where it was dropped.
export function carton(size: number, seed: number) {
  const g = new T.Group(), r = random(seed), skin = new T.MeshStandardMaterial({ color: ['#6e5335', '#85694a', '#57432c'][seed % 3], roughness: .85, side: T.DoubleSide,
    map: dots('#d0c0a0', ['rgba(60,40,20,.3)', 'rgba(255,240,210,.25)'], seed + 3, 300, 10) })
  const high = size * (.35 + r() * .4), deep = size * .75
  const panel = (w: number, h: number, x: number, y: number, z: number, rx: number, ry: number, rz = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), skin); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); g.add(m)
  }
  panel(size, deep, 0, .006, 0, -Math.PI / 2, 0)
  for (const s of [-1, 1]) {
    panel(size, high, 0, high / 2, s * deep / 2, 0, 0)
    panel(deep, high, s * size / 2, high / 2, 0, 0, Math.PI / 2)
    panel(size, deep * .4, 0, high + .02, s * deep * (.5 + .12 * r()), -Math.PI / 2 + s * (.3 + r() * .7), 0)
  }
  return g
}

export type Scrap = 'paper' | 'wrapper' | 'film' | 'card' | 'can' | 'bottle' | 'stick' | 'crumbs'
export function scrap(kind: Scrap, seed: number) {
  const g = new T.Group(), r = random(seed), s = litterSkins()
  const one = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const metal = (color: string) => new T.MeshStandardMaterial({ color, roughness: .28, metalness: .7 })
  if (kind === 'paper') g.add(sheet(.09 + r() * .15, .07 + r() * .13, .014 + r() * .042, one(s.paper), r, 5))
  else if (kind === 'wrapper') g.add(sheet(.1 + r() * .08, .06 + r() * .04, .006 + r() * .012, one(s.wrapper), r))
  else if (kind === 'film') g.add(sheet(.14 + r() * .14, .12 + r() * .1, .025 + r() * .035, one(s.film), r))
  else if (kind === 'card') g.add(sheet(.16 + r() * .18, .12 + r() * .12, .004 + r() * .008, one(s.card), r))
  else if (kind === 'can') {
    rod(g, [-.055, .032, 0], [.055, .032, 0], .032, metal(one(['#8f2a20', '#aeb2ac', '#2f5c44', '#c29a2c'])), 14)
    for (const x of [-.058, .058]) rod(g, [x - .003, .032, 0], [x + .003, .032, 0], .03, metal('#8d8f88'), 14)
  } else if (kind === 'bottle') {
    const glass = new T.MeshStandardMaterial({ color: one(['#2f5a3c', '#6b4418', '#7c948c']), roughness: .08, metalness: .25, transparent: true, opacity: .85 })
    rod(g, [-.1, .032, 0], [.045, .032, 0], .032, glass, 14)
    rod(g, [.045, .032, 0], [.08, .032, 0], .021, glass, 12)
    rod(g, [.08, .032, 0], [.13, .032, 0], .011, glass, 10)
    rod(g, [-.06, .032, 0], [.01, .032, 0], .0328, one(s.wrapper), 14)
  } else if (kind === 'stick') {
    // A thrown-away chopstick or a split sliver of bamboo, chopstick sized.
    const half = .05 + r() * .06, thick = .0018 + r() * .0016, tone = one(['#8a6c40', '#948a70', '#5f5138'])
    const bend = (r() - .5) * .012
    rod(g, [-half, thick, 0], [0, thick, bend], thick, tone, 6)
    rod(g, [0, thick, bend], [half, thick, bend * .4], thick * .75, tone, 6)
  }
  else for (let i = 0; i < 16; i++) {
    const bit = new T.Mesh(new T.DodecahedronGeometry(.004 + r() * r() * .016), one([...s.paper, ...s.card]))
    bit.position.set((r() - .5) * .22, .006, (r() - .5) * .22); bit.rotation.set(r() * 3, r() * 3, r() * 3); bit.scale.y = .45
    g.add(bit)
  }
  return g
}

// A drift of litter over wide x long metres, thickest toward -X (put that side against a wall).
export function litterDrift(wide: number, long: number, count: number, seed: number) {
  const g = new T.Group(), r = random(seed)
  const kinds: Scrap[] = ['paper', 'paper', 'paper', 'paper', 'wrapper', 'wrapper', 'wrapper', 'film', 'film', 'card', 'stick', 'stick', 'crumbs', 'crumbs', 'crumbs', 'crumbs', 'crumbs', 'crumbs']
  const rare: Scrap[] = ['can', 'bottle']
  for (let i = 0; i < count; i++) {
    const thing = scrap(r() < .04 ? rare[i % 2] : kinds[Math.floor(r() * kinds.length)], seed * 100 + i)
    thing.position.set(-wide / 2 + r() ** 1.7 * wide, .006 + r() * .006, (r() - .5) * long * (.8 + r() * .2))
    thing.rotation.y = r() * 6.3
    g.add(thing)
  }
  return g
}

// The wet street, about 3 m wide, built to be cheap: one coarse slab whose water, stains and grit are
// painted into its textures, and everything else merged or instanced. The whole 26 m comes to about nine
// draw calls. Low enough to walk on; litter stays out of the middle 1.1 m.
const CHANNEL = .66

// Colour and gloss for the whole length, so nothing repeats along the street. The slow noise is worked
// out every fourth pixel and blended between, which is about ten times quicker than doing it per pixel.
const STEP = 4
function streetSkin(wide: number, long: number, seed: number) {
  const w = 384, h = Math.min(4096, Math.round(long * 128))
  const tones = ['#1c1a16', '#47412f', '#7d7660'].map(t => [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16)))
  const cols = w / STEP + 2, rows = Math.ceil(h / STEP) + 2
  const fields = Array.from({ length: 5 }, () => new Float32Array(cols * rows))
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const wx = (i * STEP / w - .5) * wide, wz = (j * STEP / h - .5) * long, n = j * cols + i
    const rough = smooth(Math.abs(wx), wide * .28, wide * .48)
    fields[0][n] = fbm(wx * 2.3 + seed, wz * 1.5) + rough * .12
    fields[1][n] = fbm(wx * 3.7, wz * 2.4 + seed)
    fields[2][n] = fbm(wx * 5.5 + 11, wz * 4.2 + seed)
    fields[3][n] = fbm(wx * 1.1 + seed * 3, wz * .55) + (noise(wx * 9, wz * 9) - .5) * .16
    fields[4][n] = fbm(wx * 1.6 + seed * 2, wz * 1.1) + (noise(wx * 23, wz * 23) - .5) * .25
  }
  const colourData = new ImageData(w, h), shineData = new ImageData(w, h), at = new Float32Array(5)
  const paint = colourData.data, shine = shineData.data
  for (let y = 0; y < h; y++) {
    const j = Math.floor(y / STEP), v = y / STEP - j
    for (let x = 0; x < w; x++) {
      const i = Math.floor(x / STEP), u = x / STEP - i, n = j * cols + i, o = (y * w + x) * 4
      for (let f = 0; f < 5; f++) {
        const q = fields[f], top = q[n] + (q[n + 1] - q[n]) * u, low = q[n + cols] + (q[n + cols + 1] - q[n + cols]) * u
        at[f] = top + (low - top) * v
      }
      // Cheap integer grain for the pale chips and dark pores.
      const bits = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + seed, 1274126177)
      const chip = (Math.imul(bits ^ (bits >>> 13), 1103515245) >>> 16) / 65536
      const body = smooth(at[0], .4, .56), light = smooth(at[1] * .85 + chip * .15, .55, .72) * body
      const stain = smooth(at[2], .5, .62), pool = smooth(at[3], .59, .64), wet = Math.max(pool, 1 - smooth(at[4], .44, .6))
      const k = (1 - .45 * stain) * (1 - .38 * pool) * (chip > .9 ? 1.6 : chip < .1 ? .6 : 1)
      for (let c = 0; c < 3; c++) {
        const base = tones[0][c] + (tones[1][c] - tones[0][c]) * body
        paint[o + c] = (base + (tones[2][c] - base) * light) * k
      }
      paint[o + 3] = 255
      const matte = .6 + (.1 - .6) * wet
      shine[o] = shine[o + 1] = shine[o + 2] = 255 * (matte + (.025 - matte) * pool)
      shine[o + 3] = 255
    }
  }
  const colour = canvasMap(w, h, c => c.putImageData(colourData, 0, 0))
  const glossMap = canvasMap(w, h, c => c.putImageData(shineData, 0, 0))
  glossMap.colorSpace = T.NoColorSpace
  return { colour, glossMap }
}

function streetSlab(wide: number, long: number, seed: number) {
  const xs = [...Array.from({ length: 23 }, (_, i) => -wide / 2 + i * wide / 22), ...[-.09, -.055, 0, .055, .09].map(d => CHANNEL + d)].sort((a, b) => a - b)
  const rows = Math.round(long / .11), position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) {
    const z = -long / 2 + j * long / rows
    for (const [i, x] of xs.entries()) {
      const open = smooth(Math.abs(x - CHANNEL), .05, .085), rough = smooth(Math.abs(x), wide * .28, wide * .48)
      const body = smooth(fbm(x * 2.3 + seed, z * 1.5) + rough * .12, .4, .56), bumps = noise(x * 7, z * 7 + seed)
      position.push(x, open * (.004 + body * (.006 + bumps * bumps * .02 * (.35 + rough))) - (1 - open) * .03, z)
      uv.push(x / wide + .5, .5 - z / long)
      if (i && j) { const b = j * xs.length + i; index.push(b - xs.length - 1, b - 1, b - xs.length, b - xs.length, b - 1, b) }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const { colour, glossMap } = streetSkin(wide, long, seed)
  const bump = grit(seed + 40, 1)
  bump.repeat.set(wide * 2.5, long * 2.5)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: colour, roughness: 1, roughnessMap: glossMap, metalness: .22, bumpMap: bump, bumpScale: .9 }))
  m.receiveShadow = true
  return m
}

// Gathers coloured pieces into one mesh. Each piece picks a cell of a shared print sheet (0 is plain).
function gatherer() {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], colour: number[] = []
  const m = new T.Matrix4(), q = new T.Quaternion(), tint = new T.Color()
  return {
    add(source: T.BufferGeometry, at: T.Vector3, turn: T.Euler, size: T.Vector3, colourName: string, cell = 0) {
      const geo = source.index ? source.toNonIndexed() : source.clone()
      geo.applyMatrix4(m.compose(at, q.setFromEuler(turn), size))
      tint.set(colourName)
      const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv
      for (let i = 0; i < p.count; i++) {
        position.push(p.getX(i), p.getY(i), p.getZ(i)); normal.push(n.getX(i), n.getY(i), n.getZ(i))
        uv.push((cell + T.MathUtils.clamp(t ? t.getX(i) : .5, .02, .98)) / 5, t ? T.MathUtils.clamp(t.getY(i), 0, 1) : .5)
        colour.push(tint.r, tint.g, tint.b)
      }
      geo.dispose()
    },
    mesh(material: T.Material) {
      const geo = new T.BufferGeometry()
      for (const [name, data, n] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', colour, 3]] as const)
        geo.setAttribute(name, new T.Float32BufferAttribute(data, n))
      return new T.Mesh(geo, material)
    },
  }
}

// Plain mottled stock, then four invented wrappers.
function printSheet() {
  return canvasMap(640, 128, c => {
    const r = random(53)
    c.fillStyle = '#e8e4da'; c.fillRect(0, 0, 128, 128)
    for (const [i, [base, band, ink]] of [['#d8b62c', '#f1e3a0', '#8c2318'], ['#e4e0d2', '#b23a2a', '#27507c'], ['#5f8a3c', '#d8c24a', '#f0ead0'], ['#a93a63', '#6f2a52', '#f3dfe6']].entries()) {
      const x = 128 * (i + 1)
      c.fillStyle = base; c.fillRect(x, 0, 128, 128)
      c.fillStyle = band; c.fillRect(x, 16, 128, 30)
      c.fillStyle = ink
      for (let k = 0; k < 24; k++) c.fillRect(x + 8 + r() * 100, 66 + r() * 52, 4 + r() * 18, 3 + r() * 4)
      c.beginPath(); c.arc(x + 40 + r() * 48, 34, 13, 0, 7); c.fill()
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(60,44,22,.24)'; c.beginPath(); c.arc(r() * 640, r() * 128, .5 + r() * r() * 9, 0, 7); c.fill() }
  })
}

export function streetPaving(long = 26, wide = 3, seed = 1, covers = 2) {
  const g = new T.Group(), r = random(seed), flat = new T.Euler(), one = new T.Vector3(1, 1, 1)
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  g.add(streetSlab(wide, long, seed))

  // Gutter: a dark bed, a worn lip each side and the grey pipe lying in it.
  const strip = (off: number, radius: number, flatten: number, y: number, material: T.Material, sides: number) => {
    const steps = Math.round(long / .25)
    const points = Array.from({ length: steps + 1 }, (_, i) => v(CHANNEL + off + .008 * Math.sin(i * 1.3 + off * 40), 0, -long / 2 + i * long / steps))
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, radius, sides)
    geo.scale(1, flatten, 1).translate(0, y, 0)
    return geo
  }
  const edge = stone('#807b70', .22, seed)
  const bed = new T.PlaneGeometry(.13, long)
  bed.rotateX(-Math.PI / 2).translate(CHANNEL, -.018, 0)
  g.add(new T.Mesh(bed, new T.MeshStandardMaterial({ color: '#0a0b0a', roughness: .04, metalness: .3 })))
  g.add(new T.Mesh(mergeGeometries([strip(-.075, .028, .55, -.004, edge, 5), strip(.075, .025, .5, -.005, edge, 5)]), edge))
  g.add(new T.Mesh(strip(0, .022, 1, .002, edge, 6), new T.MeshStandardMaterial({ color: '#6d7370', roughness: .22, metalness: .35 })))

  // Broken kerbs: bedded blocks along both walls.
  const kerbs = gatherer(), block = new T.BoxGeometry(1, 1, 1, 2, 1, 2)
  ragged(block, seed, .08, .12)
  for (const side of [-1, 1]) for (let z = -long / 2; z < long / 2 - .08;) {
    const d = Math.min(.14 + r() * .26, long / 2 - z), high = .06 + r() * .045
    kerbs.add(block, v(side * (wide / 2 - .09) + (r() - .5) * .03, high * .3, z + d / 2), new T.Euler((r() - .5) * .1, (r() - .5) * .14, (r() - .5) * .14),
      v(.13 + r() * .06, high, d * .96), r() < .65 ? '#57554c' : '#33322c')
    z += d
  }
  g.add(kerbs.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .06, map: dots('#b6b2a8', ['#8d887c', '#d6d2c6', '#6f6b60', '#a39d8d'], seed + 1, 2600) })))

  // Covers: discs and rims in one mesh, every stud in one instanced mesh.
  if (covers) {
    const iron = new T.MeshStandardMaterial({ color: '#2b2b28', roughness: .34, metalness: .8 })
    const parts: T.BufferGeometry[] = [], studs: T.Vector3[] = []
    for (let n = 0; n < covers; n++) {
      const x = -.2 + (r() - .5) * .3, z = long / 2 - (n + .6) * long / (covers + .4)
      parts.push(new T.CylinderGeometry(.27, .27, .02, 28).translate(x, .014, z))
      for (const [radius, tube] of [[.262, .014], [.218, .008]]) parts.push(new T.TorusGeometry(radius, tube, 4, 28).rotateX(Math.PI / 2).translate(x, .026, z))
      for (const [at, count] of [[.194, 30], [.155, 24], [.116, 18], [.078, 12], [.04, 7]]) for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2 + at * 9
        studs.push(v(x + Math.cos(a) * at, .024, z + Math.sin(a) * at))
      }
    }
    g.add(new T.Mesh(mergeGeometries(parts), iron))
    const stud = new T.InstancedMesh(new T.ConeGeometry(.015, .011, 6, 1, true).translate(0, .005, 0),
      new T.MeshStandardMaterial({ color: '#8d8c84', roughness: .22, metalness: .9 }), studs.length)
    studs.forEach((p, i) => stud.setMatrixAt(i, new T.Matrix4().setPosition(p)))
    g.add(stud)
  }

  // Beads of water and grit that catch the light.
  const beads = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshStandardMaterial({ color: '#9a9c96', roughness: .08, metalness: .85 }), Math.round(long * 70))
  const at = new T.Object3D()
  for (let i = 0; i < beads.count; i++) {
    const s = .0025 + r() * r() * .006
    at.position.set((r() - .5) * (wide - .4), .022 + r() * .008, (r() - .5) * long); at.scale.set(s, s * .4, s); at.rotation.y = r() * 6; at.updateMatrix()
    beads.setMatrixAt(i, at.matrix)
  }
  g.add(beads)

  // Litter banked at both edges, with grit trodden across the whole width.
  const litter = gatherer()
  const sheets = [0, 1, 2, 3].map(n => {
    const geo = new T.PlaneGeometry(1, 1, 3, 3)
    geo.rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), s = n * 17
      p.setXYZ(i, x * (.6 + .8 * noise(x * 3 + s, z * 3)), Math.abs(noise(x * 4 + s, z * 4) - .5) * .6, z * (.6 + .8 * noise(x * 3, z * 3 + s)))
    }
    geo.computeVertexNormals()
    return geo
  })
  const can = new T.CylinderGeometry(1, 1, 1, 7).rotateZ(Math.PI / 2), pebble = new T.TetrahedronGeometry(1)
  const paper = ['#cbbf9e', '#a18c65', '#d4ceba', '#7c6c50', '#6e5335']
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  for (const side of [-1, 1]) for (let i = 0; i < Math.round(long * 9); i++) {
    const x = side * (wide / 2 - .19 - r() ** 1.7 * .3), z = (r() - .5) * (long - .2), turn = new T.Euler(0, r() * 6.3, 0), kind = r()
    if (kind < .5) litter.add(pick(sheets), v(x, .024 + r() * .012, z), turn, v(.06 + r() * .12, .1 + r() * .1, .05 + r() * .1), pick(paper))
    else if (kind < .7) litter.add(pick(sheets), v(x, .027, z), turn, v(.08 + r() * .08, .05, .05 + r() * .04), '#d8d6d0', 1 + Math.floor(r() * 4))
    else if (kind < .76) litter.add(can, v(x, .055, z), turn, v(.11, .03, .03), pick(['#8f2a20', '#7c807a', '#2f5c44', '#8a7026']))
    else litter.add(can, v(x, .03, z), turn, v(.16 + r() * .2, .005, .005), pick(['#a8854e', '#c0b394', '#5a4a2c']))
  }
  for (let i = 0; i < Math.round(long * 22); i++) {
    const s = .005 + r() * r() * .016
    litter.add(pebble, v((r() - .5) * (wide - .4), .022, (r() - .5) * long), flat, one.clone().set(s, s * .5, s), pick(['#8d877a', '#4a453a', '#b4ae9e']))
  }
  g.add(litter.mesh(new T.MeshStandardMaterial({ map: printSheet(), vertexColors: true, roughness: .58, side: T.DoubleSide })))
  return g
}

// ---- Indoor floors: the stairwell, the workshops and the noodle works. ----

// Small square tiles gone brown with dirt, with the grooves of a stair nosing along the bottom edge.
function stairTiles(cols: number, rows: number, grooves: boolean, base: string, seed: number) {
  return canvasMap(cols * 16, rows * 16 + (grooves ? 36 : 0), c => {
    const r = random(seed), w = cols * 16, h = c.canvas.height
    c.fillStyle = '#453f31'; c.fillRect(0, 0, w, h)
    const tint = new T.Color(base), one = new T.Color()
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      one.copy(tint).multiplyScalar(.9 + r() * .2)
      c.fillStyle = '#' + one.getHexString(); c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14)
    }
    if (grooves) {
      c.fillStyle = '#' + tint.clone().multiplyScalar(1.15).getHexString(); c.fillRect(0, rows * 16, w, 36)
      for (const y of [6, 16, 26]) { c.fillStyle = '#17150f'; c.fillRect(0, rows * 16 + y, w, 4); c.fillStyle = 'rgba(220,210,180,.3)'; c.fillRect(0, rows * 16 + y + 4, w, 2) }
    }
    // Dirt in patches that run across tiles, then dust grain; the walked part is rubbed pale.
    const image = c.getImageData(0, 0, w, h), d = image.data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, dirt = smooth(fbm(x / 90 + seed, y / 60), .42, .66), worn = smooth(fbm(x / 130 + seed * 3, y / 100 + 4), .56, .7)
      const k = (1 - .34 * dirt + .3 * worn) * (.74 + r() * .52)
      d[o] *= k; d[o + 1] *= k; d[o + 2] *= k
    }
    c.putImageData(image, 0, 0)
    // Grey dust settled against the riser behind, black scuffs and a few long stains.
    const dust = c.createLinearGradient(0, 0, 0, h * .55)
    dust.addColorStop(0, 'rgba(150,142,120,.42)'); dust.addColorStop(1, 'rgba(150,142,120,0)')
    if (grooves) { c.fillStyle = dust; c.fillRect(0, 0, w, h) }
    c.filter = 'blur(3px)'
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h
      c.fillStyle = i % 4 ? `rgba(16,12,6,${.15 + r() * .35})` : `rgba(170,160,134,${.1 + r() * .25})`
      c.beginPath(); c.ellipse(x, y, 4 + r() * r() * 30, 3 + r() * r() * 14, (r() - .5) * .7, 0, 7); c.fill()
    }
    c.filter = 'none'
  })
}

// Tiles and a grooved nosing to lay over a step that already exists (P38). The origin is the middle of the
// step's front edge, which faces +Z; the tread runs toward -Z and the riser hangs below.
const treadSkins = new Map<string, T.MeshStandardMaterial>()
export function stairTread(wide: number, run: number, rise: number, variant = 0) {
  const skin = (key: string, rows: number, grooves: boolean, tone: string, roughness: number) => {
    let made = treadSkins.get(key)
    if (!made) {
      const map = stairTiles(Math.round(wide / .03), rows, grooves, grooves ? '#66685c' : '#57543f', 3 + rows + variant)
      treadSkins.set(key, made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness, metalness: .02 }))
    }
    return made
  }
  const g = new T.Group(), at = [wide.toFixed(2), variant].join()
  const tread = new T.Mesh(new T.PlaneGeometry(wide, run), skin('t' + at, Math.round(run / .033), true, '#696250', .58))
  tread.rotation.x = -Math.PI / 2; tread.position.set(0, .002, -run / 2)
  const riser = new T.Mesh(new T.PlaneGeometry(wide, rise - .02), skin('r' + at, 5, false, '#55503f', .7))
  riser.position.set(0, -rise / 2 - .008, .002)
  g.add(tread, riser)
  rod(g, [-wide / 2, -.008, -.004], [wide / 2, -.008, -.004], .011, stone('#77705c', .5, 5), 8)
  return g
}

// A flight of tiled concrete steps (P38). Origin on the floor at the middle of the first riser; the
// flight climbs toward -Z. The plaster cheek closes its +X side.
export function tiledStair(wide = 1, steps = 4, rise = .17, run = .28, seed = 3, cheek = true) {
  const g = new T.Group(), r = random(seed)
  const body = stone('#3a362c', .6, seed)
  const skin = (map: T.Texture, roughness: number) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness, metalness: .02 })
  const columns = Math.round(wide / .03)
  for (let i = 0; i < steps; i++) {
    const front = -i * run, top = (i + 1) * rise
    box(g, [0, top / 2, front - run / 2 - .006], [wide, top - .006, run], body)
    const riser = new T.Mesh(new T.PlaneGeometry(wide, rise - .022), skin(stairTiles(columns, 5, false, '#55503f', seed + i), .7))
    riser.position.set(0, top - rise / 2 - .011, front - .004)
    g.add(riser)
    const tread = new T.Mesh(new T.PlaneGeometry(wide, run + .022), skin(stairTiles(columns, Math.round(run / .033), true, '#696250', seed + 20 + i), .58))
    tread.rotation.x = -Math.PI / 2; tread.position.set(0, top + .001, front - run / 2 + .011)
    g.add(tread)
    // The rounded nosing, chipped here and there.
    for (let x = -wide / 2; x < wide / 2 - .02;) {
      const long = Math.min(.1 + r() * .3, wide / 2 - x)
      rod(g, [x, top - .011 - r() * .003, front + .016 - r() * .005], [x + long - .004 - (r() < .25 ? .02 : 0), top - .011, front + .016], .011, stone('#77705c', .5, seed + 2), 8)
      x += long
    }
    for (let k = 0; k < 2; k++) { const grit_ = lump(.008 + r() * .016, .008, .012, i * 7 + k, body); grit_.position.set((r() - .5) * wide, top, front - r() * run); g.add(grit_) }
    // Grit banked into the back corner, dry leaf scraps, and the broken corner where the tread meets the cheek.
    for (let k = 0; k < 40; k++) { const s2 = .003 + r() * r() * .012, dust = lump(s2, s2 * .5, s2, i * 41 + k, stone('#565040', .8, seed + 4)); dust.position.set(k < 26 ? (r() - .5) * wide : wide / 2 - r() * r() * .16, top, front - (k < 26 ? run - r() * r() * .06 : r() * run)); g.add(dust) }
    if (i % 2 === 0) { const leaf = scrap('paper', seed * 7 + i); leaf.scale.setScalar(.3); leaf.position.set((r() - .5) * wide * .7, top + .004, front - r() * run * .7); g.add(leaf) }
    if (cheek) for (let k = 0; k < 3; k++) { const s2 = .022 + r() * .03, tile = box(g, [wide / 2 - .015 - r() * .08, top + .006, front - r() * run * .8], [s2, .012, s2 * (.6 + r())], stone('#6c6552', .6, seed + 5)); tile.rotation.set((r() - .5) * .5, r() * 3, (r() - .5) * .5) }
    if (cheek) { const chip = lump(.05 + r() * .04, .06, .08, seed + i * 3, stone('#6a665a', .7, seed + 8)); chip.position.set(wide / 2 - .02, top - .03, front - .03); g.add(chip) }
  }
  if (cheek) {
    // The closed side steps up with the flight (P38), its rendered blocks broken along every edge.
    const skin = new T.MeshStandardMaterial({ map: indoorSkin(1, 1, seed, '#7e796a', .3, 0).map, bumpMap: grit(seed, 3), bumpScale: 3, roughness: .9 })
    const raw = stone('#6e695a', .8, seed + 6)
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * rise + .035, front = -i * run - .02
      box(g, [wide / 2 + .08, top / 2, front - run / 2], [.16, top, run], skin)
      for (let k = 0; k < 34; k++) {
        const s2 = .006 + r() * r() * .026, bit = lump(s2, s2 * .9, s2, 600 + i * 40 + k, k % 3 ? raw : skin)
        const onFront = k < 14
        bit.position.set(wide / 2 + r() * .16, onFront ? top - r() * r() * .1 - .008 : top - .008, onFront ? front + r() * .008 : front - r() * r() * run)
        bit.rotation.set(r(), r() * 3, r())
        g.add(bit)
      }
    }
  }
  return g
}

// Painted concrete for indoor floors: trowel clouds, grease, grit and patches of wet glaze.
function indoorSkin(wide: number, long: number, seed: number, tone: string, dust: number, wetness: number) {
  const w = 512, h = Math.min(2048, Math.round(512 * long / wide))
  const base = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16))
  const colourData = new ImageData(w, h), shineData = new ImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wx = x / w * wide, wz = y / h * long, o = (y * w + x) * 4
    const cloud = fbm(wx * 2.1 + seed, wz * 2.1), grease = smooth(fbm(wx * 3.4 + 5, wz * 3.4 + seed), .52, .68)
    const bits = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + seed, 1274126177)
    const chip = (Math.imul(bits ^ (bits >>> 13), 1103515245) >>> 16) / 65536
    const pale = dust * (.75 * smooth(fbm(wx * 3 + 17, wz * 3 + seed) + (chip - .5) * .14, .4, .74) + .25 * cloud)
    const k = (.65 + cloud * .75) * (1 - .4 * grease) * (chip > .985 ? 1.9 : chip < .06 ? .62 : .93 + chip * .14)
    for (let c = 0; c < 3; c++) colourData.data[o + c] = base[c] * k * (1 - pale) + [196, 188, 168][c] * pale
    colourData.data[o + 3] = 255
    const wet = wetness * smooth(fbm(wx * 1.4 + seed * 2, wz * 1.4) + (chip - .5) * .06, .46, .6)
    const rough = 255 * T.MathUtils.lerp(.6 + .3 * pale, .06, wet * (1 - pale))
    shineData.data.set([rough, rough, rough, 255], o)
  }
  const map = canvasMap(w, h, c => c.putImageData(colourData, 0, 0))
  const gloss = canvasMap(w, h, c => c.putImageData(shineData, 0, 0))
  gloss.colorSpace = T.NoColorSpace
  return { map, gloss }
}

// A flat indoor floor. The default is the dark wet concrete of the delivery workshop (P35).
export function shopFloor(wide = 2.4, long = 2.4, seed = 4, tone = '#4a4032', dust = 0, wetness = 1) {
  const { map, gloss } = indoorSkin(wide, long, seed, tone, dust, wetness)
  const bump = grit(seed + 7, 1)
  bump.repeat.set(wide * 3, long * 3)
  const geo = new T.PlaneGeometry(wide, long)
  geo.rotateX(-Math.PI / 2)
  const g = new T.Group(), m = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 1, roughnessMap: gloss, metalness: .12, bumpMap: bump, bumpScale: .5 }))
  m.position.y = .002
  m.receiveShadow = true
  g.add(m)
  return g
}

// The noodle works floor (P29): floured concrete with a broken raised slab, crumbled mortar and scraps.
export function flouredFloor(wide = 1.6, long = 1.6, seed = 6, floor = true) {
  const g = floor ? shopFloor(wide, long, seed, '#404038', .42, .6) : new T.Group(), r = random(seed)
  const mortar = stone('#8a867a', .85, seed + 1), dark = stone('#575242', .75, seed + 2)
  // The raised slab, two pours thick, its edges broken back unevenly.
  const skin = new T.MeshStandardMaterial({ map: indoorSkin(1, 1, seed + 3, '#a8a59a', .35, 0).map, color: '#e8e6dc', bumpMap: grit(seed + 3, 3), bumpScale: 4, roughness: .82 })
  const slab = (w: number, d: number, y: number, high: number) => {
    const points: T.Vector2[] = []
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 9; i++) {
      const t = i / 9, pull = 1 - r() * r() * .16
      points.push(new T.Vector2((ax + (bx - ax) * t) * w / 2 * pull, (az + (bz - az) * t) * d / 2 * pull))
    }
    const geo = new T.ExtrudeGeometry(new T.Shape(points), { depth: high, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 })
    // One texture across the whole top: ExtrudeGeometry's own UVs are in metres about the middle.
    const uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + .5, uv.getY(i) / d + .5)
    geo.rotateX(-Math.PI / 2)
    const m = new T.Mesh(geo, skin)
    m.position.set(0, y, -long * .24); m.rotation.y = -.35; m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  slab(wide * .5, long * .31, 0, .03)
  slab(wide * .56, long * .34, .05, .04)
  // Grit and pocks trodden into the top of the slab.
  for (let i = 0; i < 130; i++) {
    const s = .003 + r() * r() * .014, ax = (r() - .5) * wide * .5, az = (r() - .5) * long * .3
    const bit = lump(s, s * .5, s, 1400 + i, i % 3 ? mortar : dark)
    bit.position.set(ax * Math.cos(.35) + az * Math.sin(.35), .092, -long * .24 - ax * Math.sin(.35) + az * Math.cos(.35))
    g.add(bit)
  }
  // The lower pour has broken into lumps along the near face and spilled as a heap to one side.
  const sand = stone('#9a9282', .9, seed + 4)
  for (let i = 0; i < (floor ? 150 : 50); i++) {
    const face = i % 3 !== 0, s = .012 + r() * r() * .05
    const ax = face ? (r() - .5) * wide * .56 : -wide * .27 - r() * r() * wide * .2, az = face ? long * .17 + r() * r() * .08 : (r() - .35) * long * .34
    const bit = lump(s, s * .8, s * .85, 900 + i, i % 4 < 2 ? sand : mortar)
    bit.position.set(ax * Math.cos(.35) + az * Math.sin(.35), face ? r() * .022 - .008 : r() * .02, -long * .24 - ax * Math.sin(.35) + az * Math.cos(.35))
    bit.rotation.set(r() * .8, r() * 3, r() * .8)
    g.add(bit)
  }
  // Crumbs broken off all round the edge of the slab.
  for (let i = 0; i < (floor ? 260 : 80); i++) {
    const side = r() < .5, t = r() - .5, ax = (side ? t : Math.sign(t) * .49) * wide * .54, az = (side ? Math.sign(r() - .4) * .49 : t) * long * .33
    const s = .005 + r() * r() * .028, bit = lump(s, s * .7, s * .9, i + 500, r() < .75 ? mortar : dark)
    bit.position.set(ax * Math.cos(.35) - az * Math.sin(.35) + (r() - .5) * .04, r() < .6 ? -.003 : .03, -long * .24 + ax * Math.sin(.35) + az * Math.cos(.35) + (r() - .5) * .04)
    g.add(bit)
  }
  for (let i = 0; i < (floor ? 320 : 100); i++) {
    const near = i < (floor ? 170 : 55), s = .006 + r() * r() * (near ? .06 : .024)
    const bit = lump(s, s * .7, s, i, r() < .7 ? mortar : dark)
    bit.position.set(near ? -wide * .22 + (r() - .5) * wide * .34 : (r() - .5) * wide, -.004, near ? -long * .14 + (r() - .5) * long * .3 : (r() - .5) * long)
    g.add(bit)
  }
  for (let i = 0; i < (floor ? 60 : 22); i++) { const bit = scrap(i % 3 ? 'crumbs' : i % 2 ? 'stick' : 'paper', seed * 50 + i); bit.scale.setScalar(.45); bit.position.set((r() - .5) * wide * .9, .004, (r() - .5) * long * .9); bit.rotation.y = r() * 6; g.add(bit) }
  return g
}

// A round floor gully: dark sump, iron rim and slotted bars with scum caught on them.
export function floorDrain(radius = .14, seed = 8) {
  const g = new T.Group(), r = random(seed)
  const iron = stone('#4c4a42', .35, seed), sump = new T.MeshBasicMaterial({ color: '#030302' })
  const hole = new T.Mesh(new T.CircleGeometry(radius, 32), sump)
  hole.rotation.x = -Math.PI / 2; hole.position.y = .004
  const rim = new T.Mesh(new T.TorusGeometry(radius, .016, 8, 36), iron)
  rim.rotation.x = Math.PI / 2; rim.position.y = .009
  g.add(hole, rim)
  for (let x = -radius + .028; x < radius - .01; x += .032) {
    const half = Math.sqrt(radius * radius - x * x) - .008
    rod(g, [x, .01, -half], [x, .01, half], .0055, iron, 6)
  }
  rod(g, [-radius, .008, 0], [radius, .008, 0], .005, iron, 6)
  for (let i = 0; i < 10; i++) { const a = r() * 6.3, far = radius * (.5 + r() * .6), bit = lump(.008 + r() * .018, .005, .012, seed + i, stone('#6d6448', .5, seed + 1)); bit.position.set(Math.cos(a) * far, .012, Math.sin(a) * far); g.add(bit) }
  return g
}

// The wash place under the taps (P27): small wet mosaic setts, a concrete upstand and a floor drain.
export function washFloor(wide = 1.8, long = 1.2, seed = 12, drainAt: [number, number] = [wide * .18, -long * .06]) {
  const g = new T.Group(), size = .032
  const w = Math.round(wide / size) * 20, h = Math.round(long / size) * 20 // one 20 px cell to a sett
  const paint = (rough: boolean) => canvasMap(w, h, c => {
    const r = random(seed)
    c.fillStyle = rough ? '#a0a0a0' : '#171208'; c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 20) for (let x = 0; x < w; x += 20) {
      const shade = r(), jx = r() * 3, jy = r() * 3
      const tone = new T.Color(shade > .85 ? '#c2a662' : shade < .2 ? '#2a2214' : '#77602f').multiplyScalar(.7 + r() * .5)
      c.fillStyle = rough ? (shade > .5 ? '#202020' : '#484848') : '#' + tone.getHexString()
      c.beginPath(); c.roundRect(x + jx, y + jy, 15 + r() * 2, 15 + r() * 2, 3); c.fill()
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * w, y = r() * h, far = 20 + r() * 90, soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, rough ? 'rgba(20,20,20,.7)' : 'rgba(10,7,3,.7)'); soft.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
  })
  const map = paint(false), gloss = paint(true)
  gloss.colorSpace = T.NoColorSpace
  const geo = new T.PlaneGeometry(wide, long)
  geo.rotateX(-Math.PI / 2)
  const floor = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .75, roughnessMap: gloss, metalness: .3, bumpMap: map, bumpScale: 2.2, envMap: lampSmears(), envMapIntensity: .35 }))
  floor.position.y = .002
  floor.receiveShadow = true
  const drain = floorDrain(.13, seed)
  drain.position.set(drainAt[0], 0, drainAt[1])
  g.add(floor, drain)
  // Water standing in the low places and running from the taps to the drain.
  const r = random(seed + 31)
  for (let i = 0; i < 9; i++) {
    const t = i / 8, film = puddle(.1 + r() * .22, .07 + r() * .14, seed + i * 7, 1.1)
    film.position.set(T.MathUtils.lerp(wide * .34, drainAt[0], t) + (r() - .5) * .12, .003 + i * .0001, T.MathUtils.lerp(long * .28, drainAt[1], t) + (r() - .5) * .12)
    film.rotation.y = r() * 6
    g.add(film)
  }
  return g
}

// A heavy black standing mat (P26), wet in patches, its corners worn and one edge lifted.
export function wetMat(wide = 1.1, long = .6, seed = 14) {
  const g = new T.Group(), r = random(seed)
  const skin = indoorSkin(wide, long, seed, '#4a4a4c', .08, 1)
  const geo = new T.BoxGeometry(wide, .022, long, 16, 1, 8), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), edge = Math.max(Math.abs(x) / (wide / 2), Math.abs(z) / (long / 2))
    if (edge > .99) at.setXYZ(i, x * (1 - noise(z * 11, seed) * .035), at.getY(i), z * (1 - noise(x * 11, seed) * .05))
    at.setY(i, at.getY(i) + (at.getY(i) > 0 ? smooth(x / wide + z / long, .55, 1) * .025 : 0) + noise(x * 6, z * 6) * .004)
  }
  geo.computeVertexNormals()
  const mat = new T.Mesh(geo, new T.MeshStandardMaterial({ map: skin.map, roughness: .9, roughnessMap: skin.gloss, metalness: .35, bumpMap: grit(seed, 1), bumpScale: 1.6, envMap: lampSmears(), envMapIntensity: .55 }))
  mat.position.y = .016
  mat.castShadow = mat.receiveShadow = true
  g.add(mat)
  for (let i = 0; i < 16; i++) { const drip = puddle(.04 + r() * r() * .34, .035 + r() * r() * .2, seed + i * 5, i % 2 ? .5 : 0); drip.position.set((r() - .5) * wide * .82, .028, (r() - .5) * long * .78); drip.rotation.y = r() * 6; g.add(drip) }
  for (let i = 0; i < 3; i++) { const bit = scrap('paper', seed * 9 + i); bit.scale.setScalar(.5); bit.position.set((r() - .2) * wide * .5, .033, (r() - .3) * long * .6); g.add(bit) }
  return g
}

// A thick plate of pavement heaved out of the floor (P24): flat topped, tipped, its edges snapped off in
// straight runs with one corner gone, the broken faces showing pale aggregate. Colours are per vertex, so a
// skin map and one material cover the whole piece.
export function brokenPlate(wide: number, long: number, high: number, seed: number) {
  const r = random(seed), geo = new T.BoxGeometry(wide, high, long, 30, 3, 36)
  geo.clearGroups()
  const corner: [number, number] = [r() < .5 ? -1 : 1, r() < .5 ? -1 : 1], lean: [number, number] = [r() - .5, r() - .5]
  // Each side is a few straight breaks: the pull inwards at six points along it, joined by lines.
  const sides = [0, 1, 2, 3].map(() => [0, 1, 2, 3, 4, 5].map(() => r() * r() * .11))
  const pull = (side: number, t: number) => {
    const at = T.MathUtils.clamp(t, 0, .999) * 5, i = Math.floor(at)
    return T.MathUtils.lerp(sides[side][i], sides[side][i + 1], at - i)
  }
  const p = geo.attributes.position, uv = geo.attributes.uv, colour: number[] = []
  const face = new T.Color('#d8d4c8'), top = new T.Color('#ffffff'), shade = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / wide + .5, v = p.getZ(i) / long + .5, up = p.getY(i) / high + .5
    let x = p.getX(i), z = p.getZ(i)
    x += (u < .5 ? 1 : -1) * pull(u < .5 ? 0 : 1, v) * wide * Math.abs(u - .5) * 2
    z += (v < .5 ? 1 : -1) * pull(v < .5 ? 2 : 3, u) * long * Math.abs(v - .5) * 2
    // Break the chosen corner off along a ragged diagonal.
    const over = corner[0] * x / wide + corner[1] * z / long - .68 - (noise(u * 9 + seed, v * 9) - .5) * .09
    if (over > 0) { x -= corner[0] * over * wide / 2; z -= corner[1] * over * long / 2 }
    const edge = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2, side = edge > .999 ? 1 : 0
    x += side * (noise(u * 23 + up * 7, v * 23 + seed) - .5) * .045 * (1 - up * .4)
    z += side * (noise(v * 23 + seed, u * 23 + up * 7) - .5) * .045 * (1 - up * .4)
    const worn = (fbm(x * 6 + seed, z * 6) - .5) * .022 + (noise(x * 30, z * 30 + seed) - .5) * .007
    const y = up * (high + lean[0] * (u - .5) * high * 1.3 + lean[1] * (v - .5) * high * 1.3) + (up > .99 ? worn - smooth(edge, .9, 1) * .008 : 0)
    p.setXYZ(i, x, y, z)
    uv.setXY(i, u, v)
    shade.copy(up > .99 && edge < .985 ? top : face).multiplyScalar(up > .99 ? 1 : .55 + up * .5 + (noise(u * 60, v * 60 + up * 9) - .5) * .7)
    colour.push(shade.r, shade.g, shade.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  return geo
}

// A woven cane carrying basket, wider at the mouth, the strips passing in front of and behind the stakes.
export function basket(radius = .24, high = .34) {
  const g = new T.Group(), stakes = 22
  const cane = new T.MeshStandardMaterial({ color: '#6a4c2a', roughness: .5 }), old = new T.MeshStandardMaterial({ color: '#4e3619', roughness: .6 })
  const reach = (y: number) => radius * (.68 + .32 * (y / high) ** .7)
  const hoop = (y: number, thick: number, weave: number, material: T.Material) => {
    const points = Array.from({ length: stakes * 2 }, (_, i) => {
      const a = i / (stakes * 2) * Math.PI * 2, far = reach(y) + (i % 2 ? 0 : (i % 4 ? -1 : 1) * weave)
      return new T.Vector3(Math.cos(a) * far, y, Math.sin(a) * far)
    })
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, true), stakes * 5, thick, 5, true), material))
  }
  for (let i = 0; i < 17; i++) hoop(.015 + i * (high - .03) / 16, .0085, i % 2 ? .009 : -.009, i % 3 ? cane : old)
  hoop(high, .018, 0, old)
  for (let i = 0; i < stakes; i++) {
    const a = (i + .5) / stakes * Math.PI * 2
    rod(g, [Math.cos(a) * reach(0), 0, Math.sin(a) * reach(0)], [Math.cos(a) * reach(high), high + .01, Math.sin(a) * reach(high)], .007, old, 5)
  }
  return g
}

// The big black washing basin of the water point (P27): dark water in it and a wire rack laid across the rim.
export function washBasin(radius = .2) {
  const g = new T.Group()
  const enamel = new T.MeshStandardMaterial({ color: '#0e0f10', roughness: .16, metalness: .55, side: T.DoubleSide })
  const profile = [[0, .006], [radius * .6, .008], [radius * .88, .05], [radius, .11], [radius * 1.05, .115]].map(([x, y]) => new T.Vector2(x, y))
  g.add(new T.Mesh(new T.LatheGeometry(profile, 40), enamel))
  const water = new T.Mesh(new T.CircleGeometry(radius * .9, 40), new T.MeshStandardMaterial({ color: '#05080a', roughness: .02, metalness: .5, envMap: lampSmears(), envMapIntensity: .8 }))
  water.rotation.x = -Math.PI / 2
  water.position.y = .072
  g.add(water)
  const wire = new T.MeshStandardMaterial({ color: '#8c8a80', roughness: .3, metalness: .85 })
  for (const far of [radius * .5, radius * .82]) {
    const ring = new T.Mesh(new T.TorusGeometry(far, .0045, 5, 40), wire)
    ring.rotation.x = Math.PI / 2
    ring.position.y = .124
    g.add(ring)
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * radius / 5.5, half = Math.sqrt(radius * radius - x * x) * 1.04
    rod(g, [x, .124, -half], [x, .124, half], .0042, wire, 5)
  }
  return g
}
