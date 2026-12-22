import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire } from '../../../../../engine/objects'

const finishes = ['#794132', '#485c52', '#906242', '#6d5145', '#505f74']
const edging = '#45312a'
const clasp = new T.MeshStandardMaterial({ color: '#c79d61', metalness: .26, roughness: .49 })

// Stout fibre cases with a separate overlapping lid and spring catches.
// All heights are measured from the actual shelf or the preceding case.
export function luggage(g: T.Object3D, at: T.Vector3Tuple, size: T.Vector3Tuple, index: number) {
  const [x, base, z] = at, [w, h, d] = size
  const colour = paint(finishes[index % finishes.length])
  const front = z + d / 2, seam = base + h * .7
  function shell(bottom: number, height: number, inset: number, label: string) {
    const geo = new RoundedBoxGeometry(w - inset, height, d - inset, 1, .011)
    const part = new T.Mesh(geo, colour)
    part.name = label
    part.position.set(x, bottom + height / 2, z)
    g.add(part)
  }
  shell(base, h * .7, .005, 'Fibre case')
  shell(seam, h * .3, 0, 'Bound lid')
  // Inset the edge trim. Neither end can protrude past the shelf.
  for (const side of [-1, 1]) {
    box(g, [x + side * (w / 2 - .003), seam, z], [.006, .009, d - .018], edging)
    const catchX = x + side * w * .315
    box(g, [catchX, seam, front + .001], [.022, .042, .009], clasp)
    box(g, [catchX, seam - .006, front + .007], [.013, .014, .005], edging)
    rod(g, [x + .043 * side, seam - .025, front - .003], [x + .043 * side, seam - .025, front + .007], .009, clasp, 8)
  }
  box(g, [x, seam, front - .003], [w - .016, .009, .006], edging)
  wire(g, [[x - .043, seam - .025, front + .005], [x - .032, seam - .045, front + .014],
    [x + .032, seam - .045, front + .014], [x + .043, seam - .025, front + .005]], .005, edging)
}
