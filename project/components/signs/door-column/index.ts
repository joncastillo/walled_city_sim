import { random } from '../../../../engine/objects'
import { blot, glyph, signGlyph, stroke, wearEdges } from '../brush'

// Wall writing brushed down a plastered door column (posters-6, after P24): the street number in large black
// strokes, a smaller older address scratched beside it, on lime plaster gone black with soot and hand grease.
// Paint it on a canvas about three times as tall as it is wide. Its worn edges are left in the alpha.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

// Each character is its brush strokes in a box 100 wide and high, written as "x,y x,y ...".
const glyphs = {
  former: [
    '27,5 35,17', '70,3 61,19', '5,25 47,22 94,19',
    '16,37 15,70 11,95', '16,37 45,33 46,72 44,93 34,87', '17,54 43,50', '16,71 43,68',
    '62,37 61,74', '83,29 84,71 82,95 69,88',
  ],
  twenty: ['5,41 52,36 95,32', '30,12 31,53 33,87', '70,7 67,83', '33,87 67,83'],
  three: ['19,23 57,19 81,18', '25,51 73,47', '6,85 48,80 94,79'],
  light: ['50,3 51,36', '23,11 30,19 35,30', '79,9 72,21 62,32', '8,44 40,40 92,36', '40,43 37,66 27,82 9,96', '60,42 59,70 61,87 70,93 90,91 93,76'],
  bright: ['7,16 9,45 11,74', '8,15 35,11 36,40 34,75', '10,43 33,41', '11,70 33,68', '54,10 54,42 51,72 40,93', '54,11 87,7 87,50 88,86 82,95 73,87', '55,35 85,32', '54,57 85,54'],
  street: ['22,5 15,16 5,27', '26,27 17,39 5,50', '17,42 16,70 17,97', '35,23 64,19', '49,8 50,26 50,44', '34,44 66,40', '37,68 63,64', '50,50 50,70 50,90', '31,92 68,88', '73,23 93,19', '69,47 98,42', '87,45 87,70 86,93 80,97 72,89'],
  six: ['h 72,4 52,18 35,42 27,66 32,86 48,96 66,91 75,76 69,62 55,58 40,64 31,75'],
  number: ['9,8 10,30', '9,9 37,5 36,29', '11,29 36,27', '5,45 43,41', '22,43 14,66 30,64 39,66 37,82 31,95 21,89',
    '71,2 70,21', '71,12 90,9', '54,24 94,19', '56,24 55,56 52,78 43,97', '63,37 88,33 86,44', '66,36 66,50', '66,51 76,52 90,46', '78,30 78,49',
    '68,61 66,80 55,97', '68,61 85,58 84,86 87,95 96,93 96,82'],
}

// Use the same pits for colour and height. Missing lime also takes the ink with it.
function damage(c: CanvasRenderingContext2D, seed: number, relief: boolean) {
  const r = random(seed + 71)
  // Pitting: thousands of small dark specks in clusters, a few pale chips.
  for (let i = 0; i < 200; i++) {
    const x = r() * 320, y = r() * 960, spread = 4 + r() * 22
    for (let k = 0; k < 22; k++) {
      c.fillStyle = relief ? 'rgba(28,28,28,.39)' : k % 7 ? 'rgba(38,30,28,.34)' : 'rgba(198,192,176,.46)'
      c.beginPath()
      c.ellipse(x + (r() - .5) * spread * 2, y + (r() - .5) * spread * 2,
        .4 + r() * r() * 2.4, .5 + r() * r() * 2, r() * 3, 0, 7)
      c.fill()
    }
  }
  // Plaster flaked to the dark render: a shadowed upper lip and a lit lower one.
  for (let i = 0; i < 15; i++) {
    const x = i % 3 ? (i % 2 ? r() * 50 : 320 - r() * 40) : r() * 320, y = r() * 960, R = 3 + r() * (i % 3 ? 16 : 6)
    const edge = Array.from({ length: 11 }, (_, k) => [x + Math.cos(k / 11 * 6.28) * R * (.5 + r() * .7),
      y + Math.sin(k / 11 * 6.28) * R * (.7 + r() * 1.3)])
    const flake = (dy: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      edge.forEach(([u, v]) => c.lineTo(u, v + dy))
      c.fill()
    }
    if (relief) {
      flake(0, '#393939')
      continue
    }
    flake(1.2, 'rgba(204,196,176,.75)'); flake(-.8, 'rgba(28,22,20,.8)'); flake(0, '#4c433a')
  }
}

export function doorRelief(c: CanvasRenderingContext2D, seed = 83) {
  c.fillStyle = '#bbbbbb'
  c.fillRect(0, 0, 320, 960)
  damage(c, seed, true)
}

