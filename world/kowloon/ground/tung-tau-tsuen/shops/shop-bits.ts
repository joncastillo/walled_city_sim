import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/surfaces'

// Small things a keeper pins, hangs and lays about an open shop. All invented.

// Hand-written price slips folded over the shelf edges. Faces -Z; x0 to x1 along the shelf run.
const slips = new Map<string, T.Material>()
function slip(price: string, red: boolean) {
  let m = slips.get(price + red)
  if (!m) slips.set(price + red, m = new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasMap(96, 64, c => {
    c.fillStyle = red ? '#c4432f' : '#e3d9b8'; c.fillRect(0, 0, 96, 64)
    c.fillStyle = red ? '#f6e6b0' : '#8a2216'; c.font = 'bold 40px "Noto Serif CJK TC",serif'; c.textAlign = 'center'
    c.fillText(price, 48, 46, 86)
    c.fillStyle = 'rgba(90,70,30,.25)'; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % 96, (i * 53) % 64, 3, 2)
  }) }))
  return m
}
export function priceSlips(x0: number, x1: number, heights: number[], z: number, seed: number) {
  const g = new T.Group(), r = random(seed * 67 + 5)
  const prices = ['5\u6beb', '8\u6beb', '$1', '$1.5', '$2', '$3', '\u7279\u50f9']
  for (const y of heights) for (let x = x0 + .14; x < x1 - .1; x += .26 + r() * .22) {
    const tag = new T.Mesh(new T.PlaneGeometry(.085, .055), slip(prices[Math.floor(r() * prices.length)], r() < .25))
    tag.position.set(x, y - .036, z - .006)
    tag.rotation.set(0, Math.PI, (r() - .5) * .16)
    g.add(tag)
  }
  return g
}
