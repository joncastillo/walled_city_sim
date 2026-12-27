import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'

export function wallFan() {
  const g = new T.Group()
  const steel = new T.MeshPhongMaterial({ color: '#898675', shininess: 42 })
  box(g, [0, -0.079, 0.045], [0.105, 0.26, 0.09], '#b9aa86')
  box(g, [0, -0.119, 0.09], [0.07, 0.128, 0.021], '#372b27')
  rod(g, [0, -0.11, 0.098], [0, -0.11, 0.123], 0.018, steel)
  rod(g, [0, 0, 0.07], [0, 0.14, 0.25], 0.025, steel)
  const head = new T.Group()
  head.position.set(0, 0.132, 0.29)
  head.rotation.x = 0.37
  g.add(head)
  const ring = (radius: number, gauge: number, z: number) => {
    const rim = new T.Mesh(new T.TorusGeometry(radius, gauge, 6, 48), steel)
    rim.position.z = z
    head.add(rim)
  }
  ring(0.228, 0.006, 0)
  ring(0.225, 0.003, 0.034)
  ring(0.114, 0.0025, 0.076)
  rod(head, [0, 0, -0.135], [0, 0, 0.066], 0.06, '#353736', 24)
  rod(head, [0, 0, 0.065], [0, 0, 0.088], 0.045, steel, 24)
  for (let i = 0; i < 40; i++) {
    const a = Math.PI * 2 * i / 40
    const x = Math.cos(a), y = Math.sin(a)
    wire(head, [[x * 0.035, y * 0.035, 0.086], [x * 0.14, y * 0.14, 0.073],
      [x * 0.216, y * 0.216, 0.05], [x * 0.228, y * 0.228, 0]], 0.0018, steel)
  }
  const blue = new T.MeshPhongMaterial({ color: '#284561', shininess: 17 })
  for (let i = 0; i < 3; i++) {
    const blade = new T.Mesh(new T.SphereGeometry(1, 16, 10), blue)
    const a = i * Math.PI * 2 / 3
    blade.position.set(Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0.008)
    blade.scale.set(0.092, 0.064, 0.007)
    blade.rotation.set(0.28, 0, a + 0.24, 'ZXY')
    head.add(blade)
  }
  return g
}
