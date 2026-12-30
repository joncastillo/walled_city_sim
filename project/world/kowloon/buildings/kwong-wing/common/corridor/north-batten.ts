import * as T from 'three'
import { rod } from '../../../../../../../engine/objects'
import { chipped, scuffs, softBox } from '../../../../../../components/household/worn-kit'
import { fitTube } from '../../apartment/rooms/living/tube-light'

// Provisional twist-in starter beside the tube. The rolled rim surrounds
// a shallow, dished end. Distances down from the ceiling in metres.
function starter(g: T.Group, skirt: T.Material) {
  const x = .0255, z = .248
  rod(g, [x, -.024, z], [x, -.027, z], .0106, skirt, 32)
  const profile = [
    [0, .0272], [.0087, .0272], [.0092, .028], [.0092, .043],
    [.0095, .0435], [.0095, .0446], [.0091, .045], [.0082, .045],
    [.0078, .0446], [.0078, .0439], [.0073, .0436], [0, .0436],
  ]
  const resin = new T.MeshStandardMaterial({ color: '#c8b993', roughness: .36, map: scuffs() })
  const can = new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 32), resin)
  can.rotation.x = Math.PI
  can.position.set(x, 0, z)
  g.add(can)
}

// First fitting from the blind end of wingHall1. Local Z follows the passage.
export function northBatten(tube: T.MeshBasicMaterial) {
  const g = new T.Group()
  g.name = 'Fluorescent batten'
  const length = .7
  const edge = chipped('#a49b82')
  const enamel = new T.MeshStandardMaterial({
    color: '#dbd5ba', map: scuffs(), roughness: .46, metalness: .13,
  })
  // Set the ballast channel back from the removable tray. The narrow
  // shadow line under its lip exposes the paint chipped during servicing.
  softBox(g, [0, -.0095, 0], [.064, .017, length - .004], enamel, .002, .19)
  softBox(g, [0, -.019, 0], [.061, .0016, length - .008], edge, .0006, .11)
  softBox(g, [0, -.022, 0], [.082, .0036, length], enamel, .0013, .22)
  for (const side of [-1, 1]) {
    softBox(g, [side * .0385, -.0266, 0], [.003, .0052, length - .003], edge, .0012, .15)
  }
  fitTube(g, tube, length, edge)
  starter(g, chipped('#514a3d'))
  return g
}
