// A round palm-leaf fan, its handle at the origin and the leaf along +Y.
import * as T from 'three'

const leaf = new T.MeshStandardMaterial({ color: '#c8b071', roughness: .85, side: T.DoubleSide })
const rib = new T.MeshStandardMaterial({ color: '#8c7040', roughness: .8 })

export function palmFan() {
  const g = new T.Group()
  const part = (geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, 0)
    g.add(mesh)
    return mesh
  }
  part(new T.CircleGeometry(.105, 28), leaf, 0, .17)
  part(new T.TorusGeometry(.105, .004, 6, 36), rib, 0, .17)
  for (let i = -4; i <= 4; i++) part(new T.BoxGeometry(.003, .2, .004), rib, Math.sin(i * .2) * .095, .068 + Math.cos(i * .2) * .095).rotation.z = -i * .2
  part(new T.CylinderGeometry(.008, .01, .12, 8), rib, 0, .02)
  return g
}
