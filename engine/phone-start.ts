import * as T from 'three'

// Spread first-use uploads across frames. Keep the largest surfaces first,
// including walls that hid other parts of the street during visibility tests.
export function limitUploads(scene: T.Scene, camera: T.Camera, budget = 96) {
  const retire = textureResidency()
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
    if (typeof HTMLImageElement !== 'undefined') retire(scene,camera,view,performance.now())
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

// A walk can leave several rooms' textures on the GPU. Retire only maps
// with intact sources that Three can upload again without another download.
export function textureResidency() {
  const used = new Map<T.Texture, number>()
  const visited = new Set<T.Material>()
  let next = 0
  return (scene: T.Scene, camera: T.Camera, view: T.Frustum, now: number) => {
    if (now < next) return
    next = now + 750
    visited.clear()
    scene.traverseVisible(mesh => {
      if (!(mesh instanceof T.Mesh) || !mesh.layers.test(camera.layers) ||
          (mesh.frustumCulled && !view.intersectsObject(mesh))) return
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (visited.has(m)) continue
        visited.add(m)
        for (const t of Object.values(m)) {
          if (!(t instanceof T.Texture) || t.isRenderTargetTexture || t.onUpdate ||
              t.userData.repaint || t.userData.staticCanvas) continue
          const image = t.image
          if ((image instanceof HTMLCanvasElement || image instanceof HTMLImageElement) &&
              image.width * image.height >= 16384) used.set(t,now)
        }
      }
    })
    for (const [t, last] of used) {
      if (now-last < 4000) continue
      used.delete(t)
      if (t.image?.width && !t.onUpdate) t.dispose()
    }
  }
}
