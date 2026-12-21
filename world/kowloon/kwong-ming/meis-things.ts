// Mei's home only: her beds, washing, curtain, table, bags and washer, built with real cloth, paint and tin after
// the photo of a crowded family room (public/references/study-6.jpg). Each has its back to -Z and its origin on the
// floor, like the other kinds in furnishing.ts.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../engine/objects'
import { about, tag } from '../../../engine/tag'
import { canvasMap } from '../../../materials/canvas-map'
import { weave } from '../../../components/household/cloth'
import { crowdedWall } from '../../../components/household/crowded-wall'

type XYZ = [number, number, number]
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const made = new Map<string, T.MeshStandardMaterial>()
function memo(key: string, make: () => T.MeshStandardMaterial) {
  if (!made.has(key)) made.set(key, make())
  return made.get(key)!
}
// Threads, dirt and faded patches over whatever was painted.
function worn(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, amount = 1) {
  for (let i = 0; i < w * h / 14; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,244,214,.14)' : 'rgba(40,22,12,.13)'
    c.fillRect(r() * w, r() * h, 1 + r(), 1 + r() * 2)
  }
  for (let i = 0; i < 26 * amount; i++) {
    const x = r() * w, y = r() * h, s = 6 + r() * w / 8, fade = c.createRadialGradient(x, y, 0, x, y, s)
    fade.addColorStop(0, i % 3 ? 'rgba(92,62,30,.16)' : 'rgba(240,228,200,.14)')
    fade.addColorStop(1, 'rgba(92,62,30,0)')
    c.fillStyle = fade
    c.fillRect(x - s, y - s, s * 2, s * 2)
  }
}
const printed = (key: string, w: number, h: number, draw: Draw, rough = .95) => memo(key, () => {
  const r = random(key.length * 131 + w)
  const map = canvasMap(w, h, c => draw(c, r))
  return new T.MeshStandardMaterial({ map, roughness: rough, side: T.DoubleSide })
})
// One pair of weave maps for each size of cloth, shared by every colour.
const weaves = new Map<number, T.MeshStandardMaterial>()
function woven(material: T.MeshStandardMaterial, metres: number) {
  if (!weaves.has(metres)) weaves.set(metres, weave(new T.MeshStandardMaterial(), metres, metres))
  const { normalMap, roughnessMap, normalScale } = weaves.get(metres)!
  Object.assign(material, { normalMap, roughnessMap, roughness: 1 })
  material.normalScale.copy(normalScale)
  return material
}
const cloth = (key: string, w: number, h: number, draw: Draw, metres = .6) => memo(key, () => woven(printed(key + ':print', w, h, draw).clone(), metres))
let soiled: T.Texture | undefined
const plain = (color: string, metres = .6) => memo('plain' + color + metres, () => {
  soiled ??= canvasMap(128, 128, c => { c.fillStyle = '#f1ede4'; c.fillRect(0, 0, 128, 128); worn(c, random(5), 128, 128) })
  return woven(new T.MeshStandardMaterial({ color, map: soiled, side: T.DoubleSide }), metres)
})
const solid = (color: string, roughness: number, metalness = 0) => memo('solid' + color + roughness + metalness, () => new T.MeshStandardMaterial({ color, roughness, metalness }))

