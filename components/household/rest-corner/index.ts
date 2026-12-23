// A shop worker's rest corner: a folding canvas cot with its bedding, and the few things kept beside it.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossEnamel } from '../../../materials/enamel'
import { asCloth } from '../../../materials/grain'
import { weave } from '../cloth'

const plain = (color: string, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })

function put(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}

// Worn timber: long dark grain and rubbed pale patches.
function timber(seed: number) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ roughness: .65, map: canvasMap(128, 512, c => {
    c.fillStyle = '#7b5532'
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 220; i++) {
      c.strokeStyle = r() < .6 ? 'rgba(52,30,14,.45)' : 'rgba(186,146,98,.35)'
      c.lineWidth = .5 + r() * 2.5
      const x = r() * 128, y = r() * 512
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + r() * 8 - 4, y + 40, x + r() * 8 - 4, y + 90, x + r() * 6 - 3, y + 60 + r() * 120)
      c.stroke()
    }
  }) })
}

// Printed or striped cotton with stains, and the weave over it.
function cotton(ground: string, seed: number, width: number, height: number, print: (c: CanvasRenderingContext2D, r: () => number) => void) {
  const r = random(seed)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 512, 512)
    print(c, r)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = 'rgba(70,52,28,' + (.025 + r() * .06) + ')'
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, 6 + r() * 46, 4 + r() * 24, r() * 3, 0, 7)
      c.fill()
    }
  })
  return weave(asCloth(new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide })), width, height)
}

const flowers = (c: CanvasRenderingContext2D, r: () => number) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const at = [x * 66 + (y % 2) * 33 + r() * 8, y * 66 + r() * 8]
    c.fillStyle = '#56704a'
    c.beginPath()
    c.ellipse(at[0] + 14, at[1] + 10, 14, 6, .7, 0, 7)
    c.fill()
    c.fillStyle = (x + y) % 3 ? '#a5352f' : '#c9772f'
    for (let p = 0; p < 6; p++) {
      c.beginPath()
      c.arc(at[0] + Math.cos(p * 1.047) * 11, at[1] + Math.sin(p * 1.047) * 11, 8, 0, 7)
      c.fill()
    }
    c.fillStyle = '#e3c25c'
    c.beginPath()
    c.arc(at[0], at[1], 6, 0, 7)
    c.fill()
  }
}

// A cushion of the given size with soft sides and a lumpy top.
function soft(w: number, h: number, d: number, lump: number) {
  const geometry = new RoundedBoxGeometry(w, h, d, 6, h * .48), p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (y > 0) p.setY(i, y + lump * (Math.sin(x * 31 + z * 7) * Math.sin(z * 23) + .5 * Math.sin((x + z) * 71)))
  }
  geometry.computeVertexNormals()
  return geometry
}

