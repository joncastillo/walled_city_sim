import * as T from 'three'
import { fadeIn } from './fade-in.ts'
import type { ShaderWait } from './shader-wait.ts'
import { treeChanges } from './still-scene.ts'

// Spread first-use uploads across frames. Keep the largest surfaces first,
// including walls that hid other parts of the street during visibility tests.
// With 'waits', nothing is drawn in play before its shaders are built (shader-wait.ts).
export function limitUploads(scene: T.Scene, camera: T.Camera, budget = 96, playBudget?: () => number, meshLimit = 0,
  playing?: () => boolean, waits?: ShaderWait) {
  const admit = uploadBudget()
  const seen = new WeakSet<T.Mesh>()
  // A mesh taken off the graphics card waits its turn again when it comes back into view.
  const retire = textureResidency(meshLimit ? meshResidency(meshLimit, mesh => { seen.delete(mesh); unseen.push(mesh) }) : undefined)
  const pending: T.Mesh[] = []
  // What was not drawn yet, listed anew when something joins or leaves the scene. Going through all of the scene on
  // every frame took a twelfth of the script time on a walk (2026-12-26).
  let unseen: T.Mesh[] = [], listed = -1
  function listUnseen() {
    listed = treeChanges()
    unseen = []
    scene.traverse(o => { if (o instanceof T.Mesh && !seen.has(o)) unseen.push(o) })
  }
  const shown = (o: T.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true }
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
    if (listed !== treeChanges()) listUnseen()
    for (const o of unseen) if (o.layers.test(camera.layers) && shown(o) && (!o.frustumCulled || view.intersectsObject(o))) pending.push(o)
    if (typeof HTMLImageElement !== 'undefined') retire(scene,camera,view,performance.now(),args[0])
    // After startup avoid submitting an entire block of new meshes on a turn.
    const count = Math.min(budget, playBudget?.() ?? budget)
    // What looks largest from here comes first, so a wall beside the player does not wait for a distant roof.
    if (pending.length > 1) {
      const looks = new Map(pending.map(mesh => [mesh, radius(mesh) / Math.max(1, meshDistance(mesh, camera))]))
      pending.sort((a,b) => looks.get(b)! - looks.get(a)!)
    }
    const able = waits && playing?.() && pending.length ? waits(args[0], pending) : pending
    // Those that can be drawn first, each group in the order it had.
    if (able.length < pending.length) {
      const first = new Set(able), rest = pending.filter(mesh => !first.has(mesh))
      pending.splice(0, pending.length, ...able, ...rest)
    }
    admitted = admit(able, count, (count <= 24 ? 2 : count <= 40 ? 3 : 6) * 1024 * 1024)
    scene.userData.waitingMeshes = pending.length - admitted
    for (let i = 0; i < pending.length; i++) {
      const mesh = pending[i]
      if (i < admitted) {
        seen.add(mesh)
        // During play only. On the loading screen nobody sees it come.
        if (playing?.()) fadeIn(mesh)
        // Something glimpsed while turning is gone before the next look round, and would stay on the card for good.
        retire.sent(mesh, performance.now())
      } else {
        // Keep children, bones and lights active while deferring this draw.
        masks[i] = mesh.layers.mask
        mesh.layers.mask = 0
      }
    }
    if (admitted) unseen = unseen.filter(mesh => !seen.has(mesh))
  }
  scene.onAfterRender = function (...args) {
    if (args[2] === camera) restore()
    after.apply(this, args)
  }
  // Whether the graphics card holds a mesh.
  return (mesh: T.Mesh) => seen.has(mesh)
}

// Keep startup covered until the entire initial view has been submitted. Gives what limitUploads gives.
export async function prepareView(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera,
  progress: (percent: number, stage: string) => void, budget = 96, playBudget?: () => number, meshLimit = 0, waits?: ShaderWait) {
  let ready = false
  const sent = limitUploads(scene, camera, budget, () => ready && playBudget ? playBudget() : budget, meshLimit, () => ready, waits)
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
  return sent
}

// How far the near side of a mesh is from the camera. A mesh without a known size counts as near.
const middle = new T.Vector3()
function meshDistance(mesh: T.Mesh, camera: T.Camera) {
  const sphere = mesh instanceof T.InstancedMesh ? mesh.boundingSphere : mesh.geometry.boundingSphere
  if (!sphere) return 0
  middle.copy(sphere.center).applyMatrix4(mesh.matrixWorld)
  return Math.max(0, middle.distanceTo(camera.position) - sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis())
}

// Whether a mesh is in the camera's view or at most so many metres from it, whichever way she looks.
export function soonSeen(camera: T.Camera, metres: number) {
  camera.updateMatrixWorld()
  const view = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  return (object: T.Object3D) => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh || !object.frustumCulled) return true
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
    return meshDistance(mesh, camera) < metres || view.intersectsObject(mesh)
  }
}

