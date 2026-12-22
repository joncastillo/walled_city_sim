import * as T from 'three'
import { lightGraphics, paintLimit } from '../engine/quality'

export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repaint = false) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  draw(surface.getContext('2d')!)
  // Release the large drawing surface immediately on mobile.
  // Some maps still need their original coordinates for a second paint pass.
  let image = surface
  if (lightGraphics && !repaint && Math.max(w, h) > paintLimit) {
    const scale = paintLimit / Math.max(w, h)
    image = document.createElement('canvas')
    image.width = Math.max(1, Math.round(w * scale))
    image.height = Math.max(1, Math.round(h * scale))
    image.getContext('2d')!.drawImage(surface, 0, 0, image.width, image.height)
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
