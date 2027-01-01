import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { clamp, fbm, smooth } from '../../../materials/lattice-noise'

// One pixel per mm. Dragging leaves groups of parallel cuts, mostly on
// the projecting foot and rim. Wrap the strokes across the texture seam.
function cuts(c: CanvasRenderingContext2D) {
  const r = random(835)
  c.lineCap = 'round'
  for (const [row, spread, count] of [[10, 8, 25], [43, 12, 46], [245, 14, 65], [127, 220, 70]]) {
    for (let i = 0; i < count; i++) {
      const x = r() * 512, y = row + (r() - .5) * spread
      const slope = (r() - .5) * (row === 127 ? 1.6 : .16)
      const length = 4 + r() ** 2 * 49
      const strands = 1 + Math.floor(r() * 5)
      for (let j = 0; j < strands; j++) {
        const start = x + r() * length * .45, end = start + length * (.2 + r() * .6)
        const h = y + (r() - .5) * 4
        c.strokeStyle = 'rgba(255,255,255,' + (.12 + r() * .65) + ')'
        c.lineWidth = .35 + r() ** 3 * 1.1
        c.beginPath()
        for (const offset of [0, -512]) {
          c.moveTo(start + offset, h + (start - x) * slope)
          c.lineTo(end + offset, h + (end - x) * slope)
        }
        c.stroke()
      }
    }
  }
}

// Shared by both cases. The frame shifts the pattern along each stack.
export function beerPlastic(color: string) {
  const base = new T.Color(color).convertLinearToSRGB().multiplyScalar(255)
  const finish = new ImageData(512, 256)
  const map = canvasMap(512, 256, c => {
    cuts(c)
    const paint = c.getImageData(0, 0, 512, 256)
    const r = random(697)
    for (let y = 0; y < 256; y++) {
      const rail = 1 - smooth(1, 8, Math.min(Math.abs(y - 43), Math.abs(y - 245), Math.abs(y - 6)))
      for (let x = 0; x < 512; x++) {
        const i = (y * 512 + x) * 4, u = x / 512, v = y / 256
        const mottling = fbm(u, v, 11, 6, 31)
        const runs = fbm(u, v, 76, 10, 83, 3)
        const grain = r() - .5
        const dirt = smooth(.38, .93, runs * .29 + mottling * .59 + grain * .21 + .31 * smooth(176, 256, y))
        const cut = paint.data[i + 3] / 255 * (.85 + grain * .9)
        const polish = rail * smooth(.26, .74, mottling + grain * .25)
        const fade = (mottling - .5) * 30 + grain * 12 + polish * 27 + cut * 110
        paint.data[i] = base.r + fade + dirt * 9
        paint.data[i + 1] = base.g + fade * .82 - dirt * 49
        paint.data[i + 2] = base.b + fade * .91 - dirt * 32
        paint.data[i + 3] = 255

        // Cuts and dried dirt break up the long highlight on rubbed plastic.
        const gloss = clamp(.52 + polish * .44 - dirt * .36 - cut * .48 + grain * .13)
        finish.data[i] = finish.data[i + 1] = finish.data[i + 2] = gloss * 255
        finish.data[i + 3] = 255
      }
    }
    c.putImageData(paint, 0, 0)
  })
  const sheen = canvasMap(512, 256, c => c.putImageData(finish, 0, 0))
  sheen.colorSpace = T.NoColorSpace
  return new T.MeshPhongMaterial({ map, bumpMap: sheen, bumpScale: .12, specularMap: sheen, shininess: 46, specular: '#65645b' })
}