const redIron = () => printed('redIron', 64, 256, (c, r) => {
  c.fillStyle = '#7c2620'; c.fillRect(0, 0, 64, 256)
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(45,18,10,.45)' : 'rgba(170,90,60,.4)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 3, 1 + r() * 6) }
}, .45)
// The blue and white striped sheet, the orange flowered blanket, the ochre pillow with its plaid towel and the
// blue checked quilt of the photo.
const sheet = () => cloth('sheet', 256, 256, (c, r) => {
  c.fillStyle = '#d8d3c1'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = 'rgba(78,112,160,.78)'
  for (let x = 0; x < 256; x += 64) { c.fillRect(x, 0, 20, 256); c.fillRect(x + 28, 0, 3, 256); c.fillRect(x + 36, 0, 3, 256) }
  c.fillStyle = 'rgba(78,112,160,.3)'
  for (let y = 0; y < 256; y += 64) c.fillRect(0, y, 256, 14)
  worn(c, r, 256, 256, 1.4)
})
function flower(c: CanvasRenderingContext2D, x: number, y: number, s: number, petal: string, heart: string) {
  c.fillStyle = petal
  for (let k = 0; k < 5; k++) { const a = Math.PI * 2 * k / 5; c.beginPath(); c.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * .85, s * .48, a, 0, Math.PI * 2); c.fill() }
  c.fillStyle = heart; c.beginPath(); c.arc(x, y, s * .42, 0, Math.PI * 2); c.fill()
}
const blanket = (key = 'orange', ground = '#b4572e', petal = '#e2ab72') => cloth(key, 256, 256, (c, r) => {
  c.fillStyle = ground; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = r() * 256
    c.strokeStyle = petal; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 24, y - 8, x + 18, y + 26, x + 40, y + 20); c.stroke()
    flower(c, x, y, 7 + r() * 7, petal, ground)
  }
  worn(c, r, 256, 256)
})
const plaid = () => cloth('plaid', 256, 256, (c, r) => {
  c.fillStyle = '#c9a15c'; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 48) for (const [o, w, color] of [[0, 14, 'rgba(110,34,28,.62)'], [19, 3, 'rgba(240,226,190,.7)'], [27, 6, 'rgba(52,54,40,.45)']] as const) {
    c.fillStyle = color; c.fillRect(i + o, 0, w, 256); c.fillRect(0, i + o, 256, w)
  }
  worn(c, r, 256, 256)
}, .4)
const checked = () => cloth('checked', 512, 512, (c, r) => {
  c.fillStyle = '#d9d6c6'; c.fillRect(0, 0, 512, 512)
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const blue = (x + y) % 2 === 0, cx = x * 64 + 32, cy = y * 64 + 32
    if (blue) { c.fillStyle = '#2b4f8f'; c.fillRect(x * 64, y * 64, 64, 64) }
    flower(c, cx, cy, 11, blue ? '#7f9ac4' : '#4a6aa4', blue ? '#2b4f8f' : '#d9d6c6')
    for (const [dx, dy] of [[-21, -21], [21, -21], [-21, 21], [21, 21]]) flower(c, cx + dx, cy + dy, 3, blue ? '#d9d6c6' : '#4a6aa4', '#8aa0c0')
  }
  worn(c, r, 512, 512)
}, .7)

function add(g: T.Group, geometry: T.BufferGeometry, material: T.Material, [x, y, z]: XYZ = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
function tube(g: T.Group, points: XYZ[], radius: number, material: T.Material, tension = .5) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', tension)
  return add(g, new T.TubeGeometry(path, Math.max(2, points.length * 5), radius, 6), material)
}
const stick = (g: T.Group, a: XYZ, b: XYZ, radius: number, material: T.Material, sides = 10) => {
  const from = new T.Vector3(...a), to = new T.Vector3(...b)
  const mesh = add(g, new T.CylinderGeometry(radius, radius, from.distanceTo(to), sides), material, from.clone().lerp(to, .5).toArray() as XYZ)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  return mesh
}
function reshape(geometry: T.BufferGeometry, move: (p: T.Vector3) => void) {
  const at = geometry.attributes.position, p = new T.Vector3()
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); move(p); at.setXYZ(i, p.x, p.y, p.z) }
  geometry.computeVertexNormals()
  return geometry
}
// A stuffed cushion: full in the middle, thin at the seams, creased where a head has been.
function cushion(w: number, h: number, d: number, seed: number) {
  return reshape(new T.SphereGeometry(1, 24, 18), p => {
    const square = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
    const x = square(p.x, .42), z = square(p.z, .42)
    const full = (1 - .72 * Math.max(Math.abs(x), Math.abs(z)) ** 4)
    const crease = .09 * Math.sin(x * 9 + z * 4 + seed) * Math.sin(z * 7 - x * 3) - .3 * Math.exp(-(x * x + z * z) * 5) * Math.max(0, p.y)
    p.set(x * w / 2, square(p.y, .8) * h / 2 * full * (1 + crease), z * d / 2)
  })
}
// A cloth over a mattress top: flat with soft creases, falling over the long sides.
function cover(w: number, d: number, drop: number, seed: number) {
  const r = random(seed), a = r() * 6, b = r() * 6
  const sheet = new T.PlaneGeometry(w + .02, d + drop * 2, 24, 22).rotateX(-Math.PI / 2)
  return reshape(sheet, p => {
    const over = Math.max(0, Math.abs(p.z) - d / 2), side = Math.sign(p.z)
    const crease = .007 * Math.sin(p.x * 17 + p.z * 9 + a) + .005 * Math.sin(p.z * 31 - p.x * 7 + b) + .004 * Math.sin(p.x * 43 + b)
    if (over > 0) p.set(p.x, -over + crease, side * (d / 2 + .012 + .012 * Math.sin(p.x * 21 + a) * over / drop))
    else p.y = crease
  })
}
// A blanket pushed back into a heap: deep folds that die out at the hem.
function heap(w: number, d: number, high: number, seed: number) {
  const r = random(seed), a = r() * 6, b = r() * 6
  const top = new T.PlaneGeometry(w, d, 30, 22).rotateX(-Math.PI / 2)
  return reshape(top, p => {
    const u = p.x / w * 2, v = p.z / d * 2
    const body = Math.max(0, (1 - u ** 4) * (1 - v ** 4))
    const fold = .62 + .26 * Math.sin(u * 7 + v * 3 + a) + .2 * Math.sin(v * 9 - u * 4 + b)
    p.y = high * body ** .5 * Math.max(.15, fold) + .006 * Math.sin(u * 23 + v * 17)
    p.x += .025 * Math.sin(v * 8 + a) * Math.abs(u)
    p.z += .03 * Math.sin(u * 6 + b) * Math.abs(v)
  })
}
const slab = (g: T.Group, size: XYZ, at: XYZ, material: T.Material, round = .015) => add(g, new RoundedBoxGeometry(...size, 2, Math.min(round, ...size.map(s => s * .45))), material, at)

