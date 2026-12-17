import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire } from '../../../../engine/objects'

export function telephone(g: T.Group, x: number, y: number, z: number) {
  const base = new T.Group()
  g.add(base)
  base.position.set(x, y, z)
  base.rotation.y = Math.PI - .42
  const bakelite = '#242622'
  const shell = new T.Mesh(new RoundedBoxGeometry(.205, .099, .209, 2, .024), paint(bakelite))
  shell.position.y = .05
  base.add(shell)
  rod(base, [0, .098, -.024], [0, .105, -.024], .073, '#aeaa8b', 24)
  rod(base, [0, .105, -.024], [0, .106, -.024], .031, '#e2d5ad', 16)
  for (let i = 0; i < 10; i++) {
    const a = i * .51 + .22
    const dx = Math.cos(a) * .054, dz = Math.sin(a) * .054 - .024
    rod(base, [dx, .105, dz], [dx, .107, dz], .011, bakelite, 8)
  }
  for (const s of [-1, 1])
    rod(base, [s * .099, .098, .066], [s * .107, .156, .066], .035, bakelite, 14)
  wire(base, [[-.11, .145, .066], [0, .161, .066], [.11, .145, .066]], .021, bakelite)
  wire(base, [[.137, .137, .066], [.174, .016, .1], [.114, .005, .159],
    [.05, .008, .147], [.067, .054, .094]], .004, '#231e1a')
}

export function dispenser(g: T.Group, x: number, y: number, z: number) {
  const red = '#a42a19', chrome = '#b2a78d'
  rod(g, [x, y, z], [x, y + .031, z], .135, '#432f27', 20)
  rod(g, [x, y + .031, z], [x, y + .234, z], .117, red, 20)
  box(g, [x, y + .14, z - .116], [.111, .158, .023], chrome)
  box(g, [x, y + .092, z - .13], [.071, .044, .011], '#241d15')
  box(g, [x, y + .173, z - .144], [.083, .018, .042], '#675946')
  const globe = new T.Mesh(new T.SphereGeometry(.152, 20, 14),
    new T.MeshPhongMaterial({ color: '#c8e6db', transparent: true, opacity: .22,
      shininess: 50, depthWrite: false, specular: 0xffffff }))
  globe.position.set(x, y + .353, z)
  g.add(globe)
  for (let row = 0; row < 4; row++) {
    const count = [10, 13, 15, 14][row]
    for (let j = 0; j < count; j++) {
      const a = (j + row * .5) * Math.PI * 2 / count
      const r = [.078, .111, .123, .112][row]
      const ball = new T.Mesh(new T.SphereGeometry(.026, 7, 5),
        paint(['#be3629', '#e19533', '#e5d7ae', '#539474'][(j + row * 3) % 4]))
      ball.position.set(x + r * Math.cos(a), y + .259 + .046 * row, z + r * Math.sin(a))
      g.add(ball)
    }
  }
  rod(g, [x, y + .475, z], [x, y + .512, z], .094, red, 18)
  rod(g, [x, y + .512, z], [x, y + .522, z], .02, chrome)
}
