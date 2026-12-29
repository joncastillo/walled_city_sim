import { random } from '../../../../engine/objects'
import { blot, glyph, stroke, wearEdges } from '../brush'

// The government's warning brushed in red on old ochre limewash beside a well (posters-7, after P27): "this well
// water is not fit to drink", read from the right, signed by the Urban Services Department.
const columns: [number, number, string[][]][] = [
  [424, 92, [
    ['30,18 30,80', '31,47 47,44', '13,42 15,81', '5,87 24,82 49,72', '90,24 77,37 61,47', '61,8 60,50 61,80 69,88 92,87 95,72'],
    ['12,28 88,23', '5,63 95,56', '37,6 35,55 27,79 10,95', '66,6 68,96'],
    ['50,4 51,45 51,88 46,95 37,89', '9,33 37,30 28,54 6,78', '87,17 72,31 56,40', '54,36 68,60 81,75 97,84'],
  ]],
  [316, 84, [
    ['10,15 50,13 90,9', '53,14 37,40 8,67', '51,35 52,97', '63,40 78,50 90,65'],
    ['8,10 18,21', '4,41 20,38 11,58 20,66 16,80', '6,80 22,79 40,90 68,94 97,90', '62,1 64,10', '35,15 92,12', '47,20 53,28', '78,19 71,29', '31,34 95,31',
      '40,42 41,80', '40,42 86,40 86,75 79,79', '52,52 75,50', '63,43 63,60', '53,63 54,75', '53,63 73,62 72,73', '54,74 72,73'],
    ['48,2 53,12', '14,17 12,32', '13,19 88,15 82,30', '30,35 30,85', '30,35 70,33 70,85', '31,51 69,49', '31,67 69,65', '9,89 92,85'],
  ]],
  [212, 90, [
    ['24,4 15,23 2,35', '23,13 38,24', '13,35 33,33', '12,39 13,90 27,81', '12,39 34,37 34,58 13,59', '14,49 33,48', '24,68 37,86',
      '67,6 60,24 49,39', '60,25 94,22 85,39', '73,39 68,66 44,95', '69,58 81,77 97,92'],
    ['21,12 20,60 8,93', '21,12 82,9 82,90 77,96 68,90', '21,36 80,34', '21,60 80,58', '51,12 51,91'],
  ]],
  [82, 160, [
    ['46,2 52,14', '8,23 92,18', '20,42 22,78', '20,42 78,38 78,70 72,78 62,73', '49,22 50,98'],
    ['5,19 49,15', '28,18 28,76', '29,44 46,42', '12,44 12,77', '2,81 50,72', '70,4 63,25 53,43', '64,26 97,22', '82,27 72,64 48,95', '60,41 74,71 98,94'],
    ['22,4 9,22 23,24 6,44 33,40', '29,30 39,46', '22,46 22,93', '12,58 4,81', '30,58 40,75', '68,1 61,12', '52,15 52,52', '52,15 90,12 90,52', '52,52 90,51',
      '71,18 58,43', '63,29 80,46', '49,70 45,87', '59,65 61,87 70,94 84,92 87,80', '69,62 76,73', '87,63 96,76'],
    ['16,6 20,26', '16,6 87,3 82,25', '20,26 82,25', '39,6 39,25', '61,6 61,24', '30,39 70,36', '50,29 50,56', '7,57 93,52', '81,33 55,61 12,85',
      '38,66 38,97', '38,66 74,65 74,97', '39,80 73,79', '39,95 73,94'],
  ]],
]

// The lettering alone, on a clear 512 by 580 canvas.
export function wellWriting(c: CanvasRenderingContext2D, seed = 91) {
  const r = random(seed)
  c.fillStyle = '#711b10'
  for (const [x, y, chars] of columns) chars.forEach((strokes, i) => {
    const size = 74 + r() * 12
    glyph(c, strokes, x + (r() - .5) * 14 - i * 3, y + i * 108 + (r() - .5) * 10, size, size * 1.08, 9.5, r)
  })
  // A few thin runs where the brush was too full.
  for (let i = 0; i < 9; i++) {
    const [x, y, chars] = columns[i % columns.length], k = Math.floor(r() * chars.length)
    const u = x + (r() - .5) * 46, v = y + k * 108 + 22 + r() * 18
    c.fillStyle = 'rgba(105,24,12,.6)'
    stroke(c, [[u, v], [u + (r() - .5) * 3, v + 14 + r() * 26]], 2.6, r)
  }
  // Weather has thinned and pitted the paint.
  c.save(); c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1900; i++) {
    c.fillStyle = `rgba(0,0,0,${.3 + r() * .7})`
    c.fillRect(r() * 512, r() * 580, .8 + r() * r() * 4, .8 + r() * r() * 5)
  }
  for (let i = 0; i < 40; i++) blot(c, r() * 512, r() * 580, 12 + r() * 34, '0,0,0,.5', .5 + r())
  c.restore()
}

