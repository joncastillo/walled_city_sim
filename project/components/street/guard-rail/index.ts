import * as T from 'three'
import { rail } from './rail'
import { litter } from './scraps'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Kerb railing as the 1980s photograph of the Tung Tau Tsuen Road junction shows it (scene database P03).
// 'city': dark green paint, square posts with domed caps, a top and a middle rail, and in some bays a white sheet
// filling the lower half. 'estate': a lighter, thinner rail of grey tube. Sizes are judged by eye against the people
// in the photograph. Runs along +X from `west` to `east` at depth `z`; `ground` is the surface the feet stand on.
export type RailOptions = { kind: 'city' | 'estate', ground?: number, boards?: boolean }

export function guardRail(west: number, east: number, z: number, seed: number, { kind, ground = 0, boards = false }: RailOptions) {
  const g = new T.Group(), r = random(1187 + seed * 13), city = kind === 'city'
  const paint = paintwork(city ? 'green' : 'grey'), worn = paintwork(city ? 'greenWorn' : 'greyWorn')
  const rust = plain('#6b3f25', .85, .25), steel = plain('#55514a', .55, .55), grout = plain('#817d72', .95, 0)
  const length = east - west, bays = Math.ceil(length / 1.02), bay = length / bays
  const post = city ? .05 : .034, heights = city ? [.52, 1.0] : [.5, .95], top = heights[1] + (city ? .04 : .025)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, at: number, parent: T.Object3D = g) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, at)
    parent.add(mesh)
    return mesh
  }
  const joint = city ? .043 : .034, halfHeight = city ? .034 : .026
  // The road notes describe a curved end. Use the long tubular runs for
  // this return, keeping the original end post centres and clear path.
  const radius = city ? 0 : Math.min(.16, bay * .24)
  const scraps = ['#8d8062', '#6e5a34', '#b9b29c', '#4c5230', '#d8d2c0'].map(c => plain(c, .9, 0))
  for (const material of scraps) material.side = T.DoubleSide
  const debris = random(374 + seed * 31)
  for (let i = 0; i <= bays; i++) {
    const x = west + bay * i, one = new T.Group()
    one.position.set(x, ground, z)
    g.add(one)
    // Stack the grout, plate, flared socket and upright without burying
    // the post in any of them. Millimetre reveals separate closed faces.
    add(new T.CylinderGeometry(.082, .096, .01, 16), grout, 0, .0055, 0, one)
    add(metres(new RoundedBoxGeometry(.125, .012, .125, 1, .003), r()), rust, 0, .017, 0, one)
    const socket = new T.CylinderGeometry(post * .73, post * .95, .042, city ? 4 : 16, 1, false, city ? Math.PI / 4 : 0)
    add(metres(socket, r()), rust, 0, .0445, 0, one)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(new T.CylinderGeometry(.013, .013, .002, 12), steel, sx * .044, .0245, sz * .044, one)
      add(new T.CylinderGeometry(.011, .011, .009, 6), rust, sx * .044, .0305, sz * .044, one)
      add(new T.CylinderGeometry(.005, .005, .005, 10), steel, sx * .044, .038, sz * .044, one)
    }
    let bottom = .066
    const upright = (end: number) => {
      const height = end - bottom
      const shaft = city ? new RoundedBoxGeometry(post, height, post, 2, .004)
        : new T.CylinderGeometry(post / 2, post / 2, height, 16)
      add(metres(shaft, r()), paint, 0, bottom + height / 2, 0, one)
    }
    const terminal = !city && (i === 0 || i === bays)
    for (const h of heights) {
      if (terminal && h === heights[1]) {
        upright(h - radius - .0005)
        const elbow = new T.TorusGeometry(radius, post / 2, 16, 16, Math.PI / 2)
        if (!i) elbow.rotateZ(Math.PI / 2)
        add(metres(elbow, r()), paint, i ? -radius : radius, h - radius, 0, one)
        continue
      }
      upright(h - halfHeight - .0005)
      const depth = city ? .036 : .024
      const collar = new RoundedBoxGeometry(joint * 2, halfHeight * 2, depth * 2, 2, .003)
      add(metres(collar, r()), paint, 0, h, 0, one)
      for (const side of [-1, 1]) {
        const washer = new T.CylinderGeometry(.012, .012, .002, 14).rotateX(Math.PI / 2)
        const head = new T.CylinderGeometry(.008, .009, .006, 6).rotateY(r()).rotateX(side * Math.PI / 2)
        add(washer, rust, 0, h, side * (depth + .0015), one)
        add(head, steel, 0, h, side * (depth + .006), one)
      }
      bottom = h + halfHeight + .0005
    }
    if (!terminal) {
      const cap = new RoundedBoxGeometry(post + .02, .011, post + .02, 2, .003)
      const y = Math.max(top, bottom + .0055)
      add(metres(cap, r()), paint, 0, y, 0, one)
      const dome = new T.SphereGeometry(post * .62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .65, 1)
      add(metres(dome, r()), worn, 0, y + .006, 0, one)
    }
    stain(g, x, ground, z, .2 + r() * .1, r)
    litter(g, x, ground, z, scraps, debris)
  }
  const struck = Math.floor(r() * bays)
  for (let i = 0; i < bays; i++) {
    const from = west + bay * i
    for (const [level, h] of heights.entries()) {
      const upper = level === 1, bent = i === struck && upper
      const bow = bent ? (city ? .05 : .065) * (r() < .5 ? -1 : 1) : (r() - .5) * .008
      const left = from + (!city && upper && !i ? radius : joint) + .0005
      const right = from + bay - (!city && upper && i === bays - 1 ? radius : joint) - .0005
      const span = rail(right - left, city, upper, bow, bent ? -.022 : -.002, r())
      add(span, upper && city ? worn : paint, (left + right) / 2, ground + h, z)
    }
    if (boards && i % 3 !== 2) board(g, from + bay / 2, ground, z, bay - post - .05, (seed + i) % 3, r)
  }
  return g
}

