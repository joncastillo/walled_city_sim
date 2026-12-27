import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A worn thermoplastic lane dash, 2 m by 0.1 m along +X: chipped edges, cracks, tyre grime and pieces lifted clean
// away. Each of five pictures serves every fifth dash.
const paints: T.Material[] = []

function paint(n: number) {
  return paints[n] ??= (() => {
    const r = random(503 + n * 97)
    const map = canvasMap(1024, 64, c => {
      c.clearRect(0, 0, 1024, 64)
      c.fillStyle = '#cfc8ac'
      c.beginPath()
      for (let x = 8; x <= 1016; x += 18) c.lineTo(x, 7 + r() * 6)
      for (let x = 1016; x >= 8; x -= 18) c.lineTo(x, 57 - r() * 6)
      c.fill()
      c.globalCompositeOperation = 'source-atop'
      for (let i = 0; i < 260; i++) {
        c.fillStyle = 'rgba(62,56,44,' + r() * .34 + ')'
        c.beginPath()
        c.ellipse(r() * 1024, r() * 64, 3 + r() * r() * 70, 2 + r() * 9, r() * .3, 0, 6.3)
        c.fill()
      }
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 1900; i++) {
        c.globalAlpha = .45 + r() * .55
        c.fillRect(r() * 1024, r() * 64, 1 + r() * r() * 9, 1 + r() * r() * 5)
      }
      // Tyres that cross leave their black on it.
      c.globalCompositeOperation = 'source-atop'
      for (let i = 0; i < 2 + n; i++) {
        const x = r() * 1024, wide = 30 + r() * 120
        const band = c.createLinearGradient(x, 0, x + wide, 0)
        band.addColorStop(0, 'rgba(24,21,17,0)')
        band.addColorStop(.5, 'rgba(24,21,17,' + (.3 + r() * .45) + ')')
        band.addColorStop(1, 'rgba(24,21,17,0)')
        c.fillStyle = band
        c.fillRect(x, 0, wide, 64)
      }
      // Whole pieces have lifted: ragged bites, and on two of the pictures a length gone altogether.
      c.globalCompositeOperation = 'destination-out'
      c.globalAlpha = 1
      c.fillStyle = '#000'
      for (let i = 0; i < 7 + n * 2; i++) {
        const x = r() * 1024, y = r() < .7 ? (r() < .5 ? 6 : 58) : 32, size = 6 + r() * r() * (n % 2 ? 150 : 50)
        c.beginPath()
        for (let k = 0; k < 14; k++) {
          const a = k / 14 * Math.PI * 2, d = .55 + r() * .7
          c.lineTo(x + Math.cos(a) * size * d, y + Math.sin(a) * Math.min(34, size) * d)
        }
        c.fill()
      }
      c.lineWidth = 1.6
      for (let i = 0; i < 9; i++) {
        let x = r() * 1024, y = 0
        c.beginPath()
        c.moveTo(x, y)
        while (y < 64) c.lineTo(x += (r() - .5) * 18, y += 8 + r() * 10)
        c.stroke()
      }
    })
    return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2 })
  })()
}

export function laneDash(n: number) {
  const dash = new T.Mesh(new T.PlaneGeometry(2, .11), paint(n % 5))
  dash.rotation.x = -Math.PI / 2
  return dash
}
