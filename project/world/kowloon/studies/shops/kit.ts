import * as T from 'three'
import { box, glow, light, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { concreteFloor } from '../../../../materials/concrete'
import { glossy } from '../../../../materials/shop-reflection'

// Shared parts for the shop studies. Metres, origin at the middle of the front line on the floor.
// The front faces +Z and the room runs towards -Z.
export type Shop = {
  footprint: { width: number, depth: number }
  // Rectangles [x0, x1, z0, z1] that block walking.
  solids: [number, number, number, number][]
  group: T.Group
}

const finishes = new Map<string, T.MeshStandardMaterial>()

// A plaster tone with procedural damp, run marks and hand grime.
export function plaster(tone: string, seed = 1, grime = 1) {
  const key = tone + seed + grime
  if (!finishes.has(key)) {
    const map = canvasMap(512, 512, c => {
      const r = random(seed * 613 + 7)
      c.fillStyle = tone
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 90 * grime; i++) {
        const x = r() * 512, y = r() * 512, reach = 8 + r() ** 2 * 90
        const stain = c.createRadialGradient(x, y, 0, x, y, reach)
        stain.addColorStop(0, r() < .75 ? '#3a281630' : '#e8dcc022')
        stain.addColorStop(1, '#3a281600')
        c.fillStyle = stain
        c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      }
      for (let i = 0; i < 40 * grime; i++) {
        const x = r() * 512, y = r() * 300, drip = c.createLinearGradient(0, y, 0, y + 60 + r() * 180)
        drip.addColorStop(0, '#2e201248')
        drip.addColorStop(1, '#2e201200')
        c.fillStyle = drip
        c.fillRect(x, y, 1 + r() * 5, 240)
      }
      for (let i = 0; i < 6000; i++) {
        c.fillStyle = i % 2 ? '#fff6dc14' : '#1c120a1c'
        c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2)
      }
    })
    const made = new T.MeshStandardMaterial({ map, roughness: .92, bumpMap: map, bumpScale: .6 })
    made.userData.grain = 1.6
    finishes.set(key, made)
  }
  return finishes.get(key)!
}

// A room open to the front: floor, back wall, side walls and ceiling, each surface owned once.
export function shell(g: T.Group, width: number, depth: number, height: number, wall: T.Material) {
  const t = .12, floor = concreteFloor()
  floor.color.set('#6f675c')
  box(g, [0, -.04, -depth / 2], [width, .08, depth], floor)
  box(g, [0, height / 2, -depth - t / 2], [width + t * 2, height, t], wall)
  for (const s of [-1, 1]) box(g, [s * (width / 2 + t / 2), height / 2, -depth / 2], [t, height, depth], wall)
  box(g, [0, height + t / 2, -(depth + t) / 2], [width + t * 2, t, depth + t], plaster('#4a4338', 9))
}

export function tube(g: T.Group, x: number, y: number, z: number, length = .9, power = 2.4, color = '#f2f4e2') {
  box(g, [x, y + .028, z], [length + .06, .035, .075], '#b9b6a6')
  rod(g, [x - length / 2, y, z], [x + length / 2, y, z], .018, glow(color, 2.4), 8)
  light(g, [x, y - .12, z], color, power, 5)
}

// Lettering on a board or paper slip. Vertical when taller than wide.
export function label(text: string, w: number, h: number, paper: string, ink: string, seed = 3) {
  const scale = 512 / Math.max(w, h), px = Math.round(w * scale), py = Math.round(h * scale), vertical = h > w * 1.2
  const map = canvasMap(px, py, c => {
    const r = random(seed)
    c.fillStyle = paper
    c.fillRect(0, 0, px, py)
    c.fillStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const chars = [...text], step = (vertical ? py : px) * .94 / chars.length
    const size = Math.min(step, (vertical ? px : py) * .84)
    c.font = 'bold ' + size + 'px "KaiTi","Microsoft JhengHei",serif'
    for (const [i, ch] of chars.entries()) {
      const at = (vertical ? py : px) * .03 + step * (i + .5)
      c.fillText(ch, vertical ? px / 2 : at, vertical ? at : py / 2)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? '#3a26141f' : '#fff4d628'
      c.fillRect(r() * px, r() * py, 1 + r() * 6, 1 + r() * 2)
    }
    for (let i = 0; i < 10; i++) {
      c.fillStyle = '#4a2c1418'
      c.beginPath()
      c.ellipse(r() * px, r() * py, 6 + r() * 50, 4 + r() * 30, r() * 3, 0, 6.3)
      c.fill()
    }
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map }))
}

export function place<O extends T.Object3D>(g: T.Object3D, o: O, x: number, y: number, z: number, yaw = 0) {
  o.position.set(x, y, z)
  o.rotation.y = yaw
  g.add(o)
  return o
}

let pane: T.Material | undefined
export const glass = () => pane ??= new T.MeshPhongMaterial({ color: '#bfd4ce', transparent: true, opacity: .12,
  depthWrite: false, shininess: 90, specular: 0x999999 })

// Wrap straight shelving round a curve in plan: each piece moves by f(x) and turns to the tangent.
export function bend(from: T.Object3D, into: T.Object3D, f: (x: number) => number) {
  from.updateMatrixWorld(true)
  const pieces: T.Mesh[] = []
  from.traverse(part => { if (part instanceof T.Mesh) pieces.push(part) })
  const at = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  for (const piece of pieces) {
    piece.matrixWorld.decompose(at, turn, size)
    const slope = (f(at.x + .01) - f(at.x - .01)) / .02
    piece.position.set(at.x, at.y, at.z + f(at.x))
    piece.quaternion.setFromAxisAngle(up, -Math.atan(slope)).multiply(turn)
    piece.scale.copy(size)
    into.add(piece)
  }
}

