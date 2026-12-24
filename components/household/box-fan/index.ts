import * as T from 'three'
import { box, paint, random, rod, wire, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { badge } from '../crt/case'
import { casing, enamel } from './casing'

const chrome = new T.MeshStandardMaterial({ color: '#b9bab0', roughness: .34, metalness: .72 })
const alloy = new T.MeshStandardMaterial({ color: '#7f9aa0', roughness: .38, metalness: .55, side: T.DoubleSide })
const duct = new T.MeshStandardMaterial({ color: '#34342c', roughness: .7, metalness: .25, side: T.DoubleSide })

// One broad paddle blade, twisted more at the root than at the tip.
function bladeShape(length: number) {
  const s = new T.Shape()
  s.moveTo(length * .16, -length * .08)
  s.bezierCurveTo(length * .45, -length * .36, length * .95, -length * .34, length, -length * .02)
  s.bezierCurveTo(length * 1.01, length * .36, length * .6, length * .46, length * .16, length * .09)
  const geo = new T.ShapeGeometry(s, 10), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    p.setZ(i, y * (.55 - .3 * x / length))
  }
  geo.computeVertexNormals()
  return geo
}

// A wire guard: rings and spokes that dome from the rim toward the hub.
function guard(g: T.Group, y: number, radius: number, rim: number, dome: number, rings: number) {
  const z = (d: number) => rim + dome * (1 - (d / radius) ** 2)
  for (let i = 1; i <= rings; i++) {
    const r = radius * (.22 + .78 * i / rings)
    const ring = new T.Mesh(new T.TorusGeometry(r, i === rings ? .0036 : .0017, 5, 48), chrome)
    ring.position.set(0, y, z(r))
    g.add(ring)
  }
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8 + .1
    const at = (d: number): XYZ => [Math.cos(a) * d, y + Math.sin(a) * d, z(d) + Math.sign(dome) * .0012]
    wire(g, [at(radius * .2), at(radius * .5), at(radius * .76), at(radius)], .0018, chrome)
  }
}

// Cooling slots and screws on both flanks, and the grey lint a fan combs out of the air onto its lower guard.
let lint: T.MeshStandardMaterial | undefined
function weather(g: T.Group, size: number, mouth: number) {
  const half = size / 2
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) box(g, [s * (half + .0004), size * .3 + i * size * .048, -.004], [.0012, .006, .082], paint('#1d1c17'))
    for (const y of [size * .16, size * .84]) {
      rod(g, [s * half, y, -.03], [s * (half + .003), y, -.03], .006, '#8f8c80', 10)
      box(g, [s * (half + .0032), y, -.03], [.0006, .0016, .009], paint('#3a372e'))
    }
  }
  lint ??= new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, side: T.DoubleSide, map: canvasMap(128, 64, c => {
    const r = random(517)
    for (let i = 0; i < 520; i++) {
      // Matted fibres, thick in the middle of the tuft and thinning to single hairs.
      const x = 64 + (r() - .5) * r() * 124, y = 40 + (r() - .5) * r() * 46
      c.strokeStyle = `rgba(${58 + r() * 50 | 0},${50 + r() * 42 | 0},${36 + r() * 30 | 0},${.55 + r() * .45})`
      c.lineWidth = 1 + r() * 1.4
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 14, y + r() * 9, x + (r() - .5) * 20, y + (r() - .3) * 14); c.stroke()
    }
  }) })
  const r = random(911)
  for (let i = 0; i < 11; i++) {
    // Heaviest along the bottom of the guard.
    const a = -Math.PI / 2 + (r() - .5) * r() * 4.6, d = mouth * (.62 + r() * .36), long = size * (.1 + r() * .14)
    const tuft = new T.Mesh(new T.PlaneGeometry(long, long * .5), lint)
    tuft.position.set(Math.cos(a) * d, half + Math.sin(a) * d, .07 + .014 * (1 - (d / mouth) ** 2) + .003 + i * .00008)
    tuft.rotation.z = a + Math.PI / 2 + (r() - .5) * .3
    g.add(tuft)
  }
}

// A square floor fan, switched off. Base at the origin, front faces +Z. Pass a tint to repaint it,
// and handle = false where something stands on top.
export function boxFan(size = .5, tint = '#8a9477', handle = true) {
  const g = new T.Group(), shell = enamel(tint), half = size / 2, mouth = size * .43
  casing(g, size, mouth, shell)
  const liner = new T.Mesh(new T.CylinderGeometry(mouth, mouth, .126, 40, 1, true), duct)
  liner.rotation.x = Math.PI / 2
  liner.position.y = half
  g.add(liner)
  weather(g, size, mouth)
  const lip = new T.Mesh(new T.TorusGeometry(mouth + .004, .006, 6, 48), shell)
  lip.position.set(0, half, .068)
  g.add(lip)
  guard(g, half, mouth + .006, .07, .014, 7)
  guard(g, half, mouth, -.064, -.008, 4)
  // Motor can behind the blades, carried on two flat straps.
  rod(g, [0, half, -.058], [0, half, -.012], size * .11, '#24241f', 20)
  for (const a of [.35, -.35]) box(g, [0, half, -.056], [mouth * 2, .022, .005], '#2b2a24').rotation.z = a
  const rotor = new T.Group()
  rotor.name = 'fan-rotor'
  rotor.position.y = half
  g.add(rotor)
  const blade = bladeShape(mouth * .93)
  for (let i = 0; i < 4; i++) {
    const m = new T.Mesh(blade, alloy)
    m.rotation.z = i * Math.PI / 2 + .4
    m.position.z = .014
    rotor.add(m)
  }
  rod(rotor, [0, 0, -.004], [0, 0, .044], size * .058, '#3a3b35', 20)
  rod(rotor, [0, 0, .044], [0, 0, .056], size * .032, chrome, 16)
  // Hub medallion on the guard.
  rod(g, [0, half, .083], [0, half, .089], size * .098, shell, 28)
  badge(g, 'WING ON', [0, half, .0895], size * .15)
  // Speed knob with its off, low, high plate in one free corner, the timer in the other.
  const ky = size * .11
  for (const s of [-1, 1]) {
    const kx = s * (half - size * .1)
    rod(g, [kx, ky, .067], [kx, ky, .071], size * .055, chrome, 24)
    rod(g, [kx, ky, .071], [kx, ky, .088], size * .036, '#26251f', 18)
    box(g, [kx, ky + size * .016, .0885], [.004, size * .034, .002], '#ddd6bd')
    for (const dx of [-1, 0, 1]) box(g, [kx + dx * size * .048, ky + size * (dx ? .052 : .066), .069], [.006, .006, .001], paint(dx > 0 ? '#9c3024' : '#24231e'))
  }
  // A carrying handle and two bar feet.
  const grip = size * .17
  for (const s of [-1, 1]) {
    box(g, [s * half * .66, .006, 0], [.035, .012, .19], '#1b1a15')
    if (handle) rod(g, [s * grip, size - .008, 0], [s * grip * .85, size + .03, 0], .007, chrome, 10)
  }
  if (handle) rod(g, [-grip * .85, size + .03, 0], [grip * .85, size + .03, 0], .011, '#1b1a15', 12)
  return g
}
