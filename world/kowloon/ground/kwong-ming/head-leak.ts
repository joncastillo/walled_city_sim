// A leak that has run down plaster from a door head, painted for one narrow decal: a damp patch at the top,
// wandering runs that dry to a brown rim, and salt crusted where they stop. The wear is inferred.
export function paintHeadLeak(c: CanvasRenderingContext2D, r: () => number) {
  const { width: W, height: H } = c.canvas
  const blot = (x: number, y: number, size: number, rgb: string, alpha: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(.7, `rgba(${rgb},${alpha * .7})`); g.addColorStop(1, `rgba(${rgb},0)`)
    c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  // Where it gathers under the head.
  for (let i = 0; i < 28; i++) blot(W * (.18 + .64 * r()), H * r() ** 2 * .12, 8 + r() * 26, '58,44,24', .22 + r() * .2)
  for (let i = 0; i < 9; i++) {
    let x = W * (.14 + .72 * r())
    const long = H * (.22 + .74 * r() ** 1.3), wide = 5 + r() * 18
    for (let y = 0; y < long; y += 3) {
      x = Math.max(W * .08, Math.min(W * .92, x + (r() - .5) * 2.6))
      const fade = 1 - y / long, half = wide * (.35 + .65 * fade) / 2 * (.85 + .3 * r())
      c.fillStyle = `rgba(86,66,36,${.14 + .24 * fade})`
      c.fillRect(x - half, y, half * 2, 3)
      // The dirt is left at the two sides as the run dries.
      c.fillStyle = `rgba(74,42,16,${.25 + .4 * fade})`
      c.fillRect(x - half, y, 1.6, 3)
      c.fillRect(x + half - 1.6, y, 1.6, 3)
    }
    blot(x, long, wide * .55, '82,52,22', .32)
    for (let k = 0; k < 16; k++) {
      c.fillStyle = `rgba(206,196,172,${.15 + r() * .35})`
      const size = .8 + r() * r() * 2.4
      c.fillRect(x + (r() - .5) * wide * 1.5, long + (r() - .35) * 12, size, size)
    }
  }
  // Seepage has no ruled edge: wear the top and sides of the sheet away unevenly, so the decal's outline never shows.
  c.globalCompositeOperation = 'destination-out'
  const fade = (x0: number, y0: number, x1: number, y1: number) => {
    const g = c.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, '#000'); g.addColorStop(1, '#0000')
    c.fillStyle = g; c.fillRect(0, 0, W, H)
  }
  fade(0, 0, 0, H * .07); fade(0, 0, W * .12, 0); fade(W, 0, W * .88, 0)
  for (let i = 0; i < 40; i++) blot(W * r(), H * .07 * r() * r(), 7 + r() * 20, '0,0,0', .5 + r() * .5)
  for (const x of [0, W]) for (let i = 0; i < 14; i++) blot(x, H * .35 * r(), 8 + r() * 22, '0,0,0', .6 + r() * .4)
  c.globalCompositeOperation = 'source-over'
}
