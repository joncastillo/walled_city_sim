import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { onceLoaded, paintedMap } from '../../../materials/painted'
import { road } from './road-plan'
import { kit, tone } from './road-kit'
import { random } from '../../../engine/objects'

// Kerbside things copied from two 1980s photographs of Tung Tau Tsuen Road (scene database P03 and P06): a red pillar
// hydrant, traffic signals with a banded kerb post and an orange litter bin beside them, the KENT box sign of a
// tobacco store on its own post, and buckets, cartons and a red bag left at the kerb. Sizes are judged by eye against
// people in the photographs. Where each one stands along the road is invented.
type Block = { x: number, z: number, hw: number, hd: number }

function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  return map
}

// Old gloss paint on street iron: the painted chips and grime under any colour.
const enamels = new Map<string, T.MeshStandardMaterial>()
function enamel(color: string, roughness = .5) {
  let m = enamels.get(color + roughness)
  if (!m) enamels.set(color + roughness, m = new T.MeshStandardMaterial({ map: paintedMap('wornenamel', 'color'), bumpMap: paintedMap('wornenamel', 'color'), bumpScale: 1.5, color, roughness, metalness: .15 }))
  return m
}
const turned = (points: [number, number][], segments = 24) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), segments)
type Rand = () => number
// A flake knocked out of paint: a ragged patch showing what lies under, with a pale lifted edge below it.
function flake(c: CanvasRenderingContext2D, r: Rand, x: number, y: number, size: number, under: string) {
  const points = Array.from({ length: 11 }, (_, i) => {
    const a = i / 11 * Math.PI * 2, d = size * (.35 + r() * .9)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * .7]
  })
  for (const [shift, ink] of [[1.6, 'rgba(255,248,225,.45)'], [0, under]] as const) {
    c.fillStyle = ink; c.beginPath()
    points.forEach(([px, py], i) => i ? c.lineTo(px, py + shift) : c.moveTo(px, py + shift))
    c.fill()
  }
}
// Rain runs falling from y, fading out.
function runs(c: CanvasRenderingContext2D, r: Rand, w: number, y: number, n: number, long: number, rgb: string) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, end = y + long * (.2 + r())
    const fade = c.createLinearGradient(0, y, 0, end)
    fade.addColorStop(0, 'rgba(' + rgb + ',' + (.15 + r() * .35) + ')'); fade.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = fade; c.fillRect(x, y, 1 + r() * 4, end - y)
  }
}
// The dirt that gathers where a thing meets the pavement, and the shade under it.
let footStain: T.MeshBasicMaterial | undefined
function grounded(g: T.Group, wide: number, deep: number) {
  footStain ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: drawn(128, 128, c => {
    const r = random(19), fade = c.createRadialGradient(64, 64, 14, 64, 64, 62)
    fade.addColorStop(0, 'rgba(14,11,7,.82)'); fade.addColorStop(.5, 'rgba(18,14,9,.4)'); fade.addColorStop(1, 'rgba(18,14,9,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.3, d = 20 + r() * 40
      c.fillStyle = r() < .8 ? 'rgba(30,22,12,' + (.2 + r() * .4) + ')' : 'rgba(170,158,130,.5)'
      c.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + r() * 2, 1 + r())
    }
  }) })
  const stain = new T.Mesh(new T.PlaneGeometry(wide, deep), footStain)
  stain.rotation.x = -Math.PI / 2
  stain.position.y = .0025
  g.add(stain)
}

// A ring of hexagonal bolt heads standing on a flange.
function bolts(k: ReturnType<typeof kit>, m: T.Material, y: number, radius: number, n: number) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.add(new T.CylinderGeometry(.012, .012, .018, 6), m, Math.cos(a) * radius, y, Math.sin(a) * radius) }
}

