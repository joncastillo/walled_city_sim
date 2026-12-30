import type * as T from 'three'
import { brightest, leadMap, type Look } from './look.ts'
import { heightNormals } from './height.ts'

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
function draw(map: T.Texture, kind: PictureKind | 'height') {
  const image = map.image as Any | undefined
  if (!image?.width || !image.height || (map as Any).isCompressedTexture) return
  const canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext('2d')!
  if (!(map as Any).isDataTexture) pen.drawImage(image as CanvasImageSource, 0, 0)
  else if (map.format === RGBA && map.type === BYTES)
    pen.putImageData(new ImageData(new Uint8ClampedArray(image.data.buffer, image.data.byteOffset, image.data.length), image.width), 0, 0)
  else if ((kind === 'basin' || kind === 'height') && map.format === RED && map.type === BYTES) {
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
// The cloth shader multiplies linear colour by .56 + .56 * red. A factor of 1.12 lives on the material.
// The net's green channel stores how much of a pixel is thread, including partial coverage at its edge.
export function gauzePicture(pixels: Uint8ClampedArray) {
  for (let i = 0; i < pixels.length; i += 4) {
    const shade = .5 + .5 * pixels[i] / 255
    pixels[i + 3] = pixels[i + 1]
    pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.round(255 * (1.055 * shade ** (1 / 2.4) - .055))
  }
}

// A multiply decal leaves the receiver unchanged wherever its texture is white.
export function multiplyPicture(pixels: Uint8ClampedArray, srgb: boolean) {
  const linear = (value: number) => !srgb ? value : value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  for (let i = 0; i < pixels.length; i += 4) {
    const transmission = .2126 * linear(pixels[i] / 255) + .7152 * linear(pixels[i + 1] / 255) + .0722 * linear(pixels[i + 2] / 255)
    pixels[i + 3] = Math.round(pixels[i + 3] * (1 - transmission))
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 0
  }
}

export type PictureKind = 'plain' | 'shade' | 'alpha' | 'basin' | 'cement' | 'gauze' | 'multiply'

// Save the same encoded pixels once even when several materials share a pair of maps.
function savePicture(id: string, save: Save, make: () => OffscreenCanvas | undefined) {
  if (!files.has(id)) files.set(id, (async () => {
    const canvas = make()
    if (!canvas) return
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

export function normalFile(look: Look, save: Save) {
  const { normal, bump } = look.maps
  if (normal) return pictureFile(normal, save)
  if (!bump) return
  const flip = bump.flipY !== leadMap(look)!.flipY
  const key = [pictureId(bump), bump.colorSpace, bump.wrapS, bump.wrapT, flip]
  return savePicture('height' + JSON.stringify(key), save, () => {
    const canvas = draw(bump, 'height')
    if (!canvas) return
    const pen = canvas.getContext('2d')!, image = pen.getImageData(0, 0, canvas.width, canvas.height)
    heightNormals(image.data, canvas.width, canvas.height, bump, flip)
    pen.putImageData(image, 0, 0)
    return canvas
  })
}

// The file name of a map's picture under pictures/, saving it first if this is its first use.
export function pictureFile(map: T.Texture, save: Save, kind: PictureKind = 'plain') {
  return savePicture(pictureId(map) + kind, save, () => {
    const canvas = draw(map, kind)
    if (!canvas) return
    if (kind !== 'plain') {
      const pen = canvas.getContext('2d')!, all = pen.getImageData(0, 0, canvas.width, canvas.height)
      if (kind === 'shade') greyShade(all.data)
      else if (kind === 'cement') greyCement(all.data)
      else if (kind === 'gauze') gauzePicture(all.data)
      else if (kind === 'multiply') multiplyPicture(all.data, map.colorSpace === 'srgb')
      else opacityPicture(all.data, kind === 'basin')
      pen.putImageData(all, 0, 0)
    }
    return canvas
  })
}

// The two maps multiply separate factors. White means "keep the factor" when one of the maps is absent.
export function surfaceChannels(out: Uint8ClampedArray, rough?: Uint8ClampedArray, metal?: Uint8ClampedArray) {
  for (let i = 0; i < out.length; i += 4) {
    out[i] = out[i + 3] = 255
    out[i + 1] = rough?.[i + 1] ?? 255
    out[i + 2] = metal?.[i + 2] ?? 255
  }
}

// glTF shares one picture between roughness and metalness. Reuse it where possible. Otherwise keep the larger
// resolution along each axis and line up the two pictures with the exported UVs.
export function surfaceFile(look: Look, save: Save) {
  const { rough, metal } = look.maps, lead = leadMap(look)
  if (!lead || (!rough && !metal)) return
  const source = (map?: T.Texture) => map && [pictureId(map), map.flipY !== lead.flipY]
  const same = rough && metal && pictureId(rough) === pictureId(metal) && rough.flipY === metal.flipY
  if (rough && rough.flipY === lead.flipY && (same || (!metal && !look.metalness))) return pictureFile(rough, save)
  if (metal && metal.flipY === lead.flipY && !rough && !look.roughness) return pictureFile(metal, save)
  return savePicture('surface' + JSON.stringify([source(rough), source(metal)]), save, () => {
    const a = rough && draw(rough, 'plain'), b = metal && draw(metal, 'plain')
    if (!a && !b) return
    const width = Math.max(a?.width ?? 0, b?.width ?? 0), height = Math.max(a?.height ?? 0, b?.height ?? 0)
    const canvas = new OffscreenCanvas(width, height), pen = canvas.getContext('2d')!
    function read(image?: OffscreenCanvas, flip = false) {
      if (!image) return
      pen.save()
      pen.globalCompositeOperation = 'copy'
      if (flip) { pen.translate(0, height); pen.scale(1, -1) }
      pen.drawImage(image, 0, 0, width, height)
      pen.restore()
      return pen.getImageData(0, 0, width, height)
    }
    const green = read(a, rough?.flipY !== lead.flipY), blue = read(b, metal?.flipY !== lead.flipY)
    const pixels = (green ?? blue)!
    surfaceChannels(pixels.data, green?.data, blue?.data)
    pen.putImageData(pixels, 0, 0)
    return canvas
  })
}
