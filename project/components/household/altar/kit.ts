// The altar room's own finishes and tassels, over the shared prop shapes.
import { glow } from '../../../../engine/objects'
import * as T from 'three'
import { age, flat, material, Parts, texture, type XYZ } from '../../props/parts'

export * from '../../props/parts'

// Old vermilion lacquer and dark rosewood, with grain showing through.
const grained = (key: string, color: string, roughness: number) => material(key, () => {
  const map = texture(256, 256, key.length * 71, (c, r, w, h) => {
    c.fillStyle = '#e9e4dc'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      const x = r() * w
      c.strokeStyle = r() < .7 ? `rgba(40,12,4,${.1 + r() * .25})` : 'rgba(255,230,200,.3)'
      c.lineWidth = .5 + r() * 2
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 16 - 8, h / 3, x + r() * 16 - 8, h * .66, x, h); c.stroke()
    }
    age(c, r, w, h)
  })
  return new T.MeshStandardMaterial({ color, map, roughness, metalness: .05 })
})
export const lacquer = () => grained('lacquer', '#8c2016', .34)
export const rosewood = () => grained('rosewood', '#3e2114', .42)
export const gilt = () => flat('#c29a3c', .36, .7)
export const brass = () => flat('#8d7036', .42, .75)
export const red = () => flat('#a52a1c', .75)
export const flame = () => material('altar-flame', () => glow('#ffb75a', 1.5))
export const ember = () => material('altar-ember', () => glow('#ff6a20', 1.2))

// A tassel hung from `at`: a bound head and its fall of threads.
export function tassel(p: Parts, at: XYZ, long: number, colour: T.Material = red()) {
  const [x, y, z] = at
  p.ball(gilt(), [.018, .02, .018], [x, y - .01, z], 10)
  p.turned(colour, [[0, -long], [.014, -long], [.009, -long * .45], [.006, -.022], [0, -.02]], at, 10)
}
