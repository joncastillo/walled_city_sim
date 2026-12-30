import * as T from 'three'
// The node tests load this file by itself, so the file name is written out in full.
import { sentToCard } from './three-internals.ts'
import { making } from './quality.ts'

// Keeps the pictures of a scene within what a phone's memory holds. 'fitTextures' shrinks every picture above a
// limit once the scene is built, and on the lightest setting swaps surface detail maps for one flat pixel.
// 'releaseBitmaps' closes the page's copy of a picture once the graphics card has its own.

const fallback = new Map<string, T.DataTexture>()
const reusableBitmaps = new WeakSet<ImageBitmap>()

// Live factories can build more instances after the first view. Their
// materials may clone a texture and still share its bitmap.
export function preserveTextureSources(root: T.Object3D) {
  if (typeof ImageBitmap === 'undefined') return
  root.traverse(object => {
    const material = (object as T.Mesh).material
    for (const skin of Array.isArray(material) ? material : material ? [material] : [])
      for (const value of Object.values(skin))
        if (value instanceof T.Texture && value.image instanceof ImageBitmap) reusableBitmaps.add(value.image)
  })
}

export function fallbackMap(kind: 'normal' | 'rough') {
  const saved = fallback.get(kind)
  if (saved) return saved
  const pixel = kind === 'normal' ? [128, 128, 255, 255] : [215, 215, 215, 255]
  const map = new T.DataTexture(new Uint8Array(pixel), 1, 1)
  map.needsUpdate = true
  fallback.set(kind, map)
  return map
}

// Cap textures after construction. File-backed maps are sized before download, except the portrait
// maps baked into the people model, which stay 1024 on Low and so are capped here too.
// After the first frame the GPU holds its own copy of each decoded file. Close the bitmap copy on phones
// so the page does not keep both. Portrait maps and anything drawn into other canvases stay.
export function releaseBitmaps(scene: T.Scene, renderer: T.WebGLRenderer) {
  const pending: T.Object3D[] = []
  const seen = new Set<T.Material>()
  let nextPass = 0
  return (time: number) => {
    if (making) return
    if (!pending.length) {
      if (time < nextPass) return
      pending.push(scene)
      seen.clear()
    }
    // Spread the scan across frames, including maps added since the previous pass.
    const until = performance.now() + .5
    do {
      const object = pending.pop()!
      for (const child of object.children) pending.push(child)
      const material = (object as T.Mesh).material
      for (const skin of Array.isArray(material) ? material : material ? [material] : []) {
        if (seen.has(skin)) continue
        seen.add(skin)
        for (const value of Object.values(skin)) {
          if (!(value instanceof T.Texture) || value.userData.tierSized || value.userData.nearbyDetail) continue
          const image = value.image
          if (typeof ImageBitmap === 'undefined' || !(image instanceof ImageBitmap) || !image.width || reusableBitmaps.has(image)) continue
          if (sentToCard(renderer, value)) image.close()
        }
      }
    } while (pending.length && performance.now() < until)
    if (!pending.length) nextPass = time + 6000
  }
}

export function fitTextures(scene: T.Object3D, limit = 512, safe = false, paintLimit = 192) {
  const materials = new Set<T.Material>()
  const scaled = new WeakMap<object, HTMLCanvasElement>()
  const seen = new Set<T.Texture>()
  scene.traverse(object => {
    const material = (object as T.Mesh).material
    for (const skin of Array.isArray(material) ? material : material ? [material] : []) {
      if (materials.has(skin)) continue
      materials.add(skin)
      if (safe && skin instanceof T.MeshStandardMaterial) {
        // Custom shaders still reference their samplers even on a phone.
        // Those that are fetched when seen take little room (sharp-pictures.ts), so they stay.
        if (skin.normalMap && !skin.normalMap.userData.inView) skin.normalMap = fallbackMap('normal')
        if (skin.roughnessMap && !skin.roughnessMap.userData.inView) skin.roughnessMap = fallbackMap('rough')
        skin.bumpMap = null
      }
      for (const value of Object.values(skin)) {
        if (!(value instanceof T.Texture) || seen.has(value) || value instanceof T.DataTexture) continue
        if ((value.userData.tierSized && limit > 512) || value.userData.keepSize || value.userData.nearbyDetail) continue
        seen.add(value)
        const image = value.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined
        if (!image || !('width' in image)) continue
        // On lighter launches, Keep file-backed portraits and baked light
        // at the normal phone resolution. Reuse one copy across texture clones.
        const canvas = image instanceof HTMLCanvasElement
        const cap = safe && canvas && !value.userData.repaint && value instanceof T.CanvasTexture ? Math.min(limit, paintLimit) : limit
        if (Math.max(image.width, image.height) <= cap) continue
        const cached = scaled.get(image)
        if (cached) {
          value.image = cached
          value.needsUpdate = true
          continue
        }
        const scale = cap / Math.max(image.width, image.height), small = document.createElement('canvas')
        small.width = Math.max(1, Math.round(image.width * scale))
        small.height = Math.max(1, Math.round(image.height * scale))
        const context = small.getContext('2d')
        if (!context) throw Error('Texture memory exhausted. Close other tabs and retry.')
        context.drawImage(image as CanvasImageSource, 0, 0, small.width, small.height)
        scaled.set(image, small)
        value.dispose()
        value.image = small
        value.needsUpdate = true
      }
    }
  })
  if (!making && limit <= 512 && typeof HTMLCanvasElement !== 'undefined') releaseStaticCanvases(seen)
}

// Release the drawing surface only after WebGL has copied every pixel.
// Shared sources, animated canvases and maps with late paint passes stay intact.
function releaseStaticCanvases(textures: Set<T.Texture>) {
  const owners = new Map<HTMLCanvasElement, T.Texture | null>()
  for (const texture of textures) {
    const image = texture.image
    if (image instanceof HTMLCanvasElement)
      owners.set(image, owners.has(image) ? null : texture)
  }
  for (const [image, texture] of owners) {
    if (!texture?.userData.staticCanvas || texture.onUpdate || texture.userData.repaint) continue
    texture.onUpdate = () => {
      texture.onUpdate = null
      if (texture.image !== image) return
      texture.userData.uploadedPixels = image.width * image.height
      image.width = image.height = 0
    }
  }
}
