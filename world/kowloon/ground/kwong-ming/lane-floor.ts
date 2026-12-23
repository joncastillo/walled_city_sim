import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The wet lane floor in P22: a cast iron cover, a tiled drain plate, a shallow gutter with its grey pipe,
// broken slab at the edges and litter. Positions and sizes are inferred. All of it stays low enough to walk over.
const speckle = (base: string, tones: string[], seed: number, n: number) => canvasMap(256, 256, c => {
  const r = random(seed)
  c.fillStyle = base; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < n; i++) {
    c.fillStyle = tones[i % tones.length]
    c.beginPath(); c.arc(r() * 256, r() * 256, .6 + r() * r() * 7, 0, 7); c.fill()
  }
})

// A mosaic landing at the foot of the stair, its moulded ridges towards the street.
export function stairMosaic() {
  const landing = new T.Mesh(new T.PlaneGeometry(.66, 1.02), new T.MeshStandardMaterial({ map: mosaic(), color: '#8d8a7e', roughness: .24 }))
  landing.rotation.set(-Math.PI / 2, 0, Math.PI)
  landing.position.set(-1.4, .008, -1.1)
  return landing
}

function mosaic() {
  return canvasMap(128, 448, c => {
    const r = random(211), tones = ['#b9b5a4', '#a7a99c', '#c4bdaa', '#8f9a94', '#9d8a72', '#5a2b26', '#3c4446']
    c.fillStyle = '#2c2a24'; c.fillRect(0, 0, 128, 448)
    for (let y = 0; y < 28; y++) for (let x = 0; x < 7; x++) {
      c.fillStyle = tones[Math.floor(r() * (r() < .82 ? 4 : 7))]
      c.fillRect(x * 14.5 + 26, y * 16 + 1, 12, 14)
    }
    // Three ridges moulded along the inner edge.
    c.fillStyle = '#8b897c'; c.fillRect(0, 0, 24, 448)
    c.fillStyle = '#23231f'; for (const x of [5, 12, 19]) c.fillRect(x, 0, 3, 448)
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(30,24,14,.35)'; c.fillRect(r() * 128, r() * 448, 1 + r() * 5, 1 + r() * 4) }
  })
}

// Smooth noise from a hashed grid, 0 to 1.
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15

// Grit and pocks as a height map, for the glints on wet concrete.
function grit(seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      const v = r() < .5 ? 40 : 205, s = .7 + r() * r() * 4
      c.fillStyle = `rgba(${v},${v},${v},${.25 + r() * .45})`
      c.beginPath(); c.arc(r() * 256, r() * 256, s, 0, 7); c.fill()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// A rough broken piece of concrete, faceted, flattened and sunk into the floor.
function lump(g: T.Group, material: T.Material, x: number, z: number, w: number, h: number, d: number, seed: number) {
  const geo = mergeVertices(new T.IcosahedronGeometry(1, w > .1 ? (lightGraphics ? 5 : 12) : (lightGraphics ? 1 : 2)).deleteAttribute('normal').deleteAttribute('uv'))
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i)
    const k = .65 + .55 * fbm(a * 2.2 + seed * 3, c * 2.2 + b) + .14 * noise(a * 9 + seed, c * 9 - b * 7)
    p.setXYZ(i, a * k * w, Math.min(b, .3 + .25 * noise(a * 5, c * 5 + seed)) * k * h, c * k * d)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) * 3, p.getZ(i) * 3]).flat(), 2))
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, material)
  m.position.set(x, -.012, z)
  m.rotation.y = seed % .6
  g.add(m)
}

