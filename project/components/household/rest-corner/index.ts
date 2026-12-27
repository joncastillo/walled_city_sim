// A shop worker's rest corner: a folding canvas cot with its bedding, and the few things kept beside it.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../engine/objects'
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

// The flask's printed tinplate: peonies on red, gilt lines, and the paint rubbed to metal at both ends. One sheet for all.
let flaskPrint: T.MeshStandardMaterial | undefined
function flaskPaint() {
  return flaskPrint ??= new T.MeshStandardMaterial({ roughness: .3, metalness: .15, map: canvasMap(1024, 512, c => {
    const r = random(1958)
    const oval = (x: number, y: number, rx: number, ry: number, turn: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#9c2a25'
    c.fillRect(0, 0, 1024, 512)
    // A bloom on each side: rings of ruffled petals, paler toward the heart, over pointed leaves and their veins.
    for (const x of [256, 768]) {
      for (const [dx, dy, turn] of [[-118, 70, .5], [112, 82, -.4], [96, -92, .9], [-92, -104, -.8], [8, 150, 1.5]]) {
        oval(x + dx, 250 + dy, 66, 27, turn, '#2f5a38')
        c.strokeStyle = '#9fb56a'
        c.lineWidth = 2.5
        c.beginPath()
        c.moveTo(x + dx - Math.cos(turn) * 60, 250 + dy - Math.sin(turn) * 60)
        c.lineTo(x + dx + Math.cos(turn) * 60, 250 + dy + Math.sin(turn) * 60)
        c.stroke()
      }
      for (const [count, reach, size, color, edge] of [[11, 76, 42, '#d9707c', '#f0b9b6'], [9, 50, 35, '#e79497', '#f8d6cc'], [7, 27, 27, '#f1bcb4', '#fbeadc']] as const)
        for (let i = 0; i < count; i++) {
          const a = i / count * Math.PI * 2 + reach + (r() - .5) * .2, px = x + Math.cos(a) * reach, py = 250 + Math.sin(a) * reach
          oval(px, py, size, size * .74, a, edge)
          oval(px - Math.cos(a) * 6, py - Math.sin(a) * 6, size * .84, size * .58, a, color)
        }
      oval(x, 250, 19, 17, 0, '#a8323c')
      for (let i = 0; i < 34; i++) oval(x + (r() - .5) * 28, 250 + (r() - .5) * 26, 2.6, 2.6, 0, '#f2c84a')
    }
    // Gilt lines top and bottom.
    c.fillStyle = '#c9a24a'
    for (const y of [22, 40, 468, 486]) c.fillRect(0, y, 1024, y === 22 || y === 486 ? 8 : 3)
    // The folded seam down the back.
    c.fillStyle = 'rgba(40,8,6,.5)'
    c.fillRect(0, 0, 4, 512)
    c.fillStyle = 'rgba(255,214,190,.35)'
    c.fillRect(4, 0, 3, 512)
    // Years of wet hands: scratches, a dulled patch by the handle and chips down to the tin along the ends.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,226,206,.2)' : 'rgba(38,14,8,.22)'
      c.fillRect(r() * 1024, r() * 512, 2 + r() * r() * 34, 1.2)
    }
    for (let i = 0; i < 110; i++) {
      const x = r() * 1024, y = i % 2 ? r() ** 3 * 46 : 512 - r() ** 3 * 56, w = 1.5 + r() * r() * 9
      oval(x, y, w + 1.5, w * .6 + 1.5, r() * 3, '#5a2c1c')
      oval(x, y, w * .7, w * .4, r() * 3, '#8d8a80')
    }
  }) })
}

// A painted vacuum flask: ribbed foot, printed body, tin shoulder, cup lid and a strap handle riveted to two bands.
// Origin under its foot, the handle toward +X.
export function flask() {
  const g = new T.Group()
  const turned = (points: number[][], sides = 40) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)
  const steel = plain('#b9bbb2', .34, .75), grip = plain('#e6dcc0', .38)
  const metal: T.BufferGeometry[] = [
    // The foot, with its rolled beads and the shadowed step under the print.
    turned([[0, 0], [.065, 0], [.0695, .003], [.0705, .009], [.068, .013], [.068, .018], [.0705, .022], [.0705, .027], [.067, .031], [.0655, .034]]),
    // The shoulder draws in to the neck.
    turned([[.0655, .268], [.0695, .271], [.0695, .278], [.067, .281], [.066, .295], [.06, .308], [.049, .318], [.04, .322], [.04, .334], [.047, .336], [.047, .341], [.043, .343]]),
    // The lid that serves as a cup, with its turned grooves and crowned top.
    turned([[.043, .343], [.046, .345], [.046, .353], [.0445, .355], [.0445, .358], [.046, .36], [.0445, .386], [.043, .392], [.037, .395], [.016, .397], [.012, .401], [0, .402]]),
  ]
  // Two clamping bands, each with the ears the handle is riveted through.
  for (const y of [.072, .25]) {
    metal.push(turned([[.0662, y - .009], [.068, y - .007], [.068, y + .007], [.0662, y + .009]]))
    for (const z of [-.0125, .0125]) {
      metal.push(new T.BoxGeometry(.017, .02, .003).translate(.0745, y, z))
      metal.push(new T.SphereGeometry(.0038, 8, 6).translate(.077, y, z * 1.18))
    }
  }
  // A flat bent strap, wider than it is thick.
  const bend = new T.CatmullRomCurve3([[.074, .072], [.094, .075], [.11, .095], [.114, .16], [.11, .228], [.094, .247], [.074, .25]]
    .map(([x, y]) => new T.Vector3(x, y, 0)))
  metal.push(new T.TubeGeometry(bend, 40, .0042, 10).scale(1, 1, 2.6))
  g.add(new T.Mesh(mergeGeometries(metal)!, steel))
  metal.forEach(part => part.dispose())
  // A moulded sleeve where the hand goes.
  put(g, turned([[.0045, -.047], [.0075, -.044], [.0082, 0], [.0075, .044], [.0045, .047]], 16).scale(1, 1, 1.75), grip, .1138, .161, 0)
  put(g, new T.CylinderGeometry(.0655, .0655, .234, 48, 1, true), flaskPaint(), 0, .151, 0)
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
