// The earth god of the door, as households keep him at the foot of a landing: a red paper tablet pasted on the wall,
// a milk tin of ash with joss sticks, and tangerines on a saucer. Metres; the wall is at z = 0, the floor at y = 0 and
// the front faces +Z.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { paintedMap } from '../../../materials/painted'

const tin = new T.MeshStandardMaterial({ color: '#9a9488', roughness: .42, metalness: .7 })
const label = new T.MeshStandardMaterial({ color: '#8f2c1e', roughness: .75 })
const ash = new T.MeshStandardMaterial({ color: '#8d877c', roughness: 1 })
const punk = new T.MeshStandardMaterial({ color: '#8a5a34', roughness: .95 })
const stub = new T.MeshStandardMaterial({ color: '#a03428', roughness: .85 })
const peel = new T.MeshStandardMaterial({ color: '#d2761c', roughness: .55 })
const china = new T.MeshStandardMaterial({ color: '#d8d4c4', roughness: .25 })

export function doorShrine(seed = 1) {
  const g = new T.Group(), r = random(seed * 131)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const paper = new T.MeshStandardMaterial({ map: paintedMap('landtablet', 'color'), roughness: .9, alphaTest: .5 })
  // The paper lies a little off the plaster where its paste has let go.
  const sheet = new T.PlaneGeometry(.12, .24, 6, 10), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, .003 * Math.max(0, at.getX(i) / .06) * (1 - at.getY(i) / .12) + .0006 * Math.sin(at.getY(i) * 90 + seed))
  sheet.computeVertexNormals()
  add(sheet, paper, 0, .28, .003)
  // A milk tin with a rolled rim and what is left of its label.
  add(new T.CylinderGeometry(.037, .037, .085, 24, 1, true), tin, 0, .0425, .055)
  add(new T.CylinderGeometry(.0376, .0376, .045, 24, 1, true), label, 0, .04, .055)
  add(new T.TorusGeometry(.037, .0028, 6, 24).rotateX(Math.PI / 2), tin, 0, .085, .055)
  add(new T.CircleGeometry(.036, 24).rotateX(-Math.PI / 2), ash, 0, .076, .055)
  for (let i = 0; i < 9; i++) {
    const x = (r() - .5) * .04, z = .055 + (r() - .5) * .04, tall = i < 3 ? .13 + r() * .05 : .02 + r() * .04
    const stick = add(new T.CylinderGeometry(.0014, .0014, tall, 5).translate(0, tall / 2, 0), i < 3 ? punk : stub, x, .074, z)
    stick.rotation.set((r() - .5) * .35, 0, (r() - .5) * .35)
    if (i < 3) stick.add(new T.Mesh(new T.CylinderGeometry(.0016, .0016, .009, 5).translate(0, tall, 0), ash))
  }
  // Tangerines, pitted and flattened, on a chipped saucer.
  const dish = .09 * (r() < .5 ? -1 : 1)
  add(new T.LatheGeometry([[0, .002], [.03, .002], [.047, .012], [.049, .011], [.03, 0], [0, 0]].map(([x, y]) => new T.Vector2(x, y)), 28), china, dish, 0, .058)
  for (const [x, y, z] of [[-.018, .023, 0], [.019, .023, .006], [0, .05, .002]]) {
    add(new T.SphereGeometry(.02, 16, 12).scale(1, .86, 1), peel, dish + x, y, .058 + z)
    add(new T.CylinderGeometry(.002, .003, .004, 5), punk, dish + x, y + .018, .058 + z)
  }
  // Ash spilt round the foot of the tin.
  for (let i = 0; i < 40; i++) add(new T.CircleGeometry(.001 + r() * .0035, 5).rotateX(-Math.PI / 2), ash, (r() - .5) * .13, .0008 + i * .00001, .02 + r() * .09)
  return g
}
