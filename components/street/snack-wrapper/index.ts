import * as T from 'three'
import url from './snack-wrapper.webp?url'

// A trodden snack packet lying face up, creased along its length. Origin on the floor. Brand is invented.
let face: T.MeshStandardMaterial | undefined
export function snackWrapper() {
  if (!face) {
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    face = new T.MeshStandardMaterial({ map, roughness: .3, metalness: .2, side: T.DoubleSide })
  }
  const shape = new T.PlaneGeometry(.17, .085, 16, 8), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), seal = Math.abs(x) > .07
    at.setZ(i, seal ? .001 : .006 + .006 * Math.sin(x * 90 + y * 40) * Math.cos(y * 110) + .008 * Math.cos(y / .085 * Math.PI))
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape.rotateX(-Math.PI / 2), face)
}
