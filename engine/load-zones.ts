import * as T from 'three'

// Unload what the player cannot see. A hidden mesh is skipped by drawing,
// culling, shadows and picking. Its buffers and any textures nothing else
// uses leave the graphics card, and Three uploads them again on return.
// The page keeps its own copy, so script memory does not shrink.
//
// 'scene' loads the contents of the zone the eye is in, its listed
// neighbours and anything outside all zones within reach. A crossfade covers
// each change. 'distance' ignores zones and loads everything within a radius.
export type Zone = {
  id: string
  // Meshes wholly inside belong to the zone. Keep the box inside the walls.
  box: T.Box3
  // Zones seen from this one, such as the floors a stair joins.
  near?: string[]
  // How far to keep things outside all zones. Unlimited when omitted.
  reach?: number
}
type Options = {
  mode: 'scene' | 'distance'
  zones?: Zone[]
  // Zones loaded while the eye is outside every zone.
  outside?: string[]
  radius?: number
  // Large textures can take seconds to upload again. Keep them when memory allows.
  keepTextures?: boolean
  canvas?: HTMLCanvasElement
}
type Item = { mesh: T.Mesh, local: T.Box3 | null, box: T.Box3, fixed: boolean, home?: Zone, on: boolean, mask: number }

const slots = ['map', 'lightMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'] as const

// Only free what Three can upload again from the page's copy.
function reusable(g: T.BufferGeometry) {
  if (g.userData.live || Object.keys(g.morphAttributes).length) return false
  for (const a of [g.index, ...Object.values(g.attributes)])
    if (a && (!(a instanceof T.BufferAttribute) || !a.array.length)) return false
  return true
}
function retirable(t: T.Texture) {
  if (t.isRenderTargetTexture || t.onUpdate || t.userData.repaint || t.userData.uploadedPixels) return false
  const image = t.image as { width?: number, data?: unknown } | undefined
  return !!image && (!!image.width || !!image.data)
}