// A counter display case: metal angle frame, glass panes and a glass shelf. Base at the origin.
export function glassCase(w: number, h: number, d: number, frame = '#a9a89c') {
  const g = new T.Group(), metal = glossy({ color: frame }, .3)
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, [x * (w / 2 - .008), h / 2, z * (d / 2 - .008)], [.016, h, .016], metal)
  for (const y of [.008, h - .008]) {
    for (const z of [-1, 1]) box(g, [0, y, z * (d / 2 - .008)], [w - .032, .016, .016], metal)
    for (const x of [-1, 1]) box(g, [x * (w / 2 - .008), y, 0], [.016, .016, d - .032], metal)
  }
  box(g, [0, h * .48, 0], [w - .03, .006, d - .03], glass())
  for (const z of [-1, 1]) box(g, [0, h / 2, z * (d / 2 - .007)], [w - .034, h - .034, .003], glass())
  box(g, [0, h - .006, 0], [w - .034, .004, d - .034], glass())
  return g
}

// Thin film catches the light along its folds: pale and dark streaks, to be tinted by the material.
let folds: T.Texture | undefined
export function crinkled() {
  return folds ??= canvasMap(256, 256, c => {
    const s = random(61)
    c.fillStyle = '#e4e4e4'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 170; i++) {
      const x = s() * 256, y = s() * 256, dx = (s() - .5) * 60, dy = 8 + s() * 50
      c.fillStyle = i % 2 ? '#ffffff38' : '#4a484438'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx, y + dy)
      c.lineTo(x + dx * .3 + (s() - .5) * 26, y + dy * .6)
      c.fill()
    }
  })
}

// A tied white plastic bag, or a slumped one when wider than tall.
export function bag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, color: string, seed: number) {
  const r = random(seed * 97 + 5)
  const geo = new T.SphereGeometry(radius, 18, 14), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), up = py / radius
    const fold = 1 + Math.sin(Math.atan2(pz, px) * 7 + seed) * .07 + Math.sin(py * 71 + px * 53 + seed * 3) * .04
    const slump = up < 0 ? 1.08 : 1 - up * up * .16 + .06 * Math.sin(px * 90 + pz * 70 + seed)
    at.setXYZ(i, px * fold * slump, Math.max(py, -radius * .72), pz * fold * slump)
  }
  geo.computeVertexNormals()
  const scaleY = height / (radius * 1.72)
  geo.scale(1, scaleY, 1)
  const film = new T.MeshStandardMaterial({ map: crinkled(), color, roughness: .45 + r() * .2 })
  const body = place(g, new T.Mesh(geo, film), x, y + radius * .72 * scaleY, z, r() * 6)
  const knot = new T.Mesh(new T.ConeGeometry(radius * .13, radius * .22, 7), film)
  knot.position.y = radius * scaleY + radius * .12
  knot.rotation.z = (r() - .5) * .9
  body.add(knot)
  return body
}

// A woven rattan basket. Base at the origin. The weavers pass outside one stake and inside the next, turn about,
// over a solid floor.
export function basket(radius: number, height: number) {
  const g = new T.Group(), cane = new T.MeshLambertMaterial({ color: '#8a6434' }), dark = new T.MeshLambertMaterial({ color: '#5e4020' })
  const rings = Math.round(height / .019), stakes = 22
  const flare = (up: number) => radius * (.78 + .22 * up)
  for (let i = 0; i < rings; i++) {
    const y = .012 + i * height / rings, points: T.Vector3[] = []
    for (let k = 0; k < stakes * 4; k++) {
      const a = k / (stakes * 4) * Math.PI * 2, out = flare(i / rings) + .009 * Math.cos(a * stakes / 2) * (i % 2 ? 1 : -1)
      points.push(new T.Vector3(Math.cos(a) * out, y + .0012 * Math.sin(a * 3 + i), Math.sin(a) * out))
    }
    const weaver = new T.TubeGeometry(new T.CatmullRomCurve3(points, true), stakes * 3, .0088, 4, true)
    g.add(new T.Mesh(weaver, i % 5 === 2 || i % 7 === 0 ? dark : cane))
  }
  const rim = new T.Mesh(new T.TorusGeometry(radius, .017, 8, 40), dark)
  rim.rotation.x = Math.PI / 2
  rim.position.y = height + .006
  g.add(rim)
  for (let i = 0; i < stakes; i++) {
    const a = i / stakes * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    rod(g, [c * flare(0), 0, s * flare(0)], [c * flare(1), height, s * flare(1)], .007, cane, 5)
  }
  const floor = new T.Mesh(new T.CylinderGeometry(radius * .76, radius * .76, .01, 32), dark)
  floor.position.y = .006
  g.add(floor)
  return g
}

// A round tin or jar body. Repeated shapes share geometry.
const shapes = new Map<string, T.BufferGeometry>()
export function drum(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, side: T.Material, top: T.Material, yaw = 0) {
  const key = radius + ':' + height
  if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(radius, radius, height, 16))
  return place(g, new T.Mesh(shapes.get(key)!, [side, top, top]), x, y + height / 2, z, yaw)
}

export { wire } from '../../../../../engine/objects'
export { box, rod, random, canvasMap, glow, light, T }