// A lumpy glaze of wet grit and crumbled concrete over the old slab, as in P22. It dips under the floor
// wherever there is pooled water, the gutter, the cover or the plate.
function wetCrust(g: T.Group) {
  const density = lightGraphics ? 25 : 100
  const geo = new T.PlaneGeometry(1.9, 4.2, Math.round(1.9 * density), Math.round(4.2 * density))
  geo.rotateX(-Math.PI / 2).translate(0, 0, -3.1)
  const p = geo.attributes.position, colour: number[] = []
  const dark = new T.Color('#201f1c'), pale = new T.Color('#47453d'), c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const gutter = -.2 + .016 * Math.sin((-1.45 - z) / .28 * 1.3) + (-1.45 - z) / .28 * .005
    const clear = T.MathUtils.smoothstep(Math.abs(x - gutter), .08, .12)
      * T.MathUtils.smoothstep(Math.hypot(x - .27, z + 2.75), .245, .3)
      * (x > .46 && x < .88 && z > -2.76 && z < -1.64 ? 0 : 1)
    // More crumbled toward the walls and the near broken edge.
    const rough = Math.min(1, T.MathUtils.smoothstep(Math.abs(x), .35, .8) + T.MathUtils.smoothstep(z, -2, -1.4))
    // The glaze thins out raggedly before its sheet ends, so no straight edge shows against the paving.
    const inside = Math.min(.95 - Math.abs(x), -1 - z, z + 5.2)
    const edge = T.MathUtils.smoothstep(inside - fbm(x * 3.1 + 9, z * 2.6 + 5) * .55, -.16, .14)
    const patch = T.MathUtils.smoothstep(fbm(x * 2.1 + 4, z * 1.4) + rough * .2, .3, .5) * clear * edge
    const bumps = noise(x * 17, z * 17), crumbs = noise(x * 43 + 3, z * 43)
    const humps = T.MathUtils.smoothstep(noise(x * 7 + 11, z * 6), .42, .8)
    p.setY(i, -.006 - (1 - edge) * .14 + patch * (.0115 + humps * (.012 + .016 * rough) + bumps * bumps * (.014 + .014 * rough) + crumbs * .006))
    c.copy(dark).lerp(pale, T.MathUtils.smoothstep(fbm(x * 4.3, z * 2.7) * .8 + noise(x * 70, z * 70) * .25, .42, .72))
    colour.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  const bump = grit(83)
  bump.repeat.set(4, 9)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .13, metalness: .12, bumpMap: bump, bumpScale: 1.3 }))
  m.receiveShadow = true
  g.add(m)
}

// Dark ribbed sheet cladding the foot of the west wall beside the gutter (P22).
function ribbed(g: T.Group) {
  const geo = new T.PlaneGeometry(2.5, 1.14, 260, 4)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, .02 * T.MathUtils.smoothstep(Math.sin(p.getX(i) * Math.PI * 2 / .13), -.45, .45))
  geo.computeVertexNormals()
  const skin = speckle('#2c2623', ['#15110f', '#46342a', '#302f2b', '#1b1715'], 91, 700)
  skin.repeat.set(3, 1.4)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: skin, roughness: .38, metalness: .4 }))
  m.rotation.y = Math.PI / 2; m.position.set(-.862, .56, -2.55); g.add(m)
  box(g, [-.855, 1.14, -2.55], [.03, .022, 2.52], '#2a2521')
}