// Every mesh on the graphics card costs a phone far more than its numbers: about 130 KB each was
// measured in Safari's engine on 2026-12-23, and one look around the street put 4,800 of them there.
// Past 'limit' meshes, the ones out of view longest come off the card. The page must still hold
// their numbers (releaseGeometry with 'keep') so that they can go back when the player turns round.
export function meshResidency(limit: number, forget: (mesh: T.Mesh) => void = () => {}) {
  const held = new Map<T.BufferGeometry, { last: number, meshes: Set<T.Mesh> }>()
  // Two meshes can share one list of numbers. Taking it off the card for one would break the other.
  // Weak, so that shapes which left the street can go: this once kept all of them, 77 MB after a minute's walk.
  const sharers = new WeakMap<T.BufferAttribute, number>(), known = new WeakSet<T.BufferGeometry>()
  const lists = (g: T.BufferGeometry) => [g.index, ...Object.values(g.attributes)].filter(a => a) as T.BufferAttribute[]
  function learn(g: T.BufferGeometry) {
    if (known.has(g)) return
    known.add(g)
    for (const a of lists(g)) sharers.set(a, (sharers.get(a) ?? 0) + 1)
  }
  // Only take off what Three can send again from the page's copy.
  const reusable = (g: T.BufferGeometry) => !g.userData.live && !Object.keys(g.morphAttributes).length &&
    lists(g).every(a => a instanceof T.BufferAttribute && a.array.length > 0 && sharers.get(a) === 1)
  let learned = false
  return {
    // 'sent' when it goes to the card just now. One that was only looked at may still wait, or stand behind a wall:
    // counting those as held took near things off for nothing, and they popped up again (2026-12-25).
    saw(mesh: T.Mesh, now: number, sent = true) {
      if (mesh instanceof T.SkinnedMesh || mesh instanceof T.InstancedMesh) return
      let entry = held.get(mesh.geometry)
      if (!entry) {
        if (!sent) return
        learn(mesh.geometry)
        held.set(mesh.geometry, entry = { last: now, meshes: new Set() })
        // A place that is taken out of the scene disposes its shapes itself.
        const { geometry } = mesh, off = () => { held.delete(geometry); geometry.removeEventListener('dispose', off) }
        geometry.addEventListener('dispose', off)
      }
      entry.last = now
      entry.meshes.add(mesh)
    },
    // With a camera the farthest go first, so that what stands near is still there when the player turns back.
    sweep(scene: T.Scene, now: number, renderer?: T.WebGLRenderer, camera?: T.Camera) {
      if (!learned) {
        learned = true
        scene.traverse(o => { if ((o as T.Mesh).geometry) learn((o as T.Mesh).geometry) })
      }
      let over = held.size - limit, freed = 0
      if (over > 0) {
        // Walking into a new street can send 1,000 meshes in a second, and an iPhone 14 Pro Max closed the game at
        // 2,674 of them (2026-12-25). So well past the limit, whatever is out of view goes at once.
        const rest = over > Math.max(100, limit * .1) ? 0 : 3000
        const idle = [...held].filter(([, entry]) => now - entry.last > rest).sort((a, b) => a[1].last - b[1].last)
        if (camera) {
          const far = new Map(idle.map(([shape, entry]) => [shape, Math.min(...[...entry.meshes].map(mesh => meshDistance(mesh, camera)))]))
          idle.sort((a, b) => far.get(b[0])! - far.get(a[0])!)
        }
        for (const [geometry, entry] of idle) {
          if (freed >= over) break
          if (!reusable(geometry)) continue
          geometry.dispose()
          held.delete(geometry)
          freed++
          for (const mesh of entry.meshes) forget(mesh)
        }
      }
      // Three sends a mesh at most once a frame, by frame number. Move the number on, or a mesh taken
      // off here and drawn again before the count changes (a shadow pass) would be drawn with nothing.
      if (freed && renderer) renderer.info.render.frame++
      scene.userData.heldMeshes = held.size
      return freed
    },
  }
}

// A walk can leave several rooms' textures on the GPU. Retire only maps
// with intact sources that Three can upload again without another download.
export function textureResidency(meshes?: ReturnType<typeof meshResidency>) {
  const used = new Map<T.Texture, number>()
  const visited = new Set<T.Material>()
  let next = 0
  function note(m: T.Material, now: number) {
    for (const t of Object.values(m)) {
      if (!(t instanceof T.Texture) || t.isRenderTargetTexture || t.onUpdate ||
          t.userData.repaint || t.userData.staticCanvas) continue
      const image = t.image
      if ((image instanceof HTMLCanvasElement || image instanceof HTMLImageElement) &&
          image.width * image.height >= 16384) used.set(t,now)
    }
  }
  const finishes = (mesh: T.Mesh): T.Material[] => Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  function look(scene: T.Scene, camera: T.Camera, view: T.Frustum, now: number, renderer?: T.WebGLRenderer) {
    if (now < next) return
    next = now + 750
    visited.clear()
    scene.traverseVisible(mesh => {
      if (!(mesh instanceof T.Mesh) || !mesh.layers.test(camera.layers) ||
          (mesh.frustumCulled && !view.intersectsObject(mesh))) return
      meshes?.saw(mesh, now, false)
      for (const m of finishes(mesh)) {
        if (visited.has(m)) continue
        visited.add(m)
        note(m, now)
      }
    })
    for (const [t, last] of used) {
      if (now-last < 4000) continue
      used.delete(t)
      if (t.image?.width && !t.onUpdate) t.dispose()
    }
    meshes?.sweep(scene, now, renderer, camera)
  }
  return Object.assign(look, {
    // Call when a mesh is about to be drawn for the first time.
    sent(mesh: T.Mesh, now: number) {
      if (typeof HTMLImageElement === 'undefined') return
      meshes?.saw(mesh, now)
      for (const m of finishes(mesh)) note(m, now)
    },
  })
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