// A tin with its printed label, standing on y.
const label = (key: string, draw: Draw) => printed('tin-' + key, 256, 128, draw, .4)
const campbell = () => label('campbell', (c, r) => {
  c.fillStyle = '#b4211e'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#e8e2d0'; c.fillRect(0, 64, 256, 64)
  c.textAlign = 'center'
  for (const x of [64, 192]) {
    c.fillStyle = '#f2ecdc'; c.font = 'italic 34px "Segoe Script", cursive'; c.fillText("Campbell's", x, 44, 118)
    c.fillStyle = '#b4211e'; c.font = 'bold 28px Georgia'; c.fillText('SOUP', x, 108)
    c.fillStyle = '#c9a54a'; c.beginPath(); c.arc(x, 66, 11, 0, Math.PI * 2); c.fill()
  }
  worn(c, r, 256, 128)
})
const soy = () => label('soy', (c, r) => {
  c.fillStyle = '#b02a20'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#e9d9a8'; c.fillRect(0, 14, 256, 5); c.fillRect(0, 108, 256, 5)
  c.textAlign = 'center'; c.font = 'bold 40px "Microsoft JhengHei", serif'
  for (const x of [64, 192]) { c.fillText('生抽王', x, 72, 110); c.font = '20px serif'; c.fillText('珠江橋牌', x, 98); c.font = 'bold 40px "Microsoft JhengHei", serif' }
  worn(c, r, 256, 128)
})
function tin(g: T.Group, x: number, y: number, z: number, radius: number, high: number, material: T.Material, turn: number) {
  const steel = solid('#9a9a8e', .38, .65)
  add(g, new T.CylinderGeometry(radius, radius, high, 20, 1, true), material, [x, y + high / 2, z]).rotation.y = turn
  for (const h of [.004, high]) {
    add(g, new T.CylinderGeometry(radius * .94, radius * .94, .004, 20), steel, [x, y + h - .002, z])
    add(g, new T.TorusGeometry(radius, .0032, 6, 20).rotateX(Math.PI / 2), steel, [x, y + h, z])
  }
}
function bottle(g: T.Group, x: number, z: number, turn: number) {
  const glass = solid('#2b1a10', .15, .1)
  const outline = [[0, 0], [.034, 0], [.036, .012], [.036, .15], [.028, .185], [.013, .21], [.012, .25], [.015, .253], [0, .253]]
  add(g, new T.LatheGeometry(outline.map(([r, h]) => new T.Vector2(r, h)), 16), glass, [x, 0, z])
  add(g, new T.CylinderGeometry(.0367, .0367, .07, 16, 1, true), soy(), [x, .09, z]).rotation.y = turn
  add(g, new T.CylinderGeometry(.015, .015, .022, 12), solid('#a5241c', .4), [x, .256, z])
}
function underBed(g: T.Group, length: number, depth: number) {
  about(g, 'home-steel-tins', () => {
    const r = random(9), front = depth / 2 - .12
    for (let i = 0; i < 3; i++) tin(g, -.55 + i * .085, 0, front - r() * .03, .037, .105, campbell(), r() * 6)
    tin(g, -.51, .105, front - .02, .037, .105, campbell(), 1.3)
    for (let i = 0; i < 3; i++) bottle(g, -.24 + i * .085, front - r() * .08, r() * 6)
    tin(g, .12, 0, front - .12, .11, .23, printed('biscuit', 256, 128, (c, random) => {
      c.fillStyle = '#41607a'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#d9b45a'; c.fillRect(0, 12, 256, 6); c.fillRect(0, 108, 256, 6)
      for (let i = 0; i < 8; i++) flower(c, i * 32 + 16, 62, 9, '#e7d8b4', '#a5402f')
      worn(c, random, 256, 128, 2)
    }, .45), 0)
  })
  about(g, 'home-boxes', () => {
    slab(g, [.34, .2, .42], [length / 2 - .28, .1, 0], plain('#8a6a40', .8), .008).rotation.y = .06
    const basin = new T.LatheGeometry([[0, 0], [.14, 0], [.19, .09], [.205, .095], [.188, .1], [.135, .012], [0, .012]].map(([a, b]) => new T.Vector2(a, b)), 28)
    add(g, basin, solid('#8e2f26', .3), [-.62, 0, -.08])
  })
}
// An angle-iron bed of the photo: round red posts with bent head and foot rails, slats, mattress, striped sheet.
function frame(g: T.Group, length: number, depth: number, tiers: number[], top: number) {
  const iron = redIron(), x = length / 2, z = depth / 2
  about(g, 'home-bunk-frame', () => {
    for (const end of [-x, x]) {
      tube(g, [[end, 0, -z], [end, top - .06, -z], [end, top, -z + .07], [end, top, z - .07], [end, top - .06, z], [end, 0, z]], .019, iron, .05)
      for (const lift of tiers) {
        stick(g, [end, lift + .24, -z], [end, lift + .24, z], .011, iron)
        for (let k = 1; k < 5; k++) stick(g, [end, lift, -z + depth * k / 5], [end, lift + .24, -z + depth * k / 5], .0075, iron, 6)
      }
      for (const side of [-z, z]) add(g, new T.CylinderGeometry(.024, .028, .03, 12), solid('#2a211c', .8), [end, .015, side])
    }
    for (const lift of tiers) {
      for (const side of [-z, z]) slab(g, [length, .055, .025], [0, lift - .028, side], iron, .004)
      slab(g, [length - .04, .018, depth - .02], [0, lift, 0], plain('#8a6b45', 1), .004)
      slab(g, [length - .05, .09, depth - .04], [0, lift + .054, 0], sheet(), .035)
    }
  })
  about(g, 'home-blanket', () => {
    for (const lift of tiers) add(g, cover(length - .06, depth - .04, .085, Math.round(lift * 100)), sheet(), [0, lift + .103, 0])
  })
}
function ladder(g: T.Group, x: number, z: number, top: number) {
  const iron = redIron()
  about(g, 'home-bunk-ladder', () => {
    for (const side of [x, x + .24]) stick(g, [side, .02, z + .05], [side, top, z], .013, iron)
    for (let h = .28; h < top - .1; h += .27) stick(g, [x, h, z + .045], [x + .24, h, z + .045], .012, iron)
  })
}
function bedding(g: T.Group, length: number, depth: number, lift: number, throwOn: T.Material, seed: number) {
  const top = lift + .11
  about(g, 'home-pillow', () => {
    add(g, cushion(.34, .11, depth - .2, seed), plain('#c2984f', .4), [length / 2 - .23, top + .05, 0]).rotation.y = .09
    add(g, cover(.25, depth * .46, .035, seed + 3), plaid(), [length / 2 - .23, top + .1, .02]).rotation.y = .12
  })
  about(g, 'home-blanket', () => {
    add(g, heap(length * .5, depth * .72, .15, seed), throwOn, [-length * .2, top, -.07]).rotation.y = -.05
    add(g, cover(length * .22, depth - .05, .1, seed + 7), throwOn, [-length * .02, top + .008, 0])
  })
}

