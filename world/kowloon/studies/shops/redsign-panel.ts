import { T, canvasMap, random } from './kit'
import { artImage } from './art'

// The painted name, stock and address on the P28 pier. The picture is a flat guide drawn from the photograph
// (art/sign-wall.webp; a painted version is requested); the wear laid over it is inferred.
// Panel coordinates are the study's own: the placed shop is at half width, so .76 x 1.50 m in the street.
export const sign = { left: -.53, foot: .42, wide: 1.39, high: 1.5 }
const { left: LEFT, foot: FOOT, wide: WIDE, high: HIGH } = sign, W = 768, H = 1536
// Outline as shares of the board, from its foot: the painted ground rises to the right.
const outline: [number, number][] = [[0, .004], [.2, 0], [.34, .005], [.62, .035], [.8, .075], [1, .15], [.995, .6], [1, .998], [.62, .994], [.25, 1], [0, .996], [.006, .5]]

function paint(lit: boolean) {
  return canvasMap(W, H, c => {
    const r = random(2828), art = artImage('sign-wall') as HTMLImageElement
    const px = (x: number) => (x - LEFT) / WIDE * W, py = (y: number) => (FOOT + HIGH - y) / HIGH * H
    c.drawImage(art, 0, 0, W, H)
    // An older label, painted out, above 城.
    c.fillStyle = '#b8a07a50'
    c.fillRect(W * .69, H * .395, W * .08, H * .045)
    c.strokeStyle = '#f2e4c060'
    c.lineWidth = 5
    c.strokeRect(W * .7, H * .4, W * .062, H * .033)

    const blob = (x: number, y: number, rx: number, ry: number, colour: string, seed: number, dy = 0) => {
      const s = random(seed)
      c.fillStyle = colour
      c.beginPath()
      for (let k = 0; k < 13; k++) {
        const a = k / 13 * 6.283, d = .55 + s() * .7
        c.lineTo(x + Math.cos(a) * rx * d, y + dy + Math.sin(a) * ry * d)
      }
      c.fill()
    }
    // Render grain under the paint, then orange damp up the foot and down the left edge.
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 2 ? '#fff6dc26' : '#4a341c2c'
      c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3)
    }
    for (let i = 0; i < 520; i++) {
      const x = i % 2 ? r() ** 2.4 * W : r() * W, y = i % 2 ? r() * H : H - r() ** 2.6 * H * .5
      blob(x, y, 4 + r() * 22, 4 + r() * 34, i % 3 ? '#8a461016' : '#3a220e18', i + 11)
    }
    // Rain runs from the pipes above, and rust weeping under the hooks and clips.
    const run = (x: number, y: number, w: number, long: number, colour: string) => {
      const fade = c.createLinearGradient(0, y, 0, y + long)
      fade.addColorStop(0, colour)
      fade.addColorStop(1, colour.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x, y, w, long)
    }
    for (let i = 0; i < 46; i++) run(r() * W, 0, 2 + r() * 12, 100 + r() ** 2 * 800, i % 3 ? '#4a321c4c' : '#2a20183c')
    for (const x of [-.13, .11, .23, .5]) run(px(x), py(x > .4 ? 1.4 : 1.5), 5 + r() * 8, 140 + r() * 220, '#7a360ca0')
    // Cracks with a lit edge.
    for (let i = 0; i < 7; i++) {
      let x = r() * W, y = i < 3 ? 0 : r() * H
      const path: [number, number][] = [[x, y]]
      for (let k = 0; k < 22; k++) path.push([x += (r() - .5) * 26, y += 6 + r() * 20])
      for (const [dx, colour, gauge] of [[2, '#fff4d870', 1.4], [0, '#2e2216b0', 1.6]] as const) {
        c.strokeStyle = colour
        c.lineWidth = gauge
        c.beginPath()
        for (const [a, b] of path) c.lineTo(a + dx, b)
        c.stroke()
      }
    }
    // Paint flaked to grey render, thickest along the edges and foot.
    for (let i = 0; i < 150; i++) {
      const side = i % 4, x = side === 0 ? r() * 60 : side === 1 ? W - r() * 60 : r() * W
      const y = side === 2 ? H - r() ** 2 * 190 : side === 3 && i % 8 === 3 ? r() * H : r() * H * (side === 3 ? .12 : 1)
      const size = 3 + r() ** 3 * 24
      blob(x, y, size, size * 1.3, '#f4e6c4', 900 + i, 3)
      blob(x, y, size, size * 1.3, i % 5 ? '#766a56' : '#4a3a2a', 900 + i)
    }
    // Drips, soot and hand dirt.
    for (let i = 0; i < 260; i++) blob(r() * W, r() * H, 1 + r() ** 3 * 8, 1 + r() ** 3 * 10, '#2a1c1060', 3000 + i)
    // The pier turns into shadow to the right and at the foot.
    const fall = c.createLinearGradient(W * .1, 0, W, H * .2)
    fall.addColorStop(0, '#0e0a0600')
    fall.addColorStop(.6, '#0e0a0630')
    fall.addColorStop(1, '#0e0a0690')
    c.fillStyle = fall
    c.fillRect(0, 0, W, H)
    const foot = c.createLinearGradient(0, H * .84, 0, H)
    foot.addColorStop(0, '#14100a00')
    foot.addColorStop(1, '#14100ab0')
    c.fillStyle = foot
    c.fillRect(0, H * .84, W, H * .16)
    if (!lit) return
    // Orange light from the lane lamp on the left.
    c.globalCompositeOperation = 'multiply'
    const lamp = c.createRadialGradient(0, H * .5, 40, 0, H * .5, W * 1.05)
    lamp.addColorStop(0, '#ff9c48')
    lamp.addColorStop(.55, '#b87440')
    lamp.addColorStop(1, '#58402c')
    c.fillStyle = lamp
    c.fillRect(0, 0, W, H)
  })
}

export function paintedPanel() {
  const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2(LEFT + u * WIDE, FOOT + v * HIGH))), geometry = new T.ShapeGeometry(shape)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - LEFT) / WIDE, (at.getY(i) - FOOT) / HIGH)
  const map = paint(false)
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, roughness: .78,
    emissive: '#ffffff', emissiveMap: paint(true), emissiveIntensity: .3 }))
}

