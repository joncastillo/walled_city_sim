import * as T from 'three'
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
  const posts: { x: number, lean: number, tip: number }[] = []
  for (let i = 0; i <= bays; i++) {
    const x = west + bay * i, one = new T.Group()
    // No post is quite plumb.
    const lean = (r() - .5) * .022, tip = (r() - .5) * .03
    posts.push({ x, lean, tip })
    one.position.set(x, ground, z)
    one.rotation.set(tip, 0, lean)
    g.add(one)
    const shaft = city ? new RoundedBoxGeometry(post, top, post, 2, .007) : new T.CylinderGeometry(post / 2, post / 2, top, 14)
    add(metres(shaft, r()), paint, 0, top / 2, 0, one)
    add(metres(new T.SphereGeometry(post * .68, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .65, 1), r()), worn, 0, top, 0, one)
    if (city) add(metres(new RoundedBoxGeometry(post + .014, .012, post + .014, 1, .004), r()), paint, 0, top - .004, 0, one)
    // A bed of grout, the bolted foot plate on it, and the rust that creeps up from the weld.
    add(new T.CylinderGeometry(.082, .096, .012, 14), grout, 0, .004, 0, one)
    add(metres(new RoundedBoxGeometry(.125, .012, .125, 1, .003), r()), rust, 0, .015, 0, one)
    add(new T.CylinderGeometry(post * .62, post * .86, .05, city ? 4 : 14, 1, true).rotateY(city ? Math.PI / 4 : 0), rust, 0, .045, 0, one)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(new T.CylinderGeometry(.011, .011, .009, 6), steel, sx * .044, .025, sz * .044, one)
      add(new T.CylinderGeometry(.005, .005, .016, 6), steel, sx * .044, .033, sz * .044, one)
    }
    stain(g, x, ground, z, .2 + r() * .1, r)
  }
  // The rails run from post to post. One that has been backed into stays bowed toward the road or the walk.
  const struck = Math.floor(r() * bays)
  for (let i = 0; i < bays; i++) {
    const from = west + bay * i, x = from + bay / 2
    for (const [level, h] of heights.entries()) {
      const bow = i === struck && level === 1 ? (city ? .05 : .065) * (r() < .5 ? -1 : 1) : (r() - .5) * .008
      const sag = i === struck && level === 1 ? -.022 : -.002
      add(rail(bay - post * .6, city ? .022 : .017, city, bow, sag, r()), paint, x, ground + h, z)
      if (level === 1 && city) {
        // The capping strip, its paint rubbed thin by hands and elbows.
        add(rail(bay - post, .034, true, bow, sag, r(), .008), worn, x, ground + h + .026, z)
      }
      for (const end of [-1, 1]) {
        const at = x + end * (bay - post) / 2
        // Cleat at each joint with a bolt head on both faces; rust weeps below it.
        add(new RoundedBoxGeometry(.018, city ? .066 : .048, city ? .056 : .044, 1, .003), r() < .35 ? rust : paint, at, ground + h, z)
        for (const s of [-1, 1]) add(new T.SphereGeometry(.008, 8, 5), steel, at, ground + h, z + s * (city ? .03 : .023))
      }
    }
    if (boards && i % 3 !== 2) board(g, x, ground, z, bay - post - .05, (seed + i) % 3, r)
  }
  // Litter blown against the feet: torn paper, leaves and cigarette ends.
  const scraps = ['#8d8062', '#6e5a34', '#b9b29c', '#4c5230', '#d8d2c0'].map(c => plain(c, .9, 0))
  for (const { x } of posts) for (let k = 0; k < 8; k++) {
    const end = k < 2
    const bit = add(end ? new T.CylinderGeometry(.004, .004, .025 + r() * .015, 6).rotateZ(Math.PI / 2) : new T.BoxGeometry(.012 + r() * .03, .002, .008 + r() * .02),
      scraps[end ? 4 : Math.floor(r() * 4)], x + (r() - .5) * .34, ground + (end ? .006 : .003 + r() * .003), z + (r() - .5) * .2)
    bit.rotation.set(end ? 0 : (r() - .5) * .3, r() * 3, end ? 0 : (r() - .5) * .3)
  }
  // Twine left tied to a post: a turn round it and two ends hanging.
  const tied = posts[1 + Math.floor(r() * Math.max(1, bays - 1))], twine = plain('#8c3a2c', .95, 0)
  const wrap = add(new T.TorusGeometry(post * .72, .004, 5, 16), twine, tied.x, ground + .74, z)
  wrap.rotation.x = Math.PI / 2
  for (const [dx, drop] of [[-.012, .13], [.01, .09]]) {
    const path = new T.CatmullRomCurve3([[0, 0, 0], [dx, -drop * .5, .006], [dx * 2.2, -drop, -.002]].map(p => new T.Vector3(...p)))
    add(new T.TubeGeometry(path, 8, .0028, 5), twine, tied.x, ground + .74, z + post * .72)
  }
  return g
}

// A length of rail along X: square with eased arrises or round tube, bowed (z) and sagged (y) at its middle.
function rail(length: number, half: number, square: boolean, bow: number, sag: number, shift: number, high = half * 2) {
  const geometry = square ? new RoundedBoxGeometry(length, high, half * 2, 3, Math.min(.006, high / 3))
    : new T.CylinderGeometry(half, half, length, 12, 14).rotateZ(Math.PI / 2)
  // The rounded box has no divisions along its length, so split its long triangles before bending it.
  const bent = square ? divided(geometry, length) : geometry
  const at = bent.attributes.position
  for (let i = 0; i < at.count; i++) {
    const k = Math.cos(T.MathUtils.clamp(at.getX(i) / length, -.5, .5) * Math.PI)
    at.setXYZ(i, at.getX(i), at.getY(i) + sag * k, at.getZ(i) + bow * k)
  }
  bent.computeVertexNormals()
  return metres(bent, shift)
}