function meiBed() {
  const g = new T.Group(), length = 1.72, depth = .8
  frame(g, length, depth, [.34], .98)
  bedding(g, length, depth, .34, blanket(), 4)
  underBed(g, length, depth)
  about(g, 'home-folded-clothes', () => {
    add(g, heap(.3, .24, .06, 31), plain('#211d20', .3), [.16, .455, .2])
    add(g, heap(.2, .14, .05, 33), plain('#2c2830', .3), [.3, .455, .26])
  })
  return g
}
function meiBunk() {
  const g = new T.Group(), length = 1.72, depth = .76
  frame(g, length, depth, [.34, 1.34], 1.76)
  bedding(g, length, depth, .34, blanket('rose', '#8e4a50', '#d9b7a2'), 14)
  bedding(g, length, depth, 1.34, blanket('green', '#52685a', '#c2bd93'), 22)
  ladder(g, .12, depth / 2, 1.62)
  underBed(g, length, depth)
  return g
}

// The high rack over the bed: a quilt rolled in its blue checked cover, a flat carton and more bedding.
function meiShelf() {
  const g = new T.Group(), iron = redIron()
  about(g, 'home-boxes', () => {
    for (const z of [.03, .5]) stick(g, [-.86, 1.62, z], [.86, 1.62, z], .016, iron)
    for (let x = -.86; x <= .87; x += .215) stick(g, [x, 1.63, .03], [x, 1.63, .5], .007, iron, 6)
    for (const x of [-.82, .82]) { stick(g, [x, 1.62, .5], [x, 1.36, .02], .011, iron); stick(g, [x, 1.36, .02], [x, 1.66, .02], .011, iron) }
    slab(g, [.66, .46, .014], [.46, 1.88, .035], plain('#a8843c', .8), .004).rotation.z = -.07
    slab(g, [.5, .2, .38], [.55, 1.74, .25], plain('#94713f', .8), .008).rotation.y = .08
  })
  about(g, 'home-stored-quilt', () => {
    // Folded in three under its cover: soft square layers, the top one falling over the edge of the rack.
    for (const [i, [wide, deep]] of [[1.08, .48], [1.03, .46], [.96, .44]].entries()) {
      const layer = reshape(new RoundedBoxGeometry(wide, .11, deep, 3, .052), p => {
        p.y += .016 * Math.sin(p.x * 13 + i * 2) * Math.sin(p.z * 11 + i) - .02 * (p.x / wide) ** 2
        p.z += .012 * Math.sin(p.x * 9 + i * 3)
      })
      add(g, layer, checked(), [-.3 + (i - 1) * .02, 1.685 + i * .105, .27]).rotation.y = (i - 1) * .035
    }
    add(g, cover(.6, .46, .2, 41), checked(), [-.42, 1.965, .28]).rotation.y = .04
    add(g, heap(.42, .34, .1, 8), plain('#d8d5ca'), [-.1, 1.97, .24])
  })
  return g
}