// A folding canvas cot, its head towards -Z. Origin on the floor under its middle.
export function campBed(width = .62, length = 1.8) {
  const g = new T.Group(), wood = timber(911), high = .36, half = width / 2
  for (const x of [-half, half]) rod(g, [x, high, -length / 2], [x, high, length / 2], .019, wood, 12)
  for (const z of [-length / 2 + .12, 0, length / 2 - .12]) {
    for (const s of [-1, 1]) rod(g, [s * half, high - .01, z + s * .014], [-s * half * .92, .012, z + s * .014], .017, wood, 10)
    rod(g, [0, high / 2, z - .035], [0, high / 2, z + .035], .006, plain('#77746a', .45, .7), 8)
  }
  // The canvas sags between the rails.
  const sheet = new T.PlaneGeometry(width, length - .02, 16, 36).rotateX(-Math.PI / 2)
  const p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const across = p.getX(i) / half, along = p.getZ(i) / (length / 2)
    p.setY(i, -.055 * (1 - across * across) * (1 - .5 * along * along) + .004 * Math.sin(p.getZ(i) * 37 + across * 3))
  }
  sheet.computeVertexNormals()
  put(g, sheet, cotton('#8c8a68', 17, width, length, c => {
    c.fillStyle = '#4f6a5e'
    for (const x of [70, 110, 390, 430]) c.fillRect(x, 0, 16, 512)
  }), 0, high + .012, 0)
  const pillow = put(g, soft(.4, .1, .24, .006), cotton('#d8d0bc', 29, .4, .24, c => {
    c.fillStyle = 'rgba(70,100,140,.55)'
    for (let x = 30; x < 512; x += 64) c.fillRect(x, 0, 10, 512)
  }), 0, high + .03, -length / 2 + .19)
  pillow.rotation.y = .07
  // The quilt, folded in three at the foot.
  const quilt = cotton('#cfae8e', 43, .55, .55, flowers)
  for (const [i, w, d] of [[0, .56, .5], [1, .54, .47], [2, .52, .45]]) {
    const fold = put(g, soft(w, .048, d, .005), quilt, .008 * (i - 1), high - .012 + i * .046, length / 2 - .29 + .006 * i)
    fold.rotation.y = .03 * (1 - i)
  }
  return g
}

// A painted vacuum flask with its loop handle. Origin under its foot.
export function flask() {
  const g = new T.Group()
  const turned = (points: number[][]) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 28)
  const paint = new T.MeshStandardMaterial({ roughness: .32, map: canvasMap(512, 256, c => {
    c.fillStyle = '#a62c2c'
    c.fillRect(0, 0, 512, 256)
    for (const x of [96, 352]) for (let k = 0; k < 3; k++) {
      c.fillStyle = k % 2 ? '#e7b9b0' : '#efe3c8'
      for (let p = 0; p < 7; p++) {
        c.beginPath()
        c.ellipse(x + k * 34 + Math.cos(p * .9) * 16, 120 + k * 22 - (k % 2) * 50 + Math.sin(p * .9) * 16, 15, 8, p * .9, 0, 7)
        c.fill()
      }
    }
    c.fillStyle = '#d5b45a'
    c.fillRect(0, 14, 512, 8)
    c.fillRect(0, 232, 512, 8)
  }) })
  const steel = plain('#b9bbb2', .34, .75)
  put(g, turned([[0, 0], [.066, 0], [.07, .012], [.07, .03]]), steel, 0, 0, 0)
  put(g, new T.CylinderGeometry(.066, .066, .24, 28, 1, true), paint, 0, .15, 0)
  put(g, turned([[.07, .27], [.068, .29], [.042, .32], [.036, .34], [.046, .345], [.046, .39], [.02, .402], [0, .402]]), steel, 0, 0, 0)
  put(g, new T.TorusGeometry(.085, .007, 8, 24, Math.PI), steel, .062, .18, 0).rotation.z = -Math.PI / 2
  return g
}

// An enamel mug with a blue rim.
export function enamelMug() {
  const g = new T.Group(), white = glossEnamel('#e4e2d4', { chips: 1.6 }), blue = plain('#2b4a78', .3)
  put(g, new T.LatheGeometry([[0, .004], [.036, .004], [.04, .012], [.042, .082], [.0395, .082], [.0375, .014], [0, .012]]
    .map(([x, y]) => new T.Vector2(x, y)), 28), white, 0, 0, 0)
  put(g, new T.TorusGeometry(.041, .0028, 8, 28), blue, 0, .082, 0).rotation.x = Math.PI / 2
  put(g, new T.TorusGeometry(.024, .0055, 8, 16, Math.PI), white, .04, .045, 0).rotation.z = -Math.PI / 2
  return g
}

