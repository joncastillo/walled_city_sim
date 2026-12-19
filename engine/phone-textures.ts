import * as T from 'three'

// Cap textures after construction. File-backed maps are sized before download, except the portrait
// maps baked into the people model, which stay 1024 on Low and so are capped here too.
// After the first frame the GPU holds its own copy of each decoded file. Close the bitmap copy on phones
// so the page does not keep both. Portrait maps and anything drawn into other canvases stay.
export function releaseBitmaps(scene: T.Scene, renderer: T.WebGLRenderer) {
  const seen = new Set<T.Texture>()
  scene.traverse(object => {
    const material = (object as T.Mesh).material
    for (const skin of Array.isArray(material) ? material : material ? [material] : [])
      for (const value of Object.values(skin)) {
        if (!(value instanceof T.Texture) || seen.has(value)) continue
        seen.add(value)
        const image = value.image as unknown
        const uploaded = (renderer.properties.get(value) as { __version?: number }).__version === value.version
        if (value.userData.tierSized || !uploaded || value instanceof T.DataTexture) continue
        if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) {
          image.close()
          value.userData.released = true
        }
      }
  })
}

export function fitTextures(scene: T.Scene, limit = 512) {
  const seen = new Set<T.Texture>()
  scene.traverse(object => {
    const material = (object as T.Mesh).material
    for (const skin of Array.isArray(material) ? material : material ? [material] : [])
      for (const value of Object.values(skin)) {
        if (!(value instanceof T.Texture) || seen.has(value) || (value.userData.tierSized && limit > 512) || value instanceof T.DataTexture) continue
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
