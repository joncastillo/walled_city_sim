import * as T from 'three'

// Safari restarts a page that holds too many large textures, so phones get none over 512 pixels.
export function fitTextures(scene: T.Scene, limit = 512) {
  if (!matchMedia('(pointer:coarse)').matches) return
  const seen = new Set<T.Texture>()
  scene.traverse(object => {
    const material = (object as T.Mesh).material
    for (const skin of Array.isArray(material) ? material : material ? [material] : [])
      for (const value of Object.values(skin)) {
        if (!(value instanceof T.Texture) || seen.has(value) || value instanceof T.DataTexture) continue
        seen.add(value)
        const image = value.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined
        if (!image || !('width' in image) || Math.max(image.width, image.height) <= limit) continue
        const scale = limit / Math.max(image.width, image.height), small = document.createElement('canvas')
        small.width = Math.max(1, Math.round(image.width * scale))
        small.height = Math.max(1, Math.round(image.height * scale))
        small.getContext('2d')!.drawImage(image as CanvasImageSource, 0, 0, small.width, small.height)
        value.dispose()
        value.image = small
        value.needsUpdate = true
      }
  })
}
