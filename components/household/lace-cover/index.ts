import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A white lace or crochet cloth dropped over a seat, hanging in folds. Origin at the middle of the seat top.
export function laceCover(radius = .2, drop = .24, seed = 3) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed * 97)
    c.fillStyle = '#dbd6c6'; c.fillRect(0, 0, 256, 256)
    for (let y = 8; y < 256; y += 16) for (let x = 8 + (y % 32 ? 8 : 0); x < 264; x += 16) {
      c.strokeStyle = 'rgba(112,102,80,.55)'; c.lineWidth = 2
      c.beginPath(); c.arc(x, y, 5, 0, 7); c.stroke()
      c.fillStyle = 'rgba(70,60,40,.5)'; c.fillRect(x - 1.5, y - 1.5, 3, 3)
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(120,92,48,.12)'; c.beginPath(); c.arc(r() * 256, r() * 256, 4 + r() * 16, 0, 7); c.fill() }
  })
  const around = 56, rings = 10, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, flat = Math.min(1, t / .45), fall = Math.max(0, (t - .45) / .55)
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, fold = 1 + fall * (.13 * Math.sin(a * 6 + seed) + .05 * Math.sin(a * 11))
      const far = radius * (flat * 1.04 + fall * .05) * fold
      const hang = fall * drop * (.82 + .24 * Math.max(0, Math.sin(a * 4 + .6)))
      position.push(Math.cos(a) * far, .024 * (1 - flat ** 6) - hang, Math.sin(a) * far)
      uv.push(.5 + Math.cos(a) * t * .5, .5 + Math.sin(a) * t * .5)
      if (i && j) { const q = j * (around + 1) + i; index.push(q - around - 2, q - 1, q - around - 1, q - around - 1, q - 1, q) }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: .96, side: T.DoubleSide }))
}
