import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { chintz } from './chintz'

const across = 64, along = 44
const buttonX = .12, seat = .043
const { sin, cos, exp, abs } = Math

function split(u: number, v: number) {
  return Math.max(0, 1 - ((u - .8125) / .15625) ** 2) ** 2 * Math.max(0, v) ** 12
}

// Both panels and the rolled binding use the same rim samples.
function point(u: number, v: number, top: boolean) {
  const fill = (1 - u ** 4) * (1 - v ** 4)
  const x = .352 * u * (.942 + .058 * v * v)
  const z = .234 * v * (.927 + .073 * u * u)
  const rim = .022 + .003 * sin(8 * u + 4 * v) + .002 * cos(13 * v - 3 * u)
  const lip = .005 + .008 * split(u, v)
  if (!top) return new T.Vector3(x, .001 + (rim - lip - .001) * (1 - fill) ** 3, z)

  const dx = abs(x) - buttonX
  const radius = Math.hypot(dx, z)
  const angle = Math.atan2(z, dx)
  const gathers = .004 * sin(7 * angle + 34 * radius) * exp(-((radius - .055) ** 2) / .0014)
  const wrinkles = .005 * sin(39 * u + 9 * v) * v ** 6 + .004 * cos(33 * v - 8 * u) * u ** 6
  const loft = .074 + .005 * sin(8 * u + 3 * v) - .013 * exp(-4 * (u * u + v * v))
  const crown = rim + lip + fill ** .58 * (loft + gathers + 3 * wrinkles)
  const pull = Math.max(0, radius - .031)
  const y = T.MathUtils.lerp(crown, seat, exp(-pull * pull / .0011))
  return new T.Vector3(x, y, z)
}

function panel(top: boolean) {
  const geo = new T.PlaneGeometry(2, 2, across, along)
  if (!top) geo.rotateY(Math.PI)
  const positions = geo.attributes.position
  const colors = []
  for (let i = 0; i < positions.count; i++) {
    const u = positions.getX(i), v = -positions.getY(i)
    const p = point(u, v, top)
    positions.setXYZ(i, p.x, p.y, p.z)
    const distance = Math.hypot(abs(p.x) - buttonX, p.z)
    const shade = top ? 1 - .46 * exp(-(distance ** 2) / .0014) - .24 * (u ** 8 + v ** 8) : .52
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

function binding() {
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  const r = random(16)
  const steps = 10, stride = steps + 1
  const cord = new T.Color('#75413b'), cotton = new T.Color('#d2bf99')
  function column(u: number, v: number) {
    // Match the panel grid's Float32 coordinates before bending the binding.
    v = Math.fround(v)
    const a = point(u, v, false), b = point(u, v, true)
    const opening = split(u, v)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const exposed = opening * Math.min(1, j / 2, (steps - j) / 2)
      const bulge = j === 0 || j === steps ? 0 : sin(t * Math.PI) * (.005 + exposed * (.004 + .007 * r()))
      const scale = 1 + bulge * (1 - opening) / Math.hypot(a.x, a.z)
      positions.push(a.x * scale, T.MathUtils.lerp(a.y, b.y, t), a.z * scale + opening * bulge)
      const tint = cord.clone().lerp(cotton, Math.min(1, exposed * 2))
      tint.multiplyScalar((.54 + .7 * r()) * (.55 + .45 * sin(t * Math.PI)))
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  for (const sign of [1, -1]) {
    for (let i = 0; i < across; i++) column(sign * (2 * i / across - 1), sign)
    for (let i = 0; i < along; i++) column(sign, sign * (1 - 2 * i / along))
  }
  const count = positions.length / 3
  for (let i = 0; i < count; i += stride) {
    const next = (i + stride) % count
    for (let j = 0; j < steps; j++) {
      const a = i + j, b = next + j
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
}

// P12 study, approximately .72 by .48 m. The print and wear are provisional.
export function floralCushion() {
  const g = new T.Group()
  const cloth = chintz(12)
  g.add(new T.Mesh(panel(true), cloth), new T.Mesh(panel(false), cloth), binding())
  const dome = new T.SphereGeometry(.014, 20, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, .48, 1)
  const covered = new T.MeshStandardMaterial({ color: '#743632', bumpMap: cloth.bumpMap, roughness: .86 })
  for (const x of [-buttonX, buttonX]) {
    const button = new T.Mesh(dome, covered)
    button.position.set(x, seat, 0)
    g.add(button)
  }
  const map = canvasMap(64, 64, c => {
    const fade = c.createRadialGradient(32, 32, 15, 32, 32, 32)
    fade.addColorStop(0, 'rgba(0,0,0,.55)')
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 64)
  })
  const shade = new T.Mesh(new T.PlaneGeometry(.86, .58), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map }))
  shade.rotation.x = -Math.PI / 2
  g.add(shade)
  return g
}