// Lay the paint at true scale: one tile is 1.2 m by 0.6 m, whichever way a face points.
function metres(geometry: T.BufferGeometry, shift: number) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const at = flat.attributes.position, uv = flat.attributes.uv
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    a.fromBufferAttribute(at, i)
    b.fromBufferAttribute(at, i + 1).sub(a)
    c.fromBufferAttribute(at, i + 2).sub(a)
    const n = b.cross(c).toArray().map(Math.abs), face = n.indexOf(Math.max(...n))
    for (let k = i; k < i + 3; k++) {
      const u = face === 0 ? at.getZ(k) : at.getX(k), v = face === 1 ? at.getZ(k) : at.getY(k)
      uv.setXY(k, u / 1.2 + shift, v / .6 + shift * 3.7)
    }
  }
  return flat
}

const plains = new Map<string, T.MeshStandardMaterial>()
function plain(color: string, roughness: number, metalness: number) {
  let material = plains.get(color)
  if (!material) plains.set(color, material = new T.MeshStandardMaterial({ roughness, metalness, map: canvasMap(64, 64, c => {
    const q = random(color.charCodeAt(1) * 31 + color.charCodeAt(2))
    c.fillStyle = color
    c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = q() < .5 ? 'rgba(255,240,215,.1)' : 'rgba(22,14,6,.22)'
      c.fillRect(q() * 64, q() * 64, 1 + q() * 3, 1 + q() * 3)
    }
  }) }))
  return material
}

const coats = { green: '#2f5142', greenWorn: '#405f4e', grey: '#8b918d', greyWorn: '#a3a49d' }
const painted = new Map<string, T.MeshStandardMaterial>()
// Old gloss paint: faded in patches, chipped to red primer and rust, with runs and road dust.
function paintwork(name: keyof typeof coats) {
  let material = painted.get(name)
  if (material) return material
  const size = 512, width = 1024, bare = name.endsWith('Worn')
  const chips = (colour: CanvasRenderingContext2D, rough: CanvasRenderingContext2D) => {
    const q = random(911 + name.length)
    colour.fillStyle = coats[name]
    colour.fillRect(0, 0, width, size)
    rough.fillStyle = bare ? '#6a6a6a' : '#8a8a8a'
    rough.fillRect(0, 0, width, size)
    for (let i = 0; i < 280; i++) {
      const x = q() * width, y = q() * size, wide = 12 + q() * 60
      const soft = colour.createRadialGradient(x, y, 0, x, y, wide)
      soft.addColorStop(0, q() < .55 ? 'rgba(190,200,180,.13)' : 'rgba(8,16,10,.2)')
      soft.addColorStop(1, 'rgba(60,70,60,0)')
      colour.fillStyle = soft
      colour.fillRect(x - wide, y - wide, wide * 2, wide * 2)
    }
    for (let i = 0; i < 6400; i++) {
      colour.fillStyle = q() < .5 ? 'rgba(214,206,184,.2)' : 'rgba(20,18,12,.22)'
      colour.fillRect(q() * width, q() * size, 1 + q() * 2, 1 + q() * 2)
    }
    const blob = (c: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string, turn: number) => {
      const w = random(turn)
      c.fillStyle = fill
      c.beginPath()
      for (let k = 0; k <= 10; k++) {
        const a = k / 10 * Math.PI * 2, far = radius * (.55 + w() * .8)
        c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * .7)
      }
      c.fill()
    }
    for (let i = 0; i < (bare ? 210 : 95); i++) {
      const x = q() * width, y = q() * size, radius = 1 + q() ** 2 * (bare ? 10 : 8), turn = 40 + i
      blob(colour, x, y, radius * 1.23, 'rgba(176,184,160,.34)', turn)
      blob(colour, x, y, radius, q() < .5 ? '#7a3a24' : '#56331f', turn)
      blob(colour, x + 1, y + 1, radius * .45, bare && q() < .6 ? '#8d8a80' : '#341f14', turn + 7)
      blob(rough, x, y, radius, '#e6e6e6', turn)
      // Rain carries the rust down from the bigger chips.
      if (radius > 6) {
        const run = colour.createLinearGradient(0, y, 0, y + radius * 7)
        run.addColorStop(0, 'rgba(116,62,28,.45)')
        run.addColorStop(1, 'rgba(116,62,28,0)')
        colour.fillStyle = run
        colour.fillRect(x - radius * .35, y, radius * .7, radius * 7)
      }
    }
  }
  const rough = document.createElement('canvas')
  rough.width = width
  rough.height = size
  const map = canvasMap(width, size, c => chips(c, rough.getContext('2d')!))
  const roughnessMap = new T.CanvasTexture(rough)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  material = new T.MeshStandardMaterial({ map, roughnessMap, bumpMap: roughnessMap, bumpScale: -.0008, roughness: 1, metalness: .15 })
  painted.set(name, material)
  return material
}

