import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'

// A padlock hung open through the rail's hasp and a shop key on its loop of string beside it.
export function hangings(g: T.Group, x: number, y: number, z: number) {
  const steel = new T.MeshStandardMaterial({ color: '#b2b0a4', roughness: .3, metalness: .85 })
  const brass = new T.MeshStandardMaterial({ color: '#b39250', roughness: .36, metalness: .85 })
  box(g, [x - .02, y, z], [.008, .03, .05], steel)
  const shackle = new T.Mesh(new T.TorusGeometry(.019, .0048, 8, 20, Math.PI * 1.45).rotateY(Math.PI / 2), steel)
  shackle.position.set(x - .03, y - .018, z)
  shackle.rotation.x = -.35
  g.add(shackle)
  box(g, [x - .032, y - .056, z + .01], [.022, .044, .05], brass)
  box(g, [x - .043, y - .064, z + .01], [.002, .012, .0035], '#1a150c')
  wire(g, [[x - .022, y - .012, z + .045], [x - .026, y - .12, z + .06], [x - .026, y - .13, z + .078], [x - .022, y - .016, z + .06]], .0016, '#9a3a26')
  rod(g, [x - .026, y - .13, z + .072], [x - .026, y - .175, z + .074], .0036, brass, 8)
  box(g, [x - .026, y - .17, z + .081], [.003, .014, .01], brass)
  const bow = new T.Mesh(new T.TorusGeometry(.009, .0026, 6, 16).rotateY(Math.PI / 2), brass)
  bow.position.set(x - .026, y - .126, z + .072)
  g.add(bow)
}
