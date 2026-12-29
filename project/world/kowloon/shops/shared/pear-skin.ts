import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

let skins: T.MeshStandardMaterial[] | undefined

// One wrap per snow pear. Keep colour out of the relief so a bruise does not carve a hole.
export function snowPear() {
  return skins ??= ['#dcc66e', '#cfc26a', '#d9b45c'].map((ground, n) => {
    const r = random(311 + n)
    const w = 512, h = 256
    // Replay the same marks for colour and surface response. The red channel holds
    // height, green holds roughness. Fewer pores fit around the narrow ends.
    const pores = Array.from({ length: 2400 }, () => {
      const y = (r() + r()) * .5
      return { x: r() * w, y: y * h, size: .48 + r() ** 3 * 1.06, turn: r() * Math.PI, pale: r() < .33 }
    })
    const paint = (surface: boolean) => canvasMap(w, h, c => {
      c.fillStyle = surface ? '#808800' : ground
      c.fillRect(0, 0, w, h)
      const wrap = (x: number, radius: number, draw: (at: number) => void) => {
        draw(x)
        if (x < radius) draw(x + w)
        if (x > w - radius) draw(x - w)
      }
      const patches = random(411 + n)
      for (let i = 0; i < 36; i++) {
        const bruise = i < n
        const x = patches() * w, y = (bruise ? .32 + patches() * .35 : patches()) * h
        const radius = bruise ? 12 + patches() * 11 : 18 + patches() * 57
        const wash = ['#eddd8c75', '#a2ad4b68', '#ba813d55'][i % 3]
        const colour = surface ? (bruise ? '#80cd00cc' : '#80ad0060') : (bruise ? '#78451ec9' : wash)
        wrap(x, radius, at => {
          const g = c.createRadialGradient(at, y, 0, at, y, radius)
          g.addColorStop(0, colour)
          g.addColorStop(1, colour.slice(0, 7) + '00')
          c.fillStyle = g
          c.fillRect(at - radius, y - radius, radius * 2, radius * 2)
        })
      }
      for (const { x, y, size, turn, pale } of pores) {
        wrap(x, size * 2, at => {
          if (!surface && size > 1) {
            c.fillStyle = '#fae6a36e'
            c.beginPath()
            c.arc(at, y, size * 1.8, 0, Math.PI * 2)
            c.fill()
          }
          c.fillStyle = surface ? '#51c200' : pale ? '#ffe7a1aa' : '#845327b0'
          c.beginPath()
          c.ellipse(at, y, size, size * .74, turn, 0, Math.PI * 2)
          c.fill()
        })
      }
    })
    const map = paint(false), relief = paint(true)
    relief.colorSpace = T.NoColorSpace
    map.wrapT = relief.wrapT = T.ClampToEdgeWrapping
    return new T.MeshStandardMaterial({
      map, bumpMap: relief, bumpScale: .12, roughnessMap: relief, roughness: 1, vertexColors: true, envMapIntensity: .4,
    })
  })
}
