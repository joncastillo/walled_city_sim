import type { SharedCost } from '../area-memory.ts'
import type { Contents } from './format.ts'

// make.ts charges a desktop file once per ready picture. The renderer shares by
// the loader's actual texture key, including tier, orientation and sampler settings.
// Keep embedded data and pictures with unknown costs in the original estimate.
export function sharedPictures({ pictures, textures }: Pick<Contents, 'pictures' | 'textures'>,
  names: readonly string[], limit: number): SharedCost | undefined {
  let included = 0
  const sizes = pictures.map(one => {
    if (!('ready' in one)) return 0
    const [w, h] = one.size
    const size = w * h * Math.min(1, limit / Math.max(w, h)) ** 2 * 4 / 2 ** 20
    included += size
    return size
  })
  if (!included) return
  const unique = new Map<string, number>()
  for (let i = 0; i < textures.length; i++) {
    const size = sizes[textures[i].picture]
    if (size) unique.set(names[i], size)
  }
  return { included, textures: unique }
}
