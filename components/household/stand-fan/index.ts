import * as T from 'three'
import { rod } from '../../../engine/objects'

// A pedestal or table fan, base at the origin, blowing towards +Z. Pass a pole height in metres:
// about 1.05 for a pedestal fan and .22 for a table fan. Enamel is stoved paint, worn at the guard.
export function standFan(pole = 1.05, color = '#8aa28c') {
  const g = new T.Group()
  const enamel = new T.MeshStandardMaterial({ color, roughness: .5, metalness: .1, envMapIntensity: .5 })
  const wire = new T.MeshStandardMaterial({ color: '#b3b5ad', roughness: .35, metalness: .85, envMapIntensity: .7 })
  const black = new T.MeshStandardMaterial({ color: '#1f1e1b', roughness: .55, metalness: 0 })
  const blade = new T.MeshStandardMaterial({ color: '#c9c5b2', roughness: .6, metalness: 0, side: T.DoubleSide })
  const table = pole < .5
  rod(g, [0, 0, 0], [0, .03, 0], table ? .11 : .21, black, 28)
  rod(g, [0, .03, 0], [0, .045, 0], table ? .09 : .17, enamel, 28)
  rod(g, [0, .045, 0], [0, pole, 0], table ? .016 : .014, wire, 10)
  if (!table) rod(g, [0, pole * .55, 0], [0, pole * .6, 0], .026, black, 10)
  const head = new T.Group()
  head.position.set(0, pole + .13, 0)
  head.rotation.x = -.06
  g.add(head)
  // Motor housing and the oscillating gearbox behind it.
  const motor = new T.Mesh(new T.CylinderGeometry(.052, .06, .15, 20), enamel)
  motor.rotation.x = Math.PI / 2
  motor.position.z = -.06
  head.add(motor)
  rod(head, [0, 0, -.14], [0, 0, -.2], .02, black, 12)
  rod(head, [0, -.13, -.06], [0, 0, -.06], .02, enamel, 10)
  // Three blades on a hub, and the front and rear guards.
  const hub = new T.Group()
  hub.position.z = .03
  head.add(hub)
  rod(hub, [0, 0, -.015], [0, 0, .02], .03, black, 16)
  for (let i = 0; i < 3; i++) {
    const b = new T.Mesh(new T.CircleGeometry(.12, 14, 0, .95), blade)
    b.scale.set(1, .58, 1)
    b.rotation.set(0, 0, i * Math.PI * 2 / 3)
    b.rotateX(.18)
    hub.add(b)
  }
  for (const [z, r] of [[.0, .2], [.06, .205], [.12, .12]] as const) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .0035, 5, 44), wire)
    ring.position.z = z
    head.add(ring)
  }
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9, c = Math.cos(a), s = Math.sin(a)
    rod(head, [c * .035, s * .035, .125], [c * .2, s * .2, .0], .0022, wire, 4)
    rod(head, [c * .2, s * .2, .0], [c * .205, s * .205, .06], .0022, wire, 4)
  }
  rod(head, [0, 0, .125], [0, 0, .135], .018, black, 12)
  return g
}