const sheets: T.MeshStandardMaterial[] = []
// The white sheet of a boarded bay, dented, held in an angle frame and bolted at its corners.
function sheetFace(variant: number) {
  return sheets[variant] ??= new T.MeshStandardMaterial({ roughness: .62, metalness: .1, map: canvasMap(512, 256, c => {
    const q = random(52 + variant * 17)
    c.fillStyle = '#cfccbd'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = q() < .5 ? 'rgba(255,253,244,.22)' : 'rgba(92,82,62,.13)'
      c.fillRect(q() * 512, q() * 256, 1 + q() * 3, 1 + q() * 3)
    }
    // Road splash banked along the foot.
    const splash = c.createLinearGradient(0, 256, 0, 110)
    splash.addColorStop(0, 'rgba(64,54,38,.62)')
    splash.addColorStop(.4, 'rgba(84,72,52,.24)')
    splash.addColorStop(1, 'rgba(84,72,52,0)')
    c.fillStyle = splash
    c.fillRect(0, 110, 512, 146)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = 'rgba(58,46,30,' + (.08 + q() * .24) + ')'
      const low = q() ** 2
      c.beginPath()
      c.ellipse(q() * 512, 256 - low * 110, .5 + q() ** 3 * 3, .5 + q() * 1.6, q() - .5, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 46; i++) {
      const x = q() * 512, long = 24 + q() * 150, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(96,84,60,.3)')
      run.addColorStop(1, 'rgba(96,84,60,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 1.5 + q() * 4, long)
    }
    // Rust bleeding from the four corner bolts and from scrapes.
    for (const [x, y] of [[26, 30], [486, 30], [26, 222], [486, 222]]) {
      const bleed = c.createLinearGradient(0, y, 0, y + 70)
      bleed.addColorStop(0, 'rgba(130,66,26,.75)')
      bleed.addColorStop(1, 'rgba(130,66,26,0)')
      c.fillStyle = bleed
      c.fillRect(x - 6, y, 12, 70)
      c.fillStyle = 'rgba(112,56,24,.8)'
      c.beginPath()
      c.arc(x, y, 9, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = i % 3 ? 'rgba(60,58,50,.4)' : 'rgba(128,70,32,.6)'
      c.lineWidth = .8 + q() * 2
      const x = q() * 512, y = 60 + q() * 180
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (q() - .5) * 90, y + (q() - .5) * 18)
      c.stroke()
    }
    // What is left of a pasted handbill on one bay in three: faded paper torn away in strips, its lines of
    // characters broken off, and the grey paste marks of older ones beside it.
    if (variant === 1) {
      c.fillStyle = 'rgba(120,108,82,.22)'
      c.fillRect(268, 62, 58, 84)
      c.save()
      c.beginPath()
      c.moveTo(142, 50)
      for (let x = 150; x <= 236; x += 7) c.lineTo(x, 48 + q() * 6)
      for (let y = 60; y <= 150; y += 9) c.lineTo(232 + q() * 8, y)
      for (let x = 226; x >= 146; x -= 8) c.lineTo(x, 104 + q() * 46)
      c.clip()
      c.fillStyle = '#c9a892'
      c.fillRect(130, 40, 130, 130)
      c.fillStyle = 'rgba(122,38,28,.82)'
      c.font = '700 30px serif'
      c.fillText('\u{5409}\u{623f}\u{62db}\u{79df}', 128, 80)
      c.fillStyle = 'rgba(48,32,24,.7)'
      c.font = '18px serif'
      for (const [i, line] of ['\u{55ae}\u{8eab}\u{5bbf}\u{4f4d}', '\u{6c34}\u{96fb}\u{5168}\u{5305}', '\u{8acb}\u{5167}\u{6d3d}'].entries()) c.fillText(line, 152, 102 + i * 20)
      for (let i = 0; i < 700; i++) {
        c.fillStyle = q() < .6 ? 'rgba(232,226,212,.4)' : 'rgba(84,70,48,.22)'
        c.fillRect(136 + q() * 110, 42 + q() * 110, 1 + q() * 3, 1 + q() * 2)
      }
      c.restore()
    }
  }) })
}

