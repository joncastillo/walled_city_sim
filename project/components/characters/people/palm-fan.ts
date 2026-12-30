// A round palm-leaf fan, its handle at the origin and the leaf along +Y.
import * as T from 'three'

const leaf = new T.MeshStandardMaterial({ color: '#c8b071', roughness: .85, side: T.DoubleSide })
const rib = new T.MeshStandardMaterial({ color: '#8c7040', roughness: .8 })

const tip = .008, butt = .01, length = .12, centre = .02

/** Distance to the tapered grip in metres, measured along the fan's +Y axis. */
export function fanHandle(origin: T.Vector3, axis: T.Vector3) {
  const offset = new T.Vector3()
  return (point: T.Vector3) => {
    offset.subVectors(point, origin)
    const y = offset.dot(axis)
    const fraction = T.MathUtils.clamp((y - centre) / length + .5, 0, 1)
    const radius = T.MathUtils.lerp(butt, tip, fraction)
    return Math.max(offset.addScaledVector(axis, -y).length() - radius, Math.abs(y - centre) - length / 2)
  }
}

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
  part(new T.CylinderGeometry(tip, butt, length, 8), rib, 0, centre)
  return g
}
