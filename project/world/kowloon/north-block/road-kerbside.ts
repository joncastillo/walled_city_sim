import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { onceLoaded, paintedMap } from '../../../materials/painted'
import { binHood, binShell, binWell } from './bin-pressings'
import { road } from './road-plan'
import { kit, tone } from './road-kit'
import { random } from '../../../../engine/objects'
import { castKerbPost, kerbPostStain } from '../../../components/street/kerb-post'
import { hydrant } from '../../../components/street/hydrant'
import { kentRoughness } from '../../../components/signs/kent-face/acrylic'
import { kentFace } from '../../../components/signs/kent-face'

// Kerbside things copied from two 1980s photographs of Tung Tau Tsuen Road (scene database P03 and P06):
// traffic signals with a banded kerb post and an orange litter bin beside them, the KENT box sign of a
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
function grounded(g: T.Group, shape: T.BufferGeometry) {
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
  const stain = new T.Mesh(shape, footStain)
  stain.rotation.x = -Math.PI / 2
  stain.position.y = .0025
  g.add(stain)
}

// A ring of hexagonal bolt heads standing on a flange.
function bolts(k: ReturnType<typeof kit>, m: T.Material, y: number, radius: number, n: number) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.add(new T.CylinderGeometry(.012, .012, .018, 6), m, Math.cos(a) * radius, y, Math.sin(a) * radius) }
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

// P03, Tung Tau Tsuen Road. Keep the dirt outside the cast foot.
export function kerbPost() {
  const g = new T.Group()
  g.add(castKerbPost())
  grounded(g, kerbPostStain())
  return g
}

// Orange gloss on pressed steel after years at the kerb. The sheet runs foot to top on each face: splash and rust
// climb from the foot, rain runs from the head, and chips show red primer and rust.
// The lid takes the same paint without the upright rain runs, which belong only on the sides.
const binSkins: T.MeshStandardMaterial[] = []
function binPaint(lid = false) {
  if (binSkins[+lid]) return binSkins[+lid]
  const map = drawn(lid ? 512 : 1024, 512, c => {
    if (!lid) c.scale(2, 1)
    const r = random(lid ? 317 : 318)
    c.fillStyle = lid ? '#ff923b' : '#f7781e'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 512, size = 20 + r() * 90, fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, i % 2 ? 'rgba(255,170,90,.18)' : 'rgba(120,50,10,.2)'); fade.addColorStop(1, 'rgba(180,80,20,0)')
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    if (!lid) runs(c, r, 512, 0, 22, 200, '70,40,18')
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? 'rgba(70,32,10,.45)' : 'rgba(255,190,130,.4)'; c.lineWidth = .6 + r() * 1.4
      const x = r() * 512, y = lid ? r() * 512 : 190 + r() * 290
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 18); c.stroke()
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = i % 3 ? 512 - r() * r() * 150 : r() * 512, size = 1 + r() * r() * (lid ? 6 : 4)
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
  // Rust and road dirt scatter more light than intact enamel. Keep colour
  // variation out of the relief so a rain streak does not carve the paint.
  const roughnessMap = drawn(map.image.width, 512, c => {
    c.drawImage(map.image, 0, 0)
    const pixels = c.getImageData(0, 0, c.canvas.width, 512)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) data[i + 1] = 92 + (255 - data[i]) * .7
    c.putImageData(pixels, 0, 0)
  })
  roughnessMap.colorSpace = T.NoColorSpace
  return binSkins[+lid] = new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1 })
}

