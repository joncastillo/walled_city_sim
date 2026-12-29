import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { chrome, ENAMEL_RUN } from './finish'

// Cross section in mm, from one turned edge to the raised centre rib.
// The inside of the arch clears the 40 mm tyre, including between arc samples.
const side = [[24, 342], [26, 341], [27, 342], [26, 344], [24, 345], [21, 349],
  [16, 352], [10, 354], [4, 354.5], [2, 356]]
const section = [...side.map(([z, r]) => [-z, r]), [0, 356], ...side.slice().reverse()]
const sheets = new Map<T.Material, T.Material>()

function sheet(paint: T.Material) {
  let face = sheets.get(paint)
  if (!face) {
    face = paint.clone()
    face.side = T.DoubleSide
    sheets.set(paint, face)
  }
  return face
}

function arch(g: T.Group, x: number, start: number, end: number, paint: T.Material) {
  const steps = Math.ceil((end - start) / .055)
  const points = [], uv = [], indices = []
  for (let i = 0; i <= steps; i++) {
    const angle = start + (end - start) * i / steps
    for (const [j, [z, r]] of section.entries()) {
      points.push(r * Math.cos(angle) / 1000, r * Math.sin(angle) / 1000, z / 1000)
      uv.push(.1 + .8 * j / (section.length - 1), x + .356 * angle / ENAMEL_RUN)
      if (i && j) {
        const b = i * section.length + j, a = b - section.length
        indices.push(a - 1, b - 1, b, a - 1, b, a)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const panel = new T.Mesh(geometry, sheet(paint))
  panel.position.set(x, .34, 0)
  panel.userData.fixed = true
  g.add(panel)
}

let tail: T.MeshStandardMaterial | undefined
let lens: T.MeshStandardMaterial | undefined

export function mudguard(g: T.Group, x: number, paint: T.MeshStandardMaterial) {
  const rear = x < 0
  arch(g, x, rear ? .15 : .5, rear ? 2.22 : 2.4, paint)
  if (rear) {
    // Repainted tail occupies the last section of the same pressing.
    tail ??= new T.MeshStandardMaterial({ map: canvasMap(128, 256, c => {
      c.fillStyle = '#d9d5c5'
      c.fillRect(0, 0, 128, 256)
      const dirt = c.createLinearGradient(0, 0, 128, 0)
      dirt.addColorStop(0, '#493221bc')
      dirt.addColorStop(.35, '#49322108')
      dirt.addColorStop(.65, '#49322108')
      dirt.addColorStop(1, '#493221bc')
      c.fillStyle = dirt
      c.fillRect(0, 0, 128, 256)
    }), roughness: .6 })
    arch(g, x, 2.22, 3.04, tail)
    // A pressed bezel and faceted red glass, normal to the crown.
    const angle = 2.22 + (3.04 - 2.22) * 12 / 15
    const at = (r: number): [number, number, number] => [x + r * Math.cos(angle), .34 + r * Math.sin(angle), 0]
    rod(g, at(.356), at(.36), .021, chrome(), 24)
    lens ??= new T.MeshStandardMaterial({ color: '#b51d14', roughness: .23, metalness: .12, flatShading: true })
    const glass = new T.Mesh(new T.SphereGeometry(.018, 20, 5, 0, 2 * Math.PI, 0, Math.PI / 2), lens)
    glass.scale.y = .38
    glass.rotation.z = angle - Math.PI / 2
    glass.position.set(...at(.36))
    g.add(glass)
  }
  const angle = rear ? 3 * Math.PI / 4 : Math.PI / 4
  for (const s of [-1, 1]) {
    rod(g, [x + .012 * Math.cos(angle), .34 + .012 * Math.sin(angle), s * .063],
      [x + .343 * Math.cos(angle), .34 + .343 * Math.sin(angle), s * .0285], .0025, chrome(), 8)
  }
}
