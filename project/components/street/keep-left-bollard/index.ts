import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

function finish(colour: string, seed: number, roughness: number, splash = false) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 256)
    if (splash) {
      const film = c.createLinearGradient(0, 130, 0, 256)
      film.addColorStop(0, '#352b2000')
      film.addColorStop(.75, '#352b2030')
      film.addColorStop(1, '#241c19aa')
      c.fillStyle = film
      c.fillRect(0, 130, 256, 126)
      for (let i = 0; i < 850; i++) {
        c.fillStyle = i % 4 ? '#392d2060' : '#eee1b94a'
        c.beginPath()
        c.arc(r() * 256, 256 - r() ** 3 * 115, .2 + r() ** 3 * 1.4, 0, Math.PI * 2)
        c.fill()
      }
      // Short groups of scrapes where passing tyres brush the lower shell.
      for (let i = 0; i < 4; i++) {
        const x = r() * 256, y = 155 + r() * 80
        for (let j = 0; j < 9; j++) {
          const start = x + r() * 14, level = y + r() * 6
          c.strokeStyle = j % 3 ? '#30271d50' : '#ffefb258'
          c.lineWidth = .3 + r()
          c.beginPath()
          c.moveTo(start, level)
          c.lineTo(start + r() * 36, level - r() * 3)
          c.stroke()
        }
      }
    }
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = r() < .6 ? '#261c121c' : '#fffbe41c'
      c.fillRect(r() * 256, r() * 256, 1, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness, bumpMap: map, bumpScale: .00045 })
}

function reflector(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#1c4e9e'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#eceadd'
    c.beginPath()
    c.moveTo(56, 200)
    c.lineTo(64, 98)
    c.lineTo(100, 134)
    c.lineTo(181, 53)
    c.lineTo(203, 75)
    c.lineTo(122, 156)
    c.lineTo(158, 192)
    c.fill()
    const edge = c.createRadialGradient(128, 128, 116, 128, 128, 128)
    edge.addColorStop(0, '#17150f00')
    edge.addColorStop(1, '#17150f70')
    c.fillStyle = edge
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = r() < .5 ? '#16110926' : '#fffce326'
      c.fillRect(r() * 256, r() * 256, 1, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .32 })
}

// Metres, facing +z, origin on the road. Preview at the east beacon on Tung Tau Tsuen Road.
// The taper, mounting shoe and rolled edge of the sign are inferred.
export function keepLeftBollard(seed = 41) {
  const g = new T.Group()
  const shoe = finish('#49453b', seed + 1, .84)
  const white = finish('#d8d5c6', seed + 2, .46)
  function shell(w: number, h: number, d: number, radius: number, bottom: number, material: T.Material) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), material)
    mesh.position.y = bottom + h / 2
    g.add(mesh)
    return mesh.geometry
  }

  g.add(contactShadow(.52, .39, .002))
  shell(.318, .035, .234, .009, .003, shoe)
  const body = shell(.308, .53, .224, .026, .039, finish('#d29b16', seed, .56, true))
  const { position: p, normal, uv } = body.attributes
  const n = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const t = .5 + p.getY(i) / .53
    const x = p.getX(i), z = p.getZ(i)
    const sx = 1 - .16 * t, sz = 1 - .24 * t
    p.setXYZ(i, x * sx, p.getY(i), z * sz)
    // Keep splash marks at road height even on the rounded shoulders.
    uv.setY(i, .005 + .99 * t)
    // Transform the smooth corner normals by the inverse transpose of the taper.
    n.fromBufferAttribute(normal, i)
    n.x /= sx
    n.z /= sz
    n.y += (.16 * x * n.x + .24 * z * n.z) / .53
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  shell(.244, .009, .154, .004, .57, shoe)
  shell(.34, .36, .2, .036, .58, white)

  // A shallow dish with a lip just proud of the reflective sheet.
  const profile = [
    new T.Vector2(.138, 0), new T.Vector2(.138, .003), new T.Vector2(.136, .006),
    new T.Vector2(.132, .007), new T.Vector2(.128, .006), new T.Vector2(.127, .003),
    new T.Vector2(0, .003),
  ]
  const rim = new T.Mesh(new T.LatheGeometry(profile, 64), white)
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, .76, .1005)
  const disc = new T.Mesh(new T.CircleGeometry(.1265, 64), reflector(seed + 3))
  disc.position.set(0, .76, .1045)
  g.add(rim, disc)
  return g
}
