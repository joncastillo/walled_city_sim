import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire, type XYZ } from '../../../engine/objects'

// The pole that pulls a shutter down, stood from `foot` to lean at `rest`, with its hook turned to the street
// and a wooden grip bound on low down.
export function hookPole(g: T.Group, foot: XYZ, rest: XYZ, iron: T.Material) {
  const [x, y, z] = rest, low = new T.Vector3(...foot), along = new T.Vector3(...rest).sub(low)
  rod(g, foot, rest, .0095, iron, 10)
  wire(g, [rest, [x + .001, y + .08, z], [x - .024, y + .11, z], [x - .052, y + .075, z]], .0095, '#55524a')
  const grip = new T.Mesh(new RoundedBoxGeometry(.032, .26, .032, 2, .012), new T.MeshStandardMaterial({ color: '#6e4526', roughness: .6 }))
  grip.position.copy(low).addScaledVector(along, .26)
  grip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
  g.add(grip)
}
