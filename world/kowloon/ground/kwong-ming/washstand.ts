import { basinGlaze } from './washbasin-glaze'
import { washstandFittings } from './washstand-fittings'
import { sections } from '../../shops/shared/said'
import { runningWater } from './running-water'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { swanTap } from '../../../../components/plumbing/bib-tap'

// Angles spaced evenly along the squared rim, so the glaze is not stretched down the straight sides.
function rimAngles(count: number) {
  const corner = (t: number, f: (a: number) => number) => Math.sign(f(t)) * Math.abs(f(t)) ** .38
  const steps = 2000, lengths = [0]
  let last = [.24, 0]
  for (let i = 1; i <= steps; i++) {
    const t = i / steps * Math.PI * 2, at = [.24 * corner(t, Math.cos), .4 * corner(t, Math.sin)]
    lengths.push(lengths[i - 1] + Math.hypot(at[0] - last[0], at[1] - last[1]))
    last = at
  }
  let j = 0
  return Array.from({ length: count + 1 }, (_, i) => {
    const want = lengths[steps] * i / count
    while (j < steps && lengths[j + 1] <= want) j++
    const part = j < steps ? (want - lengths[j]) / (lengths[j + 1] - lengths[j]) : 0
    return (j + part) / steps * Math.PI * 2
  })
}

function basinGeometry() {
  const profile = [
    [0.016, 0.016, 0.572], [0.166, 0.280, 0.572], [0.198, 0.332, 0.595],
    [0.218, 0.371, 0.660], [0.222, 0.384, 0.754], [0.246, 0.414, 0.774],
    [0.254, 0.420, 0.798], [0.246, 0.413, 0.831], [0.203, 0.367, 0.823],
    [0.189, 0.349, 0.801], [0.169, 0.318, 0.694], [0.144, 0.273, 0.660],
    [0.102, 0.178, 0.640], [0.052, 0.078, 0.626], [0.024, 0.024, 0.624],
  ]
  const width = 128, fine = 4
  const stride = width + 1
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const angles = rimAngles(width)
  // The profile points are joined by a smooth curve so the rolled rim catches light evenly.
  const curve = new T.CatmullRomCurve3(profile.map(p => new T.Vector3(...p)), false, 'centripetal')
  const rows = (profile.length - 1) * fine + 1
  for (let line = 0; line < rows; line++) {
    const row = line / fine, at = new T.Vector3()
    const low = Math.min(profile.length - 2, Math.floor(row))
    curve.getPoint((low + (row - low)) / (profile.length - 1), at)
    const [dx, dz, y] = at.toArray()
    const exponent = 0.38 + 0.62 * Math.max(0, (row - 10) / 4)
    for (let i = 0; i <= width; i++) {
      const theta = angles[i % width]
      const x = Math.cos(theta)
      const z = Math.sin(theta)
      const rim = Math.max(0, 1 - Math.abs(row - 7) / 3)
      const wear = rim * (0.002 * Math.sin(7 * theta) + 0.001 * Math.cos(13 * theta))
      position.push(1.24 + dx * Math.sign(x) * Math.abs(x) ** exponent, y + wear,
        3.52 + dz * Math.sign(z) * Math.abs(z) ** exponent)
      uv.push(i / width, row / (profile.length - 1))
      if (i === width || line === rows - 1) continue
      const a = line * stride + i
      index.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const normals = geometry.attributes.normal
  for (let row = 0; row < rows; row++) {
    const a = row * stride
    const b = a + width
    const normal = new T.Vector3().fromBufferAttribute(normals, a)
      .add(new T.Vector3().fromBufferAttribute(normals, b)).normalize()
    normals.setXYZ(a, normal.x, normal.y, normal.z)
    normals.setXYZ(b, normal.x, normal.y, normal.z)
  }
  return geometry
}

export function washstand(g: T.Group, scene:T.Scene) {
  const said = sections(g), poured = sections(scene)
  g.add(new T.Mesh(basinGeometry(), basinGlaze()))
  const iron = aged('#6d5946')
  const brass = aged('#8c8060')
  for (const z of [3.21, 3.83]) {
    rod(g, [1.045, 0.015, z], [1.075, 0.593, z], 0.019, iron)
    rod(g, [1.076, 0.572, z], [1.493, 0.572, z], 0.017, iron)
    rod(g, [1.045, 0.020, z], [1.045, 0.056, z], 0.029, iron)
  }
  rod(g, [1.24, 0.609, 3.52], [1.24, 0.626, 3.52], 0.034, brass, 20)
  rod(g, [1.24, 0.626, 3.52], [1.24, 0.628, 3.52], 0.023, '#3b362b', 16)
  for (const z of [3.509, 3.52, 3.531])
    box(g, [1.24, 0.63, z], [0.038, 0.003, 0.004], brass)
  rod(g, [1.24, 0.542, 3.52], [1.24, 0.571, 3.52], 0.038, iron)
  wire(g, [[1.24, 0.55, 3.52], [1.24, 0.359, 3.52], [1.305, 0.306, 3.52],
    [1.371, 0.359, 3.52], [1.381, 0.411, 3.52], [1.499, 0.411, 3.52]], 0.023, iron)
  rod(g, [1.43, 0.411, 3.52], [1.486, 0.411, 3.52], 0.032, iron)

  const tapZ = 3.69
  swanTap(g, [1.43, .815, tapZ])
  runningWater(scene,new T.Vector3(1.43,1.006,tapZ),new T.Vector3(1.204,.904,tapZ),.692,false)
  rod(g, [1.449, 0.083, tapZ], [1.449, 0.812, tapZ], 0.013, iron)
  // The rubber plug on its bead chain, and a worn bar of laundry soap on the deck.
  const bead = new T.SphereGeometry(.0048, 8, 6), steel = new T.MeshStandardMaterial({ color: '#b8b8b0', metalness: .85, roughness: .3 })
  const chain = new T.CatmullRomCurve3([[1.41, .822, 3.62], [1.375, .835, 3.6], [1.335, .76, 3.58], [1.3, .69, 3.57], [1.27, .665, 3.55]].map(p => new T.Vector3(...p)))
  for (const at of chain.getPoints(34)) {
    const link = new T.Mesh(bead, steel)
    link.position.copy(at)
    g.add(link)
  }
  rod(g, [1.27, .645, 3.55], [1.268, .662, 3.55], .026, '#1c1a18', 16)
  const soap = new T.Mesh(new RoundedBoxGeometry(.055, .028, .095, 3, .012), new T.MeshStandardMaterial({ color: '#c99d42', roughness: .32 }))
  soap.position.set(1.43, .839, 3.47)
  soap.rotation.y = .4
  g.add(soap)
  washstandFittings(g, 1.5, iron)
  said('sink')
  poured('sink')
}
