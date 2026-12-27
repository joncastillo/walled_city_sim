import * as T from 'three'
import { random } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// The paint and printed things of the lamp post, each made once and shared by every post.
export function once<V>(make: () => V) {
  let made: V | undefined
  return () => made ??= make()
}

export const steel = () => aged('#5c5f5a')

// The same paint, taking weathering painted onto the shape.
export const weathered = once(() => {
  const material = (steel() as T.MeshStandardMaterial).clone()
  material.vertexColors = true
  return material
})

export const rust = once(() => new T.MeshStandardMaterial({ color: '#5a3b28', roughness: .85, metalness: .2 }))
export const shadowGap = once(() => new T.MeshStandardMaterial({ color: '#1f1d19', roughness: .9 }))
export const concrete = once(() => new T.MeshStandardMaterial({ color: '#77726a', roughness: .95, vertexColors: true }))

// Three old handbills side by side: weathered, torn at the edges and half scraped off. Their print is past reading.
export const bills = once(() => {
  const map = canvasMap(384, 256, c => {
    const r = random(41)
    c.clearRect(0, 0, 384, 256)
    for (const [n, paper] of ['#c4b893', '#a96656', '#b6b1a0'].entries()) {
      const x = n * 128
      c.fillStyle = paper; c.fillRect(x + 3, 3, 122, 250)
      // Columns of broken brush strokes, as much of the lettering as is left.
      c.fillStyle = 'rgba(38,28,20,.65)'
      for (let col = 0; col < 4; col++) for (let row = 0; row < 8; row++) {
        const cx = x + 18 + col * 26, cy = 24 + row * 27, size = col === 3 ? 20 : 14
        for (let k = 0; k < 5; k++) {
          const flat = r() < .5
          c.fillRect(cx + r() * size * .7, cy + r() * size * .8, flat ? size * (.3 + r() * .5) : 2, flat ? 2 : size * (.3 + r() * .5))
        }
      }
      // Rain stains, then rust run from above.
      for (let i = 0; i < 26; i++) {
        c.fillStyle = i % 3 ? 'rgba(96,76,46,.16)' : 'rgba(236,230,210,.18)'
        c.beginPath(); c.ellipse(x + 8 + r() * 112, r() * 256, 3 + r() * 14, 5 + r() * 28, 0, 0, 7); c.fill()
      }
      // Ragged edges and places where the paper has been torn away.
      for (let i = 0; i < 90; i++) {
        const side = i % 4, t = r()
        c.clearRect(x + (side === 0 ? 0 : side === 1 ? 118 + r() * 6 : t * 118), side === 2 ? 0 : side === 3 ? 244 + r() * 8 : t * 244, 4 + r() * 7, 4 + r() * 9)
      }
      for (let i = 0; i < 5; i++) {
        c.save(); c.globalCompositeOperation = 'destination-out'
        c.beginPath()
        const cx = x + 20 + r() * 88, cy = i ? r() * 256 : 256
        for (let k = 0; k < 9; k++) {
          const a = k / 9 * Math.PI * 2, reach = (i ? 8 : 34) * (.4 + r())
          c.lineTo(cx + Math.cos(a) * reach, cy + Math.sin(a) * reach)
        }
        c.fill(); c.restore()
      }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshLambertMaterial({ map, alphaTest: .5, side: T.DoubleSide })
})

export const plate = once(() => new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(128, 160, c => {
  c.fillStyle = '#d5cfba'
  c.fillRect(0, 0, 128, 160)
  c.strokeStyle = '#3a362c'; c.lineWidth = 4
  c.strokeRect(7, 7, 114, 146)
  c.fillStyle = '#1c1a15'
  c.textAlign = 'center'
  c.font = 'bold 44px Arial,sans-serif'
  c.fillText('KC', 64, 62)
  c.fillText('4127', 64, 118)
  const r = random(17)
  for (let i = 0; i < 120; i++) {
    c.fillStyle = i % 2 ? '#6b4a2a55' : '#2a251c44'
    c.fillRect(r() * 128, r() * 160, 1 + r() * 4, 1 + r() * 3)
  }
  // Rust weeping from the two fixing screws.
  for (const y of [8, 146]) { c.fillStyle = '#6f3c1c66'; c.fillRect(61, y, 6, 22); c.fillRect(63, y + 20, 2, 16) }
}) }))
