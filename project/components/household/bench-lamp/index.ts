import * as T from 'three'
import { box, glow, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// A repairer's gooseneck bench lamp: cast foot with a toggle, ringed metal neck, lampholder,
// spun enamel shade and a clear bulb. Metres. Origin on the bench under the middle of the foot;
// the shade hangs over `reach` (x, z from the foot). `lit` holds everything that goes dark when it is off.
let enamel: T.Material | undefined
function green() {
  if (enamel) return enamel
  const r = random(53)
  const map = canvasMap(512, 128, c => {
    c.fillStyle = '#2f5b45'
    c.fillRect(0, 0, 512, 128)
    // Dust on the shoulders, heat browning round the neck.
    const heat = c.createLinearGradient(0, 0, 0, 128)
    heat.addColorStop(0, '#3a2410c0')
    heat.addColorStop(.35, '#b5a98440')
    heat.addColorStop(1, '#b5a98400')
    c.fillStyle = heat
    c.fillRect(0, 0, 512, 128)
    // Chips knocked out of the enamel down to black iron, ringed with rust, mostly at the rim.
    for (let i = 0; i < 34; i++) {
      const x = r() * 512, y = i < 24 ? 128 - r() * r() * 22 : r() * 128, size = 1.5 + r() ** 3 * 9
      c.fillStyle = '#7c4a22'
      c.beginPath(); c.ellipse(x, y, size * 1.5, size * .9, r() * 3, 0, 7); c.fill()
      c.fillStyle = '#16120e'
      c.beginPath(); c.ellipse(x, y, size, size * .55, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#d9e8d030' : '#0c1a1240'
      c.fillRect(r() * 512, r() * 128, 1 + r() * 3, 1)
    }
  })
  return enamel = new T.MeshStandardMaterial({ map, roughness: .28, metalness: .15 })
}

export function benchLamp(reach: [number, number], height = .33) {
  const fixed = new T.Group()
  const iron = new T.MeshStandardMaterial({ color: '#2a2823', roughness: .55, metalness: .6 })
  const chrome = new T.MeshStandardMaterial({ color: '#a7a596', roughness: .34, metalness: .85 })
  const brass = new T.MeshStandardMaterial({ color: '#9c7b3c', roughness: .4, metalness: .8 })
  const [rx, rz] = reach, rim = height
  const lathe = (profile: [number, number][], material: T.Material, x: number, y: number, z: number, parts = 40) => {
    const mesh = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), parts), material)
    mesh.position.set(x, y, z)
    fixed.add(mesh)
    return mesh
  }
  // Weighted foot, stepped, with its toggle and the neck's boss.
  lathe([[0, 0], [.062, 0], [.064, .006], [.058, .016], [.042, .022], [.02, .027], [.014, .045], [0, .046]], iron, 0, 0, 0)
  rod(fixed, [.02, .022, .034], [.027, .048, .044], .0035, chrome, 8)
  rod(fixed, [.018, .018, .031], [.021, .028, .035], .0085, chrome, 12)
  const shade = contactShadow(.19, .19, .0015)
  fixed.add(shade)
  // Flexible neck: a core with a ring every few millimetres.
  const curve = new T.CatmullRomCurve3([new T.Vector3(0, .042, 0), new T.Vector3(-.004, height * .8, -.012),
    new T.Vector3(rx * .22, height + .19, rz * .2), new T.Vector3(rx * .78, height + .182, rz * .78), new T.Vector3(rx, rim + .118, rz)])
  fixed.add(new T.Mesh(new T.TubeGeometry(curve, 48, .0064, 8), chrome))
  const ring = new T.TorusGeometry(.0068, .0018, 5, 10), count = Math.floor(curve.getLength() / .0065)
  for (let i = 1; i < count; i++) {
    const at = new T.Mesh(ring, chrome)
    at.position.copy(curve.getPointAt(i / count))
    at.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), curve.getTangentAt(i / count))
    fixed.add(at)
  }
  // Brass holder with its turn key.
  lathe([[.019, 0], [.022, .006], [.022, .026], [.017, .032], [.017, .044], [.009, .05], [0, .05]], brass, rx, rim + .07, rz, 24)
  rod(fixed, [rx + .02, rim + .088, rz], [rx + .037, rim + .088, rz], .0028, brass, 8)
  box(fixed, [rx + .04, rim + .088, rz], [.006, .014, .005], brass)
  // The shade, green outside and white within, with a rolled rim.
  const profile: [number, number][] = [[.094, 0], [.09, .014], [.079, .037], [.06, .057], [.037, .068], [.024, .074], [.023, .086]]
  lathe(profile, green(), rx, rim, rz)
  const white = new T.MeshStandardMaterial({ color: '#e9e2cc', roughness: .35, side: T.BackSide })
  lathe(profile.map(([a, b]) => [a - .0022, b - .0012]), white, rx, rim, rz)
  const lip = new T.Mesh(new T.TorusGeometry(.094, .0038, 8, 48), green())
  lip.position.set(rx, rim, rz)
  lip.rotation.x = Math.PI / 2
  fixed.add(lip)
  // Twisted cloth flex from the foot, off the back of the bench.
  for (const s of [0, Math.PI]) wire(fixed, Array.from({ length: 41 }, (_, i) => {
    const t = i / 40, a = i * 1.25 + s
    const z = -.058 - t * .05, y = t < .6 ? .007 : .007 - (t - .6) * .8
    return [-.02 - t * .12 + Math.cos(a) * .0024, y + Math.sin(a) * .0024, z] as [number, number, number]
  }), .0024, '#3a2a1e')
  // The bulb: clear glass always there; the glow and the lit white of the shade only when switched on.
  const pear: [number, number][] = [[0, 0], [.018, .004], [.028, .017], [.029, .028], [.022, .043], [.013, .055], [.012, .07]]
  lathe(pear, new T.MeshStandardMaterial({ color: '#cfd6cf', roughness: .05, metalness: .3, transparent: true, opacity: .25, depthWrite: false }), rx, rim - .012, rz, 20)
  const lit = new T.Mesh(new T.LatheGeometry(pear.map(([a, b]) => new T.Vector2(a * .93, b + .001)), 28).translate(rx, rim - .012, rz), glow('#ffd9a0', 2.4))
  const inside = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a - .0032, b - .002)), 40).translate(rx, rim, rz),
    new T.MeshBasicMaterial({ color: '#e6a256', side: T.BackSide }))
  lit.add(inside)
  return { fixed, lit }
}

// The soft pool the lamp throws on the bench. Lies flat; place it just above the top.
export function lampPool(radius = .25) {
  const map = canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64)
    g.addColorStop(0, '#ffc779')
    g.addColorStop(.55, '#7a5028')
    g.addColorStop(1, '#000000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const mesh = new T.Mesh(new T.CircleGeometry(radius, 40),
    new T.MeshBasicMaterial({ map, transparent: true, opacity: .32, depthWrite: false, blending: T.AdditiveBlending }))
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
