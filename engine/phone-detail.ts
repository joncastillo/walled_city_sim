// Near pictures can go beyond the phone pack. Keep the smaller source until it is
// safe to swap it back, so turning round never replaces a finished sign with a dot.
export const detailBudget = (ultra: boolean) => (ultra ? 192 : 64) * 1024 * 1024
export const detailLimit = (ultra: boolean, colour: boolean) => (ultra ? 2048 : 1024) / (colour ? 1 : 2)

// Allow for a decoded copy, RGBA on the card and its mip chain. This estimate is
// only for the extra detail. Scene streaming has its own memory budget.
export const detailBytes = (image: { width: number, height: number }) => image.width * image.height * 10

export class NearbyDetail<P, S> {
  private entries = new Map<P, { base: S, bytes: number, seen: number, distance: number }>()
  used = 0

  has(picture: P) { return this.entries.has(picture) }
  base(picture: P) { return this.entries.get(picture)?.base }

  touch(picture: P, distance: number, now: number) {
    const item = this.entries.get(picture)
    if (!item) return false
    // Many surfaces can use one picture. The nearest sets its priority in a pass.
    item.distance = now === item.seen ? Math.min(distance, item.distance) : distance
    item.seen = now
    return true
  }

  release(picture: P) {
    const item = this.entries.get(picture)
    if (!item) return
    this.entries.delete(picture)
    this.used -= item.bytes
    return item.base
  }

  keep(picture: P, base: S, bytes: number, distance: number, now: number, budget: number, restore: (p: P, s: S) => void) {
    if (bytes > budget) return false
    const added = bytes - (this.entries.get(picture)?.bytes ?? 0)
    if (this.used + added > budget) {
      // Give recently seen signs time to survive a quick turn. Prefer a much
      // closer surface over a distant one even when both are still visible.
      const candidates = [...this.entries].filter(([key, item]) => key !== picture && (now - item.seen > 6000 || item.distance > distance + 2))
        .sort(([, a], [, b]) => a.seen - b.seen || b.distance - a.distance)
      let space = budget - this.used
      let count = 0
      while (count < candidates.length && space < added) space += candidates[count++][1].bytes
      if (space < added) return false
      for (let i = 0; i < count; i++) {
        const [key, item] = candidates[i]
        this.release(key)
        restore(key, item.base)
      }
    }
    this.entries.set(picture, { base, bytes, seen: now, distance })
    this.used += added
    return true
  }
}

// ImageBitmap keeps alpha and normal channels intact without requiring a GPU
// compression extension. WebGL cannot flip these bitmaps during upload.
export async function detailBitmap(blob: Blob, over: boolean, limit: number) {
  const options: ImageBitmapOptions = { imageOrientation: over ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
  const image = await createImageBitmap(blob, options)
  const scale = limit / Math.max(image.width, image.height)
  if (scale >= 1) return image
  try {
    return await createImageBitmap(image, {
      premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeQuality: 'high',
      resizeWidth: Math.max(1, Math.round(image.width * scale)), resizeHeight: Math.max(1, Math.round(image.height * scale)),
    })
  } finally { image.close() }
}