// The existing old address, written with a narrower brush: U+524D 5149 660E 8857 5EFF 4E09 865F.
function oldAddress(c: CanvasRenderingContext2D, seed: number) {
  const r = random(seed + 31)
  const { former, light, bright, street, twenty, three, number } = glyphs
  const rows: [string[], number, number, number, number, number][] = [
    [former, 245, 210, 48, 51, 4.3],
    [light, 241, 269, 51, 52, 5],
    [bright, 246, 326, 47, 49, 4.5],
    [street, 242, 385, 54, 53, 4],
    [twenty, 243, 444, 49, 52, 5.3],
    [three, 240, 494, 49, 43, 5],
    [number, 245, 552, 55, 57, 3.8],
  ]
  for (const [paths, x, y, w, h, width] of rows) {
    c.fillStyle = r() < .5 ? '#352c28' : '#292121'
    glyph(c, paths, x, y, w, h, width, r)
  }
}

export function doorWriting(c: CanvasRenderingContext2D, W: number, H: number, seed = 83) {
  const r = random(seed)
  c.save(); c.scale(W / 320, H / 960)
  c.fillStyle = '#948e80'; c.fillRect(0, 0, 320, 960)
  // Old limewash in patches, then soot and grease thickest at both ends and up the arrises.
  for (let i = 0; i < 160; i++) blot(c, r() * 320, r() * 960, 10 + r() * 45, i % 3 ? '182,176,160,.34' : '92,80,66,.3', .6 + r() * 1.6)
  for (let i = 0; i < 46; i++) blot(c, i % 2 ? r() * 40 : 320 - r() * 40, r() * 960, 14 + r() * 40, '40,32,28,.42', 2 + r() * 2)
  for (let i = 0; i < 36; i++) blot(c, r() * 320, i % 3 ? 960 - r() * r() * 260 : r() * r() * 150, 20 + r() * 60, '32,25,22,.5')
  // Damp runs.
  for (let i = 0; i < 34; i++) {
    const x = r() * 320, y = r() * 800, long = 50 + r() * 200
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(44,32,24,0)'); g.addColorStop(.3, 'rgba(44,32,24,.28)'); g.addColorStop(1, 'rgba(44,32,24,0)')
    c.fillStyle = g; c.fillRect(x, y, 1.5 + r() * 5, long)
  }
  // The smaller, older address down the right, thin and half rubbed away.
  c.textAlign = 'center'; c.textBaseline = 'middle'
  const small = (text: string, x: number, y: number, size: number, step: number, alpha: number) => [...text].forEach((t, i) => {
    c.save(); c.translate(x + (r() - .5) * 8, y + i * step); c.rotate((r() - .5) * .22)
    c.font = `${size * (.85 + r() * .3)}px ${han}`; c.fillStyle = `rgba(30,22,24,${alpha * (.75 + r() * .25)})`
    c.fillText(t, 0, 0); c.restore()
  })
  oldAddress(c, seed)
  small('\u{67ef}\u{674e}', 262, 62, 40, 46, .5)
  small('\u{6536}\u{6578}\u{6309}\u{9418}', 270, 600, 28, 33, .42)
  for (let i = 0; i < 28; i++) {
    const x = 215 + r() * 80, y = 40 + r() * 560
    c.strokeStyle = 'rgba(34,26,26,.32)'; c.lineWidth = .6 + r() * 1.4
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 26, y + r() * 9, x + (r() - .5) * 34, y + (r() - .5) * 24); c.stroke()
  }
  // The street number, brushed large in black.
  c.fillStyle = 'rgba(20,15,19,.95)'
  glyph(c, glyphs.light, 134, 210, 128, 122, 15, r)
  glyph(c, glyphs.bright, 128, 345, 132, 126, 14, r)
  glyph(c, glyphs.street, 130, 486, 140, 132, 13, r)
  signGlyph(c, glyphs.six, 142, 632, 104, 130, 20, r)
  glyph(c, glyphs.number, 122, 778, 130, 146, 13, r)
  stroke(c, [[88, 888], [122, 892], [176, 884]], 13, r)
  for (const [x, y, R] of [[152, 920, 9], [184, 926, 13], [214, 931, 10], [96, 903, 4]]) { c.beginPath(); c.ellipse(x, y, R, R * .85, r(), 0, 7); c.fill() }
  damage(c, seed, false)
  for (let i = 0; i < 18; i++) blot(c, r() * 320, r() * 960, 20 + r() * 50, '40,32,28,.34')
  wearEdges(c, 320, 960, r)
  c.restore()
}