export function hydrant() {
  const g = new T.Group(), k = kit(g), red = enamel('#c23226'), cap = enamel('#98261c'), bare = tone('#4a3b30', .6)
  k.add(turned([[0, 0], [.19, 0], [.19, .035], [.13, .055], [.12, .09], [.105, .12], [.1, .5], [.115, .53], [.14, .535], [.14, .575], [.118, .58], [.118, .62], [.105, .665], [.075, .7], [.035, .718], [0, .722]]), red, 0, 0, 0)
  k.tube(cap, 0, .735, 0, .032, .038, .04); k.add(new T.CylinderGeometry(.022, .022, .028, 5), cap, 0, .765, 0)
  bolts(k, bare, .043, .165, 8); bolts(k, bare, .583, .128, 10)
  // Two hose outlets at the sides and the wider one to the road, each with a flange, a cap and its turning nut.
  const outlet = (yaw: number, r: number, y: number) => {
    const o = new T.Group(), p = kit(o)
    p.add(new T.CylinderGeometry(r, r, .08, 18).rotateZ(Math.PI / 2), red, .12, 0, 0)
    p.add(new T.CylinderGeometry(r * 1.25, r * 1.25, .022, 18).rotateZ(Math.PI / 2), red, .165, 0, 0)
    p.add(new T.CylinderGeometry(r * .92, r, .04, 8).rotateZ(Math.PI / 2), cap, .195, 0, 0)
    p.add(new T.CylinderGeometry(r * .34, r * .34, .035, 5).rotateZ(Math.PI / 2), cap, .228, 0, 0)
    o.position.y = y; o.rotation.y = yaw
    g.add(o)
    // The cap's keep chain hangs in a loop back to the barrel.
    const at = (d: number, dy: number) => new T.Vector3(Math.cos(yaw) * d, y + dy, -Math.sin(yaw) * d)
    k.add(new T.TubeGeometry(new T.QuadraticBezierCurve3(at(.2, -r), at(.18, -r - .13), at(.1, -.04)), 12, .004, 4), bare, 0, 0, 0)
  }
  outlet(0, .048, .4); outlet(Math.PI, .048, .4); outlet(Math.PI / 2, .066, .34)
  return g
}

// A three-light signal head on a plain post, facing -x.
export function signal(lit: 0 | 1 | 2) {
  const g = new T.Group(), k = kit(g), post = tone('#3b3f3e', .6), black = tone('#151616', .7)
  k.tube(post, 0, 1.6, 0, .055, .065, 3.2)
  k.tube(post, 0, .08, 0, .1, .12, .16)
  k.box(black, -.1, 2.75, 0, .2, .95, .32)
  const colours = [['#e33a2a', '#4a1512'], ['#e8a22a', '#4a3410'], ['#3fc26a', '#123a1f']]
  for (let i = 0; i < 3; i++) {
    const on = i === lit, lens = new T.Mesh(new T.CircleGeometry(.095, 20), new T.MeshBasicMaterial({ color: colours[i][on ? 0 : 1] }))
    lens.position.set(-.203, 3.05 - i * .3, 0); lens.rotation.y = -Math.PI / 2
    g.add(lens)
    const hood = k.add(new T.CylinderGeometry(.11, .11, .14, 14, 1, true, Math.PI / 2, Math.PI), black, -.27, 3.05 - i * .3, 0)
    hood.rotation.z = Math.PI / 2
    ;(hood.material as T.Material).side = T.DoubleSide
  }
  return g
}

