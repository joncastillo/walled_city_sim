// The painted faces of dentist Ng's jamb board and lit box (P14), drawn here so that the name is brushwork on
// every machine and not whatever print face the machine happens to hold.
import { signGlyph } from '../../../../components/signs/brush'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from './kit'

type Context = CanvasRenderingContext2D

// The characters of the name and trade, stroke by stroke (see signGlyph).
const characters = {
  ng: [ // U+5433
    'v 34,9 35,24 36,39', 'h 36,12 54,10 73,9', 'v 73,9 72,23 70,37', 'h 37,34 53,33 70,32',
    'v 16,16 17,34 17,54', 'h 17,53 46,51 76,50', 'v 76,50 76,60 75,69', 'h 8,71 50,70 93,68',
    'p 49,53 46,70 37,83 8,95', 'd 58,76 73,84 88,95',
  ],
  siu: [ // U+7D39
    'p 27,5 20,18 11,29', 't 11,29 22,28 33,24', 'p 37,20 26,37 9,55', 't 9,55 24,52 40,47', 'd 31,38 37,45 42,55',
    'v 24,54 24,74 24,96', 'p 14,65 11,76 5,86', 'd 33,63 37,70 43,80',
    'h 49,13 66,11 86,9', 'v 86,9 85,28 80,43', 't 80,43 76,40 71,37', 'p 66,12 61,31 46,49',
    'v 53,56 54,75 56,93', 'h 54,58 72,56 91,55', 'v 91,55 88,74 85,91', 'h 57,86 70,85 86,84',
  ],
  ming: [ // U+660E
    'v 10,19 11,50 12,80', 'h 12,21 24,19 37,17', 'v 37,17 36,45 35,74', 'h 13,45 24,44 36,42', 'h 13,71 24,70 35,68',
    'p 55,10 55,40 52,66 46,82 37,95', 'h 56,13 72,11 87,9', 'v 87,9 87,50 86,90', 't 86,90 80,89 73,84',
    'h 56,34 70,32 86,31', 'h 55,56 70,54 86,53',
  ],
  nga: [ // U+7259
    'h 17,16 46,13 79,10', 'v 34,17 27,36 19,54', 'h 19,54 52,50 92,45',
    'v 68,13 69,50 68,90', 't 68,90 60,88 51,82', 'p 66,50 46,70 27,83 8,92',
  ],
  fo: [ // U+79D1
    'p 40,7 28,14 12,19', 'h 7,35 26,32 46,29', 'v 27,17 27,56 27,95', 'p 26,34 19,52 6,69', 'd 30,43 37,50 44,59',
    'd 59,16 66,21 72,29', 'd 54,38 61,43 68,52', 'h 48,70 72,65 96,61', 'v 80,6 81,50 80,96',
  ],
}
export type NgCharacter = keyof typeof characters

function write(c: Context, name: NgCharacter, x: number, y: number, w: number, h: number, seed: number) {
  c.fillStyle = '#1a1814'
  signGlyph(c, characters[name], x, y, w, h, Math.min(w, h) * .082, random(seed))
}

