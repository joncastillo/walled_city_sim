// The brothel's furnishings, after the two pink rooms of public/references/arranz.jpg. Furnishings only.
import { asCloth } from '../../../materials/grain'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { b1Part } from '../../architecture/b1-parts'
import { onDresser, onStand, type Paints } from './toilet-things'

type XYZ = [number, number, number]
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void

export const picture = (seed: number, draw: Draw) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  draw(canvas.getContext('2d')!, random(seed))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
// Stains, scuffs and grain over whatever is already painted.
export const wear = (c: CanvasRenderingContext2D, r: () => number, dirt = 1) => {
  for (let i = 0; i < 70 * dirt; i++) {
    const x = r() * 512, y = r() * 512, size = 8 + r() * 60, g = c.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, `rgba(48,22,14,${.04 + r() * .1})`)
    g.addColorStop(1, 'rgba(48,22,14,0)')
    c.fillStyle = g
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  for (let i = 0; i < 5000; i++) {
    c.fillStyle = r() < .5 ? 'rgba(255,240,225,.09)' : 'rgba(20,8,6,.13)'
    c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2)
  }
}
const flower = (c: CanvasRenderingContext2D, x: number, y: number, size: number, petal: string, heart: string) => {
  c.fillStyle = petal
  for (let i = 0; i < 5; i++) {
    c.beginPath()
    c.arc(x + Math.cos(i * 1.256) * size, y + Math.sin(i * 1.256) * size, size * .72, 0, 7)
    c.fill()
  }
  c.fillStyle = heart
  c.beginPath()
  c.arc(x, y, size * .6, 0, 7)
  c.fill()
}
const cloth = (seed: number, ground: string, petal: string, heart: string, size: number) => picture(seed, (c, r) => {
  c.fillStyle = ground
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) flower(c, i * 64 + (j % 2) * 32 + r() * 8, j * 64 + r() * 8 + 20, size, petal, heart)
  wear(c, r, .3)
})

const made = new Map<string, T.MeshLambertMaterial>()
// 'lit' is how much of the rose lamp light a surface gives back.
const finish = (name: string, map: () => T.Texture | null, color = '#ffffff', lit = .16) => {
  if (!made.has(name)) {
    const picture = map()
    made.set(name, new T.MeshLambertMaterial({ color, map: picture, emissive: new T.Color('#ff3f66').multiplyScalar(lit),
      emissiveMap: picture, side: T.DoubleSide }))
    if (/quilt|pillow|towel|sheet|curtain|cloth/.test(name)) asCloth(made.get(name)!)
  }
  return made.get(name)!
}
const plain = (color: string, lit = .12) => finish(color + lit, () => picture(parseInt(color.slice(1), 16) % 997, (c, r) => {
  c.fillStyle = color
  c.fillRect(0, 0, 512, 512)
  wear(c, r)
}), '#ffffff', lit)
const timber = (name: string, base: string, lit = .1) => finish(name, () => picture(91, (c, r) => {
  c.fillStyle = base
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 260; i++) {
    c.strokeStyle = r() < .5 ? 'rgba(30,12,6,.3)' : 'rgba(230,170,120,.14)'
    c.lineWidth = .5 + r() * 2
    const y = r() * 512
    c.beginPath()
    c.moveTo(0, y)
    c.bezierCurveTo(170, y + r() * 14 - 7, 340, y + r() * 14 - 7, 512, y)
    c.stroke()
  }
  wear(c, r)
}), '#ffffff', lit)

