import { random } from '../../../engine/objects'

// Wall writing brushed down a plastered door column (posters-6, after P24): the street number in large black
// strokes, a smaller older address scratched beside it, on lime plaster gone black with soot and hand grease.
// Paint it on a canvas about three times as tall as it is wide. Its worn edges are left in the alpha.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

// Each character is its brush strokes in a box 100 wide and high, written as "x,y x,y ...".
const glyphs: Record<string, string[]> = {
  light: ['50,3 51,36', '23,11 30,19 35,30', '79,9 72,21 62,32', '8,44 40,40 92,36', '40,43 37,66 27,82 9,96', '60,42 59,70 61,87 70,93 90,91 93,76'],
  bright: ['7,16 9,45 11,74', '8,15 35,11 36,40 34,75', '10,43 33,41', '11,70 33,68', '54,10 54,42 51,72 40,93', '54,11 87,7 87,50 88,86 82,95 73,87', '55,35 85,32', '54,57 85,54'],
  street: ['22,5 15,16 5,27', '26,27 17,39 5,50', '17,42 16,70 17,97', '35,23 64,19', '49,8 50,26 50,44', '34,44 66,40', '37,68 63,64', '50,50 50,70 50,90', '31,92 68,88', '73,23 93,19', '69,47 98,42', '87,45 87,70 86,93 80,97 72,89'],
  six: ['72,4 52,18 35,42 27,66 32,86 48,96 66,91 75,76 69,62 55,58 40,64 31,75'],
  number: ['9,8 10,30', '9,9 37,5 36,29', '11,29 36,27', '5,45 43,41', '22,43 14,66 30,64 39,66 37,82 31,95 21,89',
    '71,2 70,21', '71,12 90,9', '54,24 94,19', '56,24 55,56 52,78 43,97', '63,37 88,33 86,44', '66,36 66,50', '66,51 76,52 90,46', '78,30 78,49',
    '68,61 66,80 55,97', '68,61 85,58 84,86 87,95 96,93 96,82'],
}

// A loaded brush along a path: a blunt entry, a waist, a pressed or flicked end, and a ragged dry edge.
function stroke(c: CanvasRenderingContext2D, points: number[][], width: number, r: () => number) {
  const flick = r() < .4, lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]))
  const total = lengths.reduce((a, b) => a + b, 0)
  let done = 0
  points.slice(1).forEach((p, i) => {
    const a = points[i], n = Math.max(2, Math.ceil(lengths[i] / 1.1))
    for (let k = 0; k <= n; k++) {
      const t = (done + lengths[i] * k / n) / total
      const press = 1.12 - .42 * Math.sin(t * Math.PI) + (flick ? -.55 : .16) * Math.max(0, t - .72) / .28
      const w = width * press * (.9 + r() * .2) / 2
      const x = a[0] + (p[0] - a[0]) * k / n + (r() - .5) * 1.2, y = a[1] + (p[1] - a[1]) * k / n + (r() - .5) * 1.2
      c.beginPath(); c.ellipse(x, y, w, w * .82, -.6, 0, 7); c.fill()
    }
    done += lengths[i]
  })
}

function glyph(c: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, width: number, r: () => number) {
  const lean = (r() - .5) * .12
  for (const s of glyphs[name]) {
    const points = s.split(' ').map(q => {
      const [u, v] = q.split(',').map(Number)
      return [x + (u / 100 - .5) * w + (r() - .5) * w * .025 - (v / 100 - .5) * h * lean, y + (v / 100 - .5) * h + (r() - .5) * h * .02]
    })
    stroke(c, points, width, r)
  }
}

function blot(c: CanvasRenderingContext2D, x: number, y: number, R: number, color: string, stretch = 1) {
  c.save(); c.translate(x, y); c.scale(1, stretch)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R)
  g.addColorStop(0, `rgba(${color})`); g.addColorStop(1, `rgba(${color.slice(0, color.lastIndexOf(','))},0)`)
  c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore()
}

