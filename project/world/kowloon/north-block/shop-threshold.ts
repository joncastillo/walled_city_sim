import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// What frames a road shop that has stood for years: a worn granite sill, the rolled shutter's box with its guides,
// and rain runs off it. Local frame of the shop room: +z leads indoors. Inferred.
export function shopThreshold(room: T.Group, width: number) {
  const r = random(Math.round(width * 1000))
  const stone = new T.MeshStandardMaterial({ roughness: .75, map: canvasMap(512, 64, c => {
    c.fillStyle = '#8c877c'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 2600; i++) { c.fillStyle = ['#3a3630', '#d4cfc0', '#6d6254'][i % 3]; c.fillRect(r() * 512, r() * 64, 1 + r() * 2, 1 + r() * 2) }
    const trod = c.createRadialGradient(256, 30, 10, 256, 30, 190)
    trod.addColorStop(0, '#d8d2c270'); trod.addColorStop(1, '#d8d2c200')
    c.fillStyle = trod; c.fillRect(0, 0, 512, 64)
  }) })
  box(room, [0, .018, -.06], [width, .036, .16], stone)
  const tin = new T.MeshStandardMaterial({ roughness: .55, metalness: .45, map: canvasMap(512, 64, c => {
    c.fillStyle = '#566058'; c.fillRect(0, 0, 512, 64)
    for (let y = 8; y < 64; y += 11) { c.fillStyle = '#00000050'; c.fillRect(0, y, 512, 3); c.fillStyle = '#ffffff28'; c.fillRect(0, y + 3, 512, 1) }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(130,64,24,' + (.25 + r() * .5) + ')'; c.fillRect(r() * 512, 30 + r() * 34, 2 + r() * 10, 3 + r() * 24) }
  }) })
  box(room, [0, 2.86, -.07], [width + .04, .2, .14], tin)
  for (const s of [-1, 1]) {
    box(room, [s * (width / 2 - .02), 1.39, -.035], [.04, 2.76, .05], tin)
    rod(room, [s * (width / 2 - .02), 2.96, -.02], [s * (width / 2 - .02), 2.96, -.14], .012, '#3f3b34', 8)
  }
}
