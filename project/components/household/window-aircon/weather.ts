import type { Condition } from '../../../materials/condition'

export const damage: Partial<Record<Condition, string>> = {
  damaged: 'Bent cooling fins and chipped enamel',
  broken: 'Torn grille exposing the stopped fan',
  repaired: 'Riveted replacement grille and patched casing',
}

// The same marks follow the folds of all four cabinets. Use the original
// drawing coordinates regardless of the device's texture resolution.
export function weather(c: CanvasRenderingContext2D, state: Condition, r: () => number) {
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function circle(color: string, x: number, y: number, radius: number) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, radius, 0, 7)
    c.fill()
  }
  if (state === 'clean') {
    const shine = c.createLinearGradient(66, 0, 234, 180)
    shine.addColorStop(0, '#ffffff08')
    shine.addColorStop(.35, '#fffef52e')
    shine.addColorStop(.6, '#ffffff00')
    c.fillStyle = shine
    c.fillRect(0, 0, 512, 400)
    return
  }
  rect('#91602224', 0, 0, 512, 400)
  // A rusty drip line follows the lower seam. Most enamel survives on the lid.
  for (let j = 0; j < 160; j++) {
    const x = r() * 512, y = r() < .55 ? 8 : 169
    rect('#72371737', x, y, r() * 6, r() * (y === 8 ? 86 : 37))
    rect('#894525bb', x, 194 + r() * 8, 2 + r() * 7, r() * 6)
  }
  if (state === 'dirty') {
    rect('#46362265', 0, 0, 512, 400)
    for (let i = 0; i < 92; i++) {
      const x = r() * 512, y = r() * 380, radius = 10 + r() * 47
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, '#241f12bf')
      stain.addColorStop(1, '#443a1200')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
      rect('#35261655', x, y, r() * 8, 22 + r() * 85)
    }
    for (let i = 0; i < 900; i++) circle('#22180965', r() * 512, r() * 390, r() * 3)
  }
  if (state === 'damaged' || state === 'broken') {
    rect('#262723', 51, 44, 164, 111)
    for (let y = 45; y < 151; y += 8) {
      c.beginPath()
      c.moveTo(51, y)
      c.lineTo(75 + r() * 22, y + 2 * r())
      c.lineTo(119 + r() * 15, y + 7 + 22 * Math.sin(y / 45) + 7 * r())
      c.lineTo(155 + r() * 16, y - 5 * r())
      c.lineTo(215, y)
      c.strokeStyle = '#c0aa8d'
      c.lineWidth = 3
      c.stroke()
    }
    for (let i = 0; i < 170; i++) {
      const x = 218 + r() * 104
      rect('#813a1cc9', x, (x - 218) * 1.16 + r() * 37, r() * 8, r() * 6)
    }
  }
  if (state === 'broken') {
    c.save()
    c.translate(134, 102)
    circle('#0e100f', 0, 0, 68)
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.beginPath()
      c.ellipse(34, 5, 29, 14, .37, 0, 7)
      const metal = c.createLinearGradient(32, -8, 27, 21)
      metal.addColorStop(0, '#988a75')
      metal.addColorStop(.3, '#635649')
      metal.addColorStop(1, '#352f2b')
      c.fillStyle = metal
      c.fill()
    }
    circle('#3c362e', 0, 0, 17)
    circle('#9d7b54', 0, 0, 6)
    c.restore()
    // Jagged ends of torn blades of the grille obscure the edge of the opening.
    for (const side of [-1, 1]) for (let j = -7; j <= 7; j++) {
      const x = 134 + side * Math.sqrt(68 * 68 - (j * 8) ** 2)
      c.beginPath()
      c.moveTo(x + side * 4, 102 + j * 8)
      c.lineTo(x - side * (3 + r() * 19), 97 + j * 8 + 11 * r())
      c.strokeStyle = '#a69372'
      c.stroke()
    }
    for (let i = 0; i < 12; i++) rect('#181917', 357 + r() * 25, 84 + i * 5, 78, 6)
  }
  if (state === 'repaired') {
    for (const [x, y, w, h] of [[37, 32, 181, 134], [356, 124, 120, 62]]) {
      rect('#343635', x - 1, y, w + 5, h + 5)
      rect('#a3b6b4', x, y, w, h)
      rect('#2f3936', x + 13, y + 12, w - 26, h - 24)
      for (let k = 19; k < h - 14; k += 11) {
        rect('#809592', x + 13, y + k, w - 26, 5)
        rect('#d6dfda', x + 13, y + k, w - 26, 2)
      }
      for (const dx of [7, w - 7]) for (const dy of [7, h / 2, h - 7]) {
        circle('#303939', x + dx, y + dy, 3.7)
        circle('#e0e2d7', x + dx, y + dy - 1, 2)
      }
    }
  }
}
