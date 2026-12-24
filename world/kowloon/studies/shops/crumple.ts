import { T, crinkled } from './kit'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { bag as film } from '../../../../components/props/rubbish'

// A crumpled carrier bag from the shared rubbish pieces, sized like the kit's: radius, height, base at y.
// Call loadRubbish first.
// The shared film shines like foil under a shop's lamps. Carrier bags are cloudy and nearly matte.
const matte = new Map<T.Material, T.MeshStandardMaterial>()
function cloudy(source: T.MeshStandardMaterial) {
  let made = matte.get(source)
  if (!made) {
    matte.set(source, made = source.clone())
    made.color.multiplyScalar(.7)
    Object.assign(made, { map: crinkled(), transparent: true, opacity: .68, roughness: .34, metalness: 0, flatShading: false, envMapIntensity: .15, normalMap: null, roughnessMap: null, metalnessMap: null, envMap: null })
  }
  return made
}

export function bag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, color: string, seed: number) {
  const made = film(g, seed % 3 === 0 ? 'bag-2' : 'bag-0', color)
  made.geometry.computeBoundingBox()
  const bounds = made.geometry.boundingBox!, size = bounds.getSize(new T.Vector3())
  made.scale.set(radius * 2.2 / size.x, height / size.y, radius * 2.2 / size.z)
  made.position.set(x, y - bounds.min.y * made.scale.y, z)
  made.rotation.y = seed * 2.3
  made.material = cloudy(made.material as T.MeshStandardMaterial)
  made.material.needsUpdate = true
  // Weld the seams so the folds shade softly, not as cut facets.
  const soft = made.geometry
  soft.deleteAttribute('normal')
  soft.deleteAttribute('uv')
  made.geometry = mergeVertices(soft, 1e-4)
  made.geometry.computeVertexNormals()
  soft.dispose()
  // Wrap the creases round the bag.
  const at = made.geometry.attributes.position, uv = new Float32Array(at.count * 2)
  for (let i = 0; i < at.count; i++) {
    uv[i * 2] = Math.atan2(at.getZ(i) - (bounds.min.z + bounds.max.z) / 2, at.getX(i) - (bounds.min.x + bounds.max.x) / 2) / Math.PI
    uv[i * 2 + 1] = (at.getY(i) - bounds.min.y) / size.y
  }
  made.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return made
}
