import * as T from 'three'
import { glow, rod, type XYZ } from '../../../../../engine/objects'

// Individual bends on a 100-unit square, viewed from the lit side.
const letters = [
  [[40,5,59,14],[26,26,51,26,51,91,39,88],[7,44,32,44,24,63,5,82],
   [87,28,68,45,56,50],[53,37,69,64,94,82]],
  [[45,4,54,14],[9,37,12,20,88,20,85,36],[4,46,96,46],
   [47,29,27,63,55,72,87,91],[75,35,65,60,54,76,36,86,9,93]],
  [[5,14,33,14],[18,15,18,75],[5,44,32,44],[3,81,34,70],
   [41,54,41,10,91,10,91,54,42,54],[42,32,91,32],[66,11,66,89],
   [40,71,92,71],[31,90,97,90]],
  [[54,6,16,6,16,32],[20,15,50,15],[20,24,50,24],[6,33,57,33],
   [23,34,12,46,51,42],[44,37,55,47],[88,4,76,12,63,16],
   [91,19,78,28,63,33],[94,34,80,44,64,48],[6,57,95,57],
   [36,49,30,70,20,84,6,94],[34,68,78,68,66,81,49,90,32,95],
   [41,69,55,82,74,91,94,95],[67,48,78,53]],
]

export function strokeGlow(c: CanvasRenderingContext2D, index: number) {
  c.beginPath()
  for (const stroke of letters[index]) {
    for (let i = 0; i < stroke.length; i += 2) {
      const x = 192 + (stroke[i] - 50) * 2.304
      const y = 65 + (index + .5) * 255.5 + (stroke[i + 1] - 50) * 2.12
      if (!i) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.shadowColor = '#ff2408'
  for (const blur of [44, 16, 7]) {
    c.shadowBlur = blur
    c.lineWidth = blur * .6
    c.strokeStyle = '#ff39115a'
    c.stroke()
  }
}

export function salonTubes(sign: T.Group, width: number, height: number) {
  const glass = glow('#ff9960', 3.2)
  const socket = '#44302b'
  const from = sign.children.length
  for (const side of [-1, 1]) {
    letters.forEach((letter, index) => {
      const center = height * (.5 - (65 + (index + .5) * 255.5) / 1152)
      for (const [layer, stroke] of letter.entries()) {
        const z = side * (.089 + .011 * (layer % 2))
        const points: XYZ[] = []
        for (let i = 0; i < stroke.length; i += 2) {
          points.push([side * (stroke[i] - 50) * width * .006,
            center + (50 - stroke[i + 1]) * height * .00184, z])
        }
        for (let i = 1; i < points.length; i++)
          rod(sign, points[i - 1], points[i], .0063, glass, 6)
        for (const p of [points[0], points[points.length - 1]])
          rod(sign, [p[0], p[1], side * .065], p, .0055, socket, 5)
      }
    })
  }
  // The tubes are part of the salon's sign.
  for (const part of sign.children.slice(from)) part.userData.doc = 'barber'
}
