import type * as T from 'three'
import { brightest } from './look.ts'

// Saves the pictures behind the game's textures as PNG files, once each. A file is named after its contents, so the
// same picture keeps its name from one export to the next and chunks can share it.
export type Save = (name: string, bytes: Uint8Array) => Promise<void>

const numbers = new Map<unknown, number>()
// A number for the picture behind a map. Maps that only place the same picture differently share it.
export function pictureId(map: T.Texture) {
  const picture = map.source ?? map
  if (!numbers.has(picture)) numbers.set(picture, numbers.size)
  return numbers.get(picture)!
}

const RGBA = 1023, RED = 1028, BYTES = 1009
type Any = Record<string, any>

// Draws a picture the way the browser holds it. Returns nothing for a kind that cannot be read, such as a packed one.
function draw(map: T.Texture, kind: PictureKind) {
  const image = map.image as Any | undefined
  if (!image?.width || !image.height || (map as Any).isCompressedTexture) return
  const canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext('2d')!
  if (!(map as Any).isDataTexture) pen.drawImage(image as CanvasImageSource, 0, 0)
  else if (map.format === RGBA && map.type === BYTES)
    pen.putImageData(new ImageData(new Uint8ClampedArray(image.data.buffer, image.data.byteOffset, image.data.length), image.width), 0, 0)
  else if (kind === 'basin' && map.format === RED && map.type === BYTES) {
    const rgba = pen.createImageData(image.width, image.height)
    for (let i = 0; i < image.data.length; i++) {
      rgba.data[i * 4] = image.data[i]
      rgba.data[i * 4 + 3] = 255
    }
    pen.putImageData(rgba, 0, 0)
  } else return
  return canvas
}

// Turns a shade kept in red into a grey picture, as sRGB like every colour picture. The limits are the shader's.
export function greyShade(pixels: Uint8ClampedArray) {
  for (let i = 0; i < pixels.length; i += 4) {
    const shade = Math.min(brightest, Math.max(.45, pixels[i] / 255 * 1.992)) / brightest
    const grey = shade <= .0031308 ? shade * 12.92 : 1.055 * shade ** (1 / 2.4) - .055
    pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.round(grey * 255)
  }
}

export const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('')
// Three samples the green channel of an alpha map. The alley reflector uses a red basin map and a smooth edge.
export function opacityPicture(pixels: Uint8ClampedArray, basin: boolean) {
  for (let i = 0; i < pixels.length; i += 4) {
    const level = Math.max(0, Math.min(1, (pixels[i] / 255 - .545) / (.60 - .545)))
    const pool = level * level * (3 - 2 * level)
    pixels[i + 3] = basin ? Math.round(255 * pool * (.6 + .4 * pool)) : pixels[i + 1]
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 255
  }
}

const files = new Map<string, Promise<string | undefined>>(), saved = new Set<string>()
// Match the cement shader's linear luminance, keeping the original picture resolution.
function greyCement(pixels: Uint8ClampedArray) {
  const linear = (byte: number) => {
    const srgb = byte / 255
    return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4
  }
  for (let i = 0; i < pixels.length; i += 4) {
    const light = .31 * linear(pixels[i]) + .57 * linear(pixels[i + 1]) + .12 * linear(pixels[i + 2])
    const grey = light <= .0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - .055
    pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.round(255 * grey)
  }
}
export type PictureKind = 'plain' | 'shade' | 'alpha' | 'basin' | 'cement'

// The file name of a map's picture under pictures/, saving it first if this is its first use.
export function pictureFile(map: T.Texture, save: Save, kind: PictureKind = 'plain') {
  const id = pictureId(map) + kind
  if (!files.has(id)) files.set(id, (async () => {
    const canvas = draw(map, kind)
    if (!canvas) return
    if (kind !== 'plain') {
      const pen = canvas.getContext('2d')!, all = pen.getImageData(0, 0, canvas.width, canvas.height)
      if (kind === 'shade') greyShade(all.data)
      else if (kind === 'cement') greyCement(all.data)
      else opacityPicture(all.data, kind === 'basin')
      pen.putImageData(all, 0, 0)
    }
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
    const name = hex(await crypto.subtle.digest('SHA-1', bytes)).slice(0, 20) + '.png'
    if (!saved.has(name)) {
      saved.add(name)
      await save('pictures/' + name, bytes)
    }
    return name
  })())
  return files.get(id)!
}
