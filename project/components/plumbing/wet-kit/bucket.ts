import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { asWater } from '../../../materials/water'

// The colours moulded pails come in. 'wall' and 'rim' are what the water mirrors of each.
const red = { body: '#b8402c', inner: '#b0432f', trim: '#a8382a', wall: '#a8382a', rim: '#c4503c' }
const faded = { body: '#b85a48', inner: '#af5a49', trim: '#a9503f', wall: '#a55243', rim: '#c06a58' }
const green = { body: '#4d7460', inner: '#507a66', trim: '#456a57', wall: '#466b58', rim: '#5c8a72' }
type Plastic = typeof red

// Moulded plastic. u runs round the pail (the ears at a quarter and three quarters) and v up its height, 0 to
// 0.31 m. Draws the colour and, on a second sheet, how rough each point is: wet and unworn plastic shines.
function skin(tone: Plastic, inside: boolean) {
  let map!: T.CanvasTexture
  const at = (y: number) => 256 * (1 - y / .31)
  const grey = (v: number, a = 1) => `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},${a})`
  // The roughness sheet is drawn alongside the colour, mark for mark.
  const roughnessMap = canvasMap(512, 256, s => map = canvasMap(512, 256, c => {
    const r = random(inside ? 58 : 57)
    s.fillStyle = grey(inside ? .26 : .34)
    s.fillRect(0, 0, 512, 256)
    c.fillStyle = inside ? tone.inner : tone.body
    c.fillRect(0, 0, 512, 256)
    const mark = (x: number, y: number, w: number, h: number, colour: string, gloss?: number) => {
      c.fillStyle = colour
      c.fillRect(x, y, w, h)
      if (gloss === undefined) return
      s.fillStyle = grey(gloss)
      s.fillRect(x, y, w, h)
    }
    // Uneven fading: broad soft patches, lighter and darker.
    for (let i = 0; i < 46; i++) {
      const x = r() * 512, y = r() * 256, size = 18 + r() * 52, patch = c.createRadialGradient(x, y, 0, x, y, size)
      patch.addColorStop(0, i % 2 ? 'rgba(255,214,190,.11)' : 'rgba(46,10,4,.11)')
      patch.addColorStop(1, i % 2 ? 'rgba(255,214,190,0)' : 'rgba(46,10,4,0)')
      c.fillStyle = patch
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 1600; i++) mark(r() * 512, r() * 256, 1.5, 1.5, i % 2 ? 'rgba(255,226,206,.09)' : 'rgba(40,8,4,.12)')
    // Scratches from being dragged and stacked.
    for (let i = 0; i < 170; i++) {
      const x = r() * 512, y = r() * 256, dx = (r() - .5) * 46, dy = (r() - .5) * 12
      c.strokeStyle = i % 4 ? 'rgba(244,196,176,.3)' : 'rgba(60,16,10,.35)'
      s.strokeStyle = grey(.62)
      c.lineWidth = s.lineWidth = .5 + r()
      for (const k of [c, s]) {
        k.beginPath()
        k.moveTo(x, y)
        k.lineTo(x + dx, y + dy)
        k.stroke()
      }
    }
    if (inside) {
      // Under the water the plastic looks deeper in colour; just above it, a ragged wet band still shines.
      mark(0, at(.222), 512, 256 - at(.222), 'rgba(34,8,4,.16)', .16)
      for (let x = 0; x < 512; x += 4) {
        const reach = .006 + r() * .007 + (r() > .93 ? .018 : 0)
        mark(x, at(.222 + reach), 4, at(.222) - at(.222 + reach), 'rgba(40,6,2,.2)', .05)
      }
      // Lime left where the water has stood at different heights.
      for (const [y, strength] of [[.242, .45], [.19, .2], [.15, .14]]) for (let x = 0; x < 512; x += 3)
        mark(x, at(y) + Math.sin(x * .05) * 1.5 + r() * 2, 4, 1 + r() * 2.5, `rgba(226,218,196,${strength * (.4 + r() * .8)})`, y > .222 ? .8 : .45)
      // Sediment and slime in the angle at the bottom.
      for (let i = 0; i < 260; i++) mark(r() * 512, at(.016 + r() ** 3 * .045), 2 + r() * 6, 1 + r() * 3, 'rgba(58,48,26,.3)', .6)
    } else {
      const foot = c.createLinearGradient(0, at(.09), 0, at(0))
      foot.addColorStop(0, 'rgba(52,34,20,0)')
      foot.addColorStop(1, 'rgba(44,30,18,.75)')
      c.fillStyle = foot
      c.fillRect(0, at(.09), 512, 256 - at(.09))
      for (let i = 0; i < 240; i++) {
        c.fillStyle = 'rgba(56,44,28,.45)'
        c.beginPath()
        c.arc(r() * 512, at(r() ** 3 * .11), .5 + r() * 2.2, 0, 7)
        c.fill()
      }
      // Dirt held where a cloth does not reach: above the hoops and under the rim's skirt.
      for (const y of [.064, .098, .212, .279]) for (let x = 0; x < 512; x += 3)
        mark(x, at(y) + r() * 2, 4, 2 + r() * 3, `rgba(40,24,12,${.12 + r() * .25})`, .7)
      // Dribbles run down from the rim and dry pale.
      for (let i = 0; i < 22; i++) {
        const x = r() * 512, long = .03 + r() * .14
        mark(x, at(.281), 1 + r() * 2, at(.281 - long) - at(.281), 'rgba(226,214,190,.14)', .55)
      }
      // The crowns of the hoops, the foot and the rim are rubbed pale and dull.
      for (const y of [.004, .0535, .0885, .199, .261, .285, .305]) for (let x = 0; x < 512; x += 2)
        if (r() > .42) mark(x, at(y) - 1 + r() * 1.5, 1 + r() * 5, 1 + r() * 2, `rgba(250,212,196,${.15 + r() * .4})`, .65)
      // Plastic whitened by strain round each ear.
      for (const x of [128, 384]) for (let i = 0; i < 70; i++)
        mark(x + (r() - .5) * 34, at(.268) + (r() - .3) * 20, 1 + r() * 2, 1 + r() * 4, 'rgba(250,206,192,.28)', .6)
    }
  }))
  roughnessMap.colorSpace = T.NoColorSpace
  // Named for the ageing laid on a pail long in use; 'fresh' keeps a room's general soiling off it.
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, side: T.DoubleSide, name: 'pail-plastic', userData: { fresh: true } })
}

