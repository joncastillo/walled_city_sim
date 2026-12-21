import * as T from 'three'

// Long pipes and walls have bounding spheres extending far beyond the mesh.
// Test their boxes after Three updates transforms, before it queues draws.
export function batchVisibility(scene: T.Scene) {
  const batches: T.Mesh[] = [], hidden: T.Mesh[] = []
  scene.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.partsOwner !== o.uuid || o.children.length ||
        !o.frustumCulled || o.geometry.userData.live || o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh) return
    const g = o.geometry
    if ((g.index ?? g.attributes.position).count < 768) return
    if (!g.boundingBox) g.computeBoundingBox()
    batches.push(o)
  })
  const box = new T.Box3(), clip = new T.Matrix4(), view = new T.Frustum()
  const before = scene.onBeforeRender, after = scene.onAfterRender
  function restore() {
    for (const mesh of hidden) mesh.visible = true
    hidden.length = 0
  }
  scene.onBeforeRender = function (...args) {
    restore()
    before.apply(this, args)
    const camera = args[2]
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const mesh of batches) {
      if (!mesh.visible) continue
      box.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld).expandByScalar(.02)
      if (!view.intersectsBox(box)) {
        mesh.visible = false
        hidden.push(mesh)
      }
    }
  }
  scene.onAfterRender = function (...args) {
    restore()
    after.apply(this, args)
  }
}
