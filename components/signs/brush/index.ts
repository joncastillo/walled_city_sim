// Hand brushwork on a canvas, for wall writing that must not look typeset. A character is its strokes in a box
// 100 wide and high, each written as "x,y x,y ...".

// A loaded brush along a path: a blunt entry, a waist, a pressed or flicked end, and a ragged dry edge.
export function stroke(c: CanvasRenderingContext2D, points: number[][], width: number, r: () => number) {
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

export function glyph(c: CanvasRenderingContext2D, strokes: string[], x: number, y: number, w: number, h: number, width: number, r: () => number) {
  const lean = (r() - .5) * .12
  for (const s of strokes) {
    const points = s.split(' ').map(q => {
      const [u, v] = q.split(',').map(Number)
      return [x + (u / 100 - .5) * w + (r() - .5) * w * .025 - (v / 100 - .5) * h * lean, y + (v / 100 - .5) * h + (r() - .5) * h * .02]
    })
    stroke(c, points, width, r)
  }
}

export function blot(c: CanvasRenderingContext2D, x: number, y: number, R: number, color: string, stretch = 1) {
  c.save(); c.translate(x, y); c.scale(1, stretch)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R)
  g.addColorStop(0, `rgba(${color})`); g.addColorStop(1, `rgba(${color.slice(0, color.lastIndexOf(','))},0)`)
  c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore()
}

// Fades a painted patch of wall into the wall around it: soft sides and ends, broken by irregular bites.
export function wearEdges(c: CanvasRenderingContext2D, W: number, H: number, r: () => number, side = 34, end = 80) {
  c.save()
  c.globalCompositeOperation = 'destination-out'
  for (const [x0, y0, x1, y1] of [[0, 0, side, 0], [W, 0, W - side, 0], [0, 0, 0, end], [0, H, 0, H - end]]) {
    const g = c.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g; c.fillRect(0, 0, W, H)
  }
  for (let i = 0; i < 150; i++) {
    const atEnd = i % 3 === 0, x = atEnd ? r() * W : i % 2 ? r() * r() * side : W - r() * r() * side
    const y = atEnd ? (i % 2 ? r() * r() * end : H - r() * r() * end) : r() * H
    blot(c, x, y, 5 + r() * 18, '0,0,0,.95', .6 + r())
  }
  c.restore()
}

// A sign writer's regular script, steadier than the wall hand above: each stroke has the pressure of its kind.
// A stroke is "k x,y x,y ...", where k is h (level), v (upright), p (falling left), n (falling right),
// d (dot), t (flick or hook). Three or more points make a smooth curve. Boxes are 100 wide and high.
const pressure: Record<string, number[]> = {
  // Width along the stroke, evenly spaced from where the brush lands to where it leaves.
  h: [1.08, .84, .74, .72, .74, .8, .92, 1.26, 1.02],
  v: [1.3, 1.06, .96, .92, .92, .94, .98, 1, .82],
  p: [1.28, 1.14, 1.04, .94, .82, .68, .5, .32, .12],
  n: [.44, .56, .7, .86, 1.06, 1.3, 1.56, 1.02, .14],
  d: [.3, .52, .76, 1, 1.24, 1.44, 1.48, 1.26, .7],
  t: [1.34, 1.16, .96, .8, .64, .5, .36, .24, .1],
}

export function signGlyph(c: CanvasRenderingContext2D, strokes: string[], x: number, y: number, w: number, h: number, width: number, r: () => number) {
  for (const s of strokes) {
    const [kind, ...pairs] = s.split(' ')
    const p = pairs.map(q => {
      const [u, v] = q.split(',').map(Number)
      return [x + (u / 100 - .5) * w, y + (v / 100 - .5) * h]
    })
    // Catmull-Rom through the points, sampled finely.
    const path: number[][] = []
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]
      const n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / Math.max(.6, width * .08))
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n
        path.push([0, 1].map(j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t
          + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t)))
      }
    }
    const profile = pressure[kind], load = .95 + r() * .1
    path.forEach(([px, py], i) => {
      const at = i / (path.length - 1) * (profile.length - 1), k = Math.min(profile.length - 2, Math.floor(at))
      const half = width * load * (profile[k] + (profile[k + 1] - profile[k]) * (at - k)) / 2
      c.beginPath()
      // The flat of the brush is held at a slant, so ends and shoulders come out angled.
      c.ellipse(px + (r() - .5) * width * .03, py + (r() - .5) * width * .03, half * 1.08, half * .86, -.7, 0, 7)
      c.fill()
    })
  }
}
