import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { photoParts, type PhotoFinish } from '../b1-parts/photo'

// A painted timber window set in the reveal of a wall: a frame, a fixed top light over a transom, two side-hung
// casements opening into the room, a cement sill and an architrave. The joinery is an analogue for the period, not a
// record of any one window.
//
// The opening is centred on x = 0 with its foot at y = 0. The wall face is z = 0, the room is towards +z, and
// everything in the reveal stays in front of z = -.064, so bars set further back stay clear.

const finishes: Record<string, PhotoFinish> = {
  'casement-paint': ['peeling_painted_wall', '#76906a', .62],
  'casement-iron': ['rusty_metal_02', '#8f8270', .6, .55],
  'casement-sill': ['concrete_floor_worn_001', '#a39d8e', .88],
  'casement-card': ['plastered_wall', '#8d7250', .96],
}
const named = new Map<string, T.MeshStandardMaterial>()
const stock = (name: string) => {
  let finish = named.get(name)
  if (!finish) {
    finish = new T.MeshStandardMaterial()
    finish.name = name
    named.set(name, finish)
  }
  return finish
}

// Old sheet glass: a thin film all over, dirt thick in the corners and along the foot, a few runs.
let pane: T.MeshStandardMaterial | undefined
const glass = () => pane ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  roughness: .18, metalness: .1, map: canvasMap(128, 128, c => {
    const r = random(8821)
    c.fillStyle = 'rgba(150,164,150,.22)'
    c.fillRect(0, 0, 128, 128)
    const foot = c.createLinearGradient(0, 128, 0, 72)
    foot.addColorStop(0, 'rgba(74,62,40,.75)')
    foot.addColorStop(1, 'rgba(74,62,40,0)')
    c.fillStyle = foot
    c.fillRect(0, 72, 128, 56)
    for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) {
      const corner = c.createRadialGradient(x, y, 2, x, y, 52)
      corner.addColorStop(0, 'rgba(58,48,30,.7)')
      corner.addColorStop(1, 'rgba(58,48,30,0)')
      c.fillStyle = corner
      c.fillRect(0, 0, 128, 128)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(${r() < .5 ? '60,52,36' : '205,205,190'},${r() * .35})`
      c.fillRect(r() * 128, r() * 128, 1 + r(), 1 + r() * (i % 25 ? 2 : 34))
    }
  }) })

export function revealCasement(parent: T.Object3D, { width = .8, height = 1.25, open = .6 } = {}) {
  const g = new T.Group()
  parent.add(g)
  const add = (to: T.Object3D, geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    to.add(mesh)
    return mesh
  }
  // The place is put into the shape, so the box-projected texture does not repeat from piece to piece.
  const slab = (to: T.Object3D, name: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    add(to, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), stock(name))
  const pin = (to: T.Object3D, from: [number, number, number], till: [number, number, number], radius: number) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...till), way = b.clone().sub(a)
    const shape = new T.CylinderGeometry(radius, radius, way.length(), 8)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
    shape.translate(...a.add(b).multiplyScalar(.5).toArray())
    add(to, shape, stock('casement-iron'))
  }
  const paint = 'casement-paint', half = width / 2, jamb = .038, transom = height - .31
  const back = -.058, front = -.018, sill = .008

  // Cement sill, its lip standing out over the wall with a drip under the edge.
  slab(g, 'casement-sill', -half - .055, half + .055, -.04, sill, -.064, .052)
  slab(g, 'casement-sill', -half - .045, half + .045, -.052, -.04, .03, .046)

  // Frame and transom.
  for (const s of [-1, 1]) slab(g, paint, s < 0 ? -half : half - jamb, s < 0 ? -half + jamb : half, sill, height, back, front)
  slab(g, paint, -half + jamb, half - jamb, height - jamb, height, back, front)
  slab(g, paint, -half + jamb, half - jamb, sill, sill + .028, back, front)
  slab(g, paint, -half + jamb, half - jamb, transom, transom + .045, back, front + .006)
  // Architrave on the wall face, with its nail heads.
  for (const s of [-1, 1]) {
    slab(g, paint, s < 0 ? -half - .036 : half, s < 0 ? -half : half + .036, sill, height + .036, 0, .014)
    for (const y of [.12, height / 2, height - .1]) pin(g, [s * (half + .018), y, .012], [s * (half + .018), y, .017], .0045)
  }
  slab(g, paint, -half, half, height, height + .036, 0, .014)

  // Fixed top light: two panes.
  slab(g, paint, -.014, .014, transom + .045, height - jamb, back + .008, front - .008)
  for (const s of [-1, 1]) add(g, new T.PlaneGeometry(half - jamb - .014, height - jamb - transom - .045)
    .translate(s * (half - jamb + .014) / 2, (transom + .045 + height - jamb) / 2, -.038), glass())

  // Two casements of three lights each, hung on the jambs.
  const low = sill + .03, high = transom - .003, wide = half - jamb - .002
  for (const side of [-1, 1]) {
    const leaf = new T.Group()
    leaf.position.set(side * (half - jamb - .001), 0, -.028)
    // The north leaf (-x) stands open; the other is latched.
    leaf.rotation.y = side < 0 ? -open : 0
    g.add(leaf)
    const at = (from: number, to: number) => side < 0 ? [from, to] as const : [-to, -from] as const
    const rail = (from: number, to: number, y0: number, y1: number, deep = .012) =>
      slab(leaf, paint, ...at(from, to), y0, y1, -deep, deep)
    rail(0, .034, low, high)
    rail(wide - .034, wide, low, high)
    rail(.034, wide - .034, low, low + .058)
    rail(.034, wide - .034, high - .038, high)
    const step = (high - low - .096) / 3
    for (let i = 0; i < 3; i++) {
      const y = low + .058 + i * step
      if (i) rail(.034, wide - .034, y - .009, y + .009, .009)
      const [x0, x1] = at(.034, wide - .034)
      // One lost light is closed with a piece of carton, pinned in a little crooked.
      if (side > 0 && i === 1) {
        const card = slab(leaf, 'casement-card', x0, x1, y + .009, y + step - .009, -.002, .004)
        card.geometry.translate(-(x0 + x1) / 2, -(y + step / 2), 0).rotateZ(.025)
          .translate((x0 + x1) / 2, y + step / 2, 0)
        for (const x of [x0 + .012, x1 - .012]) pin(leaf, [x, y + step - .022, .003], [x, y + step - .022, .009], .004)
      } else add(leaf, new T.PlaneGeometry(x1 - x0, step).translate((x0 + x1) / 2, y + step / 2, 0), glass())
    }
    for (const y of [low + .11, high - .11]) pin(leaf, [0, y - .035, .013], [0, y + .035, .013], .007)
  }
  // Latch on the shut leaf, and the hooked stay that holds the open one off the sill.
  pin(g, [.014, height * .42, -.016], [.014, height * .42, .012], .006)
  pin(g, [.014, height * .42, .012], [.014, height * .42 - .065, .012], .005)
  const reach = wide * .7
  const hold: [number, number, number] = [-half + jamb + Math.cos(open) * reach, low + .012, -.028 + Math.sin(open) * reach]
  pin(g, [-.06, sill + .006, .02], [hold[0], sill + .014, hold[2]], .0045)
  pin(g, [hold[0], sill + .014, hold[2]], hold, .0045)

  photoParts(g, finishes)
  return g
}