const boards = () => finish('boards', () => picture(7, (c, r) => {
  for (let i = 0; i < 8; i++) {
    c.fillStyle = ['#84503f', '#74432f', '#8f5a46', '#6c3d30'][Math.floor(r() * 4)]
    c.fillRect(i * 64, 0, 64, 512)
    c.fillStyle = '#2a130e'
    c.fillRect(i * 64, 0, 3, 512)
    c.fillRect(i * 64, r() * 512, 64, 3)
    for (let j = 0; j < 14; j++) {
      c.strokeStyle = 'rgba(30,10,6,.3)'
      c.beginPath()
      const x = i * 64 + r() * 62
      c.moveTo(x, 0)
      c.lineTo(x + r() * 8 - 4, 512)
      c.stroke()
    }
  }
  wear(c, r, 1.6)
}), '#ffffff', .1)
// Old pink paper: faded stripes and sprigs, damp at the foot, patches where it has come away.
const paper = () => finish('paper', () => picture(23, (c, r) => {
  c.fillStyle = '#c4727f'
  c.fillRect(0, 0, 512, 512)
  for (let x = 0; x < 512; x += 32) { c.fillStyle = 'rgba(120,35,55,.28)'; c.fillRect(x, 0, 9, 512) }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) flower(c, i * 64 + 20, j * 74 + (i % 2) * 37 + 16, 5, 'rgba(235,190,185,.55)', 'rgba(130,40,50,.6)')
  for (let i = 0; i < 6; i++) {
    const x = r() * 512, y = r() * 400
    c.fillStyle = '#a5897a'
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 6; k++) c.lineTo(x + r() * 46 - 12, y + k * 9 + r() * 8)
    c.fill()
  }
  const damp = c.createLinearGradient(0, 330, 0, 512)
  damp.addColorStop(0, 'rgba(60,25,20,0)')
  damp.addColorStop(1, 'rgba(60,25,20,.62)')
  c.fillStyle = damp
  c.fillRect(0, 330, 512, 182)
  wear(c, r, 1.3)
}), '#ffffff', .2)

const add = (g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ) => {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const block = (g: T.Object3D, at: XYZ, size: XYZ, material: T.Material, soft = .006) =>
  add(g, new RoundedBoxGeometry(...size, 2, Math.min(soft, ...size.map(v => v * .45))), material, at)
const disc = (g: T.Object3D, at: XYZ, radius: number, high: number, material: T.Material, top = radius) =>
  add(g, new T.CylinderGeometry(top, radius, high, 20), material, at)
const tube = (g: T.Object3D, points: XYZ[], radius: number, material: T.Material) =>
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 6, radius, 6), material, [0, 0, 0])
// A sheet of cloth w by d, its height (and any sideways pull) given across it.
function drape(g: T.Object3D, w: number, d: number, material: T.Material, shape: (x: number, z: number) => XYZ) {
  const geometry = new T.PlaneGeometry(w, d, 56, 36).rotateX(-Math.PI / 2), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) at.setXYZ(i, ...shape(at.getX(i), at.getZ(i)))
  geometry.computeVertexNormals()
  return add(g, geometry, material, [0, 0, 0])
}
const folds = (x: number, z: number) => .018 * Math.sin(x * 17 + Math.sin(z * 9) * 2.2) * Math.cos(z * 7 - x * 3) +
  .011 * Math.sin(x * 31 - z * 23) + .006 * Math.sin(z * 47 + x * 11)
// Cloth over a mattress: flat on top, hanging past the edges.
const over = (w: number, d: number, top: number, fall: number) => (x: number, z: number): XYZ => {
  const past = (v: number, half: number) => Math.max(0, Math.abs(v) - half)
  const out = Math.max(past(x, w / 2), past(z, d / 2)), hang = Math.min(1, out / .06)
  return [Math.sign(x) * (Math.min(Math.abs(x), w / 2) + hang * .012 + .006 * Math.sin(z * 40) * hang),
    top - Math.min(out, fall) + folds(x, z) * (1 - hang * .6),
    Math.sign(z) * (Math.min(Math.abs(z), d / 2) + hang * .012 + .012 * Math.sin(x * 34) * hang)]
}

// One curved end of an iron bed, across Z at x.
function bedEnd(g: T.Object3D, x: number, high: number, d: number, iron: T.Material) {
  const top = (z: number) => high - .2 * Math.abs(z / (d / 2)) ** 3
  const arch = Array.from({ length: 9 }, (_, i): XYZ => { const z = (i / 8 - .5) * d; return [x, top(z), z] })
  tube(g, [[x, 0, -d / 2], [x, .42, -d / 2], ...arch, [x, .42, d / 2], [x, 0, d / 2]], .028, iron)
  rod(g, [x, .36, -d / 2], [x, .36, d / 2], .015, iron, 8)
  for (let i = -6; i <= 10; i++) for (const lean of [-1, 1]) {
    // Each strut climbs from the lower rail until it meets the arch or a post.
    const from = i * .13 - .26, points: XYZ[] = []
    for (let t = 0; t <= 1; t += .05) {
      const z = lean * (from + t * .55), y = .36 + t * .55
      if (Math.abs(z) < d / 2 && y < top(z)) points.push([x, y, z])
    }
    if (points.length > 1) rod(g, points[0], points[points.length - 1], .01, iron, 5)
  }
  for (const z of [-d / 2, d / 2]) add(g, new T.SphereGeometry(.032, 10, 8), plain('#c49a52'), [x, high - .17, z])
}

