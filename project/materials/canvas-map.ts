import * as T from 'three'
import { lightGraphics, paintLimit } from '../../engine/quality'

// On lighter graphics the processor paints, not the graphics card. A card is handed the strokes of a whole street
// at once, about 950,000 for the lane alone, and its waiting list grew to 12 GB on the phone profile (2026-12-25).
const brush = (surface: HTMLCanvasElement) => surface.getContext('2d', lightGraphics ? { willReadFrequently: true } : undefined)!

// `limit` is the longest side kept on lighter graphics; a sheet that holds many pictures needs more than one does.
export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repaint = false, limit = paintLimit) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  draw(brush(surface))
  // Release the large drawing surface immediately on mobile.
  // Some maps still need their original coordinates for a second paint pass.
  let image = surface
  if (lightGraphics && !repaint && Math.max(w, h) > limit) {
    const scale = limit / Math.max(w, h)
    image = document.createElement('canvas')
    image.width = Math.max(1, Math.round(w * scale))
    image.height = Math.max(1, Math.round(h * scale))
    brush(image).drawImage(surface, 0, 0, image.width, image.height)
    surface.width = surface.height = 0
  }
  const map = new T.CanvasTexture(image)
  if (repaint) map.userData.repaint = true
  else map.userData.staticCanvas = true
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