// Washing on a bamboo pole: shirts, trousers and towels with a front, a back and hanging folds.
function limb(top: number, bottom: number, high: number, flat: number, seed: number) {
  return reshape(new T.CylinderGeometry(top, bottom, high, 16, 10, true), p => {
    const down = .5 - p.y / high, a = Math.atan2(p.z, p.x)
    const fold = 1 + .13 * down * Math.sin(a * 5 + seed + down * 3) + .07 * Math.sin(down * 14 + a * 2 + seed)
    p.x *= fold
    p.z = p.z * flat * fold + .012 * Math.sin(down * 7 + seed) * down
    p.y += .014 * Math.sin(a * 3 + seed) * Math.max(0, down - .8) * 5
  })
}
function meiWashing() {
  const g = new T.Group(), pole = solid('#a58a52', .6), r = random(19), wide = 1.6, high = 2.2
  about(g, 'home-washing', () => {
    stick(g, [-wide / 2, high, 0], [wide / 2, high, 0], .014, pole)
    for (let x = -wide / 2 + .08; x < wide / 2; x += .31) add(g, new T.TorusGeometry(.015, .0028, 5, 12).rotateY(Math.PI / 2), pole, [x, high, 0])
    const colours = ['#8f9a86', '#c9c4b2', '#4c5f7a', '#a4785c', '#7d4a46']
    for (let i = 0; i < 4; i++) {
      const piece = new T.Group(), material = plain(colours[(i * 2 + 1) % colours.length], .5), kind = [0, 2, 1, 0][i]
      piece.position.set(-.55 + i * .37 + (r() - .5) * .04, high - .02, 0)
      piece.rotation.y = (r() - .5) * .7
      g.add(piece)
      if (kind === 2) {
        const towel = reshape(new T.PlaneGeometry(.27, .78, 12, 20), p => {
          const t = .5 - p.y / .78, leg = t < .5 ? -1 : 1, down = Math.abs(t - .5) * 2
          p.set(p.x * (1 - .06 * down) + .008 * Math.sin(down * 9), -down * .39 + .012 * (1 - Math.min(1, down * 8)), leg * (.018 + .012 * down) + .022 * down * Math.sin(p.x * 34 + leg))
        })
        add(piece, towel, i % 2 ? plaid() : plain('#d5cdb6', .3), [0, .025, 0])
        continue
      }
      // A wire hanger, or two pegs for trousers.
      tube(piece, [[0, .035, 0], [.02, .015, 0], [0, -.005, 0], [0, -.045, 0]], .0028, solid('#75756c', .4, .6))
      if (kind === 0) {
        tube(piece, [[-.14, -.1, 0], [0, -.045, 0], [.14, -.1, 0]], .0035, solid('#75756c', .4, .6), 0)
        add(piece, limb(.135, .15, .4, .2, i * 3), material, [0, -.29, 0])
        add(piece, limb(.042, .135, .05, .22, i), material, [0, -.068, 0])
        for (const s of [-1, 1]) add(piece, limb(.052, .034, .27, .32, i + s), material, [s * .16, -.22, 0]).rotation.z = s * .32
      } else {
        stick(piece, [-.11, -.05, 0], [.11, -.05, 0], .006, pole)
        add(piece, limb(.11, .105, .16, .22, i), material, [0, -.13, 0])
        for (const s of [-1, 1]) add(piece, limb(.056, .038, .46, .28, i * 2 + s), material, [s * .052, -.43, 0]).rotation.z = s * .035
      }
    }
  })
  return g
}