// A painted iron bed, its curved ends filled with a diamond lattice. Head to -X, 1.85 by .82 m.
function bed(seed: number) {
  const g = new T.Group(), iron = plain('#c79a98', .2), w = 1.82, d = .8
  for (const [x, high] of [[-w / 2, .98], [w / 2, .8]]) bedEnd(g, x, high, d, iron)
  for (const z of [-d / 2, d / 2]) block(g, [0, .34, z], [w, .06, .028], iron)
  block(g, [0, .4, 0], [w - .06, .13, d - .05], finish('ticking', () => cloth(3, '#b3a48f', '#8d7a68', '#6e5d50', 4)), .045)
  const sheet = seed % 2 ? finish('sheet-a', () => cloth(11, '#d9a0a4', '#a8485a', '#e9c9b0', 9))
    : finish('sheet-b', () => cloth(13, '#cfa6a8', '#8a4a6a', '#f0d9d0', 11))
  drape(g, w - .02, d + .26, sheet, over(w - .07, d - .05, .503, .175))
  // The quilt thrown back over the foot in a ridge of folds.
  const quilt = seed % 2 ? finish('quilt-a', () => cloth(17, '#8f1f33', '#d9786a', '#e6b34a', 13))
    : finish('quilt-b', () => cloth(19, '#a83a2c', '#e0a0a0', '#3f6a55', 12))
  const lay = over(.8, d - .03, .54, .19)
  drape(g, .84, d + .26, quilt, (x, z) => {
    const [px, y, pz] = lay(x, z)
    const ridge = .085 * Math.exp(-(((x + .25 - z * .16) / .09) ** 2)) + .03 * Math.abs(Math.sin(x * 9 + z * 6))
    return [px + .46, y + ridge, pz]
  })
  const pillow = new T.SphereGeometry(1, 32, 20), at = pillow.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), square = (v: number) => Math.sign(v) * Math.abs(v) ** .55
    at.setXYZ(i, square(x) * .17, y * .072 * (1 - .35 * (x * x) * (z * z)) + .008 * Math.sin(x * 9 + z * 7), square(z) * .29)
  }
  pillow.computeVertexNormals()
  add(g, pillow, finish('pillow', () => cloth(29, '#e8d3c4', '#b5485a', '#7a8c62', 6)), [-w / 2 + .23, .585, .02]).rotation.y = .09
  return g
}

// The big red paper lantern of the drawing, hung on its cord from the ceiling.
function lantern() {
  const g = new T.Group(), y = 1.78, r = .215
  const silk = finish('lantern', () => picture(5, (c, r2) => {
    const glow = c.createRadialGradient(256, 256, 30, 256, 256, 380)
    glow.addColorStop(0, '#f0281c')
    glow.addColorStop(1, '#9e0a12')
    c.fillStyle = glow
    c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 32) { c.fillStyle = '#7d0a12'; c.fillRect(x, 0, 4, 512) }
    for (let h = 40; h < 512; h += 62) { c.fillStyle = 'rgba(110,8,14,.5)'; c.fillRect(0, h, 512, 2) }
    wear(c, r2, .4)
  }), '#ffffff', 0)
  silk.emissive.set('#777777')
  const paperShape = new T.SphereGeometry(1, 64, 24, 0, Math.PI * 2, .32, Math.PI - .64), at = paperShape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), h = at.getY(i), z = at.getZ(i), rib = 1 + .045 * Math.abs(Math.sin(Math.atan2(z, x) * 8)) - .03
    at.setXYZ(i, x * r * rib, h * r * .86, z * r * rib)
  }
  paperShape.computeVertexNormals()
  add(g, paperShape, silk, [0, y, 0])
  const gilt = plain('#b98a34', .3)
  for (const s of [-1, 1]) {
    disc(g, [0, y + s * .178, 0], .085, .04, gilt)
    add(g, new T.TorusGeometry(.086, .006, 6, 24).rotateX(Math.PI / 2), gilt, [0, y + s * .158, 0])
  }
  rod(g, [0, y + .19, 0], [0, 2.52, 0], .006, plain('#3a1c14'), 6)
  disc(g, [0, y - .23, 0], .022, .06, gilt, .012)
  const thread = plain('#a5101c', .35), jitter = random(61)
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, q = .012 + .034 * jitter()
    rod(g, [Math.cos(a) * q * .5, y - .25, Math.sin(a) * q * .5], [Math.cos(a) * q * 1.3, y - .46 - jitter() * .03, Math.sin(a) * q * 1.3], .0035, thread, 4)
  }
  return g
}