export function laneFloor(g: T.Group) {
  const iron = new T.MeshStandardMaterial({ color: '#34342f', roughness: .34, metalness: .75 })
  const channel = new T.MeshStandardMaterial({ color: '#080907', roughness: .08, metalness: .1 })
  const lip = new T.MeshStandardMaterial({ color: '#8b867a', roughness: .48,
    map: speckle('#8d887b', ['#5d574a', '#aaa596', '#3e3a30'], 31, 900) })
  const slab = new T.MeshStandardMaterial({ color: '#b4b0a4', roughness: .55,
    bumpMap: grit(19), bumpScale: 1.4,
    map: speckle('#575349', ['#45423a', '#6b6658', '#3f3c34', '#605b4c'], 57, 5000) })

  const kerb = speckle('#8d887b', ['#6d675a', '#a09b8d', '#57534a'], 31, 900)
  kerb.repeat.set(12, 1)
  const edge = new T.MeshStandardMaterial({ color: '#5c584f', roughness: .2, map: kerb })
  // Gutter cut along the lane, left of centre, with a worn lip each side that never runs quite straight.
  const run = (off: number, y: number, radius: number, material: T.Material, seed: number) => {
    const points = Array.from({ length: 13 }, (_, i) => new T.Vector3(
      -.2 + .016 * Math.sin(i * 1.3) + i * .005 + off + .005 * Math.sin(i * 5.3 + seed), y, -1.45 - i * .28))
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(points), 60, radius, 7)
    geo.translate(0, -y, 0).scale(1, radius > .03 ? .55 : .3, 1).translate(0, y, 0)
    const m = new T.Mesh(geo, material)
    g.add(m)
  }
  const gutter = g.children.length
  run(0, -.014, .031, channel, 0)
  run(-.05, -.004, .03, edge, 1)
  run(.05, -.006, .027, edge, 4)
  for (const part of g.children.slice(gutter)) tag(part, 'lane-gutter')
  tag(rod(g, [-.19, .012, -1.8], [-.17, .006, -2.6], .017, new T.MeshStandardMaterial({ color: '#545a58', roughness: .3 })), 'lane-gutter-pipe')

  const cover = g.children.length
  // Round cover with rings of raised studs, rubbed bright on top.
  const worn = new T.MeshStandardMaterial({ color: '#7c7b72', roughness: .26, metalness: .8 })
  const cx = .27, cz = -2.75
  const disc = new T.Mesh(new T.CylinderGeometry(.235, .235, .02, 40), iron)
  disc.position.set(cx, -.002, cz); g.add(disc)
  for (const [radius, tube] of [[.228, .011], [.19, .006]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 44), iron)
    ring.rotation.x = Math.PI / 2; ring.position.set(cx, .01, cz); g.add(ring)
  }
  for (const [radius, n] of [[.155, 18], [.108, 12], [.062, 7], [0, 1]]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2
    const stud = new T.Mesh(new T.SphereGeometry(.016, 8, 5), iron)
    stud.material = worn
    stud.position.set(cx + Math.cos(a) * radius, .007, cz + Math.sin(a) * radius)
    stud.scale.y = .55; g.add(stud)
  }

  for (const part of g.children.slice(cover)) tag(part, 'lane-drain-cover')
  const broken = g.children.length
  const r = random(73)
  const ledge = new T.MeshStandardMaterial({ color: '#b0ab9c', roughness: .5, metalness: .04, bumpMap: grit(29), bumpScale: 2.5,
    map: speckle('#6a655a', ['#47433a', '#857f70', '#35322b'], 67, 2600) })
  // Broken slab heaved up at the near edge and along the walls.
  lump(g, slab, -.62, -1.55, .27, .085, .2, 1.3)
  lump(g, slab, -.35, -1.28, .19, .06, .15, 4.1)
  lump(g, slab, .34, -1.33, .36, .05, .13, 2.2)
  lump(g, slab, .7, -3.2, .15, .075, .34, 5.6)
  lump(g, slab, -.72, -2.3, .13, .05, .26, .4)
  for (let i = 0; i < 70; i++) {
    const x = (r() < .5 ? -1 : 1) * (.45 + r() * .4), z = -1.3 - r() * 3.6, s = .008 + r() * r() * .03
    lump(g, slab, x, z, s, s * .7, s * 1.2, i)
  }

  // A ragged concrete lip where the slab breaks off, across the near edge and along the right of the plate.
  for (let i = 0; i < 14; i++) lump(g, slab, -.14 + i * .075 + r() * .02, -1.55 + r() * .06, .055 + r() * .03, .045 + r() * .025, .06 + r() * .03, i * 1.7)
  for (let i = 0; i < 9; i++) lump(g, slab, .9 + r() * .03, -1.75 - i * .12, .06, .06 + r() * .03, .09, i * 2.3)
  // The thick wet ledge the near slab ends in, and the raised shoulder outside the plate.
  for (let i = 0; i < 8; i++) lump(g, ledge, -.1 + i * .15 + r() * .03, -1.6 + r() * .04, .13, .06 + r() * .015, .09, i * 3.1)
  for (let i = 0; i < 6; i++) lump(g, ledge, .93 + r() * .03, -1.8 - i * .2, .09, .1 + r() * .03, .15, i * 1.3)
  for (const part of g.children.slice(broken)) tag(part, 'lane-broken-slab')
  about(g, 'lane-wet-grit', () => wetCrust(g))
  about(g, 'lane-ribbed-sheet', () => ribbed(g))
  const stubs = g.children.length

  // A grey pipe end poking out of the broken edge, and a crumpled clear bag.
  rod(g, [-.12, .006, -1.72], [.07, .035, -1.4], .03, lip)
  rod(g, [-.62, .045, -1.3], [-.2, .022, -1.12], .022, new T.MeshStandardMaterial({ color: '#8b8368', roughness: .45 }))
  for (const part of g.children.slice(stubs)) tag(part, 'lane-pipe-stub')
  const litter = g.children.length
  const bag = new T.IcosahedronGeometry(.065, 1)
  const p = bag.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = .72 + .5 * Math.abs(Math.sin(p.getX(i) * 97 + p.getY(i) * 53 + p.getZ(i) * 71))
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .11, p.getZ(i) * k * 1.15)
  }
  bag.computeVertexNormals()
  const film = new T.Mesh(bag, new T.MeshStandardMaterial({ color: '#b09a98', roughness: .16, transparent: true, opacity: .38 }))
  film.position.set(.2, .012, -1.55); g.add(film)
  box(g, [.21, .024, -1.54], [.04, .002, .025], '#8a2a2a')
  for (const part of g.children.slice(litter)) tag(part, 'lane-plastic-bag')
}
