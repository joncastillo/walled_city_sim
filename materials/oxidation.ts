import * as T from 'three'
import { canvasMap } from './surfaces'
import { random } from '../engine/objects'

const cache = new Map<string, T.Material>()

// Rust grows in patches beneath chips, especially along the rolled edges.
export function aged(base: string) {
  if (cache.has(base)) return cache.get(base)!
  const r = random(8)
  const map = canvasMap(192, 384, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 192, 384)
    for (let i = 0; i < 490; i++) {
      const x = r() * 192,
        y = i % 2 ? r() * 384 : r() < 0.5 ? 383 : 1
      const radius = 1 + Math.pow(r(), 3) * 14
      c.fillStyle = '#2419073b'
      c.beginPath()
      c.arc(x, y, radius, 0, 2 * Math.PI)
      c.fill()
      for (let k = 0; k < 32; k++) {
        const a = r() * 6.28,
          d = radius * r()
        c.fillStyle = ['#311a11', '#62381e', '#a1582e', '#ca8a4799'][k % 4]
        c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, r() * 3, r() * 3)
      }
    }
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = r() < 0.6 ? '#1a120756' : '#e5d3a43c'
      c.fillRect(r() * 192, r() * 384, 0.8, 2 + r() * 8)
    }
  })
  const mat = new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.003,
    specular: 0x282319,
    shininess: 17,
  })
  cache.set(base, mat)
  return mat
}