// The shade under the foot, which is 84 pixels out from the middle of 256, and the drips round it.
function wetFloor() {
  const map = canvasMap(256, 256, c => {
    c.clearRect(0, 0, 256, 256)
    const r = random(91)
    for (let i = 0; i < 80; i++) {
      // Drips and slops crowd the foot and thin out away from it.
      const a = r() * 6.3, d = 84 + r() ** 2 * 34, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d
      const radius = Math.min(128 - d, i < 56 ? 10 + r() * 14 : 2 + r() * 4), pool = c.createRadialGradient(x, y, 0, x, y, radius)
      pool.addColorStop(0, 'rgba(28,32,28,.3)')
      pool.addColorStop(1, 'rgba(28,32,28,0)')
      c.fillStyle = pool
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    const shade = c.createRadialGradient(128, 128, 82, 128, 128, 124)
    shade.addColorStop(0, 'rgba(0,0,0,.66)')
    shade.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = shade
    c.fillRect(0, 0, 256, 256)
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .08,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
}

// The clear water the modelled pails carry, so it mirrors the lamp and the rim from any side. The one disc is
// copied into every pail of its colour.
function stillWater(tone: Plastic) {
  const disc = new T.Mesh(new T.CircleGeometry(.1452, 40).rotateX(-Math.PI / 2))
  asWater(disc, { depth: .2, freeboard: .08, wall: tone.wall, rim: tone.rim })
  return disc
}

// Drops left standing on the top of the rim, all one shape. None where the scoop's handle lies.
function rimDrops() {
  const r = random(33)
  return mergeGeometries([.1, 1.25, 1.5, 2.3, 3.4, 3.55, 4.4, 5.2, 5.75].map(a => {
    const size = .0018 + r() * .0022
    return new T.SphereGeometry(size, 10, 6).scale(1, .42, 1).translate(Math.cos(a) * .1618, .3062 + size * .42, Math.sin(a) * .1618)
  }))
}

const fittings = () => ({
  wet: wetFloor(), drops: rimDrops(),
  drop: new T.MeshStandardMaterial({ color: '#d8c8c0', roughness: .03, transparent: true, opacity: .4, depthWrite: false }),
  scoop: new T.MeshStandardMaterial({ color: '#3c6c9c', roughness: .3, side: T.DoubleSide, userData: { fresh: true } }),
  steel: new T.MeshStandardMaterial({ color: '#77736a', roughness: .46, metalness: .75 }),
  grip: new T.MeshStandardMaterial({ color: '#cfc5aa', roughness: .5 }),
})
let made: ReturnType<typeof fittings> | undefined

const finishes = (tone: Plastic) => ({
  outer: skin(tone, false), inner: skin(tone, true),
  trim: new T.MeshStandardMaterial({ color: tone.trim, roughness: .32, name: 'pail-plastic', userData: { fresh: true } }),
  water: stillWater(tone),
})
const coloured = new Map<Plastic, ReturnType<typeof finishes>>()

function turned(g: T.Object3D, profile: [number, number][], material: T.Material, x: number, y: number, z: number, sides = 48) {
  const geo = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), sides)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / .31)
  const m = new T.Mesh(geo, material)
  m.position.set(x, y, z)
  g.add(m)
  return m
}

