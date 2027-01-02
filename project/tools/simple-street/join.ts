import type { bakePiece } from './bake'

// Puts the pictures of all pieces on one large picture, and their corners in one list.
export type Baked = Awaited<ReturnType<typeof bakePiece>>
// Some phones take no picture longer than this on any side.
const wide = 8192
// Rows of them, the tallest first.
export function rows(sizes: [number, number][]) {
  const order = [...sizes.keys()].sort((a, b) => sizes[b][1] - sizes[a][1]), places: [number, number][] = []
  let x = 0, y = 0, row = 0
  for (const i of order) {
    if (x + sizes[i][0] > wide) { x = 0; y += row; row = 0 }
    row ||= sizes[i][1]
    places[i] = [x, y]
    x += sizes[i][0]
  }
  if (y + row > wide) throw Error('The simple street needs a picture ' + (y + row) + ' points high')
  return { places, wide, high: y + row }
}

const bytes = (text: string) => Uint8ClampedArray.from(atob(text), one => one.charCodeAt(0))
let colours: OffscreenCanvas, glow: OffscreenCanvas
export function startJoin(high: number) {
  colours = new OffscreenCanvas(wide, high)
  glow = new OffscreenCanvas(wide, high)
  for (const canvas of [colours, glow]) canvas.getContext('2d')!.fillRect(0, 0, wide, high)
}
export function join(one: Baked, x: number, y: number) {
  for (const [canvas, text] of [[colours, one.colours!], [glow, one.glow!]] as const)
    canvas.getContext('2d')!.putImageData(new ImageData(bytes(text), one.wide, one.high), x, y)
}
// Each picture as strips, so that a phone never holds all of it in full.
const strip = 512
export async function joined() {
  const cut = async (canvas: OffscreenCanvas, y: number, quality: number) => {
    const part = new OffscreenCanvas(wide, Math.min(strip, canvas.height - y))
    part.getContext('2d')!.drawImage(canvas, 0, -y)
    const blob = await part.convertToBlob({ type: 'image/webp', quality })
    return new Promise<string>(resolve => {
      const reader = new FileReader()
      reader.onload = () => resolve((reader.result as string).split(',')[1])
      reader.readAsDataURL(blob)
    })
  }
  const starts = Array.from({ length: Math.ceil(colours.height / strip) }, (_, i) => i * strip)
  return { colours: await Promise.all(starts.map(y => cut(colours, y, .8))), glow: await Promise.all(starts.map(y => cut(glow, y, .92))) }
}
Object.assign(window, { rows, startJoin, join, joined })
