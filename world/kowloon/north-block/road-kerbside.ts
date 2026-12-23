import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { onceLoaded, paintedMap } from '../../../materials/painted'
import { road } from './road-plan'
import { kit, tone } from './road-shops'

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
// A ring of hexagonal bolt heads standing on a flange.
function bolts(k: ReturnType<typeof kit>, m: T.Material, y: number, radius: number, n: number) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.add(new T.CylinderGeometry(.012, .012, .018, 6), m, Math.cos(a) * radius, y, Math.sin(a) * radius) }
}

function hydrant() {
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
function signal(lit: 0 | 1 | 2) {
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

// The short post at the corner of the pavement: white above, yellow below.
// A square column with rounded corners, standing on the ground: the plan is side by deep, the height is given.
function column(side: number, deep: number, round: number, height: number) {
  const s = new T.Shape(), x = side / 2, z = deep / 2
  s.moveTo(-x + round, -z); s.lineTo(x - round, -z); s.quadraticCurveTo(x, -z, x, -z + round); s.lineTo(x, z - round); s.quadraticCurveTo(x, z, x - round, z)
  s.lineTo(-x + round, z); s.quadraticCurveTo(-x, z, -x, z - round); s.lineTo(-x, -z + round); s.quadraticCurveTo(-x, -z, -x + round, -z)
  return new T.ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2)
}

// The fat kerb marker of P03: a square concrete post a third of a metre wide, yellow below and white above, scuffed
// where bumpers have caught it.
function kerbPost() {
  const g = new T.Group(), k = kit(g), side = .3
  const paint = (colour: string, seed: number) => new T.MeshStandardMaterial({ roughness: .85, map: drawn(128, 128, c => {
    c.fillStyle = colour; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 70; i++) { const u = (i * 53 + seed * 17) % 128, v = (i * 31 + seed * 7) % 128; c.fillStyle = i % 3 ? 'rgba(40,34,26,.16)' : 'rgba(255,255,245,.14)'; c.fillRect(u, v, 2 + i % 9, 1 + i % 3) }
    // Chips down to the grey concrete and a dirty foot.
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(120,116,108,.8)'; c.fillRect((i * 41 + seed * 29) % 120, (i * 67 + seed) % 120, 3 + i % 6, 2 + i % 4) }
    const foot = c.createLinearGradient(0, 128, 0, 96); foot.addColorStop(0, 'rgba(30,26,20,.5)'); foot.addColorStop(1, 'rgba(30,26,20,0)'); c.fillStyle = foot; c.fillRect(0, 96, 128, 32)
  }) })
  k.add(column(side, side, .05, .58), paint('#cf9c22', 3), 0, 0, 0)
  k.add(column(side, side, .05, .46), paint('#e2dfd4', 5), 0, .58, 0)
  k.add(column(side - .04, side - .04, .06, .03), paint('#d6d3c8', 7), 0, 1.04, 0)
  return g
}

// The orange street bin of P03: a boxy body with rounded corners, a hooded top with a dark mouth on the road side and
// on the pavement side, on a steel post. The white panel's lettering cannot be read in the photograph and is left off.
function litterBin() {
  const g = new T.Group(), k = kit(g), orange = new T.MeshStandardMaterial({ roughness: .55, map: drawn(128, 128, c => {
    c.fillStyle = '#d4601c'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(60,24,8,.14)' : 'rgba(255,214,170,.12)'; c.fillRect((i * 47) % 128, (i * 29) % 128, 1 + i % 3, 6 + i % 20) }
    // Sun-bleached shoulders and a grimy lower edge.
    const fade = c.createLinearGradient(0, 0, 0, 128); fade.addColorStop(0, 'rgba(255,220,180,.2)'); fade.addColorStop(.3, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(40,20,8,.35)'); c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  }) })
  const dark = tone('#141312', .95), steel = tone('#4a4c4a', .6, 2)
  k.tube(steel, 0, .2, .12, .03, .03, .4)
  k.tube(steel, 0, .01, .12, .09, .09, .02)
  k.add(column(.44, .36, .07, .56), orange, 0, .2, 0)
  // The hood: a short wall with the mouths, then a rounded cap.
  k.add(column(.46, .38, .08, .16), orange, 0, .76, 0)
  const cap = k.add(new T.CylinderGeometry(.19, .19, .46, 16, 1, false, 0, Math.PI), orange, 0, .92, 0)
  cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.scale.set(1, 1, .55)
  for (const s of [-1, 1]) {
    k.box(dark, 0, .84, s * .186, .3, .1, .012)
    k.box(orange, 0, .9, s * .2, .34, .02, .05) // a lip over each mouth
  }
  k.box(tone('#ece7d6', .8, 2), 0, .5, -.183, .26, .16, .008)
  k.box(tone('#b9521a', .6), 0, .21, 0, .46, .03, .38)
  return g
}

// The store's lit box sign: a red band with the store's name over the KENT mark, as lettered in the photograph.
function kentSign() {
  const g = new T.Group(), k = kit(g), iron = enamel('#55585a', .6), rim = enamel('#b9b6ac')
  const map = drawn(512, 410, c => {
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
    c.fillStyle = '#1b1a18'; c.font = '700 128px "Arial", "Helvetica", sans-serif'
    ;[...'KENT'].forEach((ch, i) => c.fillText(ch, 94 + i * 108, 330))
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(76,60,34,' + (.04 + (i % 7) * .012) + ')'; c.fillRect((i * 193) % 512, 96 + (i * 71) % 200, 2 + i % 4, 20 + (i * 37) % 90) }
  })
  onceLoaded('signpaint', image => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    c.globalCompositeOperation = 'multiply'; c.drawImage(image, 0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-over'
    map.needsUpdate = true
  })
  const face = new T.MeshStandardMaterial({ roughness: .4, emissive: '#2a2824', map })
  k.tube(iron, 0, 2.5, 0, .05, .065, 5)
  k.add(turned([[0, 0], [.13, 0], [.11, .09], [.066, .12]]), iron, 0, 0, 0)
  const panel = new T.Mesh(new T.BoxGeometry(.16, 1.2, 1.5), [face, face, iron, iron, iron, iron])
  panel.position.set(0, 4.1, .92)
  g.add(panel)
  // The case: a pressed metal rim round both faces, lamp conduit underneath.
  for (const y of [3.485, 4.715]) k.add(new RoundedBoxGeometry(.22, .05, 1.58, 1, .02), rim, 0, y, .92)
  for (const z of [.155, 1.685]) k.add(new RoundedBoxGeometry(.22, 1.24, .05, 1, .02), rim, 0, 4.1, z)
  for (const y of [3.62, 4.58]) { k.box(iron, 0, y, .09, .045, .045, .14); k.tube(iron, 0, y, 0, .068, .068, .08) }
  k.add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.06, 2.2, 0), new T.Vector3(.065, 3.3, .03), new T.Vector3(.02, 3.42, .2), new T.Vector3(0, 3.46, .5)]), 24, .012, 6), tone('#1d1c1a', .8), 0, 0, 0)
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
function clutter() {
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