// A plastic bucket of stored water with a long handled scoop resting in it. [x, y, z] is its foot. It reaches
// 0.182 m out towards -x, 0.195 m towards +x (the scoop's handle) and 0.172 m towards -z.
// immersion sinks the scoop further, in metres.
export function bucketAndScoop(g: T.Object3D, x: number, y: number, z: number, immersion = 0) {
  made ??= fittings()
  const { scoop, steel, grip, drop, drops } = made
  // Which colour is picked by where it stands, so it is the same pail every time and neighbours differ.
  const tone = [red, faded, red, green][Math.abs(Math.round(x * 7.3 + y * 3.1 + z * 5.7)) % 4]
  let finish = coloured.get(tone)
  if (!finish) coloured.set(tone, finish = finishes(tone))
  const { outer, inner, trim, water } = finish
  // A recessed base inside a standing ring, and moulded hoops proud of the wall at the heights the pail's ageing
  // catches them.
  turned(g, [[0, .008], [.112, .008], [.118, 0], [.126, .001], [.1285, .006], [.128, .02], [.133, .05], [.136, .054], [.135, .06],
    [.1374, .083], [.141, .086], [.1415, .091], [.1387, .095], [.1495, .197], [.153, .2], [.1535, .205], [.1508, .209],
    [.156, .258], [.162, .263], [.161, .27], [.158, .274], [.1594, .283]], outer, x, y, z)
  turned(g, [[0, .016], [.11, .016], [.12, .026], [.155, .298]], inner, x, y, z)
  // The rim is turned over into a skirt with a sharp lower edge. A point given twice keeps a crease.
  turned(g, [[.1594, .283], [.1594, .283], [.1695, .282], [.171, .2845], [.171, .2845], [.1695, .2875], [.1684, .299], [.166, .3038],
    [.1622, .3062], [.158, .3055], [.1555, .3022], [.155, .298]], outer, x, y, z)
  const wetRim = new T.Mesh(drops, drop)
  wetRim.position.set(x, y, z)
  g.add(wetRim)
  const surface = water.clone()
  surface.position.set(x, y + .222, z)
  g.add(surface)
  // A moulded ear with a hole each side, under the rim.
  for (const side of [-1, 1]) {
    const ear = new T.Mesh(new T.TorusGeometry(.012, .0055, 10, 24), trim)
    ear.rotation.y = Math.PI / 2
    ear.position.set(x + side * .167, y + .268, z)
    g.add(ear)
  }
  // The wire bail has fallen behind, its grip resting against the wall of the pail. Each end passes out through
  // its ear from the inside and turns down.
  const half: [number, number, number][] = [[.165, .268, 0],[.1742, .268, 0], [.1765, .257, -.014], [.158, .219, -.066], [.099, .17, -.128]]
  const bail: [number, number, number][] = [
    ...half.map(([a, h, d]) => [x - a, y + h, z + d] as [number, number, number]),
    [x, y + .147, z - .156],
    ...half.map(([a, h, d]) => [x + a, y + h, z + d] as [number, number, number]).reverse(),
  ]
  wire(g, bail, .0034, steel)
  wire(g, [[x - .045, y + .1515, z - .1506], [x, y + .147, z - .156], [x + .045, y + .1515, z - .1506]], .0098, grip)
  for (const side of [-1, 1]) {
    const collar = new T.Mesh(new T.TorusGeometry(.0078, .003, 8, 16), grip)
    collar.position.set(x + side * .045, y + .1515, z - .1506)
    collar.rotation.y = Math.PI / 2 - side * .22
    g.add(collar)
  }
  // The scoop floats a little tilted, its handle propped on the rim towards the room.
  const low = y + .19 - immersion, cx = x - .04, cz = z - .025
  const cup = turned(g, [[0, 0], [.047, 0], [.055, .008], [.064, .072], [.068, .075], [.064, .078], [.06, .072], [.052, .012], [0, .009]], scoop, cx, low, cz, 28)
  cup.rotation.set(.07, 0, .05)
  const from = new T.Vector3(cx + .047, low + .07, cz + .032), rim = new T.Vector3(x + .136, y + .317, z + .092)
  const beyond = rim.clone().add(rim.clone().sub(from).multiplyScalar(.22))
  const along = beyond.clone().sub(from)
  const bar = new T.Mesh(new T.CylinderGeometry(.0105, .012, along.length(), 12), scoop)
  bar.position.copy(from).addScaledVector(along, .5)
  bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.clone().normalize())
  bar.scale.z = .6
  g.add(bar)
  const eye = new T.Mesh(new T.TorusGeometry(.014, .0055, 8, 20), scoop)
  eye.position.copy(beyond).addScaledVector(along.normalize(), .013)
  eye.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along)
  g.add(eye)
  pailFoot(g, x, y, z)
}

// The shade under a pail's foot and the slops round it. [x, y, z] is the foot, as above. Also laid under a pail
// that is not built here.
export function pailFoot(g: T.Object3D, x: number, y: number, z: number) {
  made ??= fittings()
  const floor = new T.Mesh(new T.PlaneGeometry(.36, .36), made.wet)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(x, y + .003, z)
  // Flat on the floor and see-through: it takes no patch of the light map.
  floor.userData.excludeFromBake = true
  g.add(floor)
}
