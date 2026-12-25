// A singer's poster out of a magazine. The picture is painted on the owner's PC from this file's guide.
import * as T from 'three'
import { add } from '../flat-kit'
import picture from './assets/poster.webp?url'

let paper: T.MeshStandardMaterial | undefined
export function poster(w: T.Object3D, x: number, y: number) {
  if (!paper) {
    const map = new T.TextureLoader().load(picture)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    paper = new T.MeshStandardMaterial({ map, roughness: .7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 })
  }
  const shape = new T.PlaneGeometry(.36, .5, 10, 10), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 31 + at.getY(i) * 17) * .0016)
  shape.computeVertexNormals()
  add(w, shape, paper, [x, y, .009])
}