// Small things. Each sits with its foot at the point given.
function bottle(g: T.Object3D, x: number, y: number, z: number, color: string, high = .11) {
  disc(g, [x, y + high / 2, z], .022, high, plain(color, .1))
  disc(g, [x, y + high + .014, z], .008, .028, plain('#d8c9a0'))
}
function slippers(g: T.Object3D, x: number, z: number, turn: number) {
  for (const s of [-1, 1]) {
    const one = new T.Group()
    block(one, [0, .009, 0], [.09, .018, .23], plain('#3c1c20'), .009)
    add(one, new T.TorusGeometry(.042, .013, 6, 16, Math.PI), plain('#b8283c'), [0, .016, -.04])
    one.position.set(x + s * .065, .012, z + s * .025)
    one.rotation.y = turn + s * .12
    g.add(one)
  }
}
// The chest of drawers with the round mirror, its front to +Z. .56 wide, .34 deep.
function dresser() {
  const g = new T.Group(), wood = timber('rosewood', '#6d2c28'), dark = timber('shadow', '#401714'), brass = plain('#c49a52', .25)
  g.userData.proceduralDresser = true
  block(g, [0, .37, 0], [.56, .62, .33], wood, .014)
  block(g, [0, .7, 0], [.6, .035, .36], dark, .012)
  for (const x of [-.25, .25]) for (const z of [-.13, .13]) rod(g, [x, 0, z], [x, .08, z], .022, dark, 8)
  for (const [y, high] of [[.57, .15], [.39, .17], [.19, .19]]) {
    block(g, [0, y, .17], [.5, high - .022, .014], dark)
    block(g, [0, y, .177], [.47, high - .048, .014], wood)
    for (const x of [-.1, .1]) add(g, new T.SphereGeometry(.015, 8, 6), brass, [x, y, .192])
  }
  for (const x of [-.14, .14]) rod(g, [x, .72, -.09], [x * 1.3, .99, -.09], .012, dark, 8)
  add(g, new T.TorusGeometry(.128, .016, 10, 36), dark, [0, .98, -.09])
  add(g, new T.CircleGeometry(.122, 36), finish('glass', () => picture(41, (c, r) => {
    const sky = c.createLinearGradient(60, 0, 450, 512)
    sky.addColorStop(0, '#d9b9bc')
    sky.addColorStop(.55, '#8a5866')
    sky.addColorStop(1, '#c8939a')
    c.fillStyle = sky
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = 'rgba(255,240,240,.35)'
    c.beginPath(); c.moveTo(90, 512); c.lineTo(300, 0); c.lineTo(370, 0); c.lineTo(160, 512); c.fill()
    wear(c, r, .6)
  }), '#ffffff', .5), [0, .98, -.088])
  block(g, [-.02, .725, .03], [.32, .006, .2], finish('doily', () => cloth(43, '#ded0c0', '#b98f8c', '#ded0c0', 9)))
  bottle(g, -.21, .72, .06, '#5d8a72'); bottle(g, -.15, .72, .1, '#b8506a', .07); bottle(g, .2, .72, -.03, '#d8b46a', .14)
  disc(g, [.14, .745, .09], .045, .04, plain('#c9566a'))
  disc(g, [.02, .735, .05], .05, .016, plain('#d8d2c2'))
  block(g, [-.05, .735, .1], [.13, .014, .03], plain('#3a2420'))
  return g
}
// The narrow dressing stand with the tall round-headed glass, and its enamel basin below.
function stand() {
  const g = new T.Group(), wood = timber('rosewood', '#6d2c28'), dark = timber('shadow', '#401714')
  for (const x of [-.2, .2]) rod(g, [x, 0, -.08], [x, 1.42, -.08], .017, dark, 8)
  for (const x of [-.2, .2]) rod(g, [x, 0, .14], [x, .66, .14], .017, dark, 8)
  block(g, [0, .66, .03], [.46, .03, .3], wood)
  block(g, [0, .58, .03], [.42, .12, .25], wood)
  add(g, new T.SphereGeometry(.014, 8, 6), plain('#c49a52', .25), [0, .58, .165])
  const shape = new T.Shape()
  shape.moveTo(-.15, 0); shape.lineTo(.15, 0); shape.lineTo(.15, .48); shape.absarc(0, .48, .15, 0, Math.PI, false); shape.lineTo(-.15, 0)
  add(g, new T.ShapeGeometry(shape, 24), finish('tall-glass', () => null, '#a9707c', .12), [0, .76, -.075])
  tube(g, [[-.16, .75, -.07], [-.16, 1.24, -.07], [-.11, 1.36, -.07], [0, 1.4, -.07], [.11, 1.36, -.07], [.16, 1.24, -.07], [.16, .75, -.07]], .018, dark)
  rod(g, [-.16, .75, -.07], [.16, .75, -.07], .018, dark, 8)
  bottle(g, -.15, .675, .08, '#b8506a', .09); bottle(g, -.08, .675, .12, '#5d8a72', .06)
  disc(g, [.09, .695, .07], .05, .04, plain('#d8d2c2'), .085)
  // A towel over the side rail, and the basin on the low shelf.
  drape(g, .16, .34, finish('towel', () => cloth(47, '#d6c6b8', '#a8485a', '#d6c6b8', 7)), (x, z) =>
    [.25 + Math.sin((z + .17) * 2) * .006, .66 - Math.abs(z + .02) * 1.6 + folds(x * 3, z) * .3, .03 + Math.max(-.04, Math.min(.04, z)) + x * .9])
  block(g, [0, .2, .03], [.42, .022, .24], wood)
  disc(g, [0, .26, .03], .09, .1, plain('#d9d3c4'), .14)
  add(g, new T.TorusGeometry(.14, .008, 6, 28).rotateX(Math.PI / 2), plain('#7a2830'), [0, .31, .03])
  return g
}
// The square bedside stool with its drawer, and the tissue box and ashtray left on it.
function nightstool() {
  const g = new T.Group(), wood = timber('rosewood', '#6d2c28'), dark = timber('shadow', '#401714')
  block(g, [0, .47, 0], [.34, .035, .34], wood, .01)
  block(g, [0, .41, 0], [.3, .09, .3], dark)
  add(g, new T.SphereGeometry(.012, 8, 6), plain('#c49a52', .25), [0, .41, .162])
  for (const x of [-.13, .13]) for (const z of [-.13, .13]) rod(g, [x, 0, z], [x, .46, z], .019, dark, 8)
  for (const z of [-.13, .13]) rod(g, [-.13, .14, z], [.13, .14, z], .01, dark, 6)
  block(g, [-.05, .53, -.04], [.16, .07, .1], plain('#d79aa4'), .012)
  drape(g, .07, .07, plain('#efe6dc', .2), (x, z) => [x - .05, .575 + .03 * (1 - Math.abs(x) * 24) + folds(x * 5, z * 5) * .4, z - .04])
  disc(g, [.09, .5, .07], .045, .02, plain('#7f9a92'), .052)
  return g
}
function thermos(g: T.Object3D, x: number, z: number) {
  disc(g, [x, .17, z], .07, .34, plain('#a5283a'))
  disc(g, [x, .36, z], .07, .04, plain('#c9ccc4'), .045)
  disc(g, [x, .405, z], .03, .05, plain('#c9ccc4'))
  add(g, new T.TorusGeometry(.07, .008, 6, 20, Math.PI), plain('#8b8c84'), [x + .06, .2, z]).rotation.z = -Math.PI / 2
}