// A cotton curtain gathered on a wire: deep folds, a little pulled to one side.
function meiCurtain() {
  const g = new T.Group(), steel = solid('#8b8c84', .4, .6)
  const print = cloth('curtain', 256, 256, (c, r) => {
    c.fillStyle = '#8b4038'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 46; i++) { const x = r() * 256, y = r() * 256; flower(c, x, y, 5 + r() * 4, i % 3 ? '#c48a6c' : '#d8c9a4', '#6e5a3a') }
    worn(c, r, 256, 256, 1.5)
  }, .5)
  about(g, 'home-window-shade', () => {
    stick(g, [-.57, 1.96, 0], [.57, 1.96, 0], .008, steel)
    const fall = reshape(new T.PlaneGeometry(1.08, 1.62, 76, 12), p => {
      const t = .5 - p.y / 1.62, u = p.x / 1.08
      const pleat = Math.sin(u * 58 + 1.4 * Math.sin(u * 13)) * (.022 + .022 * t) + .012 * Math.sin(u * 23 + t * 5)
      p.set(p.x * (1 - .1 * Math.sin(t * 2.4)) - .03 * t * t, p.y + .008 * Math.sin(u * 30) * t, pleat)
    })
    add(g, fall, print, [0, 1.13, 0])
    for (let i = 0; i < 9; i++) add(g, new T.TorusGeometry(.017, .0035, 5, 12).rotateY(Math.PI / 2), steel, [-.5 + i * .125, 1.95, 0])
  })
  return g
}

// Plastic bags on nails, one from the Wellcome supermarket, with a winnowing basket and a red basin beside them.
function bag(g: T.Group, x: number, neck: number, wide: number, drop: number, deep: number, material: T.Material, seed: number) {
  const sack = reshape(new T.SphereGeometry(1, 22, 16), p => {
    const full = .16 + .84 * Math.sqrt(Math.min(1, Math.max(0, (1 - p.y) * .72)))
    const a = Math.atan2(p.z, p.x), side = 1 - p.y * p.y
    const crease = 1 + .05 * Math.sin(a * 5 + seed + p.y * 3) * side + .025 * Math.sin(p.y * 9 + a * 2 + seed)
    p.set(p.x * full * crease * wide / 2, Math.max(p.y, -.78 - .06 * p.x) * drop / 2, p.z * full * crease * deep / 2)
  })
  add(g, sack, material, [x, neck - drop / 2, deep / 2 + .01])
  for (const s of [-1, 1]) tube(g, [[x + s * .02, neck - .02, deep / 2], [x + s * wide * .24, neck + .045, deep / 4], [x, neck + .09, .02]], .006, material)
}
function meiShopping() {
  const g = new T.Group(), film = (color: string) => memo('film' + color, () => new T.MeshStandardMaterial({ color, roughness: .16, metalness: .08 }))
  const wellcome = printed('wellcome', 512, 256, (c, r) => {
    c.fillStyle = '#dcc052'; c.fillRect(0, 0, 512, 256)
    c.textAlign = 'center'
    for (const x of [128, 384]) {
      c.fillStyle = '#b8251d'; c.font = 'bold 27px Arial'; c.fillText('WELLCOME', x, 158, 112)
      c.font = 'bold 19px "Microsoft JhengHei", serif'; c.fillText('惠康超級市場', x, 186, 120)
      c.fillRect(x - 52, 98, 104, 16)
    }
    worn(c, r, 512, 256, .6)
  }, .3)
  about(g, 'home-shopping-bags', () => {
    stick(g, [-.45, 1.86, .012], [.45, 1.86, .012], .014, solid('#5c4026', .8))
    bag(g, -.25, 1.77, .34, .48, .19, wellcome, 2)
    bag(g, .08, 1.81, .31, .45, .18, film('#97404e'), 5)
    bag(g, -.08, 1.58, .2, .27, .12, film('#d6d2c4'), 9)
    bag(g, .33, 1.74, .17, .3, .11, film('#54708e'), 12)
    for (const x of [-.27, .04, -.08, .33, .17]) stick(g, [x, 1.86, 0], [x, 1.855, .07], .004, solid('#55524a', .4, .7), 6)
    const rattan = printed('rattan', 256, 256, (c, r) => {
      c.fillStyle = '#9a7440'; c.fillRect(0, 0, 256, 256)
      for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) {
        c.fillStyle = (x / 16 + y / 8) % 2 ? '#b8935a' : '#6e4e2a'; c.fillRect(x, y + 1, 14, 6)
      }
      worn(c, r, 256, 256)
    }, .7)
    const bowl = [[0, 0], [.1, .012], [.17, .05], [.2, .11], [.21, .115], [.195, .125]].map(([a, b]) => new T.Vector2(a, b))
    add(g, new T.LatheGeometry(bowl, 32).rotateX(Math.PI / 2), rattan, [.62, 1.68, .012])
    add(g, new T.TorusGeometry(.202, .012, 8, 32), rattan, [.62, 1.68, .128])
    add(g, new T.LatheGeometry(bowl, 28).rotateX(Math.PI / 2).scale(.62, .62, .7), solid('#96291f', .3), [.19, 1.36, .012])
  })
  return g
}