// A work smock on a nail. Origin at the nail; it hangs against a wall facing +Z.
export function hungSmock(color: string, seed: number) {
  const g = new T.Group(), cloth = cotton(color, seed, .46, .8, c => {
    c.fillStyle = 'rgba(255,255,255,.14)'
    for (let x = 0; x < 512; x += 22) c.fillRect(x, 0, 3, 512)
  })
  // Falling folds: narrow at the neck, the hem wide and uneven.
  const panel = (w: (t: number) => number, top: number, drop: number, shift: (t: number) => number, depth: number) => {
    const geometry = new T.PlaneGeometry(1, 1, 20, 18), p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), t = .5 - p.getY(i)
      p.setXYZ(i, shift(t) + u * w(t), top - t * drop - .012 * Math.sin(u * 17 + seed) * t,
        depth + .02 * Math.sin(u * 22 + seed) * (.3 + t) + .012 * Math.sin(u * 9 + t * 5))
    }
    geometry.computeVertexNormals()
    put(g, geometry, cloth, 0, 0, 0)
  }
  panel(t => .11 + .23 * Math.min(1, t * 8) + .1 * t, -.005, .8, () => 0, .04)
  // Sleeves fall from the shoulders, a little outward.
  for (const s of [-1, 1]) panel(t => .095 - .02 * t, -.07, .52, t => s * (.15 + .09 * Math.min(1, t * 4) + .02 * t), .062)
  put(g, new T.TorusGeometry(.04, .009, 8, 16, Math.PI), cloth, 0, -.02, .05).rotation.z = Math.PI
  rod(g, [0, 0, 0], [0, .006, .055], .006, plain('#5a554a', .5, .8), 8)
  return g
}

// A pair of plastic slippers, toes towards -Z.
export function slippers(color = '#2f6f86') {
  const g = new T.Group(), rubber = plain(color, .55)
  for (const s of [-1, 1]) {
    const sole = put(g, new T.CapsuleGeometry(.047, .15, 4, 16), rubber, s * .065, .013, s * .012)
    sole.rotation.x = Math.PI / 2
    sole.scale.set(1, 1, .24)
    sole.rotation.z = s * .09
    const strap = put(g, new T.TorusGeometry(.042, .011, 8, 16, Math.PI), rubber, s * .065, .018, s * .012 - .045)
    strap.scale.set(1.05, .85, 1.8)
  }
  return g
}

// A bare bulb on a twisted flex. Origin at the ceiling.
export function bareBulb(drop = .42) {
  const g = new T.Group()
  rod(g, [0, 0, 0], [0, -drop, 0], .006, plain('#2b2a27', .8), 6)
  put(g, new T.CylinderGeometry(.022, .026, .05, 14), plain('#d8d2bd', .4), 0, -drop - .02, 0)
  const glass = new T.MeshStandardMaterial({ color: '#f4e2b0', emissive: '#e0b35e', emissiveIntensity: .7, roughness: .15 })
  put(g, new T.SphereGeometry(.036, 18, 14), glass, 0, -drop - .074, 0).scale.y = 1.2
  return g
}

// A wall calendar with its tin strip and nail. Origin at the nail, facing +Z.
export function wallSheet(page: string, width = .3, height = .48) {
  const g = new T.Group(), map = new T.TextureLoader().load(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sheet = new T.PlaneGeometry(width, height, 8, 10), p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const down = .5 - p.getY(i) / height
    p.setZ(i, .022 * down ** 3 * (.4 + p.getX(i) / width + .5))
  }
  sheet.computeVertexNormals()
  put(g, sheet, new T.MeshStandardMaterial({ map, roughness: .85 }), 0, -height / 2 - .012, .006)
  rod(g, [-width / 2, -.012, .008], [width / 2, -.012, .008], .006, plain('#9b9c92', .4, .7), 8)
  for (const s of [-1, 1]) rod(g, [s * width * .3, -.012, .008], [0, .012, .006], .0012, plain('#3a372f', .6), 5)
  rod(g, [0, .012, 0], [0, .012, .014], .004, plain('#5a554a', .5, .8), 8)
  return g
}
