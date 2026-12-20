import * as T from 'three'

function drop(this: T.BufferAttribute) { (this as { array: unknown }).array = null }

// Frees the script's copy of large still geometry once the graphics card has it. Only call on finished geometry:
// nothing may read, clone or ray test these vertices after the first frame. A lost context restarts the page anyway.
export function shed(root: T.Object3D) {
  root.traverse(o => {
    const mesh = o as T.Mesh & { isSkinnedMesh?: boolean, isInstancedMesh?: boolean }
    if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.isInstancedMesh) return
    const geo = mesh.geometry
    if ((geo.attributes.position?.count ?? 0) < 2000 || Object.keys(geo.morphAttributes).length) return
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    for (const a of [...Object.values(geo.attributes), geo.index])
      if (a instanceof T.BufferAttribute && a.usage === T.StaticDrawUsage) a.onUpload(drop)
  })
}
