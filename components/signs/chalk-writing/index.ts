// Chalk on a rough wall, drawn into a canvas: the stick bites where a stroke starts, thins and lifts towards its
// end, rides on the ridges so the middle breaks up, and drops dust below the line.

type C = CanvasRenderingContext2D

// The wall's own tooth: fixed pits a few pixels across that the stick skips over, the same for every stroke.
const pit = (x: number, y: number) => {
  const n = Math.sin(Math.floor(x / 3) * 127.1 + Math.floor(y / 3) * 311.7) * 43758.5453
  return n - Math.floor(n) < .17
}

// A stroke through flat [x, y, x, y, ...] points on a smooth curve, `width` pixels at its heaviest.
export function chalkStroke(c: C, p: number[], width: number, r: () => number) {
  const P: number[][] = []
  for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]])
  const at = (i: number) => P[Math.max(0, Math.min(P.length - 1, i))]
  const spot = (i: number, t: number) => [0, 1].map(d => {
    const a = at(i - 1)[d], b = at(i)[d], e = at(i + 1)[d], f = at(i + 2)[d]
    return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t)
  })
  // Slow changes of pressure along the line, one value every eighth of it.
  const press = Array.from({ length: 10 }, () => r())
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 8; k++) {
    const u = (i + k / 8) / (P.length - 1), from = spot(i, k / 8), to = spot(i, (k + 1) / 8)
    const j = Math.floor(u * 8), hand = press[j] + (press[j + 1] - press[j]) * (u * 8 - j)
    const wide = width * (1.15 - .6 * u ** 1.6) * (.7 + .55 * hand) * (u < .04 ? .7 : 1)
    const load = Math.min(1, .45 + hand * .6 + (u < .2 ? .35 : 0) - (u > .82 ? .25 : 0))
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1
    for (let n = 0; n < wide * len * 1.3; n++) {
      const t = r(), side = r() < .6 ? (r() < .5 ? -1 : 1) * (.2 + r() * .32) : (r() - .5) * .6
      if (r() > load) continue
      c.fillStyle = 'rgba(' + (r() < .8 ? '222,222,210,' : '236,224,188,') + (.5 + r() * .5) * load + ')'
      const size = .7 + r() * 1.5, x = from[0] + dx * t - dy / len * side * wide, y = from[1] + dy * t + dx / len * side * wide
      if (!pit(x, y)) c.fillRect(x, y, size, size)
    }
    // Dust shaken off the stick, settling under the line.
    if (r() < .35) {
      c.fillStyle = 'rgba(206,208,204,' + (.12 + r() * .22) + ')'
      c.fillRect(from[0] + (r() - .5) * width * 2, from[1] + r() ** 2 * width * 3.5, 1 + r(), 1 + r())
    }
  }
}

// Figures and letters as a hand makes them: each stroke a few points in a box 1 wide and 1.6 tall.
const GLYPHS: Record<string, number[][]> = {
  '1': [[.25, .35, .55, 0, .52, .8, .55, 1.6]],
  '5': [[.85, .05, .2, 0, .15, .72, .6, .6, .92, .95, .8, 1.45, .12, 1.52]],
  '6': [[.82, .05, .35, .5, .12, 1.1, .3, 1.55, .78, 1.5, .85, 1.02, .5, .82, .16, 1.05]],
  '7': [[.08, .08, .9, 0, .55, .75, .38, 1.6]],
  '8': [[.75, .25, .45, 0, .18, .35, .55, .75, .85, 1.2, .5, 1.6, .15, 1.25, .45, .8, .8, .45, .75, .22]],
  A: [[.02, 1.6, .5, 0, .98, 1.58], [.22, 1.05, .8, 1]],
  B: [[.16, 0, .13, 1.6], [.14, .04, .8, .22, .66, .66, .18, .76], [.18, .76, .9, .95, .82, 1.45, .14, 1.58]],
  W: [[0, 0, .24, 1.55, .5, .55, .76, 1.55, 1.04, 0]],
  '/': [[.85, 0, .12, 1.6]],
  '+': [[.08, .85, .92, .8], [.52, .4, .48, 1.25]],
}

// A short chalked code, centred on x, y, `size` pixels tall, tilted by `turn`. Unknown characters are skipped.
export function chalkCode(c: C, text: string, x: number, y: number, size: number, turn: number, r: () => number) {
  const unit = size / 1.6, step = unit * 1.25
  c.save(); c.translate(x, y); c.rotate(turn)
  ;[...text].forEach((ch, i) => {
    const left = (i - text.length / 2) * step, lift = (r() - .5) * size * .09
    for (const line of GLYPHS[ch] ?? [])
      chalkStroke(c, line.map((v, k) => k % 2 ? (v - .8) * unit + lift + (r() - .5) * unit * .09 : left + v * unit + (r() - .5) * unit * .09), size * .085, r)
  })
  c.restore()
}
