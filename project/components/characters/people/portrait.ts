import * as T from 'three'
import { browStrokes } from './fitted-skin'
import type { PortraitFit } from './fit-surface'
import type { PersonName } from './index'

// Coordinates use the common 1200 px head layout. Measurements are art direction.
type Profile = {
  seed: number
  lid: number
  lip: number
  brow: number
  oil: number
  lines: number[]
  reach: number
  pinch: number
  detail: number
}

export const portrait: Record<PersonName, Profile> = {
  keeper: {
    seed: 837,
    lid: 202,
    lip: 346,
    brow: 154,
    oil: 0.95,
    lines: [],
    reach: 48,
    pinch: 14,
    detail: 0.48,
  },
  barber: {
    seed: 73,
    lid: 202,
    lip: 345,
    brow: 159,
    oil: 1.05,
    lines: [164, 217],
    reach: 33,
    pinch: 13,
    detail: 0.42,
  },
  mum: {
    seed: 31,
    lid: 200,
    lip: 344,
    brow: 153,
    oil: 0.82,
    lines: [186],
    reach: 24,
    pinch: 10,
    detail: 0.32,
  },
  customer: {
    seed: 127,
    lid: 203,
    lip: 349,
    brow: 152,
    oil: 0.75,
    lines: [123, 170, 222],
    reach: 46,
    pinch: 18,
    detail: 0.39,
  },
  elder: {
    seed: 923,
    lid: 201,
    lip: 346,
    brow: 157,
    oil: 0.72,
    lines: [99, 134, 181, 217],
    reach: 67,
    pinch: 21,
    detail: 0.46,
  },
  porter: {
    seed: 479,
    lid: 203,
    lip: 347,
    brow: 160,
    oil: 1,
    lines: [142, 190, 226],
    reach: 51,
    pinch: 16,
    detail: 0.44,
  },
  clerk: {
    seed: 149,
    lid: 201,
    lip: 343,
    brow: 156,
    oil: 1.12,
    lines: [191, 226],
    reach: 26,
    pinch: 11,
    detail: 0.4,
  },
  mei: { seed: 283, lid: 199, lip: 342, brow: 155, oil: 0.65, lines: [], reach: 14, pinch: 8, detail: 0.21 },
  nurse: { seed: 521, lid: 200, lip: 344, brow: 153, oil: .85, lines: [], reach: 30, pinch: 12, detail: .4 },
  patient: { seed: 614, lid: 201, lip: 344, brow: 154, oil: .9, lines: [], reach: 28, pinch: 11, detail: .34 },
  surgeon: { seed: 259, lid: 201, lip: 345, brow: 157, oil: .9, lines: [160, 221], reach: 44, pinch: 14, detail: .46 },
  boy: { seed: 902, lid: 204, lip: 347, brow: 158, oil: .8, lines: [], reach: 26, pinch: 9, detail: .25 },
}

// Green stores linear roughness. Red adds fine brow and lash strokes.
// The texture covers a 600 px square centered on the face in atlas space.
export function features(name: PersonName, low: boolean, fit?: PortraitFit) {
  const p = portrait[name]
  const fittedMei = name === 'mei' && !!fit
  const shape = fit?.krea?.brow
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = low ? 384 : 1024
  const pen = canvas.getContext('2d')!
  pen.scale(canvas.width / 600, canvas.height / 600)
  pen.fillStyle = 'rgb(0,180,0)'
  pen.fillRect(0, 0, 600, 600)
  function patch(x: number, y: number, w: number, h: number, rough: number) {
    pen.save()
    pen.translate(x, y)
    pen.scale(w, h)
    const g = pen.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgb(0,' + Math.round(255 * rough) + ',0)')
    g.addColorStop(1, 'rgba(0,180,0,0)')
    pen.fillStyle = g
    pen.fillRect(-1, -1, 2, 2)
    pen.restore()
  }
  patch(300, 100, 183, 91, 0.7 - 0.15 * p.oil)
  patch(300, 256, 57, 89, 0.7 - 0.28 * p.oil)
  patch(300, p.lip, 77, 21, 0.36)
  patch(300, p.lip + 9, 52, 11, 0.33)
  if (fittedMei) {
    // The fitted atlas puts the nose tip and lower lip further down the guide.
    patch(300, 276, 39, 36, .36)
    patch(300, 349, 62, 14, .30)
    patch(300, 355, 42, 9, .26)
  }
  let seed = p.seed
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const side of [-1, 1]) {
    const eye = 300 + side * 83
    patch(eye, p.lid, 52, 27, fittedMei ? .39 : .49)
    patch(eye + side * 26, 270, 76, 64, 0.78)
    pen.beginPath()
    pen.moveTo(eye - 29, p.lid + 3)
    pen.quadraticCurveTo(eye, p.lid + 17, eye + 29, p.lid + 3)
    pen.lineWidth = 1.7
    pen.strokeStyle = 'rgb(0,62,0)'
    pen.stroke()
    if (fit) {
      // The lower rim sits just outside the opening in the fitted atlas.
      // A thin line of lower roughness picks up only light reaching the lid.
      pen.beginPath()
      pen.moveTo(eye - side * 27, 203)
      pen.quadraticCurveTo(eye, 225, eye + side * 27, 207)
      pen.lineWidth = 3.05
      pen.strokeStyle = 'rgb(0,48,0)'
      pen.stroke()
    }
    // Follow this portrait's arch. Short inner hairs point up and
    // the longer outer ones lie along the brow towards the temple.
    if (shape) {
      browStrokes(pen, next, shape, side, eye)
      continue
    }
    // Direct fits already carry the individual brow hairs in the albedo.
    if (fit && (name === 'barber' || name === 'mum' || name === 'boy')) continue
    // The original cast texture has stronger painted brows than the portrait.
    const brow = fittedMei ? p.brow - 2 : p.brow
    pen.strokeStyle = name === 'mei' && !fit ? 'rgba(170,177,0,.22)' : 'rgba(170,177,0,.58)'
    for (let i = 0; i < 124; i++) {
      const u = next() * 2 - 1
      const x = eye + side * u * 48
      const y = brow + 9 * u * u + u * 4 + (next() - 0.5) * (name === 'mei' ? 6 : 11)
      pen.lineWidth = 0.35 + next() * 0.65
      pen.beginPath()
      pen.moveTo(x, y)
      pen.quadraticCurveTo(x + side * 4, y - 4, x + side * (6 + next() * 6), y - 4 + u * 5)
      pen.stroke()
      if (i >= 28) continue
      const a = eye + side * u * 31,
        b = p.lid - 10 + 11 * u * u
      pen.beginPath()
      pen.moveTo(a, b)
      pen.lineTo(a + side * (2 + u * 2), b - 1 - next() * 3)
      pen.stroke()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.repeat.set(2, 2)
  map.offset.set(-0.5, -140 / 600)
  return map
}
