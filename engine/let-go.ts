import * as T from 'three'
import { forgetLamps } from './mobile-lights'

// Takes a finished part of the world out again and gives its memory back. It has to be built anew to return.
// Its materials stay, as other places may use them and their shaders are ready for when it comes back. A picture goes
// off the graphics card only if nothing else in the scene shows it and the page can send it again.
export function letGo(root: T.Object3D) {
  let scene: T.Object3D = root
  while (scene.parent) scene = scene.parent
  forgetLamps(root)
  root.removeFromParent()
  const elsewhere = picturesOf(scene)
  for (const picture of picturesOf(root))
    if (!elsewhere.has(picture) && !picture.onUpdate && !picture.userData.staticCanvas && !picture.userData.repaint) picture.dispose()
  root.traverse(one => {
    const mesh = one as T.SkinnedMesh
    mesh.geometry?.dispose()
    if (mesh.isSkinnedMesh) mesh.skeleton.dispose()
  })
}

function picturesOf(root: T.Object3D) {
  const materials = new Set<T.Material>(), pictures = new Set<T.Texture>()
  root.traverse(one => { for (const material of [(one as T.Mesh).material ?? []].flat()) materials.add(material) })
  for (const material of materials) for (const value of Object.values(material))
    if (value instanceof T.Texture && !value.isRenderTargetTexture) pictures.add(value)
  return pictures
}
