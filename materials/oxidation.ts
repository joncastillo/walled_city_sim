import * as T from 'three'
import { canvasMap } from './canvas-map'
import { random } from '../engine/objects'

const cache = new Map<string, T.Material>()

// Rust grows in patches beneath chips, especially along the rolled edges.
export function aged(base: string) {
  if (cache.has(base)) return cache.get(base)!
  const r = random(8)
  const map = canvasMap(192, 384, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 192, 384)
    for (let i = 0; i < 115; i++) {
      const x = r() * 192
      const y = i % 3 === 0 ? r() * 384 : i % 3 === 1 ? r() ** 2 * 42 : 384 - r() ** 2 * 42
      const radius = 2 + r() ** 2 * 13
      const rust = c.createRadialGradient(x, y, 0, x, y, radius)
      rust.addColorStop(0, '#42271ce0')
      rust.addColorStop(0.52, '#794727a8')
      rust.addColorStop(1, '#a1613500')
      c.fillStyle = rust
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      c.fillStyle = '#3925198a'
      c.beginPath()
      c.ellipse(x + radius * 0.12, y, radius * 0.38, radius * 0.24, r() * Math.PI, 0, 2 * Math.PI)
      c.fill()
    }
    for (let i = 0; i < 150; i++) {
      c.fillStyle = r() < 0.6 ? '#24140929' : '#e5d3a425'
      c.fillRect(r() * 192, r() * 384, 0.7, 3 + r() ** 2 * 17)
    }
  })
  const mat = new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0015,
    specular: 0x282319,
    shininess: 17,
  })
  cache.set(base, mat)
  return mat
}