// What lines a booth: paper on its four walls, boards underfoot and the clutter on them. The origin is the middle
// of the booth floor; its doorway is in the +Z wall from 'from' to 'to'.
function booth(w: number, d: number, from: number, to: number, latticed: boolean) {
  const g = new T.Group(), high = 2.5
  const sheet = (at: XYZ, width: number, height: number, turn: number, material: T.MeshLambertMaterial, tile = 1.15) => {
    const geometry = new T.PlaneGeometry(width, height), uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / tile + at[0], uv.getY(i) * height / tile)
    add(g, geometry, material, at).rotation.y = turn
  }
  add(g, new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), boards(), [0, .008, 0])
  sheet([0, high / 2, -d / 2 + .006], w, high, 0, paper())
  sheet([-w / 2 + .006, high / 2, 0], d, high, Math.PI / 2, paper())
  sheet([w / 2 - .006, high / 2, 0], d, high, -Math.PI / 2, paper())
  for (const [a, b] of [[-w / 2, from], [to, w / 2]]) sheet([(a + b) / 2, high / 2, d / 2 - .006], b - a, high, Math.PI, paper())
  const skirt = timber('shadow', '#401714')
  block(g, [0, .045, -d / 2 + .018], [w, .09, .018], skirt)
  for (const s of [-1, 1]) block(g, [s * (w / 2 - .018), .045, .015], [.018, .09, d - .06], skirt)
  // A woven mat before the bed, the slippers on it, and a thermos in the corner.
  const mat = finish('mat', () => picture(53, (c, r) => {
    c.fillStyle = '#9c4a52'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 10) for (let x = (y / 10 % 2) * 10; x < 512; x += 20) { c.fillStyle = 'rgba(40,10,14,.32)'; c.fillRect(x, y, 10, 10) }
    c.strokeStyle = '#d9a38c'
    c.lineWidth = 18
    c.strokeRect(34, 34, 444, 444)
    wear(c, r, 1.2)
  }))
  drape(g, .78, .46, mat, (x, z) => [x - .08, .018 + .004 * Math.max(0, Math.sin(x * 14 + z * 9)), z + .26])
  slippers(g, .16, .2, latticed ? -.5 : .4)
  thermos(g, -w / 2 + .12, latticed ? .5 : -.02)
  // Cigarette ends and screws of paper by the foot of the bed.
  const litter = random(71 + (latticed ? 1 : 0))
  for (let i = 0; i < 16; i++) {
    const x = (litter() - .5) * (w - .2), z = -.02 + litter() * (d / 2 - .05)
    if (i % 3) rod(g, [x, .016, z], [x + .035 * Math.cos(i), .016, z + .035 * Math.sin(i)], .0045, plain('#d9cbb4'), 5)
    else add(g, new T.IcosahedronGeometry(.022, 0), plain('#d8c0b8'), [x, .022, z])
  }
  // A picture calendar and a robe on its hook, on the back wall.
  const print = finish('print', () => picture(59, (c, r) => {
    c.fillStyle = '#e4d6c0'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#a8202c'
    c.fillRect(30, 26, 452, 110)
    c.fillStyle = '#e8c566'
    c.font = 'bold 92px serif'
    c.textAlign = 'center'
    c.fillText(String.fromCharCode(0x606d, 0x559c, 0x767c, 0x8ca1), 256, 112)
    for (let i = 0; i < 26; i++) flower(c, 80 + r() * 350, 190 + r() * 170, 9 + r() * 15, r() < .5 ? '#c4475c' : '#d98a92', '#e8c566')
    c.fillStyle = '#4a3428'
    c.font = '34px serif'
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) c.fillText(String(j * 7 + i + 1), 62 + i * 65, 418 + j * 36)
    wear(c, r, .8)
  }))
  const calendar = add(g, new T.PlaneGeometry(.26, .38), print, latticed ? [-w / 2 + .016, 1.55, -.3] : [-w / 2 + .34, 1.42, -d / 2 + .016])
  calendar.rotation.set(0, latticed ? Math.PI / 2 : 0, latticed ? 0 : -.03)
  if (latticed) {
    // The back window of small panes, lit rose from the light-well behind.
    const pane = finish('pane', () => picture(67, (c, r) => {
      c.fillStyle = '#d8707c'
      c.fillRect(0, 0, 512, 512)
      wear(c, r, 1.8)
    }), '#ffffff', .42)
    add(g, new T.PlaneGeometry(1.6, .98), pane, [-.14, 1.62, -d / 2 + .014])
    const frame = timber('shadow', '#401714')
    for (let i = 0; i <= 7; i++) block(g, [-.94 + i * 1.6 / 7, 1.62, -d / 2 + .026], [i % 7 && i !== 4 ? .018 : .045, 1.02, .022], frame)
    for (let j = 0; j <= 4; j++) block(g, [-.14, 1.13 + j * .245, -d / 2 + .026], [1.64, j % 4 ? .018 : .045, .018], frame)
    add(g, new T.PlaneGeometry(.72, .98), pane, [w / 2 - .014, 1.62, -.34]).rotation.y = -Math.PI / 2
    for (let i = 0; i <= 3; i++) block(g, [w / 2 - .026, 1.62, -.7 + i * .24], [.022, 1.02, i % 3 ? .018 : .045], frame)
    for (let j = 0; j <= 4; j++) block(g, [w / 2 - .026, 1.13 + j * .245, -.34], [.018, j % 4 ? .018 : .045, .76], frame)
  } else {
    const spare = new T.Group()
    bedEnd(spare, 0, 1.45, .62, plain('#c79a98', .2))
    spare.position.set(-w / 2 + .05, 0, -.36)
    g.add(spare)
    const hook: XYZ = [w / 2 - .34, 1.62, -d / 2 + .04]
    add(g, new T.SphereGeometry(.018, 8, 6), plain('#8b8c84'), hook)
    drape(g, .34, .72, finish('robe', () => cloth(73, '#7d2a4a', '#d98a92', '#e8c566', 10)), (x, z) => {
      const down = z / .72 + .5, spread = .25 + .75 * Math.min(1, down * 2.4)
      return [hook[0] + x * spread, hook[1] - down * .72, hook[2] + .012 + .03 * spread * Math.sin(x * 38) ** 2]
    })
  }
  return g
}

