import { fibreboard } from './fibreboard'
import { vents } from './vents'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, type XYZ } from '../../../../engine/objects'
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
  // Concentrate samples around the tight corners without stretching the grain.
  const spread = (t: number) => t * (1.35 - .35 * t * t)
  for (let i = 0; i < p.count; i++) {
    const u = spread(2 * geo.attributes.uv.getX(i) - 1)
    const v = spread(2 * geo.attributes.uv.getY(i) - 1)
    // Smooth across both diagonals so a moving highlight does not split.
    // At the perimeter the normalised coordinates satisfy x^8 + y^8 = 1.
    const x = u * (1 - .5 * v ** 8) ** .125
    const y = v * (1 - .5 * u ** 8) ** .125
    geo.attributes.uv.setXY(i, .5 + x / 2, .5 + y / 2)
    p.setXYZ(i, x * width / 2, y * height / 2, bulge * (1 - u * u) * (1 - v * v))
  }
  geo.computeVertexNormals()
  return geo
}

// Roll the black rubber up from the glass, then down onto the mask. Trace
// the perimeter vertices clockwise so even the corners have a common edge.
export function tubeSeal(screen: T.Mesh<T.PlaneGeometry>, extraWidth: number, extraHeight: number, finish: T.Material) {
  const { width, height, widthSegments: cols, heightSegments: rows } = screen.geometry.parameters
  const p = screen.geometry.attributes.position
  const stride = cols + 1, edge: number[] = []
  for (let i = 0; i < cols; i++) edge.push(i)
  for (let i = 0; i < rows; i++) edge.push(i * stride + cols)
  for (let i = cols; i > 0; i--) edge.push(rows * stride + i)
  for (let i = rows; i > 0; i--) edge.push(i * stride)

  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const profile = [[0, 0], [.12, .0022], [.33, .003], [.78, .0026], [.96, .0016], [1, -.00025]]
  for (const [row, [t, z]] of profile.entries()) {
    for (const [j, i] of edge.entries()) {
      const x = p.getX(i) * (1 + t * extraWidth / width)
      const y = p.getY(i) * (1 + t * extraHeight / height)
      positions.push(x, y, z)
      uv.push(.5 + x / (width + extraWidth), .5 + y / (height + extraHeight))
      if (!row) continue
      const a = row * edge.length + j, b = row * edge.length + (j + 1) % edge.length
      indices.push(a, a - edge.length, b, b, a - edge.length, b - edge.length)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  screen.add(new T.Mesh(geometry, finish))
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
  // Keep the outer face and both connector positions fixed.
  vents(shell(g, [0, y, z - .0017], [width, height, .0086], .003, fibreboard()), true)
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
