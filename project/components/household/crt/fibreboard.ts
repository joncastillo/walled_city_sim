import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
let board: T.MeshStandardMaterial | undefined
// Pressed fibreboard: flecked brown, browned by heat over the neck, dusty round the vents and thumbed at the edges.
export function fibreboard() {
  return board ??= new T.MeshStandardMaterial({ roughness: .88, map: canvasMap(512, 384, c => {
    const r = random(2207)
    c.fillStyle = '#7a5636'
    c.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = i % 3 ? `rgba(48,30,14,${.15 + r() * .35})` : `rgba(186,148,104,${.12 + r() * .3})`
      c.fillRect(r() * 512, r() * 384, 1 + r() * 4, 1)
    }
    const stain = (x: number, y: number, rad: number, rgb: string, a: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, rad)
      fade.addColorStop(0, `rgba(${rgb},${a})`)
      fade.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = fade
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    stain(150, 245, 110, '38,18,6', .55)
    for (let i = 0; i < 40; i++) stain(40 + r() * 432, 45 + r() * 100, 10 + r() * 30, '176,166,146', .16)
    for (let i = 0; i < 24; i++) stain(i % 2 ? r() * 512 : i % 4 ? 8 : 504, i % 2 ? (i % 4 === 1 ? 8 : 376) : r() * 384, 14 + r() * 24, '28,17,8', .4)
    // Scratches from being leant on things, and the edges rubbed pale.
    for (let i = 0; i < 30; i++) {
      const x = r() * 512, y = r() * 384
      c.strokeStyle = `rgba(206,172,128,${.15 + r() * .3})`
      c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 30); c.stroke()
    }
    c.strokeStyle = 'rgba(188,152,108,.5)'
    c.lineWidth = 5
    c.strokeRect(2, 2, 508, 380)
  }) })
}
