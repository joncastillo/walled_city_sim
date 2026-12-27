// Dry leaves blown in from the street, curled and drifted into the back corner of each tread on the lower flights.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { floorY, inner, stair } from './plan'

function leaf() {
  const shape = new T.Shape()
  shape.moveTo(-.5, 0)
  shape.quadraticCurveTo(-.15, .36, .5, 0)
  shape.quadraticCurveTo(-.1, -.3, -.5, 0)
  const g = new T.ShapeGeometry(shape, 5), at = g.attributes.position
  // Curled as it dried, so it catches light on one side.
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getX(i) ** 2 * .45 - Math.abs(at.getY(i)) * .5 + .12)
  g.rotateX(-Math.PI / 2)
  g.computeVertexNormals()
  return g
}

/** Leaves for the two flights of storey n. */
export function stairLeaves(n: number, entry: number) {
  const r = random(4021 + n), leaves: T.Matrix4[] = [], colours: T.Color[] = [], at = new T.Object3D()
  const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16, { tread, turn, mid, south } = stair
  for (const second of [false, true]) for (let i = 0; i < 8; i++) {
    // The back of a tread is against the next riser; the wall end is north below and south above.
    const back = second ? turn + (i + 1) * tread : entry - (i + 1) * tread, out = second ? -1 : 1
    const y = (second ? low + h / 2 : low) + (i + 1) * rise + .004
    const z0 = second ? mid + .08 : inner.north + .03, z1 = second ? south - .03 : mid - .12
    const wall = second ? z1 : z0, inward = second ? -1 : 1
    for (let k = 0; k < 11; k++) {
      const corner = k < 7
      const x = back + out * (.02 + r() ** 2 * (corner ? .09 : .17)), z = corner ? wall + inward * r() ** 2 * .24 : z0 + r() * (z1 - z0)
      at.position.set(x, y + (corner ? r() * .007 : 0), z)
      at.rotation.set((r() - .5) * .5, r() * 7, (r() - .5) * .5)
      at.scale.setScalar(k % 4 ? .016 + r() * .026 : .042 + r() * .022)
      at.updateMatrix()
      leaves.push(at.matrix.clone())
      colours.push(new T.Color(['#8a5c28', '#a8843c', '#5e4022', '#b39a5c', '#6f6030'][Math.floor(r() * 5)]))
    }
  }
  const mesh = new T.InstancedMesh(leaf(), new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide }), leaves.length)
  leaves.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, colours[i]) })
  mesh.userData.excludeFromBake = true
  return mesh
}
