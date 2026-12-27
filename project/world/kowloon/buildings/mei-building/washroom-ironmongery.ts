// The ironwork on a modelled wash-room door (tools-project/blender/b1/wc.py, 'door'), which stands open inside on its
// west jamb: knuckles and long tails for its two strap hinges, nails clinched through the ledge, and a hook latch with
// its eye on the other jamb. Rust bleeds from the hinges and the hanging hook has scratched the paint. All inferred.
import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { rustRun } from './washroom-fittings'

// The leaf of wc.py, from the doorway's middle, the toilet's north line and its floor: the face seen from the room,
// the hinge edge, the leaf's width, the hinge jamb's inner face and the undersides of its two hinge plates.
const leaf = { face: -.299, edge: .08, wide: .63, jamb: -.338, hinges: [.32, 1.82] }
// The front of the doorway's casing, proud of the north line.
const front = -.027

let iron: T.Material | undefined, rubbed: T.Material | undefined, scratch: T.Material | undefined

export function doorIron(g: T.Object3D, mid: number, north: number, floor: number) {
  iron ??= aged('#4a3426')
  rubbed ??= new T.MeshStandardMaterial({ color: '#8d8472', roughness: .34, metalness: .8 })
  scratch ??= new T.MeshStandardMaterial({ color: '#a99f86', roughness: .7, side: T.DoubleSide })
  const face = mid + leaf.face, edge = north + leaf.edge, jamb = mid + leaf.jamb
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  // A domed nail or screw head, flat against a face that looks along x (or along z).
  const head = (x: number, y: number, z: number, alongZ = false) =>
    add(new T.SphereGeometry(.0048, 8, 6).scale(alongZ ? 1 : .45, 1, alongZ ? .45 : 1), iron!, x, y, z)

  // The strap's tail beyond the modelled plate: drawn down thin and finished in a round end, 4 mm thick.
  const tail = new T.Shape()
  tail.moveTo(0, -.016)
  tail.lineTo(.15, -.006)
  tail.absarc(.162, 0, .0125, -2.65, 2.65, false)
  tail.lineTo(0, .016)
  const strap = new T.ExtrudeGeometry(tail, { depth: .004, bevelEnabled: false }).rotateY(-Math.PI / 2)
  for (const [i, low] of leaf.hinges.entries()) {
    const y = floor + low + .016
    add(strap.clone(), iron, face + .004, y, edge + .19)
    for (const along of [.045, .115, .17, .352]) head(face + .0045, y, edge + along)
    // Knuckle and pin at the hinge edge, the neck across the gap and the plate screwed to the jamb.
    rod(g, [face + .006, y - .027, edge - .003], [face + .006, y + .027, edge - .003], .0085, iron, 12)
    for (const end of [-.029, .029]) add(new T.SphereGeometry(.0062, 8, 6), iron, face + .006, y + end, edge - .003)
    box(g, [(jamb + face + .004) / 2, y, edge - .0028], [face - jamb + .008, .032, .0045], iron)
    box(g, [jamb - .025, y, edge + .0015], [.05, .072, .003], iron)
    for (const up of [-.022, .022]) head(jamb - .03, y + up, edge + .0035, true)
    add(new T.PlaneGeometry(.05, i ? .3 : .12), rustRun(), face + .0006, y - (i ? .165 : .075), edge + .05 + i * .03)
      .rotation.y = Math.PI / 2
  }

  // Two nails through each board into the ledge, none quite in line.
  for (let board = 0; board < 4; board++) for (const [k, up] of [1.098, 1.137].entries())
    head(face + .0085, floor + up + (board % 2) * .004, edge + leaf.wide * (board + .34 + k * .3) / 4)

  // The hook, hanging from its staple by the free edge while the door stands open.
  const x = face + .011, y = floor + 1.36, z = edge + leaf.wide - .045
  for (const s of [-1, 1]) rod(g, [face, y + s * .009, z], [x, y + s * .009, z], .0026, iron, 6)
  rod(g, [x, y - .011, z], [x, y + .011, z], .0026, iron, 6)
  add(new T.TorusGeometry(.0075, .0028, 6, 14), rubbed, x, y - .005, z)
  wire(g, [[x, y - .012, z], [x, y - .06, z], [x, y - .098, z], [x, y - .11, z - .008], [x, y - .104, z - .019], [x, y - .09, z - .02]], .0032, rubbed)
  // The arc its point has worn as it swings.
  add(new T.RingGeometry(.102, .104, 24, 1, -Math.PI / 2 - .55, 1.1), scratch, face + .0007, y - .005, z).rotation.y = Math.PI / 2

  // The eye in the face of the other jamb.
  rod(g, [mid + .372, y, north + front], [mid + .372, y, north + front - .006], .003, iron, 6)
  add(new T.TorusGeometry(.009, .0028, 6, 14).rotateY(Math.PI / 2), rubbed, mid + .372, y, north + front - .014)
}