function speckle(c: Context, r: () => number, W: number, H: number, n: number, colour: string, size: number) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${colour},${.08 + r() * .3})`
    c.fillRect(r() * W, r() * H, 1 + r() * size, 1 + r() * size)
  }
}

// Dirty water run down from the top edge and from ledges above.
function runs(c: Context, r: () => number, W: number, H: number, n: number, colour: string) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() < .7 ? 0 : r() * H * .6, long = 40 + r() ** 2 * H * .25
    const run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, `rgba(${colour},${.1 + r() * .28})`)
    run.addColorStop(1, `rgba(${colour},0)`)
    c.fillStyle = run
    c.fillRect(x, y, 1 + r() * r() * 8, long)
  }
}

function rust(c: Context, x: number, y: number, reach: number, long: number) {
  const spot = c.createRadialGradient(x, y, 2, x, y, reach)
  spot.addColorStop(0, 'rgba(96,44,14,.9)')
  spot.addColorStop(1, 'rgba(120,60,20,0)')
  c.fillStyle = spot
  c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  const run = c.createLinearGradient(0, y, 0, y + long)
  run.addColorStop(0, 'rgba(128,62,20,.6)')
  run.addColorStop(1, 'rgba(128,62,20,0)')
  c.fillStyle = run
  c.fillRect(x - 4, y, 8, long)
}

// The jamb board: chalky white paint on timber, the name read downward. Flakes and splits cross the lettering.
export function ngJambFace(width: number, height: number, screws: [number, number][]) {
  const W = 384, H = Math.round(W * height / width)
  return canvasMap(W, H, c => {
    const r = random(9)
    c.fillStyle = '#c3bdab'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = r() < .5 ? 'rgba(120,108,84,.09)' : 'rgba(236,232,216,.14)'
      c.fillRect(r() * W, r() * H, 1 + r() * 7, 30 + r() * 260)
    }
    const names: NgCharacter[] = ['ng', 'siu', 'ming', 'nga', 'fo']
    names.forEach((name, i) => write(c, name, W / 2, H * (.098 + i * .2), W * .8, H * .15, 101 + i))
    // Paint lifting in flakes, mostly from the edges and the foot: bare grey wood under a pale curled lip.
    for (let k = 0; k < 46; k++) {
      const edge = k % 3 !== 0
      const x = edge ? (r() < .5 ? r() * 40 : W - r() * 40) : r() * W
      const y = k < 16 ? H - r() ** 2 * 420 : r() * H
      const size = 4 + r() ** 2 * (edge ? 34 : 14)
      c.beginPath()
      for (let j = 0; j < 9; j++) {
        const a = j / 9 * Math.PI * 2, d = size * (.4 + r() * .8)
        c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d * .7, y + Math.sin(a) * d * 1.5)
      }
      c.closePath()
      c.fillStyle = r() < .5 ? '#6d6454' : '#857b66'
      c.fill()
      c.strokeStyle = 'rgba(238,234,218,.75)'
      c.lineWidth = 1.5
      c.stroke()
    }
    // Splits along the grain.
    c.strokeStyle = 'rgba(60,50,36,.55)'
    for (let i = 0; i < 26; i++) {
      let x = r() * W, y = r() * H
      c.lineWidth = .8 + r() * 1.8
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 7; j++) c.lineTo(x += (r() - .5) * 9, y += 12 + r() * 30)
      c.stroke()
    }
    runs(c, r, W, H, 60, '86,66,36')
    for (const [x, y] of screws) rust(c, W * (.5 + x / width), H * (.5 - y / height), 22, 60 + r() * 170)
    // Splashed and rubbed by the lane along the foot.
    const foot = c.createLinearGradient(0, H - 520, 0, H)
    foot.addColorStop(0, 'rgba(58,44,26,0)')
    foot.addColorStop(1, 'rgba(58,44,26,.62)')
    c.fillStyle = foot
    c.fillRect(0, H - 520, W, 520)
    speckle(c, r, W, H, 4200, '44,32,18', 2.5)
    // Five characters share this narrow map. Keep about 120 pixels across on low detail.
  }, false, 768)
}

// The opal acrylic face of the lit box: the name over the trade, both read right to left.
export function ngBoxFace(width: number, height: number) {
  const W = Math.round(2000 * width), H = Math.round(2000 * height), narrow = width < height * 1.5
  return canvasMap(W, H, c => {
    const r = random(23)
    const lit = c.createRadialGradient(W / 2, H * .45, 60, W / 2, H / 2, W * .72)
    lit.addColorStop(0, '#eee9d6')
    lit.addColorStop(.6, '#dbd3b8')
    lit.addColorStop(1, '#a9986f')
    c.fillStyle = lit
    c.fillRect(0, 0, W, H)
    const name: NgCharacter[] = ['ming', 'siu', 'ng'], trade: NgCharacter[] = ['fo', 'nga']
    // The square box gives the name its whole width; the long one has room to space it out.
    const [step, tall] = narrow ? [.31, .42] : [.29, .48]
    name.forEach((ch, i) => write(c, ch, W * (.5 + (i - 1) * step), H * .34, W * step * .92, H * tall, 201 + i))
    trade.forEach((ch, i) => write(c, ch, W * (.5 + (i - .5) * (narrow ? .23 : .14)), H * .77, W * (narrow ? .18 : .11), H * .22, 211 + i))
    runs(c, r, W, H, 70, '96,70,32')
    speckle(c, r, W, H, 3600, '64,44,20', 3)
    for (const x of [24, W - 24]) for (const y of [24, H - 24]) rust(c, x, y, 40, 50 + r() * 90)
    // Dead insects in the foot of the box.
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(46,30,12,${.3 + r() * .45})`
      c.beginPath()
      c.ellipse(r() * W, H - 8 - r() ** 3 * 60, 1 + r() * 6, 1 + r() * 3, r() * 3, 0, 7)
      c.fill()
    }
    // A crack across the upper corner.
    c.strokeStyle = 'rgba(80,60,34,.75)'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(W, 118)
    for (const [x, y] of [[58, 104], [84, 68], [132, 58], [154, 0]]) c.lineTo(W - x, y)
    c.stroke()
  })
}
