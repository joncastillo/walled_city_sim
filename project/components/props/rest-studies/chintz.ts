import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Brush = CanvasRenderingContext2D

// Work in millimetres so the print keeps its proportions across the two panels.
function spray(c: Brush, r: () => number, pale: boolean) {
  c.strokeStyle = '#394132'
  c.lineWidth = 1.8
  c.beginPath()
  c.moveTo(-54, 55)
  c.bezierCurveTo(-24, 39, -55, -12, 0, 0)
  c.bezierCurveTo(27, 9, 49, -12, 58, -57)
  c.stroke()
  for (const [x, y, angle] of [[-40, 39, 3.5], [-37, 27, .45], [-33, 10, 4], [36, -9, .2], [49, -27, 4.2]]) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(.8 + .4 * r(), .8 + .5 * r())
    c.fillStyle = r() < .5 ? '#475742' : '#657354'
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(7, -11, 17, -5, 31, -3)
    c.bezierCurveTo(19, 4, 12, 12, 0, 0)
    c.fill()
    c.strokeStyle = '#c5bd86a8'
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(12, 2, 26, -2)
    c.moveTo(12, 0)
    c.lineTo(17, -4)
    c.moveTo(8, 0)
    c.lineTo(14, 4)
    c.stroke()
    c.restore()
  }

  // Small buds at the ends of each curved stem.
  for (const [x, y, turn] of [[58, -57, .3], [-54, 55, 4.2]]) {
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    for (const side of [-1, 1]) {
      c.fillStyle = side === 1 ? '#dfaa88' : '#a44440'
      c.beginPath()
      c.ellipse(3 * side, -9, 5, 10, .32 * side, 0, 2 * Math.PI)
      c.fill()
      c.fillStyle = '#505f3d'
      c.beginPath()
      c.ellipse(4 * side, -2, 2.5, 8, .88 * side, 0, 2 * Math.PI)
      c.fill()
    }
    c.restore()
  }

  const inks = pale ? ['#c48d79', '#e9cfad', '#f3e2c9'] : ['#812f33', '#c5524d', '#e59678']
  for (let layer = 0; layer < 3; layer++) {
    const count = 8 - layer * 2
    for (let i = 0; i < count; i++) {
      c.rotate(2 * Math.PI / count + .12 * r())
      c.save()
      const size = (1 - layer * .28) * (.88 + .24 * r())
      c.scale(size, size)
      c.fillStyle = inks[layer]
      c.strokeStyle = '#652d2c99'
      c.lineWidth = 1.3
      c.beginPath()
      c.moveTo(-3, 1)
      c.bezierCurveTo(-24, -23, -13, -43, 0, -35)
      c.bezierCurveTo(17, -42, 23, -14, -3, 1)
      c.fill()
      c.stroke()
      c.beginPath()
      c.moveTo(-6, -21)
      c.quadraticCurveTo(1, -14, 0, -6)
      c.lineTo(6, -24)
      c.stroke()
      c.restore()
    }
  }
  for (let i = 0; i < 19; i++) {
    c.fillStyle = i % 3 ? '#743526' : '#e1ac59'
    c.beginPath()
    c.arc(r() * 10 - 5, r() * 10 - 5, 1.6, 0, 2 * Math.PI)
    c.fill()
  }
}

export function chintz(seed: number) {
  const r = random(seed)
  const map = canvasMap(720, 480, c => {
    c.fillStyle = '#975d53'
    c.fillRect(0, 0, 720, 480)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        c.save()
        c.translate(28 + 144 * col - 72 * (row % 2), 18 + row * 114)
        c.rotate((col % 2) * Math.PI + .45 * Math.sin(row + col * 3))
        const size = .8 + .32 * r()
        c.scale(size, size)
        spray(c, r, (row + col) % 2 === 0)
        c.restore()
      }
    }
    // Diffuse bleaching on the crown and irregular tide marks towards the hem.
    for (let i = 0; i < 16; i++) {
      const x = r() * 720, y = r() * 480
      const radius = 32 + r() * 102
      const wash = c.createRadialGradient(x, y, 0, x, y, radius)
      wash.addColorStop(0, '#f5dfb359')
      wash.addColorStop(1, '#f5dfb300')
      c.fillStyle = wash
      c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
    }
    for (let i = 0; i < 8; i++) {
      const x = r() * 720, y = i % 2 ? 448 : 15
      c.beginPath()
      for (let j = 0; j < 64; j++) {
        const a = j * Math.PI / 32, radius = 55 + 9 * Math.sin(a * 5 + i) + 6 * r()
        c.lineTo(x + radius * Math.cos(a), y + radius * .66 * Math.sin(a))
      }
      c.closePath()
      c.fillStyle = '#46291328'
      c.strokeStyle = '#3c291732'
      c.lineWidth = 2
      c.fill()
      c.stroke()
    }
    // Let the ground show through the ink along worn threads.
    const pixels = c.getImageData(0, 0, 720, 480)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const noise = (r() - .5) * 32 + (i % 8 ? 5 : -5)
      for (let k = 0; k < 3; k++) data[i + k] += noise
    }
    c.putImageData(pixels, 0, 0)
    for (let i = 0; i < 5600; i++) {
      c.fillStyle = r() < .5 ? '#fff1d51e' : '#23171126'
      c.fillRect(r() * 720, r() * 480, i % 2 ? 1 : 3, i % 2 ? 3 : 1)
    }
  })
  const weave = canvasMap(64, 64, c => {
    for (let i = 0; i < 64; i++) {
      c.fillStyle = i % 2 ? '#999' : '#666'
      c.fillRect(0, i, 64, 1)
      c.fillStyle = '#ffffff44'
      for (let j = i % 2; j < 64; j += 2) c.fillRect(j, i, 1, 1)
    }
  })
  weave.colorSpace = T.NoColorSpace
  weave.repeat.set(15, 10)
  return new T.MeshStandardMaterial({ map, bumpMap: weave, bumpScale: .0006, roughness: .94, vertexColors: true })
}
