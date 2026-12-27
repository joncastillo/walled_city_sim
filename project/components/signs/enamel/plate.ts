import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A tall pressed-steel enamel plate: rounded corners, a rolled rim, a number over the characters,
// four screws, and rust creeping from chips. Origin at the middle of the back, facing +Z.
const han = '"Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", sans-serif'
export type EnamelPlate = { text: string, number?: string, width: number, height: number, ground?: string, ink?: string, border?: string, font?: string, seed?: number }

export function enamelPlate({ text, number = '', width, height, ground = '#c9c6b4', ink = '#8d1c14', border = '#1f3c55', font = han, seed = 1 }: EnamelPlate) {
  const g = new T.Group(), round = Math.min(width, height) * .12, x = width / 2, y = height / 2
  const shape = new T.Shape()
  shape.moveTo(-x + round, -y); shape.lineTo(x - round, -y); shape.quadraticCurveTo(x, -y, x, -y + round)
  shape.lineTo(x, y - round); shape.quadraticCurveTo(x, y, x - round, y); shape.lineTo(-x + round, y)
  shape.quadraticCurveTo(-x, y, -x, y - round); shape.lineTo(-x, -y + round); shape.quadraticCurveTo(-x, -y, -x + round, -y)
  const screws = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => [sx * (x - .017), sy * (y - .017)])
  const map = canvasMap(Math.round(width * 1600), Math.round(height * 1600), c => {
    const w = c.canvas.width, h = c.canvas.height, r = random(seed)
    c.fillStyle = ground; c.fillRect(0, 0, w, h)
    c.strokeStyle = border; c.lineWidth = w * .035; c.strokeRect(w * .055, w * .055, w * .89, h - w * .11)
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1f3c55'
    const top = number ? h * .17 : h * .06
    c.font = 'bold ' + w * .17 + 'px Arial, sans-serif'
    if (number) { c.fillText(number, w / 2, h * .11, w * .7); c.fillRect(w * .14, h * .15, w * .72, w * .02) }
    const step = (h * .93 - top) / text.length, size = Math.min(step * .9, w * .62)
    c.fillStyle = ink; c.font = '900 ' + size + 'px ' + font
    ;[...text].forEach((t, i) => c.fillText(t, w / 2, top + step * (i + .5)))
    // Chips at the edges and screws, each with a rust stain running down.
    const chip = (u: number, v: number, s: number) => {
      const run = c.createLinearGradient(0, v, 0, v + s * 7)
      run.addColorStop(0, 'rgba(128,62,24,.6)'); run.addColorStop(1, 'rgba(128,62,24,0)')
      c.fillStyle = run; c.fillRect(u - s / 2, v, s, s * 7)
      for (const [tone, k] of [['#7a3f1c', 1], ['#1d1512', .55]] as const) {
        c.fillStyle = tone; c.beginPath()
        for (let n = 0; n < 9; n++) { const a = n / 9 * Math.PI * 2, d = s * k * (.5 + r()); c.lineTo(u + Math.cos(a) * d, v + Math.sin(a) * d) }
        c.fill()
      }
    }
    for (const [sx, sy] of screws) chip((sx / width + .5) * w, (.5 - sy / height) * h, w * .035)
    for (let i = 0; i < 12; i++) chip(r() < .5 ? r() * w * .04 : w * (.96 + r() * .04), r() * h, w * (.012 + r() * .03))
    for (let i = 0; i < w * h / 160; i++) { c.fillStyle = 'rgba(46,34,20,' + r() * .3 + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 3) }
    const foot = c.createLinearGradient(0, h * .7, 0, h)
    foot.addColorStop(0, 'rgba(40,28,16,0)'); foot.addColorStop(1, 'rgba(40,28,16,.5)')
    c.fillStyle = foot; c.fillRect(0, h * .7, w, h * .3)
  })
  const gloss = new T.MeshStandardMaterial({ map, roughness: .28, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 })
  const geometry = new T.ExtrudeGeometry(shape, { depth: .004, bevelThickness: .003, bevelSize: .003, bevelOffset: -.003, bevelSegments: 2 })
  const uv = geometry.attributes.uv, at = geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / width + .5, at.getY(i) / height + .5)
  const body = new T.Mesh(geometry, gloss)
  body.position.z = .003
  g.add(body)
  const iron = new T.MeshStandardMaterial({ color: '#59402c', roughness: .55, metalness: .5 })
  for (const [sx, sy] of screws) {
    const head = new T.Mesh(new T.SphereGeometry(.0055, 10, 8), iron)
    head.position.set(sx, sy, .01); head.scale.z = .55
    g.add(head)
  }
  return g
}
