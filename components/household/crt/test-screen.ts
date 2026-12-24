import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { bowed } from './case'

// A tube showing only snow: fine grain, scan lines, a rolling hum bar and dark corners.
// r is read 6144 times, so a seeded caller keeps the same draws afterwards.
export function snowScreen(width: number, height: number, r: () => number) {
  const seeds = Array.from({ length: 6144 }, r)
  const map = canvasMap(384, 288, c => {
    const image = c.createImageData(384, 288), { data } = image
    for (let y = 0; y < 288; y++) {
      const scan = y % 3 === 2 ? .6 : 1, hum = 1 - .26 * Math.exp(-(((y - 196) / 24) ** 2))
      for (let x = 0; x < 384; x++) {
        // Short horizontal streaks, as a weak signal tears along each line.
        const grain = Math.abs(Math.sin((x >> 1) * 12.9898 + y * 78.233 + seeds[((x >> 3) + y * 48) % 6144] * 31) * 43758.5) % 1
        const u = x / 192 - 1, v = y / 144 - 1, edge = 1 - .55 * Math.min(1, (u ** 4 + v ** 4) * .8)
        const value = (38 + grain * 178 + (seeds[y * 17 % 6144] - .5) * 34) * scan * hum * edge
        data.set([value * .93, value, value * 1.07, 255], (y * 384 + x) * 4)
      }
    }
    c.putImageData(image, 0, 0)
  })
  const screen = new T.Mesh(bowed(width, height, .022), new T.MeshBasicMaterial({ map, color: '#b4c2cc' }))
  screen.name = 'test-screen'
  return screen
}
