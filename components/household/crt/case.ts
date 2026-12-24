import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Moulded parts shared by every set. Units are metres, the front faces +Z.
export function shell(g: T.Object3D, at: XYZ, size: XYZ, radius: number, finish: string | T.Material) {
  const m = new T.Mesh(new RoundedBoxGeometry(...size, 2, radius), typeof finish === 'string' ? paint(finish) : finish)
  m.position.set(...at)
  g.add(m)
  return m
}

// A picture tube face: squared off like a 1970s mask and bowed toward the viewer.
export function bowed(width: number, height: number, bulge: number) {
  const geo = new T.PlaneGeometry(width, height, 24, 18), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2 / width, v = p.getY(i) * 2 / height
    const taper = Math.max(Math.abs(u), Math.abs(v)) / (Math.pow(u ** 8 + v ** 8, 1 / 8) || 1)
    p.setXYZ(i, u * width * taper / 2, v * height * taper / 2, bulge * (1 - u * u) * (1 - v * v))
  }
  geo.computeVertexNormals()
  return geo
}

// A flat black gasket of the same outline, between tube and mask.
export function gasket(g: T.Object3D, at: XYZ, width: number, height: number) {
  const ring = new T.Mesh(new T.RingGeometry(.9, 1, 64), paint('#141516'))
  const p = ring.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const scale = Math.hypot(x, y) / (x ** 8 + y ** 8) ** .125
    p.setXYZ(i, x * scale * width / 2, y * scale * height / 2, 0)
  }
  ring.position.set(...at)
  g.add(ring)
}

// A tuner knob: scale plate, ribbed skirt, domed cap and a pointer line.
export function knob(g: T.Object3D, x: number, y: number, z: number, radius: number, angle: number, rim: string, cap: string) {
  rod(g, [x, y, z], [x, y, z + .003], radius * 1.18, '#2a2927', 24)
  rod(g, [x, y, z + .003], [x, y, z + .017], radius, rim, 24)
  for (let i = 0; i < 18; i++) {
    const a = angle + i * Math.PI / 9
    const rib = box(g, [x + Math.cos(a) * radius, y + Math.sin(a) * radius, z + .01], [.0035, .0024, .013], rim)
    rib.rotation.z = a
  }
  rod(g, [x, y, z + .017], [x, y, z + .023], radius * .74, cap, 20)
  box(g, [x - Math.sin(angle) * radius * .34, y + Math.cos(angle) * radius * .34, z + .0236],
    [.0035, radius * .72, .0016], '#e4ddc6').rotation.z = angle
}

export function feet(g: T.Object3D, x: number, z: number) {
  for (const sx of [-x, x]) for (const sz of [-z, z]) rod(g, [sx, 0, sz], [sx, .016, sz], .017, '#171615', 12)
}

// Pressed-board back with slots, four screws, the aerial socket and the mains lead grommet.
export function backPanel(g: T.Object3D, y: number, width: number, height: number, z: number) {
  shell(g, [0, y, z], [width, height, .012], .005, '#5a4a37')
  for (let row = 0; row < 7; row++) for (const x of [-width * .2, width * .2])
    box(g, [x, y + height * .3 - row * height * .07, z - .0064], [width * .3, height * .022, .001], '#1b1712')
  for (const sx of [-1, 1]) for (const sy of [-1, 1])
    rod(g, [sx * width * .44, y + sy * height * .42, z - .006], [sx * width * .44, y + sy * height * .42, z - .009], .006, '#8d8a7e', 8)
  rod(g, [width * .28, y - height * .3, z - .006], [width * .28, y - height * .3, z - .022], .011, '#b9b5a8', 12)
  rod(g, [-width * .3, y - height * .34, z - .006], [-width * .3, y - height * .34, z - .024], .009, '#151412', 10)
}

const badges = new Map<string, T.MeshStandardMaterial>()

// A small aluminium maker's plate. The names are invented.
export function badge(g: T.Object3D, name: string, at: XYZ, width = .066) {
  let plate = badges.get(name)
  if (!plate) {
    plate = new T.MeshStandardMaterial({ roughness: .34, metalness: .55, map: canvasMap(128, 32, c => {
      c.fillStyle = '#c9c6ba'
      c.fillRect(0, 0, 128, 32)
      c.strokeStyle = '#55534b'
      c.lineWidth = 3
      c.strokeRect(3, 3, 122, 26)
      c.fillStyle = '#22211d'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold italic 19px sans-serif'
      c.fillText(name, 64, 17, 112)
    }) })
    badges.set(name, plate)
  }
  const m = new T.Mesh(new T.PlaneGeometry(width, width / 4), plate)
  m.position.set(...at)
  g.add(m)
}

const unseen = new T.MeshLambertMaterial({ visible: false })

// The light bakes are keyed to the plain boxes a set or fan was first built from. A part that replaces
// one keeps it, hidden, at the same size and in the same order, so existing lightmaps still apply.
export function standIn(g: T.Object3D, at: XYZ, size: XYZ) {
  box(g, at, size, unseen)
}
