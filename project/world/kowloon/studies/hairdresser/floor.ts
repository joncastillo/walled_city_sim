import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tier } from '../../../../../engine/quality'

// Small glazed mosaic with a blue flower every 30 cm (study-9). The pattern is inferred from that photo.
const motif = .3, cells = 12

export function mosaic(depth: number, width: number) {
  const size = tier === 'high' ? 384 : 192, cell = size / cells, rng = random(1931)
  const map = canvasMap(size, size, c => {
    c.fillStyle = '#4d473c'
    c.fillRect(0, 0, size, size)
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
      const a = Math.abs(i - 5.5), b = Math.abs(j - 5.5), ring = a + b
      const corner = (5.5 - a) + (5.5 - b)
      const blue = ring === 1 ? '#a9a48c' : ring <= 3 ? '#1f5f9e' : ring === 5 && a * b > 2 ? '#3b82b4'
        : corner <= 1 ? '#1c4a80' : corner === 2 ? '#4f8fb4' : null
      c.fillStyle = blue ?? ['#b9b49d', '#ada991', '#bfb8a0'][Math.floor(rng() * 3)]
      c.fillRect(i * cell + .7, j * cell + .7, cell - 1.4, cell - 1.4)
    }
    // Grit trodden into the joints.
    for (let i = 0; i < size * 7; i++) {
      c.fillStyle = i % 3 ? '#2d241726' : '#6b4d2a30'
      c.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1 + rng() * 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.repeat.set(depth / motif, width / motif)
  return new T.MeshStandardMaterial({ map, roughness: .5 })
}
