import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Dirt collects against the retaining lip. Use the same runoff on the print and in the reflection.
function deposits(c: CanvasRenderingContext2D, roughness: boolean) {
  const r = random(106)
  const dirt = roughness ? '235,235,235' : '83,59,29'
  for (const [x, y, dx, dy] of [[0, 0, 24, 0], [512, 0, -24, 0], [0, 0, 0, 32], [0, 410, 0, -43]]) {
    const wash = c.createLinearGradient(x, y, x + dx, y + dy)
    wash.addColorStop(0, 'rgba(' + dirt + ',.66)')
    wash.addColorStop(.22, 'rgba(' + dirt + ',.18)')
    wash.addColorStop(1, 'rgba(' + dirt + ',0)')
    c.fillStyle = wash
    c.fillRect(0, 0, 512, 410)
  }
  for (let i = 0; i < 56; i++) {
    const x = r() * 512, length = 8 + r() ** 3 * 170
    const run = c.createLinearGradient(x, 0, x, length)
    run.addColorStop(0, 'rgba(' + dirt + ',.36)')
    run.addColorStop(1, 'rgba(' + dirt + ',0)')
    c.fillStyle = run
    c.fillRect(x, 0, .4 + r() * 2, length)
  }
  for (let i = 0; i < 850; i++) {
    c.fillStyle = 'rgba(' + dirt + ',' + (.15 + r() * .5) + ')'
    c.fillRect(r() * 512, 410 - r() ** 3 * 26, .4 + r() * 1.5, .3 + r())
  }
}

export function kentDirt(c: CanvasRenderingContext2D) {
  deposits(c, false)
}

let finish: T.Texture | undefined
export function kentRoughness() {
  if (!finish) {
    finish = canvasMap(384, 308, c => {
      c.scale(384 / 512, 308 / 410)
      c.fillStyle = '#555555'
      c.fillRect(0, 0, 512, 410)
      deposits(c, true)
    })
    finish.colorSpace = T.NoColorSpace
    finish.wrapS = finish.wrapT = T.ClampToEdgeWrapping
  }
  return finish
}
