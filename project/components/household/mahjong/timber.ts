import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The long UV axis of each rail follows the grain. Short pale cuts expose wood under the varnish.
let rail: T.MeshStandardMaterial | undefined
let board: T.MeshStandardMaterial | undefined

export function timber(polished = false) {
  if (!board || !rail) {
    const map = canvasMap(1024, 512, c => {
      const r = random(827)
      c.fillStyle = '#995635'
      c.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 2300; i++) {
        const y = r() * 512, start = r() * 1024, length = 8 + 420 * r() ** 3
        c.strokeStyle = i % 3 ? '#421c102d' : '#edb57740'
        c.lineWidth = .45 + r() ** 5 * 3
        c.beginPath()
        for (let x = start; x <= start + length; x += 6) {
          const wave = Math.sin(x * Math.PI / 512 + y * .04) * 4 + Math.sin(x * Math.PI / 128) * .6
          c.lineTo(x, y + wave)
        }
        c.stroke()
      }
      for (let i = 0; i < 1100; i++) {
        c.fillStyle = i % 4 ? '#48211163' : '#ffda9485'
        c.fillRect(r() * 1024, r() * 512, 1 + 24 * r() ** 6, .6 + r())
      }
    }, false, 512)
    board = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00018, roughness: .53 })
    rail = board.clone()
    rail.color.set('#ffead4')
    rail.roughness = .34
  }
  return polished ? rail : board
}