// The twin tub's small cousin: an enamelled top loader with a lid, a panel of knobs and a drain hose.
function meiWasher() {
  const g = new T.Group()
  const enamel = printed('enamel', 256, 256, (c, r) => {
    c.fillStyle = '#d3d2c6'; c.fillRect(0, 0, 256, 256)
    worn(c, r, 256, 256, 1.6)
    for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(122,66,30,' + (.15 + r() * .5) + ')'; c.fillRect(r() * 256, 236 + r() * 20, 1 + r() * 3, 1 + r() * 4) }
  }, .34)
  about(g, 'home-washer', () => {
    slab(g, [.54, .78, .5], [0, .43, 0], enamel, .05)
    slab(g, [.54, .09, .13], [0, .86, -.185], enamel, .025)
    slab(g, [.45, .024, .33], [0, .829, .06], memo('lid', () => new T.MeshStandardMaterial({ color: '#7d93a0', roughness: .16, metalness: .2 })), .01)
    slab(g, [.12, .014, .026], [0, .848, .2], solid('#c9c8bd', .4), .006)
    for (const x of [-.17, -.06]) add(g, new T.CylinderGeometry(.027, .03, .025, 20).rotateX(Math.PI / 2), solid('#3a3834', .45), [x, .86, -.108])
    slab(g, [.16, .035, .004], [.14, .862, -.12], printed('maker', 256, 64, c => {
      c.fillStyle = '#b9b8ac'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#8e2a22'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText('National', 128, 46)
    }, .3), .001)
    for (const x of [-.22, .22]) for (const z of [-.2, .2]) add(g, new T.CylinderGeometry(.026, .03, .04, 10), solid('#3a342c', .8), [x, .02, z])
    tube(g, [[-.2, .2, -.24], [-.3, .34, -.2], [-.3, .1, -.02], [-.33, .025, .2]], .018, solid('#85877f', .7))
  })
  return g
}

// Her family's wall of stored things, with cloth grain, dust and grime on every colour.
function weathered(width: number, seed: number) {
  const wall = crowdedWall(width, seed)
  wall.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const color = '#' + (o.material as T.MeshLambertMaterial).color.clone().lerp(new T.Color('#8d8270'), .2).getHexString()
    o.material = plain(color, .25)
  })
  return wall
}

