import { Line, Mesh, Points } from 'three'
import type { Camera, Scene } from 'three'

// A normal first draw leaves the other side of the street for the first turn.
// On request, send the resident meshes in batches using the game's own camera,
// light list and render target. Let the loading screen run between submissions.
export async function preloadDraws(scene: Scene, camera: Camera,
  send: () => Promise<void>, progress: (sent: number, total: number) => void) {
  const list: { object: Mesh | Line | Points, mask: number, culled: boolean }[] = []
  scene.traverseVisible(object => {
    if ((object instanceof Mesh || object instanceof Line || object instanceof Points) && camera.layers.test(object.layers))
      list.push({ object, mask: object.layers.mask, culled: object.frustumCulled })
  })
  const before = scene.userData.nothingHidden
  try {
    scene.userData.nothingHidden = true
    // A layer mask leaves the object's children, lights and transforms alone.
    for (const { object } of list) object.layers.mask = 0
    let batch = 128
    for (let at = 0; at < list.length;) {
      const end = Math.min(at + batch, list.length)
      for (let i = at; i < end; i++) {
        const { object, mask } = list[i]
        object.layers.mask = mask
        object.frustumCulled = false
      }
      const from = performance.now()
      await send()
      for (let i = at; i < end; i++) list[i].object.layers.mask = 0
      // A new material can cost much more than another instance of an old one.
      const ms = performance.now() - from
      if (ms > 120) batch = Math.max(48, batch >> 1)
      else if (ms < 55) batch = Math.min(512, batch + 64)
      at = end
      progress(at, list.length)
      if (at < list.length) await new Promise(resolve => setTimeout(resolve, 0))
    }
  } finally {
    for (const { object, mask, culled } of list) {
      object.layers.mask = mask
      object.frustumCulled = culled
    }
    if (before === undefined) delete scene.userData.nothingHidden
    else scene.userData.nothingHidden = before
  }
}
