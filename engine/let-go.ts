import * as T from 'three'
import { forgetLamps } from './mobile-lights'
import { people } from './entities'

declare module 'three' {
  interface Object3DEventMap {
    'kowloon-evict': object
  }
}

// Takes a finished part of the world out again and gives its memory back. It has to be built anew to return.
// Its materials stay, as other places may use them and their shaders are ready for when it comes back. A picture goes
// off the graphics card only if nothing else in the scene shows it and the page can send it again. Finding that out means
// going through the whole scene, 40 ms on a phone, so it is left out for a part that counts its own pictures ('counted').
export function letGo(root: T.Object3D, counted = false) {
  let scene: T.Object3D = root
  while (scene.parent) scene = scene.parent
  forgetLamps(root)
  root.removeFromParent()
  const elsewhere = counted ? null : picturesOf(scene)
  if (elsewhere) for (const picture of picturesOf(root))
    if (!elsewhere.has(picture) && !picture.onUpdate && !picture.userData.staticCanvas && !picture.userData.repaint) picture.dispose()
  root.traverse(one => {
    if (one.userData.entity?.kind === 'person') people.delete(one)
    const mesh = one as T.SkinnedMesh
    mesh.geometry?.dispose()
    if (mesh.isSkinnedMesh) mesh.skeleton.dispose()
    if (mesh instanceof T.InstancedMesh) mesh.dispose()
    // WebGPU keeps render objects on the material, which may still belong to another area.
    // Release this object's entries after Three has disposed its geometry buffers.
    if (mesh.geometry) mesh.dispatchEvent({ type: 'kowloon-evict' })
  })
}

function picturesOf(root: T.Object3D) {
  const materials = new Set<T.Material>(), pictures = new Set<T.Texture>()
  root.traverse(one => { for (const material of [(one as T.Mesh).material ?? []].flat()) materials.add(material) })
  for (const material of materials) for (const value of Object.values(material))
    if (value instanceof T.Texture && !value.isRenderTargetTexture) pictures.add(value)
  return pictures
}

// After letGo, for a part whose shapes are its own and are read from a file again when it returns. What lists the scene
// once and for all, such as engine/batch-visibility.ts, still knows its meshes, and so would keep every number of them.
export function emptyShapes(root: T.Object3D) {
  root.traverse(one => {
    const mesh = one as T.Mesh
    if (!mesh.isMesh) return
    // A zero mask marks a mesh that is not there.
    mesh.layers.mask = 0
    mesh.geometry.attributes = {}
    mesh.geometry.morphAttributes = {}
    mesh.geometry.index = null
  })
}