// The painted kerb post's skin: once round it left to right, foot to cap. The middle of the sheet faces the road.
let postSkin: T.MeshStandardMaterial | undefined
function kerbPaint() {
  if (postSkin) return postSkin
  const map = drawn(512, 1024, c => {
    const r = random(207), tall = 1.12, at = (y: number) => 1024 * (1 - y / tall)
    c.fillStyle = '#d6d1c0'; c.fillRect(0, 0, 512, 1024)
    c.fillStyle = '#d29d1c'; c.fillRect(0, at(.6), 512, 1024 - at(.6))
    // Brush strokes and the sag of the last coat.
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(255,250,230,.08)' : 'rgba(60,44,20,.08)'; c.fillRect(r() * 512, r() * 1024, 1 + r() * 2, 4 + r() * 22) }
    for (let x = 0; x < 512; x += 7) { c.fillStyle = '#d6d1c0'; c.fillRect(x, at(.6) - 1, 7, 2 + r() * r() * 16) }
    runs(c, r, 512, at(.96), 60, 260, '96,74,44')
    runs(c, r, 512, at(.6), 34, 180, '74,52,24')
    // Black rubber and bare streaks where bumpers have caught the road face.
    for (let i = 0; i < 34; i++) {
      const x = 256 + (r() - .5) * 190, y = at(.34 + r() * r() * .26)
      c.strokeStyle = i % 4 ? 'rgba(24,20,16,' + (.25 + r() * .45) + ')' : 'rgba(150,146,134,.75)'; c.lineWidth = 1 + r() * r() * 9
      c.beginPath(); c.moveTo(x - 20 - r() * 60, y + r() * 8); c.quadraticCurveTo(x, y - r() * 8, x + 20 + r() * 60, y + r() * 14 - 4); c.stroke()
    }
    // Chips: most round the foot, the collar and the bumper height. Grey concrete shows, older yellow in places.
    for (let i = 0; i < 110; i++) {
      const zone = i % 5, y = zone < 2 ? .07 + r() * r() * .22 : zone === 2 ? .945 + r() * .07 : zone === 3 ? .36 + r() * .24 : .1 + r() * .95
      flake(c, r, zone === 3 ? 256 + (r() - .5) * 220 : r() * 512, at(y), 2 + r() * r() * 14, i % 7 ? (i % 3 ? '#77736a' : '#5f5a50') : '#a8801c')
    }
    // Road splash climbing from the foot.
    const splash = c.createLinearGradient(0, 1024, 0, at(.34))
    splash.addColorStop(0, 'rgba(44,35,22,.82)'); splash.addColorStop(1, 'rgba(44,35,22,0)')
    c.fillStyle = splash; c.fillRect(0, at(.34), 512, 1024 - at(.34))
    for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(40,31,18,' + (.2 + r() * .45) + ')'; c.fillRect(r() * 512, at(.05 + r() * r() * .42), 1 + r() * r() * 5, 1 + r() * r() * 5) }
  })
  return postSkin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .55 })
}

// The fat kerb marker of P03: a painted cast post a quarter of a metre thick, yellow below and white above, with a
// moulded collar and domed cap, scuffed where bumpers have caught it. The section is judged from a small photograph.
export function kerbPost() {
  const g = new T.Group(), k = kit(g)
  k.add(turned([[0, 0], [.17, 0], [.166, .022], [.152, .036], [.134, .05], [.122, .062]], 32), tone('#57534a', 1, 3), 0, 0, 0)
  const profile: [number, number][] = [[.124, .055], [.121, .09]]
  for (let y = .14; y < .95; y += .06) profile.push([.1195 - y * .0035, y])
  profile.push([.116, .95], [.128, .958], [.131, .975], [.128, .998], [.112, 1.012], [.104, 1.04], [.09, 1.075], [.065, 1.104], [.034, 1.117], [0, 1.121])
  const shaft = turned(profile, 48), p = shaft.attributes.position, uv = shaft.attributes.uv
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // The collar is broken away at one road-side corner, and the casting is not quite true.
    const a = Math.atan2(x, z), bite = y > .94 && y < 1.03 ? Math.max(0, 1 - Math.abs(a - 2.5) / .32) * .17 : 0
    const k = 1 - bite + .008 * Math.sin(a * 5 + y * 17) * Math.sin(y * 41)
    p.setXYZ(i, x * k, y, z * k)
    uv.setY(i, y / 1.12)
  }
  shaft.computeVertexNormals()
  k.add(shaft, kerbPaint(), 0, 0, 0)
  grounded(g, .66, .6)
  return g
}