// The family's folding table: red flecked laminate, a ribbed aluminium edge and crossed tube legs.
export function meisTableTop(g: T.Group, x: number, z: number, w: number, d: number) {
  const laminate = printed('laminate', 256, 256, (c, r) => {
    c.fillStyle = '#a8301f'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(226,120,80,.45)' : 'rgba(96,18,10,.5)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 2) }
    worn(c, r, 256, 256, .6)
    c.strokeStyle = 'rgba(240,210,190,.16)'
    for (let i = 0; i < 30; i++) { const a = r() * 256, b = r() * 256; c.beginPath(); c.moveTo(a, b); c.lineTo(a + r() * 40 - 20, b + r() * 16 - 8); c.stroke() }
  }, .24)
  const alloy = solid('#b7b6aa', .32, .75), leg = solid('#3f3d39', .42, .6)
  slab(g, [w, .03, d], [x, .745, z], laminate, .006)
  for (const s of [-1, 1]) {
    slab(g, [w + .014, .038, .014], [x, .744, z + s * d / 2], alloy, .006)
    slab(g, [.014, .038, d + .014], [x + s * w / 2, .744, z], alloy, .006)
  }
  for (const s of [-1, 1]) {
    const at = z + s * (d / 2 - .08), l = x - w / 2 + .05, r = x + w / 2 - .05
    stick(g, [l, 0, at], [r, .72, at], .013, leg)
    stick(g, [r, 0, at + s * .03], [l, .72, at + s * .03], .013, leg)
    stick(g, [l, .72, at], [r, .72, at], .01, leg)
  }
  for (const s of [-1, 1]) stick(g, [x + s * (w / 2 - .05), .02, z - d / 2 + .08], [x + s * (w / 2 - .05), .02, z + d / 2 - .08], .009, leg)
}

// What crowds the top of the low cabinet in the photo: red lidded boxes, bottles and jars, a stack of bowls.
export function meisShelfThings(g: T.Group, x: number, y: number, z: number) {
  const red = solid('#a3271d', .32), white = solid('#d9d5c6', .25), lid = solid('#cfc9b8', .4)
  about(g, 'home-steel-tins', () => {
    for (let i = 0; i < 3; i++) {
      slab(g, [.2, .065, .15], [x, y + .035 + i * .082, z], red, .022)
      slab(g, [.21, .018, .16], [x, y + .074 + i * .082, z], lid, .008)
    }
    bottle(g, 0, 0, 1); bottle(g, 0, 0, 3)
    const two = g.children.splice(g.children.length - 8)
    two.forEach((part, i) => { part.position.x += x - .04; part.position.y += y; part.position.z += z + (i < 4 ? .14 : .22); g.add(part) })
    for (let i = 0; i < 5; i++) add(g, new T.LatheGeometry([[0, 0], [.03, 0], [.062, .045], [.056, .045], [.028, .008], [0, .008]].map(([a, b]) => new T.Vector2(a, b)), 24), white, [x - .17, y + i * .016, z])
  })
}

// The dark board of the photo's kitchen corner: stacked red boxes, sauce bottles, jars and bowls.
export function meisPantry(x: number, y: number, z: number) {
  const g = new T.Group(), wood = plain('#3b2016', .9)
  about(g, 'home-steel-tins', () => {
    slab(g, [.62, .025, .2], [x, y, z], wood, .004)
    slab(g, [.62, .07, .012], [x, y - .045, z + .095], wood, .004)
    for (let i = 0; i < 2; i++) {
      slab(g, [.2, .07, .15], [x - .18, y + .05 + i * .092, z], solid('#a3271d', .3), .024)
      slab(g, [.21, .018, .16], [x - .18, y + .091 + i * .092, z], solid('#b9382a', .3), .008)
    }
    for (const [dx, turn] of [[0, 1], [.078, 2.6]]) {
      const bottled = new T.Group()
      bottle(bottled, 0, 0, turn)
      bottled.position.set(x + dx, y + .012, z - .02)
      g.add(bottled)
    }
    for (const [dx, high, color] of [[.16, .12, '#c9c4ae'], [.235, .09, '#8c7a44']] as const) tin(g, x + dx, y + .012, z + .01, .033, high, solid(color, .25, .2), 0)
    for (let i = 0; i < 4; i++) add(g, new T.LatheGeometry([[0, 0], [.028, 0], [.055, .042], [.05, .042], [.025, .008], [0, .008]].map(([a, b]) => new T.Vector2(a, b)), 24), solid('#d9d5c6', .22), [x - .02, y - .11 + i * .015, z + .02])
    slab(g, [.62, .02, .2], [x, y - .125, z], wood, .004)
    for (const side of [-.3, .3]) slab(g, [.018, .14, .2], [x + side, y - .062, z], wood, .004)
  })
  return g
}

export const meisThings: Record<string, () => T.Object3D> = {
  'mei-bed': meiBed, 'mei-bunk': meiBunk, 'mei-shelf': meiShelf, 'mei-washer': meiWasher,
  'mei-washing': meiWashing, 'mei-bedcurtain': meiCurtain, 'mei-shopping': meiShopping,
  'mei-crowd8': () => weathered(.8, 11), 'mei-crowd18': () => weathered(1.8, 41),
  'mei-crowd22': () => weathered(2.2, 53), 'mei-crowd26': () => weathered(2.6, 67),
}
