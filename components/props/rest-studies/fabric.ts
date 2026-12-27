import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Woven cloth: a base colour under warp, weft and blotches, with an optional printed motif.
export function fabric(color: string, seed: number, print?: (c: CanvasRenderingContext2D, r: () => number) => void, grain = 1500) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    print?.(c, r)
    for (let i = 0; i < grain; i++) {
      c.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'
      c.fillRect(r() * 256, r() * 256, r() < .5 ? 1 : 9, r() < .5 ? 9 : 1)
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 256, y = r() * 256, g = c.createRadialGradient(x, y, 2, x, y, 20 + r() * 40)
      g.addColorStop(0, 'rgba(60,40,20,.16)')
      g.addColorStop(1, 'rgba(60,40,20,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }
  }) })
}
