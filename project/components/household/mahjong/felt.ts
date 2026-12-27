import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { asCloth } from '../../../materials/grain'

// The table cloth: green baize, rubbed pale where the tiles are washed, with tea rings and two cigarette burns.
let cloth: T.MeshStandardMaterial | undefined
export function baize() {
  if (cloth) return cloth
  const map = canvasMap(512, 512, c => {
    const r = random(404)
    c.fillStyle = '#2d6043'
    c.fillRect(0, 0, 512, 512)
    const worn = c.createRadialGradient(256, 256, 30, 256, 256, 260)
    worn.addColorStop(0, '#8fa67a55')
    worn.addColorStop(.55, '#8fa67a28')
    worn.addColorStop(1, '#10281c70')
    c.fillStyle = worn
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? '#0c241730' : '#a8c09a24'
      c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1)
    }
    c.strokeStyle = '#3a2c1450'
    c.lineWidth = 3
    for (const [x, y] of [[96, 410], [424, 98], [438, 112]]) {
      c.beginPath()
      c.arc(x, y, 17, r() * 2, 4 + r() * 2)
      c.stroke()
    }
    for (const [x, y] of [[150, 76], [402, 376]]) {
      c.fillStyle = '#6a4a20a0'
      c.beginPath()
      c.ellipse(x, y, 6, 4, 1, 0, 7)
      c.fill()
      c.fillStyle = '#15100a'
      c.beginPath()
      c.ellipse(x, y, 2.5, 1.5, 1, 0, 7)
      c.fill()
    }
  })
  cloth = asCloth(new T.MeshStandardMaterial({ map, roughness: .98 }))
  return cloth
}
