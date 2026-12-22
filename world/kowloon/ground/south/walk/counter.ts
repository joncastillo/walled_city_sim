import * as T from 'three'
import { box, paint, rod } from '../../../../../engine/objects'
export { telephone } from '../../../../../components/props/telephone'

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
