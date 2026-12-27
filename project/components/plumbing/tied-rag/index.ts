import * as T from 'three'
import { random } from '../../../../engine/objects'

// A strip of cloth or raffia knotted round an upright pipe, two tails hanging. The origin is the pipe's centre
// line at the knot; the tails hang on the -z side.
const cloths = new Map<string, T.Material>()

export function tiedRag(pipe: number, length: number, colour: string, seed = 1) {
  let cloth = cloths.get(colour)
  if (!cloth) cloths.set(colour, cloth = new T.MeshStandardMaterial({ color: colour, roughness: .95, side: T.DoubleSide }))
  const g = new T.Group(), r = random(seed)
  for (let i = 0; i < 3; i++) {
    const wrap = new T.Mesh(new T.TorusGeometry(pipe + .003, .0045, 6, 18), cloth)
    wrap.rotation.set(Math.PI / 2 + (r() - .5) * .35, (r() - .5) * .35, 0)
    wrap.position.y = (i - 1) * .006
    g.add(wrap)
  }
  const knot = new T.Mesh(new T.DodecahedronGeometry(.012, 1), cloth)
  knot.scale.set(1.2, .9, .8)
  knot.position.z = -pipe - .006
  g.add(knot)
  for (const [side, long] of [[-1, 1], [1, .6]]) {
    const tail = new T.PlaneGeometry(.022, length * long, 3, 18), at = tail.attributes.position
    for (let i = 0; i < at.count; i++) {
      const down = .5 - at.getY(i) / (length * long), x = at.getX(i)
      const twist = Math.sin(down * 5.2 + side) * 1.1 * down
      at.setXYZ(i, x * Math.cos(twist) * (.55 + down * .6) + side * down * .03 + Math.sin(down * 7) * .006,
        -down * length * long, x * Math.sin(twist) - down * .008 + Math.sin(down * 11 + side) * .004)
    }
    tail.computeVertexNormals()
    const mesh = new T.Mesh(tail, cloth)
    mesh.position.set(side * .006, -.006, -pipe - .009)
    g.add(mesh)
  }
  return g
}
