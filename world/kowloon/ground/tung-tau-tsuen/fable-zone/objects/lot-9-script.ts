// Sign-writer's script for the drinks boards of lot 9, drawn stroke by stroke with a slanted pen so that it looks
// the same on every device (no script typeface is needed). The letters are a hand-painted rendering of the kind a
// Kowloon sign painter made of a drinks company's flowing name, not a tracing of the printed mark.
type C = CanvasRenderingContext2D
// One letter: its strokes, each a chain of cubic curves [start, then control, control, end ...], and its width.
// Units: the height of a small letter is 1; y runs up from the line the letters stand on.
type Glyph = { strokes: number[][], wide: number }
const GLYPHS: Record<string, Glyph> = {
  C: { wide: 1.4, strokes: [[1.12, 1.62, 1.3, 1.95, 1.08, 2.22, .78, 2.1, .3, 1.9, .02, 1.2, .1, .55, .16, .1, .55, -.1, .9, .1, 1.15, .25, 1.35, .55, 1.5, .82]] },
  o: { wide: 1.0, strokes: [[.62, .95, .25, 1.05, .05, .7, .08, .42, .1, .1, .38, -.05, .6, .1, .85, .28, .9, .75, .62, .95, .8, .8, .95, .78, 1.1, .86]] },
  c: { wide: .92, strokes: [[.78, .74, .74, 1.0, .42, 1.06, .22, .82, .02, .55, .08, .12, .36, .02, .6, -.05, .85, .15, 1.0, .42]] },
  a: { wide: 1.06, strokes: [[.74, .88, .4, 1.1, .08, .8, .08, .42, .08, .08, .4, -.08, .62, .2, .75, .4, .8, .7, .8, .98], [.8, .98, .76, .6, .72, .15, .86, .03, .95, -.03, 1.08, .15, 1.18, .42]] },
  l: { wide: .76, strokes: [[0, .36, .3, .7, .56, 1.6, .5, 2.05, .47, 2.36, .25, 2.3, .24, 1.9, .2, 1.2, .2, .3, .42, .04, .55, -.08, .75, .15, .9, .42]] },
  e: { wide: .9, strokes: [[.1, .5, .4, .55, .76, .75, .65, .95, .5, 1.1, .15, .9, .1, .5, .08, .15, .4, -.08, .65, .08, .8, .18, .92, .3, 1.0, .42]] },
  k: { wide: 1.06, strokes: [[0, .36, .3, .7, .5, 1.6, .46, 2.05, .43, 2.3, .24, 2.25, .23, 1.9, .2, 1.2, .2, .5, .22, 0], [.22, .55, .4, 1.05, .8, 1.1, .75, .8, .7, .55, .45, .55, .35, .56, .6, .5, .7, .1, .9, .03, 1.0, 0, 1.1, .2, 1.18, .4]] },
  '-': { wide: .8, strokes: [[.08, .78, .3, .9, .5, .72, .72, .84]] },
}
// The sweep of ribbon that runs back under a long name from its first capital.
const RIBBON = [.55, -.06, 1.6, -.8, 3.3, -.16, 4.5, -.5]

// Draw one chain of curves with a broad pen held at a slant: thick coming down, a hairline going up to the right.
function pen(c: C, chain: number[], x: number, size: number, nib: number) {
  for (let k = 2; k + 5 < chain.length + 1; k += 6) {
    const [x0, y0] = [chain[k - 2], chain[k - 1]], [x1, y1, x2, y2, x3, y3] = chain.slice(k, k + 6)
    for (let i = 0; i <= 36; i++) {
      const t = i / 36, u = 1 - t
      const px = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, py = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
      c.beginPath(); c.ellipse((x + px) * size, -py * size, nib * size, nib * size * .26, -.5, 0, Math.PI * 2); c.fill()
    }
  }
}

// Write text in the fill colour already set, centred on (x, y), a small letter `size` pixels high, squeezed to
// stay within `fit` pixels. Letters it does not know are left out.
export function penScript(c: C, text: string, x: number, y: number, size: number, fit = 1e9, ribbon = false) {
  const letters = [...text].map(ch => GLYPHS[ch]).filter(Boolean), wide = letters.reduce((sum, g) => sum + g.wide, 0) + .3
  const squeeze = Math.min(1, fit / (wide * size))
  c.save()
  // Lean the whole word forward, as the pen does.
  c.translate(x - wide * size * squeeze / 2 - .32 * size, y + size * 1.0); c.transform(squeeze, 0, -.42, 1, 0, 0)
  let at = 0
  for (const g of letters) { for (const chain of g.strokes) pen(c, chain, at, size, .135); at += g.wide }
  if (ribbon) pen(c, RIBBON, 0, size, .1)
  c.restore()
}