// How much of the rose light each surface of a Blender part gives back, and the lantern that shines of itself.
const rose: Record<string, number> = { 'br-glow': 1.5, 'br-figure-glaze': .06, 'br-clock-face-paper': .05, 'br-fan-paint': .08, 'br-blade-paint': .08, 'br-blade-gloss': .06, 'br-clockshine': .5, 'br-iron': .08, 'br-steel-chrome': .025, 'br-glass': .09, 'br-paper': .2, 'br-pane': .42, 'br-gilt': .3, 'br-thread': .35, 'br-boards': .1,
  'br-brass': .025, 'br-rosewood': .1, 'br-shadow': .1,
  'br-wool': .04, 'br-cuff': .04, 'br-china': .06, 'br-greensilk': .05, 'br-aluminium': .06 }
const lit = new Set<T.Material>()
function light(m: T.MeshStandardMaterial) {
  if (lit.has(m)) return
  lit.add(m)
  if (m.name === 'br-lampsilk' || m.name === 'br-glow' && m.vertexColors) {
    // The glow follows the shading modelled into the part, so the lamp and the candle flames have a hot heart.
    if (m.name === 'br-glow') m.emissive.set('#ffc070').multiplyScalar(1.15)
    else m.emissive.set('#a8a8a8')
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= vColor.rgb * vColor.rgb;`)
    }
    m.customProgramCacheKey = () => 'br-heart'
  } else if (m.name === 'br-silk') {
    m.emissive.set('#777777')
  } else {
    m.emissive.set('#ff3f66').multiplyScalar(rose[m.name] ?? .14)
    // A library surface's picture only shades the part's own colour, so the glow takes the colour, not the picture.
    if (!m.map || m.userData.textured) m.emissive.multiply(m.color)
  }
  m.emissiveMap = m.userData.textured ? null : m.map
}
// Small things inside a part that have lines of their own, by part and material. The rest of a part is narrated as
// the furniture it belongs to. See game/documentary/lines/rooms-trades.json.
const named = (id: string, ...materials: string[]) => Object.fromEntries(materials.map(m => ['br-' + m, id]))
const inBooth = { ...named('room-brcalendar', 'calendar', 'string'), ...named('room-brslippers', 'mat', 'fringe', 'sole', 'strap'),
  ...named('room-brflask', 'flask', 'band', 'steel'), ...named('room-brlitter', 'butt', 'filter', 'screw'),
  ...named('room-switch', 'switch', 'bakelite', 'conduit') }
const things: Record<string, Record<string, string>> = {
  'br-booth-east': { ...inBooth, ...named('room-brpane', 'pane', 'putty', 'newsprint', 'tape') },
  'br-booth-west': { ...inBooth, ...named('room-brrobe', 'robe', 'sash'), ...named('room-ironbed', 'iron') },
  'br-partitions': { ...named('room-brcurtain', 'curtain', 'hem', 'sash'), ...named('room-brbill', 'bill') },
  'br-stool': { ...named('room-brtissues', 'tissuebox', 'slot', 'tissue'), ...named('room-brashtray', 'ashtray', 'butt') },
  'br-table': { ...named('room-brteapot', 'china'), ...named('room-brashtray', 'ashtray', 'butt'), ...named('room-brseeds', 'husk') },
  'br-kettle': named('room-brbiscuits', 'biscuit', 'label'),
  'br-shrine': named('room-brguanyu', 'figure-glaze'),
}
// A part modelled by tools/blender/b1/brothel2f.py. The code shape stands in until the parts have loaded.
const modelled = (name: string, draw: () => T.Object3D = () => new T.Group(), rosy = true) => () => {
  const g = new T.Group()
  if (!b1Part(g, name)) return draw()
  const own = things[name]
  if (own) g.traverse(o => { if (o instanceof T.Mesh && own[(o.material as T.Material).name]) tag(o, own[(o.material as T.Material).name]) })
  if (rosy) g.traverse(o => { if (o instanceof T.Mesh) light(o.material as T.MeshStandardMaterial) })
  // Timber shared with the rose lit rooms stays unlit out in the passage.
  else g.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const own = (o.material as T.MeshStandardMaterial).clone()
    // Not in the light bake: a little of their own colour stands in for the passage lamps on the walls behind.
    own.emissive.set('#ffffff').multiplyScalar(.14)
    // As in light(): a library surface's picture only shades the part's own colour.
    if (!own.map || own.userData.textured) own.emissive.multiply(own.color)
    own.emissiveMap = own.userData.textured ? null : own.map
    o.material = own
  })
  return g
}

// Years of smoke or a standing shadow on the wall behind a fitting, multiplied over the paint so its cracks stay.
function stained(make: () => T.Object3D, at: XYZ, wide: number, high: number, seed: number, depth = .11) {
  return () => {
    const g = new T.Group(), r = random(seed)
    g.add(make())
    const map = picture(seed, c => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 70; i++) {
        const x = 256 + (r() - .5) * 250, y = 290 + (r() - .5) * 260 - (r() * r()) * 150, size = 30 + r() * 90
        const soot = c.createRadialGradient(x, y, 0, x, y, size)
        soot.addColorStop(0, `rgba(92, 62, 40, ${depth})`)
        soot.addColorStop(1, 'rgba(92, 62, 40, 0)')
        c.fillStyle = soot
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    })
    const smoke = new T.MeshBasicMaterial({ map, blending: T.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false, fog: false })
    add(g, new T.PlaneGeometry(wide, high), smoke, at)
    return g
  }
}

// The toiletries and old glass added to a part, with the soot the piece has left on the wall behind it.
function dressed(make: () => T.Object3D, over: (g: T.Object3D, paints: Paints) => void) {
  return () => {
    const g = make()
    over(g, { picture, plain })
    return g
  }
}

export const brothelProps: Record<string, () => T.Object3D> = {
  ironbed: modelled('br-bed1', () => bed(1)), ironbed2: modelled('br-bed2', () => bed(2)), redlantern: modelled('br-lantern', lantern),
  mirrordresser: stained(dressed(modelled('br-dresser', dresser), onDresser), [0, .8, -.183], .66, 1.15, 31, .16),
  mirrorstand: stained(dressed(modelled('br-stand', stand), onStand), [0, .95, -.152], .6, 1.35, 37, .16), nightstool: modelled('br-stool', nightstool),
  // Booth sizes and doorways as walled in the room module.
  boothwest: modelled('br-booth-west', () => booth(2.02, 1.58, -.39, .46, false)),
  booth: modelled('br-booth-east', () => booth(1.98, 1.58, -.37, .48, true)),
  brothelwork: modelled('br-partitions', undefined, false),
  // The two south rooms, drawn in place of the shared props of the same names.
  brvanity: modelled('br-vanity'), brstool: modelled('br-sstool'), brscreen: modelled('br-screen'), brdresses: modelled('br-dresses'),
  brcoat: modelled('br-coat'), brwashstand: modelled('br-washstand'), brtable: modelled('br-table'), brkettle: modelled('br-kettle'),
  brbags: modelled('br-bags'),
  // tools/blender/b1/brothel-small.py
  brshrine: stained(modelled('br-shrine'), [0, 1.9, .0148], .82, 1.05, 41, .2), brfan: modelled('br-fan'),
  brclock: stained(modelled('br-clock'), [.025, 1.95, .019], .52, .52, 43, .17),
}
