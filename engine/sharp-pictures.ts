import type * as T from 'three'
import { textureTiers } from './quality'
import type { Answer, Level, Order } from './squeeze-worker'

// Sharper pictures for a phone in about the same memory. A surface near the player gets the picture of a computer on Mid,
// squeezed into blocks that the graphics card draws from (squeezed-picture.ts): 768 points a side take 0.4 MB with their
// smaller sizes, and the 256 of the phone's own picture take 0.3 MB as they are.
let worker: Worker | null = null, able = true, count = 0
const waiting = new Map<number, (levels: Level[] | null) => void>()

// Its address, for a picture that has a sharper file.
export function sharperFile(key: string) {
  const sizes = textureTiers()[key], file = sizes?.mid ?? sizes?.sharp
  return able && file ? (import.meta.env.DEV ? '/.local/texture-tiers/' : '/tiers/') + file : undefined
}

export function sharpLevels(file: string, over: boolean) {
  if (!worker) {
    worker = new Worker(new URL('./squeeze-worker.ts', import.meta.url), { type: 'module' })
    const all = () => { for (const tell of waiting.values()) tell(null); waiting.clear() }
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      able = data.able
      waiting.get(data.number)?.(data.levels)
      waiting.delete(data.number)
    }
    worker.onerror = () => { able = false; all() }
  }
  const number = count++, order: Order = { number, file: new URL(file, location.href).href, over }
  return new Promise<Level[] | null>(resolve => {
    waiting.set(number, resolve)
    worker!.postMessage(order)
  })
}

// Turns a usual texture into a squeezed one, or back. The caller has let go of its old place on the card.
const usual = new WeakMap<T.Texture, { format: T.AnyPixelFormat, flipY: boolean, generateMipmaps: boolean }>()
const squeezedFormat = 37492 // RGB_ETC2_Format
type Kind = T.Texture & { isCompressedTexture?: boolean }
export function wearLevels(map: T.Texture, levels: Level[] | null) {
  const own = map as Kind
  if (levels) {
    if (!usual.has(map)) usual.set(map, { format: map.format, flipY: map.flipY, generateMipmaps: map.generateMipmaps })
    own.isCompressedTexture = true
    // The blocks cannot be turned over, so they were made that way.
    Object.assign(map, { format: squeezedFormat, flipY: false, generateMipmaps: false, mipmaps: levels })
  } else if (usual.has(map)) {
    own.isCompressedTexture = false
    Object.assign(map, usual.get(map), { mipmaps: [] })
    usual.delete(map)
  }
}
export const turnedOver = (map: T.Texture) => usual.get(map)?.flipY ?? map.flipY
