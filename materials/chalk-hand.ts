import { random } from '../engine/objects'

// Chalk and crayon writing drawn stroke by stroke, so it never looks set in type and does not depend on the
// fonts a device has. Each glyph is a few polylines on a 4 by 6 grid, y down.
const glyphs: Record<string, string> = {
  '0': '10,30,41,45,36,16,05,01,10', '1': '02,20,26', '2': '01,10,30,41,42,06,46', '3': '00,40,22,32,43,45,36,16,05',
  '4': '30,04,44;32,36', '5': '40,00,02,32,43,45,36,06', '6': '40,11,03,05,16,36,45,44,33,13,04', '7': '00,40,16',
  '8': '10,30,41,42,33,13,02,01,10;13,04,05,16,36,45,44,33', '9': '42,33,13,02,01,10,30,41,43,35,06',
  A: '06,20,46;13,33', B: '06,00,30,41,42,33,03;33,44,45,36,06', W: '00,16,23,36,40', '/': '06,40', '+': '21,25;03,43', '-': '03,33',
}

// Writes text with its middle at (x, y). size is the height of a capital in pixels.
export function chalkHand(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, { turn = 0, color = '226,230,224', seed = 5 } = {}) {
  const r = random(seed), unit = size / 6, advance = unit * 5.4
  c.save()
  c.translate(x, y); c.rotate(turn)
  c.lineCap = c.lineJoin = 'round'
  let at = -advance * text.length / 2 + unit * .7
  for (const letter of text) {
    const lift = (r() - .5) * unit * .7, lean = (r() - .3) * .14
    for (const stroke of (glyphs[letter] ?? '').split(';').filter(Boolean)) {
      const points = stroke.split(',').map(p => {
        const py = +p[1] * unit - size / 2
        return [at + +p[0] * unit - py * lean + (r() - .5) * unit * .55, py + lift + (r() - .5) * unit * .55]
      })
      // The stick drags twice over nearly the same line.
      for (const [width, alpha] of [[.1, .78], [.055, .5]]) {
        c.strokeStyle = `rgba(${color},${alpha})`; c.lineWidth = size * width
        c.beginPath()
        // Round letters run through the middles of their edges; straight ones keep their corners.
        const round = points.length > 4
        points.forEach(([px, py], i) => {
          const next = points[i + 1]
          if (!i) c.moveTo(px, py)
          else if (round && next) c.quadraticCurveTo(px, py, (px + next[0]) / 2 + (r() - .5) * 2, (py + next[1]) / 2 + (r() - .5) * 2)
          else c.lineTo(px + (r() - .5) * 2, py + (r() - .5) * 2)
        })
        c.stroke()
      }
      // The rough face of the paint leaves gaps in the line.
      c.globalCompositeOperation = 'source-atop'
      for (let i = 1; i < points.length; i++) for (let k = 0; k < 14; k++) {
        const t = r(), px = points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t, py = points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t
        c.fillStyle = `rgba(70,80,84,${r() * .45})`
        c.fillRect(px + (r() - .5) * size * .1, py + (r() - .5) * size * .1, 1.5 + r() * 2, 1.5 + r() * 2)
      }
      c.globalCompositeOperation = 'source-over'
    }
    at += advance
  }
  c.restore()
}
