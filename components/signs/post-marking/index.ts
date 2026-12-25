import * as T from 'three'
import picture from './textures/post-marking.webp?url'

// A hand-painted white mark run down a dark door post: a "D", "23" and short strokes (moma96). The picture is
// transparent round the paint. Faces +z, centred on the origin.
let skin: T.MeshStandardMaterial | undefined
export function postMarking(width = .11, height = .44) {
  if (!skin) {
    const map = new T.TextureLoader().load(picture)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    skin = new T.MeshStandardMaterial({ map, roughness: .8, transparent: true, depthWrite: false,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
  }
  return new T.Mesh(new T.PlaneGeometry(width, height), skin)
}
