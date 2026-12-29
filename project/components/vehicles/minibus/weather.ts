import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Brush = CanvasRenderingContext2D
type Dice = () => number

// Side strips in model.py projected(). The passenger side has the nose on the left.
export const axles = [1.96, -1.27]
export const X = (x: number) => (x + 3.2) * 320
export const Y = (y: number) => (2.75 - y) / 2.45 * 600
export const joints = (near: boolean) => near ? [1.22, -1.32, -2.86] : [-1.21, -2.86, .29]

// A narrow track inside a wider stain. Both follow the same bends as the water drains.
function runoff(c: Brush, r: Dice, x: number, y: number, length: number, width: number, colour: string) {
  const drift = (r() - .5) * 6
  const fade = c.createLinearGradient(x, y, x, y + length)
  fade.addColorStop(0, colour)
  fade.addColorStop(.62, colour + '80')
  fade.addColorStop(1, colour + '00')
  c.strokeStyle = fade
  c.beginPath()
  c.moveTo(x, y)
  c.bezierCurveTo(x + drift, y + length * .22, x - drift, y + length * .47, x + drift, y + length)
  c.lineWidth = width
  c.globalAlpha = .13
  c.stroke()
  c.lineWidth = width * .23
  c.globalAlpha = .32
  c.stroke()
  c.globalAlpha = 1
}

function spray(c: Brush, r: Dice, wheel: number, back: number, relief: boolean) {
  // Fan out from the trailing lip. The heavier drops fall out close to the wheel.
  for (let fan = 0; fan < 18; fan++) {
    const rise = .05 + r() * .44
    const reach = 110 + r() * 280
    const x = wheel + back * (136 + r() * 28)
    const y = Y(.49 + r() * .18)
    const fade = c.createLinearGradient(x, y, x + back * reach, y - reach * rise)
    const dirt = relief ? '#80ec00' : '#5b482f'
    fade.addColorStop(0, dirt + '24')
    fade.addColorStop(1, dirt + '00')
    c.fillStyle = fade
    c.beginPath()
    c.ellipse(x + back * reach / 2, y - reach * rise / 2, reach * .56, 4 + r() * 14, -back * Math.atan(rise), 0, 7)
    c.fill()
    for (let i = 0; i < 32; i++) {
      const t = r() * r(), distance = reach * t
      const size = .35 + r() * (1.35 - t)
      const height = y - distance * rise + (r() - .5) * (12 + t * 55) + t * t * 32
      const dark = r() < .72
      c.fillStyle = relief ? '#80ff0060' : dark ? '#47362266' : '#dac39555'
      c.beginPath()
      c.ellipse(x + back * distance, height, size * (1 + r() * 1.8), size, -back * Math.atan(rise), 0, 7)
      c.fill()
    }
  }
}

// Called with the side strip already clipped. Replay the same seed for paint and surface response.
export function weather(c: Brush, near: boolean, relief = false) {
  const r = random(near ? 170 : 171)
  const u = (x: number) => near ? 2048 - X(x) : X(x)
  const film = c.createLinearGradient(0, Y(1.02), 0, Y(.43))
  film.addColorStop(0, relief ? '#80800000' : '#73634400')
  film.addColorStop(.55, relief ? '#80aa00' : '#73634440')
  film.addColorStop(1, relief ? '#80ee00' : '#5c4e3890')
  c.fillStyle = film
  c.fillRect(0, Y(1.02), 2048, 600 - Y(1.02))
  for (const a of axles) spray(c, r, u(a), near ? 1 : -1, relief)

  const corners = near ? [2.68, 1.26, .2, -1.26, -1.38, -2.74] : [2.68, 1.86, 1.66, .36, .22, -1.14, -1.28, -2.72]
  const silt = relief ? '#80ec00' : '#655136'
  for (const x of corners) {
    runoff(c, r, u(x), Y(2.15), 50 + r() * 130, 6 + r() * 9, silt)
    for (let k = 0; k < 3; k++) {
      runoff(c, r, u(x) + (r() - .5) * 16, Y(1.455), 48 + r() * 178, 3 + r() * 8, silt)
    }
  }
  if (near) for (const x of [.405, .66, .79, 1.045]) runoff(c, r, u(x), Y(1.16), 55 + r() * 93, 6, silt)

  // Recess the joint centre. Leave the highlight to the light in the street.
  c.strokeStyle = relief ? '#38e000' : '#44372499'
  c.lineWidth = 2
  c.beginPath()
  for (const x of joints(near)) {
    c.moveTo(u(x), Y(2.14))
    c.lineTo(u(x), Y(.43))
  }
  c.moveTo(u(-2.86), Y(1.36))
  c.lineTo(u(near ? .34 : 1.8), Y(1.36))
  c.stroke()
}

// One linear texture shared across liveries. Red stores height, green stores roughness.
let surface: T.CanvasTexture | undefined
export function panelSurface() {
  if (surface) return surface
  surface = canvasMap(2048, 2048, c => {
    c.fillStyle = '#808000'
    c.fillRect(0, 0, 2048, 2048)
    for (const near of [true, false]) {
      c.save()
      c.translate(0, near ? 0 : 600)
      c.beginPath()
      c.rect(0, 0, 2048, 600)
      c.clip()
      weather(c, near, true)
      c.restore()
    }
  })
  surface.colorSpace = T.NoColorSpace
  surface.flipY = false
  return surface
}
