import type { Point } from './cloth'

// Outlines of the washing, in metres from the middle of the top edge, and what is sewn or printed on each.
export type Paint = (c: CanvasRenderingContext2D) => void

const mirrored = (right: Point[]): Point[] => [...right, ...right.map(([x, y]): Point => [-x, y]).reverse()]

export function trousersCut(waist: number, long: number, spread = 1): Point[] {
  const w = waist / 2
  return [[-w, 0], [w, 0], [w * 1.06, -long * .3], [w * .98 * spread, -long], [w * .24 * spread, -long * .99],
    [0, -long * .33], [-w * .2 * spread, -long * .97], [-w * .96 * spread, -long * .96], [-w * 1.05, -long * .3]]
}

export const vestCut = (wide: number, long: number): Point[] => mirrored([[0, -long * .2], [wide * .2, -long * .14], [wide * .24, 0],
  [wide * .36, 0], [wide * .37, -long * .2], [wide * .5, -long * .34], [wide * .47, -long * .7], [wide * .52, -long]])

export const topCut = (wide: number, long: number): Point[] => mirrored([[0, -long * .07], [wide * .13, 0], [wide * .3, -long * .04],
  [wide * .5, -long * .3], [wide * .39, -long * .38], [wide * .3, -long * .25], [wide * .29, -long]])

export const babyCut = (wide: number, long: number): Point[] => mirrored([[0, -long * .08], [wide * .17, 0], [wide * .5, -long * .2],
  [wide * .43, -long * .33], [wide * .3, -long * .28], [wide * .36, -long * .78], [wide * .33, -long], [wide * .12, -long * .97], [wide * .07, -long * .8]])

// Pegged by the top of the leg, the heel out to one side.
export const sockCut = (long: number, way: number): Point[] => ([[-.022, 0], [.022, 0], [.02, -long * .62], [.066, -long * .83], [.064, -long * .97],
  [.04, -long], [-.012, -long * .86], [-.026, -long * .66]] as Point[]).map(([x, y]): Point => [x * way, y])

// A plain piece, its corners and hem a little out of true.
export const clothCut = (wide: number, long: number, askew = .06): Point[] => [[-wide / 2, 0], [wide / 2, 0],
  [wide * (.5 + askew), -long * .93], [wide * .2, -long * (1 - askew)], [-wide * .12, -long], [-wide * (.5 - askew * .4), -long * .95]]

const stitch = (c: CanvasRenderingContext2D, tone: string, width: number, ...points: Point[]) => {
  c.strokeStyle = tone; c.lineWidth = width; c.beginPath()
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
  c.stroke()
}

// Waistband, fly, seams and hems of a pair of trousers.
export function seams(waist: number, long: number, tone = '#00000055'): Paint {
  const w = waist / 2
  return c => {
    c.fillStyle = '#00000022'; c.fillRect(-w * 1.1, -long * .06, w * 2.2, long * .06)
    stitch(c, tone, .006, [-w, -long * .065], [w, -long * .065])
    stitch(c, tone, .005, [.012, -long * .06], [.012, -long * .26], [-.004, -long * .31])
    for (const s of [-1, 1]) {
      stitch(c, tone, .004, [s * w * .55, -long * .065], [s * w * .98, -long * .2])
      stitch(c, tone, .004, [s * w * .62, -long * .34], [s * w * .6, -long])
      stitch(c, tone, .008, [s * w * .15, -long * .93], [s * w * 1.1, -long * .93])
    }
  }
}

// Blue denim: the twill, worn pale down each thigh, orange stitching and the leather patch on the waistband.
export function denim(waist: number, long: number): Paint {
  const w = waist / 2
  return c => {
    for (let y = 0; y > -long; y -= .007) stitch(c, '#c9d6e622', .0022, [-w * 1.1, y], [w * 1.1, y - .05])
    for (const s of [-1, 1]) {
      const fade = c.createRadialGradient(s * w * .55, -long * .45, 0, s * w * .55, -long * .45, long * .28)
      fade.addColorStop(0, '#d6e0ec66'); fade.addColorStop(1, '#d6e0ec00')
      c.fillStyle = fade; c.fillRect(-w * 1.2, -long, w * 2.4, long)
    }
    seams(waist, long, '#c98a3c')(c)
    c.fillStyle = '#a97c4c'; c.fillRect(w * .32, -long * .052, .06, .034)
    c.strokeStyle = '#5c3a20'; c.lineWidth = .003; c.strokeRect(w * .32 + .006, -long * .052 + .006, .048, .022)
  }
}

export const stripes = (tones: string[], from: number, step: number, band: number): Paint => c => {
  tones.forEach((tone, i) => { c.fillStyle = tone; c.fillRect(-1, -from - i * step, 2, band) })
}

export const dots = (tone: string, step: number, radius: number): Paint => c => {
  c.fillStyle = tone
  for (let j = 0; j < 40; j++) for (let i = -12; i <= 12; i++) {
    c.beginPath(); c.arc(i * step + (j % 2) * step / 2, -j * step, radius, 0, 7); c.fill()
  }
}

// Ribbed neck and arm bands.
export const neckband = (wide: number, long: number, tone: string): Paint => c => {
  stitch(c, tone, .014, [-wide * .14, 0], [0, -long * .085], [wide * .14, 0])
  stitch(c, tone, .008, [-wide * .3, -long * .94], [wide * .3, -long * .94])
}
