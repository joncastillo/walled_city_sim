import { ImageLoader, TextureLoader } from 'three'

// A new deployment can briefly return a missing file at one edge.
// Refresh just that URL, with a bounded wait. Keep the original image quality.
async function load<T>(file: string, loader: { loadAsync(url: string): Promise<T> }) {
  let url = file
  for (const delay of [350, 1200]) {
    try { return await loader.loadAsync(url) } catch (error) {
      const fresh = new URL(file, location.href)
      if (fresh.origin !== location.origin || !/^https?:$/.test(fresh.protocol)) throw error
      await new Promise(resolve => setTimeout(resolve, delay))
      fresh.searchParams.set('image-retry', Date.now().toString(36))
      url = fresh.href
    }
  }
  return loader.loadAsync(url)
}

export const sceneImage = (file: string) => load(file, new ImageLoader())
export const sceneTexture = (file: string) => load(file, new TextureLoader())