// Orange gloss on pressed steel after years at the kerb. The sheet runs foot to top on each face: splash and rust
// climb from the foot, rain runs from the head, and chips show red primer and rust.
// The lid takes the same paint without the upright rain runs, which belong only on the sides.
const binSkins: T.MeshStandardMaterial[] = []
function binPaint(lid = false) {
  if (binSkins[+lid]) return binSkins[+lid]
  const map = drawn(512, 512, c => {
    const r = random(318)
    c.fillStyle = '#d8661c'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 512, size = 20 + r() * 90, fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, i % 2 ? 'rgba(255,170,90,.18)' : 'rgba(120,50,10,.2)'); fade.addColorStop(1, 'rgba(180,80,20,0)')
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    if (!lid) runs(c, r, 512, 0, 22, 200, '70,40,18')
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? 'rgba(70,32,10,.45)' : 'rgba(255,190,130,.4)'; c.lineWidth = .6 + r() * 1.4
      const x = r() * 512, y = 190 + r() * 290
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 18); c.stroke()
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = i % 3 ? 512 - r() * r() * 150 : r() * 512, size = 1.5 + r() * r() * 11
      flake(c, r, x, y, size, i % 4 ? '#5d2a16' : '#7d2e22')
      if (lid) continue
      const bleed = c.createLinearGradient(0, y, 0, y + size * 5)
      bleed.addColorStop(0, 'rgba(110,48,16,.45)'); bleed.addColorStop(1, 'rgba(110,48,16,0)')
      c.fillStyle = bleed; c.fillRect(x - size * .3, y, size * .6, size * 5)
    }
    if (lid) return
    const splash = c.createLinearGradient(0, 512, 0, 350)
    splash.addColorStop(0, 'rgba(46,34,20,.85)'); splash.addColorStop(1, 'rgba(46,34,20,0)')
    c.fillStyle = splash; c.fillRect(0, 350, 512, 162)
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(40,28,14,' + (.2 + r() * .45) + ')'; c.fillRect(r() * 512, 512 - r() * r() * 200, 1 + r() * r() * 5, 1 + r() * r() * 5) }
  })
  return binSkins[+lid] = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .35, roughness: .42, metalness: .12 })
}

