import { rimDrops } from './washstand-wet'
import { basinGlaze } from './washbasin-glaze'
import { washstandFittings } from './washstand-fittings'
import { sections } from '../../shops/shared/said'
import { runningWater } from './running-water'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../../engine/objects'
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

const tapZ = 3.69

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
      const out = dx * Math.sign(x) * Math.abs(x) ** exponent, along = dz * Math.sign(z) * Math.abs(z) ** exponent
      // A cast ledge stands in from the wall side rim to seat the tap: the inner lip and upper bowl swell under it.
      const ledge = x > .7 ? 1 - T.MathUtils.smoothstep(Math.abs(3.52 + along - tapZ), .045, .075) : 0
      const [inX, inY] = row === 9 ? [.136, .817] : row > 8 && row < 9 ? [T.MathUtils.lerp(out, .136, row - 8), T.MathUtils.lerp(y, .817, row - 8)]
        : row > 9 && row < 10 ? [T.MathUtils.lerp(.136, .158, row - 9), T.MathUtils.lerp(.817, .73, row - 9)] : row === 10 ? [.158, .73] : [out, y]
      position.push(1.24 + T.MathUtils.lerp(out, inX, ledge), T.MathUtils.lerp(y, inY, ledge) + wear, 3.52 + along)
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

// The feed turns out of the wall below the splash marks. Fit the open top
// to the rising underside of the bowl instead of running through the enamel.
function supplyPipe(basin: T.Mesh, iron: T.Material) {
  const path = new T.CurvePath<T.Vector3>()
  const wall = new T.Vector3(1.499, .083, tapZ)
  const start = new T.Vector3(1.479, .083, tapZ)
  const end = new T.Vector3(1.449, .113, tapZ)
  path.add(new T.LineCurve3(wall, start))
  path.add(new T.CubicBezierCurve3(start, new T.Vector3(1.4624, .083, tapZ), new T.Vector3(1.449, .0964, tapZ), end))
  path.add(new T.LineCurve3(end, new T.Vector3(1.449, .55, tapZ)))
  const segments = 80, sides = 16
  const pipe = new T.TubeGeometry(path, segments, .013, sides)
  const points = pipe.attributes.position
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0), 0, .25)
  for (let i = segments * (sides + 1); i < points.count; i++) {
    ray.ray.origin.fromBufferAttribute(points, i)
    const hit = ray.intersectObject(basin, false)[0]
    if (hit) points.setY(i, hit.point.y - .0003)
  }
  return new T.Mesh(pipe, iron)
}

export function washstand(g: T.Group, scene:T.Scene) {
  const said = sections(g), poured = sections(scene)
  const basin = new T.Mesh(basinGeometry(), basinGlaze())
  g.add(basin)
  rimDrops(g, basin)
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

  swanTap(g, [1.43, .815, tapZ])
  runningWater(scene,new T.Vector3(1.43,1.006,tapZ),new T.Vector3(1.204,.904,tapZ),.692,false)
  g.add(supplyPipe(basin, iron))
  // The rubber plug on its bead chain, and a worn bar of laundry soap on the deck.
  const bead = new T.SphereGeometry(.0048, 8, 6), steel = new T.MeshStandardMaterial({ color: '#b8b8b0', metalness: .85, roughness: .3 })
  // It is made fast to a stud on the rim, lies over the lip and down the bowl to the plug beside the waste.
  rod(g, [1.466, .828, 3.6], [1.466, .842, 3.6], .006, brass)
  const chain = new T.CatmullRomCurve3([[1.466, .84, 3.6], [1.441, .834, 3.598], [1.425, .812, 3.595], [1.413, .76, 3.59],
    [1.402, .697, 3.585], [1.377, .669, 3.58], [1.34, .648, 3.572], [1.305, .638, 3.565], [1.282, .647, 3.558]].map(p => new T.Vector3(...p)), false, 'centripetal')
  for (const at of chain.getSpacedPoints(34)) {
    const link = new T.Mesh(bead, steel)
    link.position.copy(at)
    g.add(link)
  }
  rod(g, [1.277, .632, 3.557], [1.277, .644, 3.557], .022, '#1c1a18', 16)
  // A dry bar of laundry soap, hollowed by use, lying along the wall side of the rim.
  const cake = new RoundedBoxGeometry(.046, .028, .095, 4, .01)
  const corners = cake.attributes.position
  for (let i = 0; i < corners.count; i++) {
    const y = corners.getY(i), along = corners.getZ(i) / .0475
    if (y > 0) corners.setY(i, y * (.62 + .38 * along * along))
  }
  const soap = new T.Mesh(cake, new T.MeshStandardMaterial({ color: '#b98f45', roughness: .42 }))
  soap.position.set(1.466, .8475, 3.47)
  soap.rotation.y = .07
  g.add(soap)
  washstandFittings(g, 1.5, iron)
  said('sink')
  poured('sink')
}
