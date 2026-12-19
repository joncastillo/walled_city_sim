import * as T from 'three'
import { random } from '../engine/objects'
import { tier } from '../engine/quality'
import { scan } from './scans'

// Paint over the finished lettering once. Keep the centre legible and concentrate
// water stains under the folded lip and the fixings, where water collects.
export function weatherSign(c: CanvasRenderingContext2D, seed: number) {
  const { width: w, height: h } = c.canvas
  const r = random(seed), age = .4 + r() * .6, unit = Math.max(w, h) / 512
  c.save()
  const stain = (x: number, y: number, rx: number, ry: number, colour: string, strength: number) => {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, colour)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.globalAlpha = strength * age
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  const dirt = '#503422', oxide = '#973f16'
  for (let i = 0; i < 32; i++) {
    const size = unit * (15 + r() * 105)
    stain(w * r(), h * r(), size, size * (1 + r()), i % 3 ? dirt : '#ffe4b1', .06 + r() * .12)
  }
  for (const x of [0, w]) stain(x, h / 2, 17 * unit, h, dirt, .66)
  for (const y of [0, h]) stain(w / 2, y, w, (y ? 18 : 36) * unit, dirt, .75)
  for (let i = 0; i < w / (9 * unit); i++) {
    const x = r() * w, reach = h * (.04 + r() ** 3 * .8)
    stain(x, 0, (2 + r() * 9) * unit, reach, dirt, .12 + .24 * r())
  }
  for (const x of [10 * unit, w - 10 * unit]) {
    for (const y of [10 * unit, h - 10 * unit]) {
      stain(x, y, 7 * unit, 8 * unit, oxide, .85)
      if (y < h / 2) stain(x, y + 8 * unit, 3 * unit, (18 + 65 * r()) * unit, oxide, .52)
      c.fillStyle = '#493729'
      c.beginPath()
      c.arc(x, y, 2.3 * unit, 0, 2 * Math.PI)
      c.fill()
      c.fillStyle = '#c7b7a1'
      c.fillRect(x - unit, y - unit, 2 * unit, unit)
    }
  }
  // Chips cluster at the exposed edges. Break up the painted rule too.
  for (let i = 0; i < 280; i++) {
    const along = r(), edge = r() ** 3 * 22 * unit
    const horizontal = i % 2 === 1, near = i % 4 === 1 || i % 4 === 2
    const x = horizontal ? w * along : (near ? edge : w - edge)
    const y = horizontal ? (near ? edge : h - edge) : h * along
    c.fillStyle = i % 3 ? dirt : '#ebd7ad'
    c.globalAlpha = r() * age
    c.fillRect(x, y, (1 + r() * 5) * unit, (1 + r() * 3) * unit)
  }
  c.restore()
}

// The writing spans the panel once. Sample the shared one-metre steel scan
// independently so its dents stay the same size on long and upright boards.
export function paintedPanel(map: T.CanvasTexture, width: number, height: number) {
  const geometry = new T.PlaneGeometry(width, height)
  if (tier !== 'high') return { geometry, material: new T.MeshLambertMaterial({ map }) }
  const uv = geometry.attributes.uv
  geometry.setAttribute('uv1', uv.clone())
  map.channel = 1
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * height)
  const material = new T.MeshStandardMaterial({
    ...scan('green_metal_rust', map), roughness: .95, normalScale: new T.Vector2(.24, .24)
  })
  return { geometry, material }
}