function divided(source: T.BufferGeometry, length: number) {
  let flat = source.index ? source.toNonIndexed() : source
  for (let pass = 0; pass < 5; pass++) {
    const from = flat.attributes.position.array, out: number[] = []
    for (let i = 0; i < from.length; i += 9) {
      const p = [0, 3, 6].map(k => [from[i + k], from[i + k + 1], from[i + k + 2]])
      const spans = [0, 1, 2].map(k => Math.abs(p[k][0] - p[(k + 1) % 3][0]))
      const long = spans.indexOf(Math.max(...spans))
      if (spans[long] <= length / 12) { out.push(...p.flat()); continue }
      const a = p[long], b = p[(long + 1) % 3], c = p[(long + 2) % 3], mid = a.map((v, k) => (v + b[k]) / 2)
      out.push(...a, ...mid, ...c, ...mid, ...b, ...c)
    }
    flat = new T.BufferGeometry()
    flat.setAttribute('position', new T.Float32BufferAttribute(out, 3))
  }
  flat.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2))
  return flat
}

// Lay the paint at true scale: one tile is 0.5 m, whichever way a face points.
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
      uv.setXY(k, u / .5 + shift, v / .5 + shift * 3.7)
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

const coats = { green: '#2f5142', greenWorn: '#667d6c', grey: '#8b918d', greyWorn: '#a3a49d' }
const painted = new Map<string, T.MeshStandardMaterial>()
// Old gloss paint: faded in patches, chipped to red primer and rust, with runs and road dust.
function paintwork(name: keyof typeof coats) {
  let material = painted.get(name)
  if (material) return material
  const size = 512, bare = name.endsWith('Worn')
  const chips = (colour: CanvasRenderingContext2D, rough: CanvasRenderingContext2D) => {
    const q = random(911 + name.length)
    colour.fillStyle = coats[name]
    colour.fillRect(0, 0, size, size)
    rough.fillStyle = bare ? '#6a6a6a' : '#8a8a8a'
    rough.fillRect(0, 0, size, size)
    for (let i = 0; i < 150; i++) {
      const x = q() * size, y = q() * size, wide = 12 + q() * 60
      const soft = colour.createRadialGradient(x, y, 0, x, y, wide)
      soft.addColorStop(0, q() < .55 ? 'rgba(190,200,180,.13)' : 'rgba(8,16,10,.2)')
      soft.addColorStop(1, 'rgba(60,70,60,0)')
      colour.fillStyle = soft
      colour.fillRect(x - wide, y - wide, wide * 2, wide * 2)
    }
    for (let i = 0; i < 3200; i++) {
      colour.fillStyle = q() < .5 ? 'rgba(214,206,184,.2)' : 'rgba(20,18,12,.22)'
      colour.fillRect(q() * size, q() * size, 1 + q() * 2, 1 + q() * 2)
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
    for (let i = 0; i < (bare ? 130 : 55); i++) {
      const x = q() * size, y = q() * size, radius = 1.5 + q() * q() * (bare ? 15 : 11), turn = 40 + i
      blob(colour, x, y, radius * 1.5, 'rgba(176,184,160,.45)', turn)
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
  rough.width = rough.height = size
  const map = canvasMap(size, size, c => chips(c, rough.getContext('2d')!))
  const roughnessMap = new T.CanvasTexture(rough)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  material = new T.MeshStandardMaterial({ map, roughnessMap, bumpMap: roughnessMap, bumpScale: -.6, roughness: 1, metalness: .15 })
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
  const high = .41, middle = .085 + high / 2, sheet = new T.PlaneGeometry(width, high, 20, 8)
  const dents = [0, 1].map(() => ({ x: (r() - .5) * width * .7, y: (r() - .5) * high * .6, deep: (r() - .5) * .022 }))
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    let dent = 0
    for (const d of dents) dent += d.deep * Math.exp(-((at.getX(i) - d.x) ** 2 + (at.getY(i) - d.y) ** 2) / .008)
    at.setZ(i, dent)
  }
  sheet.computeVertexNormals()
  // Both faces follow the same dents.
  for (const s of [-1, 1]) {
    const face = sheet.clone()
    if (s < 0) {
      const p = face.attributes.position, index = face.index!.array as Uint16Array
      for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i))
      face.rotateY(Math.PI)
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i), -p.getZ(i))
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
    strip(.018, high, s * width / 2, 0)
    // Lugs that tie the frame to the posts.
    for (const up of [-1, 1]) strip(.04, .022, s * (width / 2 + .025), up * high * .34)
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const s of [-1, 1]) {
    const head = new T.Mesh(new T.SphereGeometry(.01, 8, 5), bolt)
    head.position.set(x + sx * (width / 2 - .04), ground + middle + sy * (high / 2 - .045), z + s * .009)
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
  const mesh = new T.Mesh(new T.PlaneGeometry(size * 2, size * 1.2), blot)
  mesh.rotation.set(-Math.PI / 2, 0, r() * .6 - .3)
  mesh.position.set(x, ground + .002, z)
  g.add(mesh)
}