export function doorWriting(c: CanvasRenderingContext2D, W: number, H: number, seed = 83) {
  const r = random(seed)
  c.save(); c.scale(W / 320, H / 960)
  c.fillStyle = '#948e80'; c.fillRect(0, 0, 320, 960)
  // Old limewash in patches, then soot and grease thickest at both ends and up the arrises.
  for (let i = 0; i < 160; i++) blot(c, r() * 320, r() * 960, 10 + r() * 45, i % 3 ? '182,176,160,.34' : '92,80,66,.3', .6 + r() * 1.6)
  for (let i = 0; i < 46; i++) blot(c, i % 2 ? r() * 40 : 320 - r() * 40, r() * 960, 14 + r() * 40, '40,32,28,.42', 2 + r() * 2)
  for (let i = 0; i < 36; i++) blot(c, r() * 320, i % 3 ? 960 - r() * r() * 260 : r() * r() * 150, 20 + r() * 60, '32,25,22,.5')
  // Pitting: thousands of small dark specks in clusters, a few pale chips.
  for (let i = 0; i < 260; i++) {
    const x = r() * 320, y = r() * 960, spread = 4 + r() * 22
    for (let k = 0; k < 22; k++) {
      c.fillStyle = k % 7 ? `rgba(38,30,28,${.25 + r() * .5})` : 'rgba(198,192,176,.5)'
      c.beginPath(); c.ellipse(x + (r() - .5) * spread * 2, y + (r() - .5) * spread * 2, .5 + r() * r() * 3.4, .5 + r() * r() * 3, r() * 3, 0, 7); c.fill()
    }
  }
  // Damp runs.
  for (let i = 0; i < 34; i++) {
    const x = r() * 320, y = r() * 800, long = 50 + r() * 200
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(44,32,24,0)'); g.addColorStop(.3, 'rgba(44,32,24,.28)'); g.addColorStop(1, 'rgba(44,32,24,0)')
    c.fillStyle = g; c.fillRect(x, y, 1.5 + r() * 5, long)
  }
  // Plaster flaked to the dark render: a shadowed upper lip and a lit lower one.
  for (let i = 0; i < 15; i++) {
    const x = i % 3 ? (i % 2 ? r() * 50 : 320 - r() * 40) : r() * 320, y = r() * 960, R = 5 + r() * 16
    const edge = Array.from({ length: 11 }, (_, k) => [x + Math.cos(k / 11 * 6.28) * R * (.5 + r() * .7), y + Math.sin(k / 11 * 6.28) * R * (.7 + r() * 1.3)])
    const flake = (dy: number, color: string) => { c.fillStyle = color; c.beginPath(); edge.forEach(([u, v]) => c.lineTo(u, v + dy)); c.fill() }
    flake(2.5, 'rgba(204,196,176,.75)'); flake(-1.5, 'rgba(28,22,20,.8)'); flake(0, '#4c433a')
  }
  // The smaller, older address down the right, thin and half rubbed away.
  c.textAlign = 'center'; c.textBaseline = 'middle'
  const small = (text: string, x: number, y: number, size: number, step: number, alpha: number) => [...text].forEach((t, i) => {
    c.save(); c.translate(x + (r() - .5) * 8, y + i * step); c.rotate((r() - .5) * .22)
    c.font = `${size * (.85 + r() * .3)}px ${han}`; c.fillStyle = `rgba(30,22,24,${alpha * (.75 + r() * .25)})`
    c.fillText(t, 0, 0); c.restore()
  })
  small('\u{524d}\u{5149}\u{660e}\u{8857}\u{5eff}\u{4e09}\u{865f}', 244, 214, 52, 57, .86)
  small('\u{67ef}\u{674e}', 262, 62, 40, 46, .5)
  small('\u{6536}\u{6578}\u{6309}\u{9418}', 270, 600, 28, 33, .42)
  for (let i = 0; i < 90; i++) {
    const x = 215 + r() * 80, y = 40 + r() * 560
    c.strokeStyle = 'rgba(34,26,26,.5)'; c.lineWidth = .6 + r() * 1.4
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 26, y + r() * 9, x + (r() - .5) * 34, y + (r() - .5) * 24); c.stroke()
  }
  // The street number, brushed large in black.
  c.fillStyle = 'rgba(20,15,19,.95)'
  glyph(c, 'light', 134, 210, 128, 122, 15, r)
  glyph(c, 'bright', 128, 345, 132, 126, 14, r)
  glyph(c, 'street', 130, 486, 140, 132, 13, r)
  glyph(c, 'six', 142, 632, 104, 130, 18, r)
  glyph(c, 'number', 122, 778, 130, 146, 13, r)
  stroke(c, [[88, 888], [122, 892], [176, 884]], 13, r)
  for (const [x, y, R] of [[152, 920, 9], [184, 926, 13], [214, 931, 10], [96, 903, 4]]) { c.beginPath(); c.ellipse(x, y, R, R * .85, r(), 0, 7); c.fill() }
  // Where the plaster has worn, the paint has gone with it.
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = `rgba(148,141,126,${.25 + r() * .5})`
    c.fillRect(60 + r() * 170, 130 + r() * 800, .8 + r() * r() * 5, .8 + r() * r() * 4)
  }
  for (let i = 0; i < 18; i++) blot(c, r() * 320, r() * 960, 20 + r() * 50, '40,32,28,.34')
  // The edges wear away into the wall around: faded at the sides and ends, and broken by bites.
  c.globalCompositeOperation = 'destination-out'
  for (const [x0, y0, x1, y1] of [[0, 0, 34, 0], [320, 0, 286, 0], [0, 0, 0, 80], [0, 960, 0, 880]]) {
    const g = c.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g; c.fillRect(0, 0, 320, 960)
  }
  for (let i = 0; i < 150; i++) {
    const end = i % 3 === 0, x = end ? r() * 320 : i % 2 ? r() * r() * 30 : 320 - r() * r() * 30
    const y = end ? (i % 2 ? r() * r() * 70 : 960 - r() * r() * 70) : r() * 960
    blot(c, x, y, 5 + r() * 18, '0,0,0,.95', .6 + r())
  }
  c.restore()
}
