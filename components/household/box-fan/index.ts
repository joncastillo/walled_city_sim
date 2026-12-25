import * as T from 'three'
import { box, paint, random, rod, wire, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { badge } from '../crt/case'
import { casing, enamel } from './casing'
import { frontDome, frontRim, frontRings, guardRadius, ringRadius } from './guard'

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
    const r = ringRadius(radius, i, rings)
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
  lint ??= new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, side: T.DoubleSide, map: canvasMap(256, 128, c => {
    const r = random(517)
    for (let i = 0; i < 1100; i++) {
      // Matted grey fibres, thick in the middle of the tuft and thinning to single hairs.
      const x = 128 + (r() - .5) * r() * 248, y = 76 + (r() - .5) * r() * 92, v = 92 + r() * 62 | 0
      c.strokeStyle = `rgba(${v},${v - 7},${v - 20},${.2 + r() * .42})`
      c.lineWidth = .7 + r() * 1.1
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 26, y + r() * 14, x + (r() - .5) * 38, y + (r() - .3) * 22); c.stroke()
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

const rubber = new T.MeshStandardMaterial({ color: '#1d1c19', roughness: .72 })

// Where the flex leaves the back of the case, in the fan's own space. A location runs its own wire from here.
export const cordExit = (size = .5): XYZ => [-size * .2, size * .08, -.084]

// The ribbed rubber sleeve that takes the strain off the flex.
function grommet(g: T.Group, size: number) {
  const [x, y, z] = cordExit(size)
  rod(g, [x, y, -.067], [x, y, -.071], .011, rubber, 14)
  for (let i = 0; i < 3; i++) rod(g, [x, y, -.071 - i * .0045], [x, y, -.0742 - i * .0045], .0078 - i * .001, rubber, 12)
  rod(g, [x, y, -.07], [x, y, z], .0052, rubber, 10)
}

// Four pressed tabs screwed over the guard's rim hold it to the case.
function clips(g: T.Group, size: number, finish: T.Material) {
  const radius = guardRadius(size)
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a), y = Math.sin(a)
    const at = (d: number, z: number): XYZ => [x * d, size / 2 + y * d, z]
    box(g, at(radius + .006, .0742), [.024, .013, .003], finish).rotation.z = a
    rod(g, at(radius + .011, .0755), at(radius + .011, .0778), .0042, chrome, 10)
    box(g, at(radius + .011, .078), [.0064, .0012, .0004], paint('#3a372e')).rotation.z = a * 3.1
  }
}

// Grey fur that settles on the flat top, with finger wipes round the handle.
let dust: T.MeshStandardMaterial | undefined
function topDust(g: T.Group, size: number) {
  dust ??= new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, map: canvasMap(512, 128, c => {
    c.scale(2, 2)
    const r = random(1289)
    for (let i = 0; i < 9000; i++) {
      // Thickest toward the back, where a cloth seldom reaches.
      const x = 6 + r() * 244, y = 4 + r() ** 1.7 * 54
      c.fillStyle = `rgba(${150 + r() * 40 | 0},${138 + r() * 36 | 0},${112 + r() * 30 | 0},${.07 + r() * .2})`
      c.fillRect(x, y, .5 + r(), .5 + r() * .7)
    }
    c.globalCompositeOperation = 'destination-out'
    c.lineCap = 'round'
    for (const x of [70, 176, 188]) {
      c.strokeStyle = 'rgba(0,0,0,.8)'
      c.lineWidth = 9
      c.beginPath(); c.moveTo(x, 62); c.quadraticCurveTo(x + 8, 40, x + 22, 30); c.stroke()
    }
  }) })
  const film = new T.Mesh(new T.PlaneGeometry(size * .84, .116), dust)
  film.rotation.x = -Math.PI / 2
  film.position.y = size + .0008
  g.add(film)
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
  guard(g, half, guardRadius(size), frontRim, frontDome, frontRings)
  clips(g, size, shell)
  grommet(g, size)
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
  // A wire carrying handle. The bar feet come with the case.
  const grip = size * .17
  if (handle) {
    for (const s of [-1, 1]) rod(g, [s * grip, size - .008, 0], [s * grip * .85, size + .03, 0], .007, chrome, 10)
    rod(g, [-grip * .85, size + .03, 0], [grip * .85, size + .03, 0], .011, '#1b1a15', 12)
    // The wire legs turn in riveted bosses.
    for (const s of [-1, 1]) rod(g, [s * grip, size - .002, 0], [s * grip, size + .004, 0], .012, chrome, 14)
    topDust(g, size)
  }
  return g
}
