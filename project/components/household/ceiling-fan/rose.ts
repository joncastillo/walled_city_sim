import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { bakelite, brass, lathe, part, screw } from './fittings'

// Where the fan meets the ceiling: a round wooden block screwed to the slab, the enamelled canopy over the hook,
// and twisted flex held on china cleats to a bakelite joint box. The ceiling is at y 0. The fittings are inferred.
const china = new T.MeshStandardMaterial({ color: '#d5cfba', roughness: .24 })
const flex = new T.MeshStandardMaterial({ color: '#4a3c28', roughness: .78 })
const down = new T.Vector3(0, -1, 0)
let timber: T.Material | undefined, halo: T.Material | undefined

// Dark varnished wood: grain, dust in the varnish and the limewash brush's careless splashes.
function wood() {
  return timber ??= new T.MeshStandardMaterial({ roughness: .48, map: canvasMap(256, 256, c => {
    const r = random(6113)
    c.fillStyle = '#4e3420'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() < .6 ? '#1e120845' : '#8a644020'
      c.lineWidth = .6 + r() * 2.2
      const y = r() * 256, bend = (r() - .5) * 14
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(80, y + bend, 170, y - bend, 256, y + (r() - .5) * 8)
      c.stroke()
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .7 ? '#b3a58640' : '#0e080470'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
    // Splashes gather round the rim, where the brush ran up to the block.
    for (let i = 0; i < 22; i++) {
      const a = r() * 7, d = 100 + r() * 24
      c.fillStyle = `rgba(180,171,142,${.2 + r() * .35})`
      c.beginPath()
      c.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1.5 + r() * 7, 1 + r() * 3, a + 1.57, 0, 7)
      c.fill()
    }
  }) })
}

// Soot and damp on the ceiling: a soft bloom, a tighter line where air creeps round the block, and fly specks.
function soot() {
  return halo ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 256, c => {
    const r = random(6229)
    const bloom = c.createRadialGradient(128, 128, 36, 128, 128, 128)
    bloom.addColorStop(0, '#0c080488')
    bloom.addColorStop(.12, '#0c080455')
    bloom.addColorStop(1, '#0c080400')
    c.fillStyle = bloom
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 240; i++) {
      const a = r() * 7, d = 54 + r() ** 2 * 66
      c.fillStyle = `rgba(30,18,8,${.25 + r() * .45})`
      c.beginPath()
      c.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, .5 + r() * r() * 2, 0, 7)
      c.fill()
    }
  }) })
}

export function ceilingRose(enamel: T.Material) {
  const g = new T.Group()
  part(g, new T.PlaneGeometry(.36, .36).rotateX(Math.PI / 2), soot(), 0, -.0015)
  // The block, its edge chamfered. The grain runs straight across it, not round it.
  const block = lathe([[0, -.016], [.072, -.016], [.079, -.013], [.082, -.008], [.082, 0]], 40)
  const at = block.attributes.position, uv = block.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, .5 + at.getX(i) / .17, .5 + (at.getZ(i) + at.getY(i)) / .17)
  part(g, block, wood())
  for (const [a, turn] of [[1.25, .4], [4.4, 2.1]]) screw(g, new T.Vector3(Math.cos(a) * .069, -.016, Math.sin(a) * .069), down, .0062, turn)
  // The canopy: a rolled rim against the block, drawn in to a rubber bush round the down rod.
  part(g, lathe([[.015, -.058], [.03, -.056], [.044, -.048], [.052, -.034], [.055, -.023], [.06, -.021], [.06, -.017], [.056, -.016]]), enamel)
  part(g, new T.TorusGeometry(.017, .0045, 8, 24).rotateX(Math.PI / 2), bakelite, 0, -.058)
  for (const s of [-1, 1]) screw(g, new T.Vector3(s * .0535, -.03, 0), new T.Vector3(s, -.2, 0).normalize(), .0045, s)

  // Twisted flex: out under the canopy rim, over the block's edge and along the ceiling to the joint box.
  const way = new T.Vector3(.34, 0, -.166).normalize(), side = new T.Vector3(-way.z, 0, way.x)
  const lay = new T.CatmullRomCurve3(([[.045, -.028], [.068, -.025], [.087, -.016], [.103, -.007], [.16, -.0075], [.225, -.011], [.29, -.0075], [.358, -.006]])
    .map(([r, y]) => way.clone().multiplyScalar(r).setY(y)))
  for (const phase of [0, Math.PI]) {
    const strand = Array.from({ length: 97 }, (_, i) => {
      const t = i / 96, twist = t * Math.PI * 22 + phase
      const point = lay.getPointAt(t).addScaledVector(side, Math.cos(twist) * .0028)
      point.y += Math.sin(twist) * .0028
      return point
    })
    part(g, new T.TubeGeometry(new T.CatmullRomCurve3(strand), 160, .0028, 5), flex)
  }
  for (const r of [.16, .29]) {
    const cleat = new T.Group()
    cleat.position.copy(way).multiplyScalar(r)
    cleat.rotation.y = Math.atan2(-way.z, way.x)
    // Two china feet either side of the pair and a cap across them.
    for (const s of [-1, 1]) part(cleat, new T.BoxGeometry(.012, .012, .0065), china, 0, -.006, s * .0095)
    part(cleat, new T.BoxGeometry(.013, .0045, .027), china, 0, -.0135)
    screw(cleat, new T.Vector3(0, -.0157, 0), down, .0038, r * 9)
    g.add(cleat)
  }
  const box = way.clone().multiplyScalar(.378)
  part(g, lathe([[0, -.022], [.016, -.021], [.022, -.018], [.023, -.0135], [.026, -.012], [.026, 0]], 24), bakelite, box.x, 0, box.z)
  screw(g, box.clone().setY(-.022), down, .004, 1.1)
  // The hex lock nut under the canopy and the pin through the rod that carries the weight.
  part(g, new T.CylinderGeometry(.019, .019, .008, 6), brass, 0, -.066)
  part(g, new T.CylinderGeometry(.0032, .0032, .037, 8).rotateZ(Math.PI / 2), brass, 0, -.075)
  return g
}
