import * as T from 'three'

// Spread first-use uploads across frames. Keep the largest surfaces first,
// including walls that hid other parts of the street during visibility tests.
export function limitUploads(scene: T.Scene, camera: T.Camera, budget = 96) {
  const seen = new WeakSet<T.Mesh>()
  const pending: T.Mesh[] = []
  const masks: number[] = []
  const view = new T.Frustum()
  const before = scene.onBeforeRender, after = scene.onAfterRender
  const radius = (mesh: T.Mesh) => (mesh instanceof T.InstancedMesh ? mesh.boundingSphere :
    mesh.geometry.boundingSphere)?.radius ?? Infinity
  function restore() {
    for (let i = budget; i < pending.length; i++) pending[i].layers.mask = masks[i]
    pending.length = 0
  }
  scene.onBeforeRender = function (...args) {
    before.apply(this, args)
    if (args[2] !== camera) return
    view.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    scene.traverseVisible(o => {
      if (o instanceof T.Mesh && !seen.has(o) && o.layers.test(camera.layers) &&
          (!o.frustumCulled || view.intersectsObject(o))) pending.push(o)
    })
    const waiting = Math.max(0, pending.length - budget)
    scene.userData.waitingMeshes = waiting
    if (waiting) pending.sort((a,b) => radius(b) - radius(a))
    for (let i = 0; i < pending.length; i++) {
      const mesh = pending[i]
      if (i < budget) seen.add(mesh)
      else {
        // Keep children, bones and lights active while deferring this draw.
        masks[i] = mesh.layers.mask
        mesh.layers.mask = 0
      }
    }
  }
  scene.onAfterRender = function (...args) {
    if (args[2] === camera) restore()
    after.apply(this, args)
  }
}

// Keep startup covered until the entire initial view has been submitted.
export async function prepareView(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera,
  progress: (percent: number, stage: string) => void) {
  limitUploads(scene, camera)
  const scissor = renderer.getScissor(new T.Vector4())
  const enabled = renderer.getScissorTest()
  let pass = 0
  try {
    renderer.setScissor(0, 0, 2, 2)
    renderer.setScissorTest(true)
    do {
      progress(Math.min(98, 90 + pass), 'Preparing view ' + (++pass))
      await new Promise(requestAnimationFrame)
      renderer.render(scene, camera)
    } while (scene.userData.waitingMeshes && !renderer.getContext().isContextLost())
  } finally {
    renderer.setScissor(scissor)
    renderer.setScissorTest(enabled)
  }
}
