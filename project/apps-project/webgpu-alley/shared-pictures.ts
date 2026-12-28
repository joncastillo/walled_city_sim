import type * as T from 'three'
import type { GLTFLoaderPlugin, GLTFParser } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Lets chunks share the pictures they name. Left alone, each chunk fetches and keeps its own copy of every picture, all
// at the same time, and the browser then fails some of them. A picture that fails is tried again.
const kept = new Map<string, Promise<T.Texture | null>>()
const atOnce = 16, tries = 4
let busy = 0, missed = 0
const waiting: (() => void)[] = []

async function inTurn<V>(work: () => Promise<V>) {
  if (busy >= atOnce) await new Promise<void>(go => waiting.push(go))
  else busy++
  try {
    return await work()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else busy--
  }
}

type Texture = { source: number, sampler?: number }

export function sharedPictures(parser: GLTFParser): GLTFLoaderPlugin {
  const { textures, images, samplers } = parser.json as { textures?: Texture[], images?: { uri?: string }[], samplers?: object[] }
  async function fetchPicture(index: number, source: number) {
    for (let i = 0; i < tries; i++) {
      // The parser remembers a picture that failed, so it has to forget it first.
      delete (parser as unknown as { sourceCache: Record<number, unknown> }).sourceCache[source]
      const cache = (parser as unknown as { textureCache: Record<string, unknown> }).textureCache
      for (const key of Object.keys(cache)) if (key.startsWith(source + ':') || key.startsWith(images![source].uri + ':')) delete cache[key]
      const made = await inTurn(() => parser.loadTextureImage(index, source, parser.textureLoader) as Promise<T.Texture | null>)
      if (made) return made
      await new Promise(done => setTimeout(done, 300 * (i + 1)))
    }
    missed++
    return null
  }
  return {
    name: 'shared_pictures',
    loadTexture(index: number) {
      const { source, sampler } = textures![index], uri = images?.[source]?.uri
      if (!uri) return null
      const key = uri + JSON.stringify(sampler === undefined ? {} : samplers![sampler])
      if (!kept.has(key)) kept.set(key, fetchPicture(index, source))
      return kept.get(key) as Promise<T.Texture>
    },
  }
}

export const pictureCount = () => ({ pictures: kept.size, missed })