// P03 identifies the orange bin. The hood profile and hardware are estimates.
// Leave the white panels unlettered until the wording can be verified.
export function litterBin() {
  const g = new T.Group(), k = kit(g), orange = binPaint(), dark = tone('#211b17', .95), iron = tone('#4a4a46', .6)
  const steel = tone('#aaa596', .46, 3).clone()
  steel.metalness = .55
  k.add(binShell(), orange, 0, 0, 0)
  k.add(binWell(), dark, 0, 0, 0)
  k.add(binHood(), binPaint(true), 0, 0, 0)
  // Side cheeks sit on the flat land between the two bends of the rim.
  for (const s of [-1, 1]) {
    k.add(new RoundedBoxGeometry(.033, .105, .219, 3, .012), binPaint(true), s * .208, .877, 0)
  }
  // Door reveal on the straight part of the end pressing.
  for (const y of [.36, .66]) k.box(dark, -.231, y, 0, .0015, .004, .2)
  for (const z of [-.098, .098]) k.box(dark, -.231, .51, z, .0015, .295, .004)
  for (const y of [.43, .59]) k.add(new T.CylinderGeometry(.009, .009, .06, 12), iron, -.2395, y, .084)
  k.add(new T.CylinderGeometry(.016, .016, .007, 18).rotateZ(Math.PI / 2), steel, -.234, .53, -.071)
  k.box(dark, -.2385, .53, -.071, .0015, .01, .01)

  // Scorched steel on the flat crown, clear of the start of the slope.
  const plate = new T.MeshStandardMaterial({ metalness: .48, roughness: .56, map: drawn(256, 160, c => {
    const r = random(426)
    c.fillStyle = '#aba79a'
    c.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 350; i++) {
      c.fillStyle = i % 2 ? '#fff4dc22' : '#423a3222'
      c.fillRect(r() * 256, r() * 160, r() * 46, .8)
    }
    for (let i = 0; i < 17; i++) {
      const x = 25 + r() * 206, y = 18 + r() * 124
      const ash = c.createRadialGradient(x, y, 0, x, y, 6 + r() * 14)
      ash.addColorStop(0, '#32261ef0')
      ash.addColorStop(.5, '#62391d99')
      ash.addColorStop(1, '#62472b00')
      c.fillStyle = ash
      c.fillRect(x - 20, y - 20, 40, 40)
    }
  }) })
  k.add(new RoundedBoxGeometry(.14, .004, .09, 2, .0018), plate, .076, 1.0324, -.02)
  const paper = tone('#c9c2ae', 1, 3), carton = tone('#9b3a2a', .7, 2)
  for (const [x, z, yaw] of [[.061, -.03, .5], [.111, -.002, -.9]]) {
    const end = k.add(new T.CylinderGeometry(.004, .004, .028, 10).rotateZ(Math.PI / 2), paper, x, 1.0386, z)
    end.rotation.y = yaw
    k.add(new T.CylinderGeometry(.0039, .004, .005, 10).rotateZ(Math.PI / 2),
      dark, x + .017 * Math.cos(yaw), 1.0386, z - .017 * Math.sin(yaw)).rotation.y = yaw
  }
  const label = new T.MeshStandardMaterial({ roughness: .6, map: drawn(512, 320, c => {
    const r = random(56)
    c.scale(2, 2)
    c.fillStyle = '#e4ddc8'; c.fillRect(0, 0, 256, 160)
    c.strokeStyle = '#23201c'; c.lineWidth = 3; c.strokeRect(6, 6, 244, 148)
    runs(c, r, 256, 0, 26, 130, '110,66,28')
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(70,44,20,' + (.15 + r() * .35) + ')'; c.fillRect(r() * 256, 160 - r() * r() * 160, 1 + r() * 3, 1 + r() * 2) }
    flake(c, r, 244, 150, 12, '#7d3614')
  }) })
  for (const s of [-1, 1]) {
    k.add(new RoundedBoxGeometry(.3, .19, .002, 2, .0008), label, 0, .52, s * .1815)
    for (const x of [-.136, .136]) for (const y of [.44, .6]) {
      k.add(new T.CylinderGeometry(.003, .005, .002, 12).rotateX(s * Math.PI / 2), steel, x, y, s * .184)
    }
  }
  k.box(iron, 0, .147, 0, .39, .025, .28)
  for (const s of [-1, 1]) {
    k.box(iron, s * .16, .081, 0, .05, .106, .05)
    k.box(iron, s * .16, .0155, 0, .09, .024, .26)
    for (const z of [-.1, .1]) k.add(new T.CylinderGeometry(.013, .013, .016, 6), steel, s * .16, .036, z)
  }
  grounded(g, new T.PlaneGeometry(.78, .64))
  // What missed the mouth: ends, a torn ticket and a crushed wrapper on the slab.
  for (const [x, z, w, d, yaw, m] of [[.3, -.14, .04, .008, .7, paper], [.27, .09, .04, .008, -.4, paper], [-.31, .06, .07, .045, .3, carton],
    [-.26, -.17, .06, .09, 1.1, paper], [.06, .23, .04, .008, 2, paper]] as const) k.box(m, x, .006, z, w, .006, d).rotation.y = yaw
  return g
}

// The store's lit box sign, its face as in the photograph.
export function kentSign() {
  const g = new T.Group(), k = kit(g), iron = enamel('#55585a', .6), rim = enamel('#b9b6ac')
  const map = drawn(1024, 820, c => {
    c.scale(2, 2)
    kentFace(c)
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
  const face = new T.MeshStandardMaterial({ roughness: .86, roughnessMap: kentRoughness(), emissive: '#57534a', emissiveMap: map, map })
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
    stand(hydrant(2), 'road-hydrant-estate', -31, road.farKerb - .3, .16, .16, Math.PI)
    stand(litterBin(), 'road-litter-bin-estate', -1.5 - 3, road.farKerb - .34, .26, .2, Math.PI)
  }
  root.add(group)
}