// The orange street bin of P03: a boxy body with rounded corners, a hooded top with a dark mouth on the road side and
// on the pavement side, on a steel post. The white panel's lettering cannot be read in the photograph, so the words
// on it are inferred.
export function litterBin() {
  const g = new T.Group(), k = kit(g), orange = binPaint(), dark = tone('#171614', .95), iron = enamel('#4a4a46', .6)
  const steel = new T.MeshStandardMaterial({ color: '#8d8a80', roughness: .42, metalness: .7 })
  k.add(new RoundedBoxGeometry(.46, .66, .36, 4, .075), orange, 0, .49, 0)
  // Two swaged ribs stiffen the body, under the plate and over it.
  // Each follows the body's rounded corners, a few millimetres proud.
  const rib = new T.Shape()
  for (const [i, [x, z]] of [[1, 1], [-1, 1], [-1, -1], [1, -1]].entries()) rib.absarc(x * .155, z * .105, .079, i * Math.PI / 2, (i + 1) * Math.PI / 2, false)
  const hoop = new T.ExtrudeGeometry(rib, { depth: .016, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2)
  for (const y of [.302, .712]) k.add(hoop, binPaint(true), 0, y, 0)
  // The emptying door in one end: its seam, two hinges and a square key lock.
  for (const [y, z, h, d] of [[.66, 0, .006, .25], [.36, 0, .006, .25], [.51, .125, .3, .006], [.51, -.125, .3, .006]] as const) k.box(dark, -.2305, y, z, .002, h, d)
  for (const y of [.43, .59]) k.add(new T.CylinderGeometry(.011, .011, .06, 8), iron, -.232, y, .132)
  k.add(new T.CylinderGeometry(.019, .019, .008, 14).rotateZ(Math.PI / 2), steel, -.233, .53, -.09)
  k.box(dark, -.238, .53, -.09, .002, .012, .012)
  // The throat: a dark gap under a domed lid carried on four short stays, with what was pushed in last.
  k.box(dark, 0, .87, 0, .34, .12, .26)
  for (const x of [-.19, .19]) for (const z of [-.14, .14]) k.box(orange, x, .87, z, .035, .13, .035)
  k.add(new RoundedBoxGeometry(.5, .11, .4, 4, .05), binPaint(true), 0, .975, 0)
  k.box(orange, 0, .805, 0, .47, .035, .37)
  const paper = tone('#c9c2ae', 1, 3), carton = tone('#9b3a2a', .7, 2)
  for (const [x, y, z, w, h, d, yaw, tilt, m] of [[-.08, .838, -.14, .13, .012, .08, .4, .25, paper], [.09, .852, -.13, .055, .07, .05, -.5, -.3, carton],
    [.02, .835, .14, .1, .01, .07, -.2, -.2, paper]] as const) {
    const bit = k.box(m, x, y, z, w, h, d)
    bit.rotation.set(tilt, yaw, tilt * .6)
  }
  // The steel stubbing plate let into the lid, burnt brown by cigarette ends.
  k.box(steel, .1, 1.032, -.02, .14, .006, .09)
  for (const [x, z, yaw] of [[.085, -.03, .5], [.125, .005, -.9]] as const) k.add(new T.CylinderGeometry(.004, .004, .034, 6).rotateZ(Math.PI / 2), paper, x, 1.039, z).rotation.y = yaw
  const label = new T.MeshStandardMaterial({ roughness: .6, map: drawn(512, 320, c => {
    const r = random(56)
    c.scale(2, 2)
    c.fillStyle = '#e4ddc8'; c.fillRect(0, 0, 256, 160)
    c.strokeStyle = '#23201c'; c.lineWidth = 3; c.strokeRect(6, 6, 244, 148)
    c.fillStyle = '#23201c'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 54px "DFKai-SB", "KaiTi", "Noto Serif CJK TC", serif'; c.fillText('\u{4fdd}\u{6301}\u{6e05}\u{6f54}', 128, 58)
    c.font = '700 26px Arial, sans-serif'; c.fillText('KEEP CLEAN', 128, 118)
    runs(c, r, 256, 0, 26, 130, '110,66,28')
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(70,44,20,' + (.15 + r() * .35) + ')'; c.fillRect(r() * 256, 160 - r() * r() * 160, 1 + r() * 3, 1 + r() * 2) }
    for (const [x, y] of [[14, 14], [242, 14], [14, 146], [242, 146]]) { c.fillStyle = '#6a6458'; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill() }
    // A corner lifted off to the paint beneath.
    flake(c, r, 244, 150, 16, '#7d3614')
  }) })
  // One plate on each long face, a little proud of the pressing.
  for (const s of [-1, 1]) k.add(new T.PlaneGeometry(.3, .19), label, 0, .52, s * .1815).rotation.y = s > 0 ? 0 : Math.PI
  k.box(iron, 0, .15, 0, .4, .03, .3)
  for (const s of [-1, 1]) {
    k.box(iron, s * .16, .08, 0, .05, .14, .05); k.box(iron, s * .16, .012, 0, .09, .024, .26)
    for (const z of [-.1, .1]) k.add(new T.CylinderGeometry(.013, .013, .016, 6), steel, s * .16, .03, z)
  }
  grounded(g, .78, .64)
  // What missed the mouth: ends, a torn ticket and a crushed wrapper on the slab.
  for (const [x, z, w, d, yaw, m] of [[.3, -.14, .04, .008, .7, paper], [.27, .09, .04, .008, -.4, paper], [-.31, .06, .07, .045, .3, carton],
    [-.26, -.17, .06, .09, 1.1, paper], [.06, .23, .04, .008, 2, paper]] as const) k.box(m, x, .005, z, w, .006, d).rotation.y = yaw
  return g
}

// The store's lit box sign: a red band with the store's name over the KENT mark, as lettered in the photograph.
export function kentSign() {
  const g = new T.Group(), k = kit(g), iron = enamel('#55585a', .6), rim = enamel('#b9b6ac')
  const map = drawn(1024, 820, c => {
    c.scale(2, 2)
    c.fillStyle = '#ece9df'; c.fillRect(0, 0, 512, 410)
    c.fillStyle = '#b3261e'; c.fillRect(0, 0, 512, 92)
    c.fillStyle = '#f4efe2'; c.font = '700 64px "SignBrushEstate", "KaiTi", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'\u{69ae}\u{767c}\u{58eb}\u{591a}'].forEach((ch, i) => c.fillText(ch, 86 + i * 113, 48))
    // The crest: a crowned shield with a castle, a supporter each side and a ribbon below.
    const fill = (color: string, points: number[]) => { c.fillStyle = color; c.beginPath(); c.moveTo(points[0], points[1]); for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]); c.closePath(); c.fill() }
    fill('#c49a38', [218, 130, 214, 104, 236, 118, 256, 100, 276, 118, 298, 104, 294, 130])
    fill('#c49a38', [204, 134, 308, 134, 304, 200, 256, 236, 208, 200])
    fill('#23356a', [212, 142, 300, 142, 297, 196, 256, 227, 215, 196])
    fill('#e8d9a0', [230, 200, 230, 164, 238, 164, 238, 172, 248, 172, 248, 158, 264, 158, 264, 172, 274, 172, 274, 164, 282, 164, 282, 200])
    for (const s of [-1, 1]) fill('#c49a38', [256 + s * 58, 142, 256 + s * 96, 158, 256 + s * 78, 168, 256 + s * 100, 196, 256 + s * 70, 188, 256 + s * 76, 222, 256 + s * 54, 200])
    fill('#b3261e', [160, 226, 352, 226, 338, 242, 352, 256, 160, 256, 174, 242])
    // The crest's line work: rims round crown and shield, pearls on the points, masonry, door and windows, and the
    // folded tails of the ribbon.
    c.strokeStyle = '#7d5e1c'; c.lineWidth = 2; c.lineJoin = 'round'
    c.strokeRect(218, 124, 76, 8)
    c.beginPath(); c.moveTo(204, 134); c.lineTo(308, 134); c.lineTo(304, 200); c.lineTo(256, 236); c.lineTo(208, 200); c.closePath(); c.stroke()
    for (const [x, y] of [[214, 101], [256, 97], [298, 101]]) { c.fillStyle = '#c49a38'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.stroke() }
    c.fillStyle = '#23356a'; c.beginPath(); c.arc(256, 200, 7, Math.PI, 0); c.fill(); c.fillRect(249, 199, 14, 3)
    for (const x of [236, 270]) c.fillRect(x, 178, 5, 10)
    c.lineWidth = 1; for (const y of [182, 191]) { c.beginPath(); c.moveTo(232, y); c.lineTo(280, y); c.stroke() }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(256 + s * 60, 156 + i * 12); c.lineTo(256 + s * 80, 166 + i * 13); c.stroke() }
      fill('#7c1812', [256 + s * 76, 242, 256 + s * 96, 226, 256 + s * 82, 242])
    }
    c.strokeStyle = '#f4efe2'; c.lineWidth = 3; c.setLineDash([9, 5]); c.beginPath(); c.moveTo(184, 241); c.lineTo(328, 241); c.stroke(); c.setLineDash([])
    c.fillStyle = '#1b1a18'; c.font = '700 128px "Arial", "Helvetica", sans-serif'
    ;[...'KENT'].forEach((ch, i) => c.fillText(ch, 94 + i * 108, 330))
    // Years outside: the acrylic yellowed toward its edges, rain tracks, fly specks, dirt settled along the foot,
    // rust weeping from the screws and one taped crack across the lower corner.
    const r = random(83)
    const edge = c.createRadialGradient(256, 205, 130, 256, 205, 340)
    edge.addColorStop(0, 'rgba(160,128,60,0)'); edge.addColorStop(1, 'rgba(130,98,44,.42)')
    c.fillStyle = edge; c.fillRect(0, 0, 512, 410)
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() < .6 ? 0 : 92 + r() * 120, long = 30 + r() * r() * 260
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(86,70,44,' + (.08 + r() * .2) + ')'); run.addColorStop(1, 'rgba(86,70,44,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * 4, long)
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(40,30,18,' + (.12 + r() * .35) + ')'; c.fillRect(r() * 512, 410 - r() * r() * 410, 1 + r() * 1.6, 1 + r() * 1.6) }
    const foot = c.createLinearGradient(0, 410, 0, 350)
    foot.addColorStop(0, 'rgba(70,56,36,.55)'); foot.addColorStop(1, 'rgba(70,56,36,0)')
    c.fillStyle = foot; c.fillRect(0, 350, 512, 60)
    for (const x of [14, 134, 256, 378, 498]) for (const y of [12, 398]) {
      const bleed = c.createLinearGradient(0, y, 0, y + 46)
      bleed.addColorStop(0, 'rgba(134,66,22,.7)'); bleed.addColorStop(1, 'rgba(134,66,22,0)')
      c.fillStyle = bleed; c.fillRect(x - 2.5, y, 5, 46)
      c.fillStyle = '#6d6a62'; c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fill()
      c.fillStyle = '#2b2823'; c.fillRect(x - 3, y - .7, 6, 1.4)
    }
    c.strokeStyle = 'rgba(46,38,28,.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(512, 300)
    for (const [x, y] of [[478, 316], [462, 340], [430, 352], [416, 381], [396, 410]]) c.lineTo(x, y)
    c.stroke()
    c.fillStyle = 'rgba(186,166,112,.55)'; c.save(); c.translate(452, 344); c.rotate(.7); c.fillRect(-30, -9, 60, 18); c.restore()
  })
  onceLoaded('signpaint', image => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    c.globalCompositeOperation = 'multiply'; c.drawImage(image, 0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-over'
    map.needsUpdate = true
  })
  // Lit from inside, so the face glows a little even by day.
  const face = new T.MeshStandardMaterial({ roughness: .28, emissive: '#57534a', emissiveMap: map, map })
  k.tube(iron, 0, 2.5, 0, .05, .065, 5)
  k.add(turned([[0, 0], [.13, 0], [.11, .09], [.066, .12]]), iron, 0, 0, 0)
  bolts(k, rim, .014, .11, 4)
  // A painted tin case with an acrylic face let into each side. Separate meshes, so merging the street keeps both.
  k.box(iron, 0, 4.1, .92, .15, 1.18, 1.48)
  for (const s of [-1, 1]) k.add(new T.PlaneGeometry(1.46, 1.17), face, s * .077, 4.1, .92).rotation.y = s * Math.PI / 2
  // A folded rain hood over the top, standing a little proud of both faces.
  for (const s of [-1, 1]) k.add(new T.BoxGeometry(.15, .012, 1.66), iron, s * .07, 4.765, .92).rotation.z = -s * .24
  // The case: a pressed metal rim round both faces, lamp conduit underneath.
  for (const y of [3.485, 4.715]) k.add(new RoundedBoxGeometry(.22, .05, 1.58, 1, .02), rim, 0, y, .92)
  // The side rims sit inside the top and bottom ones, a little narrower, so no two faces share a plane.
  for (const z of [.165, 1.675]) k.add(new RoundedBoxGeometry(.2, 1.18, .05, 1, .02), rim, 0, 4.1, z)
  for (const y of [3.62, 4.58]) { k.box(iron, 0, y, .09, .045, .045, .14); k.tube(iron, 0, y, 0, .068, .068, .08) }
  k.add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.06, 2.2, 0), new T.Vector3(.065, 3.3, .03), new T.Vector3(.02, 3.42, .2), new T.Vector3(0, 3.46, .5)]), 24, .012, 6), tone('#1d1c1a', .8), 0, 0, 0)
  // Screw heads round the rims, the clips that hold the conduit and the switch box it starts from.
  for (const x of [-.111, .111]) for (const y of [3.485, 4.715]) for (let z = .2; z < 1.7; z += .24) k.add(new T.SphereGeometry(.009, 8, 6), iron, x, y, z)
  for (const y of [2.25, 2.75, 3.2]) k.tube(rim, 0, y, 0, .068, .068, .02)
  k.add(new RoundedBoxGeometry(.11, .2, .09, 2, .012), rim, .085, 2.1, 0)
  k.box(tone('#1d1c1a', .8), .143, 2.1, 0, .008, .05, .03)
  // Braced back to the building: two level struts and a tie from higher up, on bolted wall plates.
  const run = (from: [number, number], to: [number, number], r: number) => {
    const a = new T.Vector3(0, ...from), b = new T.Vector3(0, ...to), d = b.clone().sub(a)
    const bar = k.add(new T.CylinderGeometry(r, r, d.length(), 8), iron, 0, (a.y + b.y) / 2, (a.z + b.z) / 2)
    bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
  }
  run([3.62, 1.69], [3.62, 2.3], .022); run([4.58, 1.69], [4.58, 2.3], .022); run([4.72, 1.66], [5.45, 2.3], .009); run([3.62, 1.69], [4.58, 2.3], .009)
  for (const y of [3.62, 4.58, 5.45]) { k.box(iron, 0, y, 2.305, .14, .16, .03); for (const x of [-.045, .045]) k.add(new T.SphereGeometry(.012, 8, 6), rim, x, y, 2.285) }
  return g
}