// Chosen columns of the same notice (0 此井水, 1 不適宜, 2 飲用, 3 市政總署示), each at its own place on a clear canvas,
// for a wall that spaces them otherwise (study-14: the signature stands lower and ends 示, "notice").
const shows = ['20,14 80,14', '7,38 93,38', '50,38 50,92 39,85', '31,55 13,81', '69,55 87,79']
export function wellColumns(c: CanvasRenderingContext2D, placed: [column: number, x: number, y: number][], seed = 93) {
  const r = random(seed)
  c.save()
  for (const [k, x, y] of placed) {
    const chars = k === 3 ? [...columns[k][2], shows] : columns[k][2]
    const lean = (r() - .5) * 2
    chars.forEach((strokes, i) => {
      const size = 62 + r() * 6
      // Leave the small counters open in the denser characters of the signature.
      const load = (strokes.length > 10 ? 5.4 : 7.6) * (.92 + r() * .16)
      c.save()
      c.translate(x + i * lean + (r() - .5) * 5, y + i * 92 + (r() - .5) * 8)
      c.rotate((r() - .5) * .105)
      c.transform(1, 0, (r() - .5) * .13, 1.03 + r() * .1, 0, 0)
      for (const line of strokes) {
        const points = line.split(' ').map(pair => pair.split(',').map(v => (Number(v) / 100 - .5) * size))
        const [a, b] = points
        const length = Math.hypot(b[0] - a[0], b[1] - a[1])
        // Bow a long pull between its endpoints without moving the joins.
        if (length > 22) {
          const bow = (r() - .5) * .075
          points.splice(1, 0, [(a[0] + b[0]) / 2 - bow * (b[1] - a[1]), (a[1] + b[1]) / 2 + bow * (b[0] - a[0])])
        }
        const wet = r()
        c.fillStyle = wet < .18 ? '#a13b26' : wet > .74 ? '#7c2016' : '#90291b'
        stroke(c, points, load * (.8 + .34 * wet), r)
      }
      c.restore()
    })
  }

  // Thin patches and small clusters of missing pigment expose the plaster between grains.
  c.globalCompositeOperation = 'destination-out'
  const { width, height } = c.canvas
  for (let i = 0; i < width * height / 270; i++) {
    const x = r() * width, y = r() * height
    for (let j = 0; j < 6; j++) {
      c.fillStyle = `rgba(0,0,0,${.28 + r() * .72})`
      c.beginPath()
      c.ellipse(x + r() * 7, y + r() * 10, .3 + r(), .4 + r() * 1.6, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
  }
  for (let i = 0; i < 26; i++) blot(c, r() * width, r() * height, 10 + r() * 28, '0,0,0,.45', .5 + r())
  c.restore()
}

// The limewash under it on a canvas 512 wide and H high: ochre gone brown with smoke, damp runs, cracks, a nail hole and
// the stuck remains of an older paper bill.
export function wellWall(c: CanvasRenderingContext2D, H = 580, seed = 92) {
  const r = random(seed)
  c.fillStyle = '#94661f'; c.fillRect(0, 0, 512, H)
  for (let i = 0; i < 230; i++) blot(c, r() * 512, r() * H, 8 + r() * 56, i % 3 ? '178,126,44,.3' : '82,50,20,.26', .5 + r() * 1.4)
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = i % 3 ? `rgba(58,34,10,${r() * .3})` : `rgba(226,178,84,${r() * .3})`
    c.fillRect(r() * 512, r() * H, .7 + r() * r() * 3, .7 + r() * r() * 3)
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * 512, y = r() * (H - 140), long = 40 + r() * 190
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(56,30,10,0)'); g.addColorStop(.35, 'rgba(56,30,10,.13)'); g.addColorStop(1, 'rgba(56,30,10,0)')
    c.fillStyle = g; c.fillRect(x, y, 2 + r() * 11, long)
  }
  // Hairline cracks with a lit lower lip.
  for (const [x0, y0] of [[182, 190], [470, 250], [30, 40], [300, 420]]) {
    let x = x0, y = y0
    for (let i = 0; i < 9; i++) {
      const u = x + (r() - .5) * 14, v = y + 5 + r() * 10
      for (const [d, color] of [[1.6, 'rgba(228,190,110,.5)'], [0, 'rgba(46,26,10,.75)']] as const) {
        c.strokeStyle = color; c.lineWidth = .6 + r() * 1.2
        c.beginPath(); c.moveTo(x + d, y); c.lineTo(u + d, v); c.stroke()
      }
      x = u; y = v
    }
  }
  // The torn remains of a bill, pale paste and a few fibres.
  const scrap = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color; c.beginPath()
    for (let k = 0; k < 16; k++) c.lineTo(x + Math.cos(k / 16 * 6.28) * w * (.55 + r() * .55), y + Math.sin(k / 16 * 6.28) * h * (.55 + r() * .55))
    c.fill()
  }
  scrap(483, 104, 17, 56, 'rgba(204,190,158,.82)'); scrap(488, 150, 12, 26, 'rgba(182,168,138,.8)'); scrap(481, 92, 9, 22, 'rgba(74,60,46,.7)')
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(110,86,54,.5)'; c.fillRect(466 + r() * 34, 58 + r() * 110, 1 + r() * 7, 1 + r() * 2) }
  scrap(396, 20, 9, 13, '#2c1b10'); scrap(394, 34, 6, 10, 'rgba(214,188,130,.75)')
  wearEdges(c, 512, H, r, 90, 100)
}
