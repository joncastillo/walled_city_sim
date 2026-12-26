import { squeezer } from './squeezed-picture'

// Fetches a picture and squeezes it with all its smaller sizes, away from the page's own thread, so no frame waits.
// sharp-pictures.ts asks. The answer has no levels where the graphics card does not know the format. These blocks
// cannot hold see-through points, so a painting that has some comes as it is, and a file gets no levels.
export type Level = { data: Uint8Array<ArrayBuffer>, width: number, height: number }
export type Order = { number: number, file: string | Blob, over: boolean }
export type Answer = { number: number, levels: Level[] | null, able: boolean, plain?: boolean }

let chip: ReturnType<typeof squeezer> | undefined
const post = (answer: Answer) =>
  (self as unknown as { postMessage(what: unknown, move: Transferable[]): void })
    .postMessage(answer, answer.levels?.map(one => one.data.buffer) ?? [])

// Mean see-through of small patches: one clear point in 200 still shows.
function clear(image: ImageBitmap) {
  const small = new OffscreenCanvas(64, 64), pen = small.getContext('2d', { willReadFrequently: true })!
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image, 0, 0, 64, 64)
  const { data } = pen.getImageData(0, 0, 64, 64)
  for (let i = 3; i < data.length; i += 4) if (data[i] < 254) return true
  return false
}

async function fetched(file: string) {
  const answer = await fetch(file)
  if (!answer.ok) throw Error(file + ' ' + answer.status)
  return answer.blob()
}
const points = (image: ImageBitmap) => {
  const pen = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })!
  pen.drawImage(image, 0, 0)
  return new Uint8Array(pen.getImageData(0, 0, image.width, image.height).data.buffer)
}

async function squeeze({ file, over }: Order) {
  const own = typeof file !== 'string', blob = own ? file : await fetched(file), levels: Level[] = []
  const usual: ImageBitmapOptions = { imageOrientation: over ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
  const whole = await createImageBitmap(blob, usual)
  try {
    const plain = clear(whole)
    if (plain && !own) return null
    // Sides are whole blocks of 4 points, and halve without a rest down to one block.
    let width = Math.max(4, Math.round(whole.width / 4) * 4), height = Math.max(4, Math.round(whole.height / 4) * 4)
    for (;;) {
      const wide = Math.ceil(width / 4) * 4, high = Math.ceil(height / 4) * 4
      const same = wide === whole.width && high === whole.height
      const image = same ? whole : await createImageBitmap(whole, { ...usual, imageOrientation: 'none',
        resizeWidth: wide, resizeHeight: high, resizeQuality: 'high' })
      levels.push({ data: plain ? points(image) : chip!.blocks(image), width: plain ? wide : width, height: plain ? high : height })
      if (!same) image.close()
      if (width <= 4 || height <= 4) return { levels, plain }
      width >>= 1
      height >>= 1
    }
  } finally { whole.close() }
}

// One at a time, so that no more than one picture is open.
let line = Promise.resolve()
addEventListener('message', ({ data }: MessageEvent<Order>) => {
  line = line.then(async () => {
    if (chip === undefined) try { chip = squeezer() } catch { chip = null }
    let made: { levels: Level[], plain: boolean } | null = null
    if (chip) try { made = await squeeze(data) } catch { /* The small picture stays. */ }
    post({ number: data.number, levels: made?.levels ?? null, plain: made?.plain, able: !!chip })
  })
})