// What the store left at the kerb: buckets, cartons, a foam box and a red carrier bag.
export function clutter() {
  const g = new T.Group(), k = kit(g), card = tone('#a8885a', 1, 3)
  for (const [x, colour] of [[-.55, '#2f5f9a'], [-.2, '#b3261e']] as const) {
    const side = k.tube(tone(colour, .5), x, .15, 0, .15, .12, .3, true)
    ;(side.material as T.Material).side = T.DoubleSide
    k.tube(tone(colour, .5), x, .01, 0, .12, .12, .02)
  }
  k.box(card, .2, .14, .02, .4, .28, .3); k.box(card, .2, .4, .0, .36, .24, .28)
  k.box(tone('#e9e7de', .9, 2), .62, .11, -.01, .34, .22, .26)
  const bag = k.add(new T.SphereGeometry(.14, 12, 8), tone('#c22a22', .4), .95, .1, .02)
  bag.scale.set(1, .75, .9)
  return g
}

export function roadKerbside(root: T.Group, blockers: Block[], low: boolean) {
  const group = new T.Group()
  group.name = 'road-kerbside'
  const left: string[] = (globalThis as { roadKerbsideLeftOut?: string[] }).roadKerbsideLeftOut = []
  // Stand a thing at the first clear spot from x eastward, clear of the alley mouth, or leave it out.
  const stand = (model: T.Object3D, name: string, x: number, z: number, hw: number, hd: number, yaw = 0) => {
    for (let step = 0; step < 10; step++) {
      const px = x + step * .6
      if (Math.abs(px) < 3.2 || blockers.some(b => Math.abs(b.x - px) < b.hw + hw + .05 && Math.abs(b.z - z) < b.hd + hd + .05)) continue
      blockers.push({ x: px, z, hw, hd })
      model.position.set(px, z > road.kerb && z < 0 || z < road.farKerb ? .09 : 0, z)
      model.rotation.y = yaw
      model.name = name
      group.add(model)
      return
    }
    // Left out, and named so a capture script can report it: the kerb is full here.
    left.push(name + ' near x ' + x + ': ' + blockers.filter(b => Math.abs(b.x - x) < 8 && Math.abs(b.z - z) < 2).map(b => [b.x, b.z, b.hw, b.hd].map(n => +n.toFixed(1)).join(' ')).join(' | '))
  }
  const kerb = road.kerb + .28
  stand(hydrant(), 'road-hydrant', 29.4, kerb, .16, .16)
  stand(signal(0), 'road-signal-city', 37.6, kerb, .12, .12)
  stand(signal(0), 'road-signal-estate', 36.2, road.farKerb - .35, .12, .12, Math.PI)
  stand(kerbPost(), 'road-kerb-post', 38.4, kerb, .16, .16)
  stand(kentSign(), 'road-kent-sign', 28.2, kerb, .09, .09)
  if (!low) {
    stand(litterBin(), 'road-litter-bin', 36.85, kerb + .02, .26, .2)
    stand(clutter(), 'road-kerb-clutter', -27.5, road.kerb - .28, 1.1, .2)
    stand(hydrant(), 'road-hydrant-estate', -31, road.farKerb - .3, .16, .16, Math.PI)
    stand(litterBin(), 'road-litter-bin-estate', -1.5 - 3, road.farKerb - .34, .26, .2, Math.PI)
  }
  root.add(group)
}
