import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Repeating grime and rust for road-front steel and vehicle paint: speckle, rust bleeding down from seams and road
// dirt thrown up from below. Drawn over whatever is on the canvas.
export function weather(c: CanvasRenderingContext2D, w: number, h: number, seed: number, amount = 1) {
  const r = random(seed)
  for (let i = 0; i < 1400 * amount; i++) {
    c.fillStyle = 'rgba(45,38,28,' + (.04 + r() * .14) + ')'
    c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4)
  }
  for (let i = 0; i < 55 * amount; i++) {
    const x = r() * w, y = r() < .5 ? r() * h * .2 : h * .4 + r() * h * .55, long = h * (.05 + r() * .25)
    const run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(122,58,22,' + (.4 + r() * .4) + ')'); run.addColorStop(1, 'rgba(122,58,22,0)')
    c.fillStyle = run; c.fillRect(x, y, 1 + r() * 5, long)
  }
  const mud = c.createLinearGradient(0, h * .6, 0, h)
  mud.addColorStop(0, 'rgba(74,58,38,0)'); mud.addColorStop(1, 'rgba(74,58,38,.75)')
  c.fillStyle = mud; c.fillRect(0, h * .6, w, h * .4)
}

// A shallow lit room behind an open road gate: 0 a shop with shelves, 1 a stair going up, 2 a store of cartons.
const rooms: T.MeshLambertMaterial[] = []
export function bayRoom(kind: number) {
  return rooms[kind] ??= (() => {
    const map = canvasMap(512, 384, c => {
      const r = random(530 + kind)
      const fill = (color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
      fill(['#8c7a58', '#5d6a60', '#76654c'][kind], 0, 0, 512, 384)
      fill('#4a3d2e', 0, 340, 512, 44)
      if (kind === 0) for (let y = 110; y < 330; y += 70) {
        for (let x = 20; x < 490;) {
          const w = 16 + r() * 26, h = 22 + r() * 32
          fill(['#a8442f', '#c9a24a', '#4f7868', '#d8cfb4', '#56708a'][Math.floor(r() * 5)], x, y - h, w, h)
          fill('#e4dcc4', x + 3, y - h * .65, w - 6, h * .3)
          x += w + 4
        }
        fill('#3d2e1f', 12, y, 488, 9)
      }
      if (kind === 1) {
        fill('#161512', 150, 50, 220, 300)
        for (let i = 0; i < 9; i++) { fill('#7b766a', 155 + i * 8, 330 - i * 30, 210 - i * 16, 7); fill('#423f38', 155 + i * 8, 337 - i * 30, 210 - i * 16, 15) }
        fill('#5a3a28', 40, 90, 70, 100); for (let k = 0; k < 6; k++) fill('#c9bfa4', 46 + (k % 2) * 32, 98 + Math.floor(k / 2) * 30, 26, 22)
      }
      if (kind === 2) {
        for (let i = 0; i < 4; i++) for (let j = 0, x = 18 + i * 122; j < 1 + Math.floor(r() * 4); j++) {
          fill(['#9a7a4e', '#86693f', '#ab8c5c'][Math.floor(r() * 3)], x + r() * 8, 278 - j * 62, 104, 60)
          fill('#c9b68a', x + 42, 278 - j * 62, 16, 60)
        }
        fill('#d9d2bd', 396, 40, 66, 92); fill('#a8281f', 396, 40, 66, 24)
      }
      fill('#e9f2e4', 176, 24, 160, 9)
      const fall = c.createRadialGradient(256, 40, 30, 256, 120, 330)
      fall.addColorStop(0, 'rgba(255,236,190,.14)'); fall.addColorStop(1, 'rgba(8,8,6,.8)')
      c.fillStyle = fall; c.fillRect(0, 0, 512, 384)
    })
    return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .45 })
  })()
}
