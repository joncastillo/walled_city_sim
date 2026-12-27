// Brush strokes of age for the motorbikes' painted pictures.
export type Brush = CanvasRenderingContext2D

export function soft(c: Brush, x: number, y: number, rx: number, ry: number, colour: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, colour)
  fade.addColorStop(1, colour.slice(0, 7) + '00')
  c.globalAlpha = alpha
  c.fillStyle = fade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// A run of dirty or rusty water down the paint.
export function run(c: Brush, x: number, y: number, long: number, wide: number, colour: string, alpha: number) {
  const fade = c.createLinearGradient(0, y, 0, y + long)
  fade.addColorStop(0, colour)
  fade.addColorStop(1, colour.slice(0, 7) + '00')
  c.globalAlpha = alpha
  c.fillStyle = fade
  c.fillRect(x, y, wide, long)
  c.globalAlpha = 1
}

// A chip through the enamel to primer and rust.
export function chip(c: Brush, r: () => number, x: number, y: number, size: number) {
  c.fillStyle = '#b3a68a'
  c.beginPath(); c.ellipse(x, y, size * 1.4, size, r() * 3, 0, 7); c.fill()
  c.fillStyle = r() < .7 ? '#6a371a' : '#342c24'
  c.beginPath(); c.ellipse(x + r() - .5, y + r() - .5, size, size * .6, r() * 3, 0, 7); c.fill()
  if (r() < .25) run(c, x - 1, y, 6 + r() * 18, 1 + r(), '#8a4a20', .5)
}
