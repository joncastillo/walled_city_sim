import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A yellow plastic site helmet hung by its strap on a nail. The nail is at the origin, the wall is the plane
// z = 0 and the hat hangs below, crown out. It stands 15 cm off the wall.
export function hardHat({ seed = 9 } = {}) {
  const g = new T.Group(), r = random(seed)
  const map = canvasMap(256, 128, c => {
    c.fillStyle = '#c99a17'; c.fillRect(0, 0, 256, 128)
    // Sun-faded crown, a few scratches, grime where hands take it by the brim (the foot of the map).
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = `rgba(${i % 3 ? '90,66,18' : '255,234,150'},${.15 + r() * .35})`; c.lineWidth = .5 + r()
      const x = r() * 256, y = r() * 128
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 30, y + (r() - .5) * 12); c.stroke()
    }
    const grime = c.createLinearGradient(0, 70, 0, 128)
    grime.addColorStop(0, 'rgba(60,44,16,0)'); grime.addColorStop(1, 'rgba(60,44,16,.3)')
    c.fillStyle = grime; c.fillRect(0, 0, 256, 128)
  })
  const shell = new T.MeshStandardMaterial({ map, roughness: .34, metalness: .05, side: T.DoubleSide })
  const profile = [[.168, 0], [.17, .006], [.138, .012], [.128, .016], [.124, .05], [.11, .085], [.082, .11], [.045, .126], [.001, .131]]
  const dome = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 40)
  // The brim runs out into a short peak at the front.
  const p = dome.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .013 && p.getZ(i) > 0) {
    const front = Math.max(0, p.getZ(i) / Math.hypot(p.getX(i), p.getZ(i))) ** 6
    p.setZ(i, p.getZ(i) + front * .045 * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / .15))
  }
  dome.computeVertexNormals()
  const hat = new T.Group()
  hat.add(new T.Mesh(dome, shell))
  // The dark headband and webbing seen up under the brim.
  const band = new T.Mesh(new T.TorusGeometry(.112, .008, 8, 36).rotateX(Math.PI / 2).translate(0, .016, 0),
    new T.MeshStandardMaterial({ color: '#23211c', roughness: .8 }))
  hat.add(band)
  // The raised rib over the crown.
  const rib = new T.CatmullRomCurve3([[0, .024, -.127], [0, .092, -.103], [0, .127, -.052], [0, .134, 0], [0, .127, .052], [0, .092, .103], [0, .024, .127]].map(p => new T.Vector3(...p as [number, number, number])))
  hat.add(new T.Mesh(new T.TubeGeometry(rib, 24, .007, 8), shell))
  // Crown out from the wall, drooping a little on its nail.
  hat.rotation.set(Math.PI / 2 - .5, 0, .28, 'ZXY')
  hat.position.set(0, -.2, .085)
  g.add(hat)
  wire(g, [[-.07, -.08, .034], [-.012, -.004, .016], [.012, -.004, .016], [.07, -.08, .034]], .005, '#2c2a24')
  rod(g, [0, -.008, 0], [0, -.006, .028], .004, '#5a4634', 8)
  return g
}
