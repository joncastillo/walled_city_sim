import { random } from '../../../../engine/objects'

// Age for pasted sheets and brushed lettering, laid over a finished drawing. Damp, sun and hands, in that order.
// Only what is already drawn is tinted, so clear canvas round a sheet or a brush stroke stays clear.
type C = CanvasRenderingContext2D

function blot(c: C, x: number, y: number, rad: number, q: () => number) {
  const phase = q() * 7
  c.beginPath()
  for (let i = 0; i <= 44; i++) {
    const a = i / 44 * Math.PI * 2, f = .75 + .2 * Math.sin(a * 3 + phase) + .15 * Math.sin(a * 7 - phase) + q() * .12
    c.lineTo(x + Math.cos(a) * rad * f, y + Math.sin(a) * rad * f)
  }
  c.closePath()
}

export function wearSheet(c: C, seed: number) {
  const q = random(seed), w = c.canvas.width, h = c.canvas.height, u = Math.min(w, h)
  c.save()
  c.globalCompositeOperation = 'source-atop'
  // Yellowed all over, browner towards the foot, the ink bleached in patches.
  const age = c.createLinearGradient(0, 0, 0, h)
  age.addColorStop(0, 'rgba(150,120,55,.2)')
  age.addColorStop(1, 'rgba(78,52,24,.42)')
  c.fillStyle = age
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 9; i++) {
    c.fillStyle = 'rgba(206,196,166,' + (.14 + q() * .28) + ')'
    blot(c, q() * w, q() * h, u * (.08 + q() * .24), q)
    c.fill()
  }
  // Water stains with a darker tide line, and runs below them.
  for (let i = 0; i < 4; i++) {
    const x = q() * w, y = q() < .5 ? h * (.6 + q() * .4) : q() * h
    blot(c, x, y, u * (.12 + q() * .3), q)
    c.fillStyle = 'rgba(96,68,30,' + (.1 + q() * .16) + ')'
    c.filter = 'blur(2px)'
    c.fill()
    c.filter = 'none'
    c.strokeStyle = 'rgba(70,46,18,.3)'
    c.lineWidth = 1 + q()
    c.filter = 'blur(1.2px)'
    c.stroke()
    c.filter = 'none'
    c.fillStyle = 'rgba(70,46,20,.2)'
    c.fillRect(x + (q() - .5) * u * .2, y, 2 + q() * 5, h * q() * .5)
  }
  // Mould spots, thickest low down.
  for (let i = 0; i < w * h / 160; i++) {
    c.fillStyle = 'rgba(' + (q() < .7 ? '28,26,18' : '50,62,38') + ',' + (.2 + q() * .6) + ')'
    const d = 1 + q() * q() * 4
    c.fillRect(q() * w, h * (1 - q() * q()), d, d)
  }
  // Creases from a hurried brush of paste: a shadow with a light ridge beside it.
  for (let i = 0; i < 9; i++) {
    let x = q() * w, y = q() * h
    const a = (q() - .5) * 1.4 + (q() < .5 ? 0 : 1.57), path: [number, number][] = [[x, y]]
    for (let j = 0; j < 6; j++) { x += Math.cos(a) * u * .09 + (q() - .5) * 8; y += Math.sin(a) * u * .09 + (q() - .5) * 8; path.push([x, y]) }
    for (const [off, style] of [[0, 'rgba(40,28,14,.38)'], [1.6, 'rgba(255,246,220,.3)']] as const) {
      c.strokeStyle = style
      c.lineWidth = 1.3
      c.beginPath()
      path.forEach(([px, py], j) => j ? c.lineTo(px + off, py + off) : c.moveTo(px + off, py + off))
      c.stroke()
    }
  }
  // Torn away: ragged edges, a lost corner, holes, and here and there a whole strip pulled off.
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  // Each edge is one ragged line with a sliver of nothing outside it.
  for (const [along, depth, at] of [[w, u * .07, (a: number, d: number) => [a, d]], [w, u * .17, (a: number, d: number) => [a, h - d]], [h, u * .06, (a: number, d: number) => [d, a]], [h, u * .06, (a: number, d: number) => [w - d, a]]] as const) {
    c.beginPath()
    c.moveTo(...at(-4, -4) as [number, number])
    for (let a = 0; a <= along + 4; a += 2 + q() * 9) c.lineTo(...at(a, q() * q() * depth) as [number, number])
    c.lineTo(...at(along + 4, -4) as [number, number])
    c.closePath()
    c.fill()
  }
  blot(c, q() < .5 ? 0 : w, q() < .35 ? 0 : h, u * (.16 + q() * .3), q)
  c.fill()
  for (let i = 0; i < 3; i++) { blot(c, q() * w, q() * h, u * (.015 + q() * .05), q); c.fill() }
  if (q() < .5) {
    const x = q() * w * .8, wide = u * (.08 + q() * .16), deep = h * (.25 + q() * .4)
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x + wide, 0)
    for (let j = 1; j <= 7; j++) c.lineTo(x + wide * (1 - j / 14) + (q() - .5) * 10, deep * j / 7)
    c.lineTo(x + wide * .1, deep * .6)
    c.closePath()
    c.fill()
  }
  c.restore()
}

// Brush paint and chalk on plaster: flakes come off with the plaster's grain and the rain thins it in streaks.
export function wearPaint(c: C, seed: number) {
  const q = random(seed), w = c.canvas.width, h = c.canvas.height, u = Math.min(w, h)
  c.save()
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < w * h / 70; i++) {
    c.fillStyle = 'rgba(0,0,0,' + (.3 + q() * .7) + ')'
    const d = 1 + q() * q() * 4
    c.fillRect(q() * w, q() * h, d, d)
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = 'rgba(0,0,0,' + (.35 + q() * .55) + ')'
    blot(c, q() * w, q() * h, u * (.03 + q() * q() * .2), q)
    c.fill()
  }
  for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(0,0,0,' + (.15 + q() * .3) + ')'; c.fillRect(q() * w, q() * h * .4, 2 + q() * 7, h) }
  c.restore()
}
