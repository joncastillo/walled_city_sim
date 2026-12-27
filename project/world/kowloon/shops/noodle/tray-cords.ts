import * as T from 'three'
import { rod } from '../../../../../engine/objects'

// Four two-ply hemp cords carry the hanging tray: each runs from a knot under its corner to the ceiling.
export function hangTray(tray: T.Object3D) {
  const hemp = new T.MeshStandardMaterial({ color: '#a48a5c', roughness: .95 })
  const foot = .03, head = 1.7, turns = 70
  for (const x of [-.31, .31]) for (const z of [-.22, .22]) {
    for (const phase of [0, Math.PI]) {
      const path = Array.from({ length: turns * 6 + 1 }, (_, i) => {
        const a = i / 6 * Math.PI * 2 + phase
        return new T.Vector3(x + Math.cos(a) * .0028, foot + (head - foot) * i / (turns * 6), z + Math.sin(a) * .0028)
      })
      tray.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path), turns * 8, .0032, 5), hemp))
    }
    // The stopper knot, a whipping above the rim and the frayed end.
    const knot = new T.Mesh(new T.TorusKnotGeometry(.0075, .0033, 40, 6), hemp)
    knot.position.set(x, foot - .006, z)
    tray.add(knot)
    rod(tray, [x, .085, z], [x, .112, z], .0078, hemp, 8)
    for (const s of [-1, 1]) rod(tray, [x, foot - .01, z], [x + s * .008, foot - .045, z + .004], .0014, hemp, 4)
  }
}
