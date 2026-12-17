import * as T from 'three'

export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  draw(surface.getContext('2d')!)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