function board(g: T.Group, x: number, ground: number, z: number, width: number, variant: number, r: () => number) {
  const high = .386, middle = .085 + high / 2
  const sheet = new T.PlaneGeometry(width - .019, high - .019, 32, 16)
  const dents = [0, 1].map(() => ({ x: (r() - .5) * width * .7, y: (r() - .5) * high * .6, deep: (r() - .5) * .022 }))
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    let dent = 0
    for (const d of dents) dent += d.deep * Math.exp(-((at.getX(i) - d.x) ** 2 + (at.getY(i) - d.y) ** 2) / .008)
    // Keep the sheet flat at the fasteners and where it meets the frame.
    const margin = Math.min(width / 2 - Math.abs(at.getX(i)), high / 2 - Math.abs(at.getY(i)))
    at.setZ(i, dent * T.MathUtils.smoothstep(margin, .09, .15))
  }
  sheet.computeVertexNormals()
  // Both faces follow the same dents.
  for (const s of [-1, 1]) {
    const face = sheet.clone()
    if (s < 0) {
      const index = face.index!.array, uv = face.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
      for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
      face.computeVertexNormals()
    }
    const mesh = new T.Mesh(face, sheetFace(variant))
    mesh.position.set(x, ground + middle, z + s * .004)
    g.add(mesh)
  }
  const frame = paintwork('greyWorn'), bolt = plain('#6b3f25', .85, .25)
  const strip = (w: number, h: number, dx: number, dy: number) => {
    const mesh = new T.Mesh(metres(new RoundedBoxGeometry(w, h, .022, 1, .003), r()), frame)
    mesh.position.set(x + dx, ground + middle + dy, z)
    g.add(mesh)
  }
  for (const s of [-1, 1]) {
    strip(width + .018, .018, 0, s * high / 2)
    strip(.018, high - .019, s * width / 2, 0)
    // Lugs that tie the frame to the posts.
    for (const up of [-1, 1]) strip(.015, .022, s * (width / 2 + .017), up * high * .34)
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const s of [-1, 1]) {
    const head = new T.Mesh(new T.CylinderGeometry(.007, .01, .005, 8).rotateX(s * Math.PI / 2), bolt)
    // Match the rust trails painted at the sheet's bolt centres.
    const dx = (width - .019) * (.5 - 26 / 512)
    const dy = (high - .019) * (.5 - (sy > 0 ? 30 : 34) / 256)
    head.position.set(x + sx * dx, ground + middle + sy * dy, z + s * .007)
    g.add(head)
  }
}

// Rust washed off a foot and dirt banked round it, soaked into the paving.
let blot: T.Material | undefined
function stain(g: T.Group, x: number, ground: number, z: number, size: number, r: () => number) {
  blot ??= new T.MeshBasicMaterial({
    map: canvasMap(128, 128, c => {
      const q = random(311)
      for (let i = 0; i < 90; i++) {
        const a = q() * Math.PI * 2, far = q() * q() * 50, px = 64 + Math.cos(a) * far, py = 64 + Math.sin(a) * far, wide = 4 + q() * 14
        const soft = c.createRadialGradient(px, py, 0, px, py, wide)
        soft.addColorStop(0, q() < .5 ? 'rgba(92,44,18,.3)' : 'rgba(14,12,8,.34)')
        soft.addColorStop(1, 'rgba(20,14,8,0)')
        c.fillStyle = soft
        c.fillRect(px - wide, py - wide, wide * 2, wide * 2)
      }
    }),
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  })
  const ring = new T.RingGeometry(.097, size, 32)
  const points = ring.attributes.position
  for (let i = 0; i < points.count; i++) {
    if (i >= 33) points.setY(i, points.getY(i) * .6)
    ring.attributes.uv.setXY(i, .5 + points.getX(i) / (size * 2), .5 + points.getY(i) / (size * 1.2))
  }
  const mesh = new T.Mesh(ring, blot)
  mesh.rotation.set(-Math.PI / 2, 0, r() * .6 - .3)
  mesh.position.set(x, ground + .00025, z)
  g.add(mesh)
}
