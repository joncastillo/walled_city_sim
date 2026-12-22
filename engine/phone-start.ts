import * as T from 'three'

// Spread first-use uploads across frames. Keep the largest surfaces first,
// including walls that hid other parts of the street during visibility tests.
export function limitUploads(scene: T.Scene, camera: T.Camera, budget = 96, playBudget?: () => number) {
  const retire = textureResidency()
  const admit = uploadBudget()
  const seen = new WeakSet<T.Mesh>()
  const pending: T.Mesh[] = []
  const masks: number[] = []
  const view = new T.Frustum()
  const before = scene.onBeforeRender, after = scene.onAfterRender
  const radius = (mesh: T.Mesh) => {
    const sphere = mesh instanceof T.InstancedMesh ? mesh.boundingSphere : mesh.geometry.boundingSphere
    return sphere ? sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis() : Infinity
  }
  let admitted = budget
  function restore() {
    for (let i = admitted; i < pending.length; i++) pending[i].layers.mask = masks[i]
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
    // After startup avoid submitting an entire block of new meshes on a turn.
    const count = Math.min(budget, playBudget?.() ?? budget)
    if (pending.length > 1) pending.sort((a,b) => radius(b) - radius(a))
    admitted = admit(pending, count, (count <= 24 ? 2 : count <= 40 ? 3 : 6) * 1024 * 1024)
    scene.userData.waitingMeshes = pending.length - admitted
    for (let i = 0; i < pending.length; i++) {
      const mesh = pending[i]
      if (i < admitted) seen.add(mesh)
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
  progress: (percent: number, stage: string) => void, budget = 96, playBudget?: () => number) {
  let ready = false
  limitUploads(scene, camera, budget, () => ready && playBudget ? playBudget() : budget)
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
    ready = true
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

// Compile just the upcoming view's shaders. Drawing it would also upload
// its textures and geometry while the entrance is still in use.
export async function warmShaders(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  camera.updateMatrixWorld()
  const view = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const upcoming = new T.Group()
  scene.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || o.children.length || !o.layers.test(camera.layers)) return
    if (o.frustumCulled && !view.intersectsObject(o)) return
    // A temporary list for compileAsync. Do not reparent scene objects.
    upcoming.children.push(o)
  })
  await renderer.compileAsync(upcoming, camera, scene)
}

// Estimate first uploads, not total GPU memory. A shared map or geometry
// should only charge the first mesh using it. Always admit one large mesh.
export function uploadBudget() {
  const geometry = new WeakSet<T.BufferGeometry>()
  const textures = new WeakSet<T.Texture>()
  const maps = new Set<T.Texture>()
  return (pending: T.Mesh[], count: number, limit: number) => {
    let bytes = 0, accepted = 0
    for (const mesh of pending) {
      if (accepted >= count) break
      let cost = 0
      const g = mesh.geometry
      if (!geometry.has(g)) {
        cost += g.index?.array.byteLength ?? 0
        for (const a of Object.values(g.attributes)) cost += a.array.byteLength
      }
      maps.clear()
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        for (const map of Object.values(material)) {
          if (!(map instanceof T.Texture) || textures.has(map) || maps.has(map) || map.isRenderTargetTexture) continue
          const image = map.image
          if (!image?.width || !image.height) continue
          maps.add(map)
          cost += image.width * image.height * 4 * (map.generateMipmaps ? 4/3 : 1)
        }
      }
      if (accepted && bytes + cost > limit) break
      bytes += cost
      geometry.add(g)
      for (const map of maps) textures.add(map)
      accepted++
    }
    maps.clear()
    return accepted
  }
}
