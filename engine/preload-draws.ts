import { Frustum, Line, Matrix4, Mesh, Points, Sphere, Texture, Vector3 } from 'three'
import type { Camera, Material, Scene } from 'three'
import { drawingGroup } from './entities.ts'
import { coveredAtStart } from './hide-covered.ts'

// A fast turn can expose thousands of new surfaces. Pay for the image copies
// once during preload, without retaining a shader program for every hidden mesh.
export async function preloadPictures(materials: Iterable<Material>, send: (picture: Texture) => void) {
  const seen = new Set<Texture>()
  let from = performance.now()
  for (const material of materials) {
    if (!material.visible) continue
    for (const value of Object.values(material)) {
      if (!(value instanceof Texture) || seen.has(value) || !value.version ||
          value.isRenderTargetTexture || 'isDepthTexture' in value || 'isVideoTexture' in value ||
          !(value.image as { width?: number } | null)?.width) continue
      seen.add(value)
      send(value)
      if (performance.now() - from >= 24) {
        await new Promise(resolve => setTimeout(resolve, 0))
        from = performance.now()
      }
    }
  }
}

// A normal first draw leaves the other side of the street for the first turn.
// Prepare that view plus nearby turns along the walk. Warming entire buildings
// retained enough shader state to stall Chrome for hundreds of ms during play.
export async function preloadDraws(scene: Scene, camera: Camera,
  send: () => Promise<void>, progress: (sent: number, total: number) => void) {
  const list: { object: Mesh | Line | Points, mask: number, culled: boolean }[] = []
  const route = scene.userData.preloadRoute
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const clip = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const view = new Frustum().setFromProjectionMatrix(clip, camera.coordinateSystem)
  const nearby = route?.map(({ x, y, z }) => new Sphere(new Vector3(x, (y ?? 0) + 1.45, z), 2.8))
  const bound = new Sphere()
  const facing: Mesh[] = []
  const protectedDraws = new Set<Mesh | Line | Points>()
  function needed(object: Mesh | Line | Points) {
    // Actors draw as a unit during play. Warm the whole cast, including props.
    if (!nearby || !object.frustumCulled || drawingGroup(object) === 'together') return true
    // intersectsObject has calculated the sphere, including copies or a posed body.
    const bounds = 'boundingSphere' in object ? object.boundingSphere : object.geometry.boundingSphere
    if (!(bounds instanceof Sphere)) return true
    bound.copy(bounds).applyMatrix4(object.matrixWorld)
    return nearby.some(area => area.intersectsSphere(bound))
  }
  const held: { object: Mesh | Line | Points, mask: number }[] = []
  scene.traverseVisible(object => {
    if ((object instanceof Mesh || object instanceof Line || object instanceof Points) && camera.layers.test(object.layers)) {
      const inView = nearby && object.frustumCulled && view.intersectsObject(object)
      if (inView && object instanceof Mesh) facing.push(object)
      if (needed(object)) protectedDraws.add(object)
      if (inView || protectedDraws.has(object)) list.push({ object, mask: object.layers.mask, culled: object.frustumCulled })
      else held.push({ object, mask: object.layers.mask })
    }
  })
  if (facing.length) {
    const covered = await coveredAtStart(facing, clip)
    let count = 0
    for (const item of list) {
      const mesh = item.object
      if (mesh instanceof Mesh && covered.has(mesh) && !protectedDraws.has(mesh)) held.push(item)
      else list[count++] = item
    }
    list.length = count
  }
  const before = scene.userData.nothingHidden
  try {
    scene.userData.nothingHidden = true
    // A layer mask leaves the object's children, lights and transforms alone.
    for (const { object } of held) object.layers.mask = 0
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
    for (const { object, mask } of held) object.layers.mask = mask
    for (const { object, mask, culled } of list) {
      object.layers.mask = mask
      object.frustumCulled = culled
    }
    if (before === undefined) delete scene.userData.nothingHidden
    else scene.userData.nothingHidden = before
  }
}
