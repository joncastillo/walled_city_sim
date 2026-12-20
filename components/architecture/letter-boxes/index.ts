import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Two hooded steel letter boxes on a wall beside a gate post, the lower one padlocked (P10, left edge).
// It faces +z with the wall face at z = 0; y = 0 is midway between the boxes and x = 0 their centre.
export function letterBoxes(o: T.Object3D, { seed = 73, label = '信箱' }: { seed?: number, label?: string } = {}) {
  const r = random(seed)
  const paint = (s: number, base: string, mark?: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(256, 384, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 384)
      for (let i = 0; i < 80; i++) {
        const x = q() * 256, y = q() * 384, R = 4 + q() * q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, i % 3 ? 'rgba(16,14,24,.3)' : 'rgba(214,216,236,.2)'); g.addColorStop(1, 'rgba(80,80,90,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(12,10,18,.4)' : 'rgba(225,225,245,.22)'; c.fillRect(q() * 256, q() * 384, 2, 2) }
      mark?.(c)
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .55, metalness: .3 })
  }
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  const steel = paint(seed, '#6b6e7a'), dark = new T.MeshStandardMaterial({ color: '#15131c', roughness: .7 }), bright = new T.MeshStandardMaterial({ color: '#c2c4d0', roughness: .35, metalness: .6 })
  const box = (y: number, h: number, face: T.Material) => {
    slab(0, y, .045, .19, h, .09, steel)
    slab(0, y, .092, .185, h - .008, .004, face)
    // The sloped hood and its rolled lip.
    slab(-.004, y + h / 2 + .022, .065, .235, .016, .14, steel).rotation.set(.42, 0, -.1)
    slab(-.004, y + h / 2 - .006, .128, .235, .012, .012, bright).rotation.z = -.1
  }
  box(.245, .31, paint(seed + 1, '#777a86'))
  box(-.215, .34, paint(seed + 2, '#6e717e', c => {
    // Four pierced squares and the faded characters.
    c.fillStyle = '#0d0c14'
    for (const [x, y] of [[78, 208], [140, 206], [80, 256], [142, 254]]) { c.fillRect(x, y, 40, 34); c.fillStyle = '#8b8ea6'; c.fillRect(x + 14, y + 10, 12, 12); c.fillStyle = '#0d0c14' }
    c.fillStyle = 'rgba(30,28,70,.8)'; c.textAlign = 'center'; c.font = 'bold 62px "KaiTi", "DFKai-SB", serif'; c.fillText(label, 130, 346)
  }))
  // Hasp, chain and padlock.
  slab(-.004, -.07, .1, .05, .03, .012, dark)
  for (let i = 0; i < 9; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.011, .0035, 6, 12), dark)
    link.position.set(-.006 + (r() - .5) * .008, -.085 - i * .016, .108)
    link.rotation.y = i % 2 ? 1.3 : 0
    o.add(link)
  }
  slab(-.012, -.245, .11, .036, .05, .026, dark)
  // Bracket between the boxes and the drip of paint beneath.
  slab(0, .02, .03, .07, .13, .03, steel)
  slab(-.11, .25, .02, .025, .3, .04, dark)
  // The post and lock rail of the gate to the right.
  slab(.15, 0, -.005, .07, 1.7, .03, dark)
  slab(.185, 0, .01, .022, 1.7, .04, bright)
  slab(.225, 0, -.01, .05, 1.7, .03, dark)
  for (const y of [-.36, -.45, -.56]) { slab(.195, y, .04, .04, .022, .02, dark); slab(.212, y - .02, .045, .012, .03, .012, bright) }
}
