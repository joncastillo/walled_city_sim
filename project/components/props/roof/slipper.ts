import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contact } from './contact'

// The footbed's size, a little over the outline's.
const BED: [number, number] = [.128, .28]

// One group of an extrusion as a shape of its own: 0 is its two faces, 1 its edge.
function part(geo: T.BufferGeometry, group: number) {
  const { start, count } = geo.groups[group], out = new T.BufferGeometry()
  for (const [name, a] of Object.entries(geo.attributes))
    out.setAttribute(name, new T.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize))
  return out
}

// Sponge rubber: a fine grain of closed pores, the same on every slipper of one colour.
function foam(tone: string) {
  const bump = canvasMap(64, 64, c => {
    const r = random(29)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? '#505050' : '#a8a8a8'; c.fillRect(r() * 64, r() * 64, 1.5, 1.5) }
  })
  bump.colorSpace = T.NoColorSpace
  bump.repeat.set(30, 30)
  return new T.MeshStandardMaterial({ color: tone, bumpMap: bump, bumpScale: .8, roughness: .82 })
}

// The top of the sole, toe at the top of the canvas: the print of one foot trodden into it, grit, scuffs and
// the pores of the foam.
function footbed(tone: string, side: 1 | -1) {
  const W = 256, H = 560
  const paint = (relief: boolean) => canvasMap(W, H, c => {
    const r = random(side > 0 ? 17 : 18)
    c.fillStyle = relief ? '#808080' : tone; c.fillRect(0, 0, W, H)
    // Canvas x for a distance toward the big toe's side, and y for a distance toward the toe, in metres.
    const at = (x: number, y: number): [number, number] => [W / 2 - side * x / BED[0] * W, H / 2 - y / BED[1] * H]
    const press = (x: number, y: number, wide: number, long: number, dark: number) => {
      const [px, py] = at(x, y)
      c.save(); c.translate(px, py); c.scale(wide / BED[0] * W, long / BED[1] * H)
      const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      const ink = relief ? '40,40,40' : '34,20,12'
      soft.addColorStop(0, `rgba(${ink},${dark})`); soft.addColorStop(.7, `rgba(${ink},${dark * .7})`); soft.addColorStop(1, `rgba(${ink},0)`)
      c.fillStyle = soft; c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Heel, the outer edge of the arch, the ball and five toes.
    press(0, -.085, .028, .038, .5)
    press(-.02, -.02, .016, .06, .24)
    press(-.004, .042, .042, .028, .46)
    for (const [x, y, far] of [[.022, .1, .014], [.002, .11, .009], [-.014, .103, .0085], [-.027, .093, .008], [-.037, .079, .0075]]) press(x, y, far * 1.15, far * 1.5, .34)
    for (let i = 0; i < 3200; i++) {
      const light = r() < .45
      c.fillStyle = relief ? (light ? '#b0b0b0' : '#484848') : light ? 'rgba(255,236,210,.14)' : 'rgba(30,20,12,.22)'
      c.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6)
    }
    // Scuffs and creases across the ball.
    for (let i = 0; i < 40; i++) {
      const [x, y] = at((r() - .5) * .08, i < 14 ? .012 + r() * .016 : (r() - .5) * .24)
      c.strokeStyle = relief ? 'rgba(30,30,30,.5)' : `rgba(48,30,18,${(.1 + r() * .2).toFixed(2)})`
      c.lineWidth = .8 + r()
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + (r() - .5) * 8, x + 10 + r() * 26, y + (r() - .5) * 10); c.stroke()
    }
  })
  const map = paint(false), bump = paint(true)
  bump.colorSpace = T.NoColorSpace
  return { map, bump }
}

// One rubber flip-flop: a waisted foam sole in two layers with a toe post and V strap, the footbed
// trodden dark by one foot. Metres, toe toward -Z, mirrored by the side.
export function slipper(tone: string, side: 1 | -1 = 1) {
  const g = new T.Group()
  const outline = new T.Shape()
  const k = (x: number) => x * side
  // Shape y runs toward the toe.
  outline.moveTo(0, -.125)
  outline.bezierCurveTo(k(.042), -.128, k(.048), -.07, k(.036), -.02)
  outline.bezierCurveTo(k(.032), .02, k(.058), .05, k(.05), .085)
  outline.bezierCurveTo(k(.045), .13, k(-.02), .14, k(-.04), .11)
  outline.bezierCurveTo(k(-.058), .075, k(-.05), .02, k(-.042), -.03)
  outline.bezierCurveTo(k(-.038), -.09, k(-.042), -.128, 0, -.125)
  const slab = (high: number) => new T.ExtrudeGeometry(outline, { depth: high, curveSegments: 24, bevelEnabled: true, bevelSize: .0025, bevelThickness: .0025, bevelSegments: 3 }).rotateX(-Math.PI / 2)
  const layer = (geo: T.BufferGeometry, y: number, material: T.Material) => {
    const m = new T.Mesh(geo, material)
    m.position.y = y
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  const sole = foam('#2b2622'), edge = foam(tone)
  // The footbed: the cap of an extrusion takes its uv straight from the outline, in metres.
  const bed = footbed(tone, side)
  for (const map of [bed.map, bed.bump]) { map.repeat.set(1 / BED[0], 1 / BED[1]); map.offset.set(.5, .5) }
  layer(slab(.008), .0025, sole)
  // Faces and edge of the top layer are two meshes, as the scene's batching takes one material to a mesh.
  const upper = slab(.009)
  layer(part(upper, 0), .0125, new T.MeshStandardMaterial({ map: bed.map, bumpMap: bed.bump, bumpScale: 1.2, roughness: .72 }))
  layer(part(upper, 1), .0125, edge)
  const rubber = new T.MeshStandardMaterial({ color: '#7c2018', roughness: .42 })
  const post: [number, number, number] = [k(-.012), .024, -.078]
  for (const end of [[k(.046), .022, .0], [k(-.048), .022, .005]] as const) {
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(...post).setY(.033), new T.Vector3((post[0] + end[0]) / 2, .066, -.035), new T.Vector3(...end))
    g.add(new T.Mesh(new T.TubeGeometry(curve, 20, .0055, 8), rubber))
  }
  const toe = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .014, 8), rubber)
  toe.position.set(post[0], .029, post[2])
  g.add(toe)
  // The moulded collars where the post and both strap ends pass into the foam.
  for (const [x, z] of [[post[0], post[2]], [k(.046), 0], [k(-.048), .005]]) {
    const collar = new T.Mesh(new T.CylinderGeometry(.0072, .0088, .0026, 12), rubber)
    collar.position.set(x, .0252, z)
    g.add(collar)
  }
  g.add(contact(.15, .3, .6, [0, .001, 0]))
  return g
}