export function streamZones(scene: T.Scene, options: Options) {
  const { mode, zones = [], outside = [], radius = 28, keepTextures = false, canvas } = options
  const items: Item[] = [], size = new T.Vector3(), center = new T.Vector3()
  scene.updateMatrixWorld(true)
  scene.traverse(o => {
    if (!(o instanceof T.Mesh) || !o.frustumCulled || o.geometry.userData.live) return
    const skinned = o instanceof T.SkinnedMesh
    if (o instanceof T.InstancedMesh && !o.boundingBox) o.computeBoundingBox()
    if (!skinned && !o.geometry.boundingBox) o.geometry.computeBoundingBox()
    const local = skinned ? null : o instanceof T.InstancedMesh ? o.boundingBox : o.geometry.boundingBox
    if (local?.isEmpty()) return
    // A merged batch never moves. Everything else is placed again on each pass.
    const fixed = o.userData.partsOwner === o.uuid && !o.matrixWorldAutoUpdate
    const item: Item = { mesh: o, local, box: new T.Box3(), fixed, on: true, mask: o.layers.mask }
    place(item)
    if (fixed) item.home = zones.find(z => z.box.containsBox(item.box))
    items.push(item)
  })
  function place(item: Item) {
    if (item.local) item.box.copy(item.local).applyMatrix4(item.mesh.matrixWorld)
    else item.box.setFromCenterAndSize(center.setFromMatrixPosition(item.mesh.matrixWorld), size.set(1.2, 2.4, 1.2))
  }

  const last = new T.Vector3(Infinity, 0, 0), stay = new T.Box3()
  let current: Zone | undefined, pending: Zone | null | undefined = null, started = false, checked = 0
  let freedGeometries = 0, freedTextures = 0, loaded = 0
  function zoneAt(eye: T.Vector3) {
    if (current && stay.copy(current.box).expandByScalar(.35).containsPoint(eye)) return current
    return zones.find(z => z.box.containsPoint(eye))
  }
  function apply(eye: T.Vector3) {
    const allowed = new Set(current ? [current.id, ...current.near ?? []] : outside)
    const reach = mode === 'distance' ? radius : current?.reach ?? Infinity
    const off: Item[] = []
    loaded = 0
    for (const item of items) {
      if (!item.fixed) {
        place(item)
        item.box.getCenter(center)
        item.home = zones.find(z => z.box.containsPoint(center))
      }
      // The wider limit for loaded meshes stops flicker at the edge.
      const want = mode === 'scene' && item.home ? allowed.has(item.home.id)
        : reach === Infinity || item.box.distanceToPoint(eye) < reach + (item.on ? 6 : 0)
      if (want) loaded++
      if (want === item.on) continue
      item.on = want
      if (want) item.mesh.layers.mask = item.mask
      else {
        item.mask = item.mesh.layers.mask
        item.mesh.layers.mask = 0
        off.push(item)
      }
    }
    if (off.length) release(off)
  }
  const materials = (mesh: T.Mesh) => Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  function release(off: Item[]) {
    const geometry = new Set<T.BufferGeometry>(), textures = new Set<T.Texture>(), seen = new Set<T.Material>()
    for (const { mesh, on } of items) {
      if (!on) continue
      geometry.add(mesh.geometry)
      for (const m of materials(mesh)) {
        if (seen.has(m)) continue
        seen.add(m)
        for (const slot of slots) {
          const t = (m as unknown as Record<string, unknown>)[slot]
          if (t instanceof T.Texture) textures.add(t)
        }
      }
    }
    for (const { mesh } of off) {
      const g = mesh.geometry
      if (!geometry.has(g) && !(mesh instanceof T.InstancedMesh) && !(mesh instanceof T.SkinnedMesh) && reusable(g)) {
        geometry.add(g)
        g.dispose()
        freedGeometries++
      }
      if (!keepTextures) for (const m of materials(mesh)) for (const slot of slots) {
        const t = (m as unknown as Record<string, unknown>)[slot]
        if (!(t instanceof T.Texture) || textures.has(t) || !retirable(t)) continue
        textures.add(t)
        t.dispose()
        freedTextures++
      }
    }
  }

  // A still of the old scene fades out over the new one.
  const cover = canvas && mode === 'scene' ? document.createElement('canvas') : null
  let covered = 0
  if (cover && canvas) {
    cover.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .45s ease-out'
    cover.setAttribute('aria-hidden', 'true')
    canvas.after(cover)
  }
  const eyeNow = new T.Vector3()
  return {
    // Call before drawing each frame. The camera can sit inside a wall, so
    // pass where the player stands to choose the scene.
    update(eye: T.Vector3, standing = eye) {
      eyeNow.copy(eye)
      const now = performance.now()
      if (mode === 'scene') {
        const zone = zoneAt(standing)
        if (!started) current = zone
        else if (zone !== current) {
          // Draw the old scene once more so the still shows it.
          if (cover) { pending = zone; return }
          current = zone
          last.x = Infinity
        }
      }
      if (started && eye.distanceToSquared(last) < 2.25 && now - checked < 1000) return
      started = true
      last.copy(eye)
      checked = now
      apply(eye)
    },
    // Call after drawing each frame.
    drawn() {
      if (!cover || !canvas) return
      if (pending !== null) {
        cover.width = Math.min(960, canvas.width)
        cover.height = Math.max(1, Math.round(cover.width * canvas.height / canvas.width))
        cover.getContext('2d')?.drawImage(canvas, 0, 0, cover.width, cover.height)
        cover.style.transition = 'none'
        cover.style.opacity = '1'
        current = pending
        pending = null
        covered = 1
        last.copy(eyeNow)
        checked = performance.now()
        apply(eyeNow)
      } else if (covered && (++covered > 90 || (covered > 3 && !scene.userData.waitingMeshes))) {
        covered = 0
        cover.style.transition = ''
        cover.style.opacity = '0'
      }
    },
    info: () => ({ mode, zone: current?.id ?? 'outside', loaded, tracked: items.length, freedGeometries, freedTextures }),
  }
}
