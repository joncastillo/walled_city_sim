import type { Texture } from 'three'

// A chunk has one set of surface UVs. Never stamp relief from a different part of a picture over the colour.
// A vertical flip is handled when writing the normal picture.
export function alignedHeight(height: Texture, lead?: Texture) {
  if (height.channel !== 0 || 'isCompressedTexture' in height) return false
  if (!lead || lead === height) return true
  if (height.matrixAutoUpdate) height.updateMatrix()
  if (lead.matrixAutoUpdate) lead.updateMatrix()
  return lead.channel === 0 && height.matrix.equals(lead.matrix)
}

const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const value = i / 255
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
})
const plain = Float32Array.from({ length: 256 }, (_, i) => i / 255)

// Three measures changes of red over one screen pixel. Bake the same forward differences over one texel
// for glTF. The scale stays on the material so a single normal picture can serve different bump strengths.
// glTF normals point up in green. The Unreal material already inverts green for its tangent frame.
export function heightNormals(pixels: Uint8ClampedArray, width: number, height: number,
  map: Pick<Texture, 'colorSpace' | 'wrapS' | 'wrapT'>, flip: boolean) {
  const levels = map.colorSpace === 'srgb' ? linear : plain
  const red = new Uint8Array(width * height)
  for (let i = 0; i < red.length; i++) red[i] = pixels[i * 4]
  // Only RepeatWrapping crosses the seam. At a mirrored or clamped edge the next texel is the same one.
  const repeatX = map.wrapS === 1000, repeatY = map.wrapT === 1000
  const row = (y: number) => (flip ? height - 1 - y : y) * width
  for (let y = 0; y < height; y++) {
    const at = row(y), above = row(y ? y - 1 : repeatY ? height - 1 : 0)
    for (let x = 0; x < width; x++) {
      const right = x + 1 < width ? x + 1 : repeatX ? 0 : x
      const value = levels[red[at + x]]
      const dx = value - levels[red[at + right]], dy = value - levels[red[above + x]]
      const scale = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * width + x) * 4
      pixels[i] = 127.5 + dx * scale
      pixels[i + 1] = 127.5 + dy * scale
      pixels[i + 2] = 127.5 + scale
      pixels[i + 3] = 255
    }
  }
}
