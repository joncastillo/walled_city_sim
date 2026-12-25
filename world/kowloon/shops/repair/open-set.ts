import * as T from 'three'
import { openedSet } from '../../../../components/household/crt/opened'
import { removedBack } from '../../../../components/household/crt/removed-back'
import { newspaper } from '../../../../components/props/newspaper'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { rod } from '../../../../engine/objects'
import { solderingKit } from './soldering-kit'

// The set on the bench with its back off: newspaper under it, the back beside it, four screws in a tin lid,
// and the soldering kit in front (soldering-kit.ts). Stall frame. The paper lies about 3 mm over the bench top.
export function openSet(g: T.Group) {
  const metal = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  const put = (piece: T.Group, x: number, y: number, z: number, yaw: number) => {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
    return piece
  }
  put(newspaper(), 3.36, .846, -4.9, .06)
  // The feet stand on the paper, not over it.
  const set = put(openedSet(), 3.3, .848, -5.02, -.3)
  set.add(contactShadow(.6, .4, .0006))
  const back = put(removedBack(), 3.82, .8472, -5.025, -.22)
  back.scale.set(.94, 1, .84)
  back.add(contactShadow(.56, .46, .0014))

  // Screws saved in the lid of a tin: a pressed disc with a low wall and a rolled lip, gone dull inside.
  const lidX = 3.6, lidZ = -4.73, lidY = .848
  const tinplate = new T.MeshStandardMaterial({ color: '#8e7f5a', roughness: .46, metalness: .6, side: T.DoubleSide })
  rod(g, [lidX, lidY, lidZ], [lidX, lidY + .0012, lidZ], .034, tinplate, 28)
  const wall = new T.Mesh(new T.CylinderGeometry(.034, .034, .0065, 28, 1, true), tinplate)
  wall.position.set(lidX, lidY + .00325, lidZ)
  g.add(wall)
  const lip = new T.Mesh(new T.TorusGeometry(.034, .0012, 6, 28).rotateX(Math.PI / 2), metal)
  lip.position.set(lidX, lidY + .0065, lidZ)
  g.add(lip)
  for (const wide of [.03, .019]) {
    const press = new T.Mesh(new T.TorusGeometry(wide, .0005, 4, 28).rotateX(Math.PI / 2), tinplate)
    press.position.set(lidX, lidY + .0012, lidZ)
    g.add(press)
  }
  // Four self-tapping screws from the back, lying on their sides: shank, pan head and the slot across it.
  for (const [dx, dz, a] of [[-.012, -.006, .4], [.008, .01, 2.1], [.014, -.012, 4], [-.006, .014, 5.2]]) {
    const x = lidX + dx, z = lidZ + dz, y = lidY + .0048, cos = Math.cos(a), sin = Math.sin(a)
    rod(g, [x, y, z], [x + cos * .016, y - .002, z + sin * .016], .0016, metal, 6)
    rod(g, [x, y, z], [x - cos * .0026, y + .0003, z - sin * .0026], .0036, metal, 10)
    const slot = new T.Mesh(new T.BoxGeometry(.0003, .0058, .0009), new T.MeshBasicMaterial({ color: '#15130f' }))
    slot.position.set(x - cos * .0027, y + .0003, z - sin * .0027)
    slot.rotation.y = -a
    g.add(slot)
  }
  const under = contactShadow(.1, .1, 0)
  under.position.set(lidX, lidY + .0006, lidZ)
  g.add(under)

  solderingKit(g)
}
