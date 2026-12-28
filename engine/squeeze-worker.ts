import { squeezer } from './squeezed-picture'

// Fetches a picture and squeezes it with all its smaller sizes, away from the page's own thread, so no frame waits.
// sharp-pictures.ts asks. The answer has no levels where the graphics card does not know the format or draws it wrong. These blocks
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
  const pen = clean(64, 64)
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
// One sheet for all, as the browser is slow to clear up canvases.
let sheet: OffscreenCanvasRenderingContext2D | undefined
function clean(wide: number, high: number) {
  sheet ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!
  sheet.canvas.width = wide
  sheet.canvas.height = high
  return sheet
}
const points = (image: ImageBitmap) => {
  const pen = clean(image.width, image.height)
  pen.drawImage(image, 0, 0)
  return new Uint8Array(pen.getImageData(0, 0, image.width, image.height).data.buffer)
}

// Points as they are take eight times the room of blocks, so a see-through painting gets this many at most. The chalked
// words on the road have 512 x 142.
const mostPlain = 80000

async function squeeze({ file, over }: Order) {
  const own = typeof file !== 'string', blob = own ? file : await fetched(file), levels: Level[] = []
  const usual: ImageBitmapOptions = { imageOrientation: over ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
  const whole = await createImageBitmap(blob, usual)
  try {
    const plain = clear(whole)
    if (plain && !own) return null
    // Sides are whole blocks of 4 points, and halve without a rest down to one block.
    const part = plain ? Math.min(1, Math.sqrt(mostPlain / (whole.width * whole.height))) : 1
    const side = (long: number) => Math.max(4, Math.round(long * part / 4) * 4)
    let width = side(whole.width), height = side(whole.height)
    for (;;) {
      // Plain points need no whole blocks, and a card refuses a size that is not exactly half of the one before.
      const whole4 = (long: number) => plain ? long : Math.ceil(long / 4) * 4, wide = whole4(width), high = whole4(height)
      const same = wide === whole.width && high === whole.height
      const image = same ? whole : await createImageBitmap(whole, { ...usual, imageOrientation: 'none',
        resizeWidth: wide, resizeHeight: high, resizeQuality: 'high' })
      levels.push({ data: plain ? points(image) : chip!.blocks(image), width, height })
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
