import type * as T from 'three'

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

const RGBA = 1023, BYTES = 1009
type Any = Record<string, any>

// Draws a picture the way the browser holds it. Returns nothing for a kind that cannot be read, such as a packed one.
function draw(map: T.Texture) {
  const image = map.image as Any | undefined
  if (!image?.width || !image.height || (map as Any).isCompressedTexture) return
  const canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext('2d')!
  if (!(map as Any).isDataTexture) pen.drawImage(image as CanvasImageSource, 0, 0)
  else if (map.format === RGBA && map.type === BYTES)
    pen.putImageData(new ImageData(new Uint8ClampedArray(image.data.buffer, image.data.byteOffset, image.data.length), image.width), 0, 0)
  else return
  return canvas
}

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('')
const files = new Map<number, Promise<string | undefined>>(), saved = new Set<string>()

// The file name of a map's picture under pictures/, saving it first if this is its first use.
export function pictureFile(map: T.Texture, save: Save) {
  const id = pictureId(map)
  if (!files.has(id)) files.set(id, (async () => {
    const canvas = draw(map)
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
