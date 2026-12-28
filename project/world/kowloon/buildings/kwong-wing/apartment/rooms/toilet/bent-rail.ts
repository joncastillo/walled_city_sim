import * as T from 'three'
import { metal, turned } from '../../../../../../../components/household/fittings'

const mount = .31
const bend = .029
const reach = .085
const seat = .018
const radius = .0115

// Provisional bent tube for 1C. Sweep the two returns and bar as one skin.
// The side hems follow a faceted 13.5 mm arc and need room inside the fold.
function tube() {
  const positions: number[] = [], normals: number[] = [], colors: number[] = []
  const uv: number[] = [], indices: number[] = []
  const sides = 24
  let length = 0, lastX = 0, lastZ = 0
  function ring(x: number, z: number, angle: number) {
    const start = positions.length / 3
    if (start) length += Math.hypot(x - lastX, z - lastZ)
    lastX = x
    lastZ = z
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * 2 * Math.PI
      const nx = Math.cos(a) * Math.cos(angle), ny = Math.sin(a), nz = -Math.cos(a) * Math.sin(angle)
      positions.push(x + radius * nx, radius * ny, z + radius * nz)
      normals.push(nx, ny, nz)
      uv.push(i / sides, length)
      // Moisture lingers under the returns and at the rolled socket lips.
      const damp = Math.max(0, -ny) ** 3 * (.12 + .32 * (1 - z / reach))
      const rim = .38 * Math.exp(-(z - seat) / .003)
      colors.push(1 - rim - damp * .45, 1 - rim - damp * .8, 1 - rim - damp)
      if (start && i) {
        const b = start + i, p = b - sides - 1
        indices.push(p - 1, p, b, p - 1, b, b - 1)
      }
    }
  }

  for (const z of [seat, seat + .003, seat + .009]) ring(-mount, z, 0)
  for (let i = 0; i <= 12; i++) {
    const a = i * Math.PI / 24
    ring(-mount + bend * (1 - Math.cos(a)), reach - bend + bend * Math.sin(a), a)
  }
  for (let i = 12; i <= 24; i++) {
    const a = i * Math.PI / 24
    ring(mount - bend * (1 + Math.cos(a)), reach - bend + bend * Math.sin(a), a)
  }
  for (const z of [seat + .009, seat + .003, seat]) ring(mount, z, Math.PI)
  for (let i = 1; i < uv.length; i += 2) uv[i] /= length
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}

// A bevel on each cheek catches light along the edges of the open slot.
function screwCheek() {
  const half = new T.Shape()
  half.absarc(0, 0, .00315, .24, Math.PI - .24, false)
  half.closePath()
  const geo = new T.ExtrudeGeometry(half, {
    depth: .00055, bevelSize: .00032, bevelThickness: .00032, bevelSegments: 3, curveSegments: 8,
  })
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + uv.getX(i) * 130, .5 + uv.getY(i) * 130)
  return geo
}

// Origin on the plaster in metres, centred between the two mounting plates.
export function bentRail(g: T.Group, x: number, y: number, z: number, finish: T.MeshPhongMaterial) {
  const steel = finish.clone()
  steel.vertexColors = true
  steel.shininess = 48
  steel.specularMap = finish.map
  const bar = new T.Mesh(tube(), steel)
  bar.name = 'Towel rail with swept returns'
  bar.position.set(x, y, z)
  g.add(bar)

  const cheek = screwCheek()
  for (const dx of [-mount, mount]) {
    const foot = turned(g, 'Towel rail socket', [x + dx, y, z], [
      [0, .0005], [.027, .0005], [.0285, .001], [.029, .002],
      [.029, .0035], [.0284, .0046], [.027, .0054], [.025, .0058],
      [.017, .0058], [.0157, .0064], [.014, .008], [.0132, .011],
      [.0132, .014], [.0127, .0145], [.0127, .0151], [.0135, .0158],
      [.0135, .0168], [.013, .0176], [.012, seat], [0, seat],
    ], finish, 32)
    foot.rotation.x = Math.PI / 2
    for (const side of [-1, 1]) {
      const at = x + dx + side * .021
      const base = turned(g, 'Recessed screw seat', [at, y, z], [
        [.0037, .00585], [.0037, .00625], [.0035, .00645], [0, .00645],
      ], metal('#43392c'), 20)
      base.rotation.x = Math.PI / 2
      for (const angle of [0, Math.PI]) {
        const head = new T.Mesh(cheek, metal('#a4987d'))
        head.name = 'Slotted bracket screw'
        head.position.set(at, y, z + .0068)
        head.rotation.z = side * .74 + dx + angle
        g.add(head)
      }
    }
  }
}
