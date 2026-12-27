import * as T from 'three'
import { pictureAddress } from '../view-pictures'

// Reads the points of a picture back and gives it a name by them, when the files are made.
type Image = { data?: T.TypedArray, width: number, height: number } | HTMLCanvasElement
const names = new WeakMap<T.Source, string>()

const drawn = (image: Image) => {
  const canvas = new OffscreenCanvas(image.width, image.height), context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image as HTMLCanvasElement, 0, 0)
  return { canvas, context }
}

export async function pictureName(source: T.Source) {
  let name = names.get(source)
  if (!name) {
    const image = source.data as Image, { width, height } = image
    const points = 'data' in image && image.data
      ? new Uint8Array(image.data.buffer as ArrayBuffer, image.data.byteOffset, image.data.byteLength)
      : drawn(image).context.getImageData(0, 0, width, height).data
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', points as BufferSource))
    name = width + 'x' + height + '-' + Array.from(sum.subarray(0, 12), one => one.toString(16).padStart(2, '0')).join('')
    names.set(source, name)
  }
  return name
}

// A picture as a small file, or nothing for one that a file cannot hold: other than four bytes a point, or see-through
// numbers, which a canvas would change.
export async function pressed(source: T.Source, quality: number | 'lossless') {
  const image = source.data as Image, { width, height } = image
  const options = quality === 'lossless' ? { type: 'image/png' } : { type: 'image/webp', quality }
  if (!('data' in image && image.data)) return drawn(image).canvas.convertToBlob(options)
  const { data } = image
  if (!(data instanceof Uint8Array || data instanceof Uint8ClampedArray) || data.length !== width * height * 4) return
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return
  const canvas = new OffscreenCanvas(width, height)
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0)
  return canvas.convertToBlob(options)
}

export async function previewPicture(file: Blob, limit: number) {
  const image = await createImageBitmap(file)
  try {
    const factor = limit / Math.max(image.width, image.height)
    const side = (length: number) => Math.max(1, Math.round(length * factor))
    const canvas = new OffscreenCanvas(side(image.width), side(image.height))
    const context = canvas.getContext('2d')!
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await canvas.convertToBlob({ type: 'image/png' })
  } finally { image.close() }
}

// Does something for each of a list, several at a time: reading points back mostly waits.
export async function several<One>(list: One[], work: (one: One, number: number) => Promise<void>) {
  let next = 0
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (next < list.length) {
      const number = next++
      await work(list[number], number)
    }
  }))
}

// Every picture that was painted twice becomes one.
export async function samePictures(materials: Iterable<T.Material>) {
  // Those that are fetched when seen are still tiny copies here, and go by their address.
  const maps = new Set<T.Texture>()
  for (const material of materials) for (const value of Object.values(material))
    if (value instanceof T.Texture && !value.isRenderTargetTexture && !pictureAddress(value) && value.image?.width) maps.add(value)
  const sources = [...new Set([...maps].map(map => map.source))], first = new Map<string, T.Source>()
  await several(sources, async source => { await pictureName(source) })
  for (const map of maps) {
    const name = names.get(map.source)!
    if (!first.has(name)) first.set(name, map.source)
    map.source = first.get(name)!
  }
  return { painted: sources.length, different: first.size }
}

// A picture as a few rough colours, in linear light. Nothing for a picture of numbers that a canvas cannot take.
const colours = new WeakMap<T.Source, { size: number, list: Float32Array } | null>()
export function pictureColours(map: T.Texture, rough = 16) {
  let found = colours.get(map.source)
  if (found !== undefined) return found
  const image = map.source.data as Image | null
  found = null
  if (image?.width && !('data' in image && image.data)) {
    const canvas = new OffscreenCanvas(rough, rough), context = canvas.getContext('2d', { willReadFrequently: true })!
    context.imageSmoothingQuality = 'high'
    context.drawImage(image as HTMLCanvasElement, 0, 0, rough, rough)
    const { data } = context.getImageData(0, 0, rough, rough), list = new Float32Array(rough * rough * 3), one = new T.Color()
    for (let i = 0; i < rough * rough; i++) {
      const [r, g, b] = data.subarray(i * 4, i * 4 + 3)
      one.setRGB(r / 255, g / 255, b / 255, map.colorSpace).toArray(list, i * 3)
    }
    found = { size: rough, list }
  }
  colours.set(map.source, found)
  return found
}
