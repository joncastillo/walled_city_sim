type C = CanvasRenderingContext2D

const oval = (c: C, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, turn = 0) => {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  c.fill()
}

function wash(c: C, x: number, y: number, radius: number, light: string, mid: string, dark: string) {
  const ink = c.createRadialGradient(x, y, 0, x, y, radius)
  ink.addColorStop(0, light)
  ink.addColorStop(.68, mid)
  ink.addColorStop(1, dark)
  return ink
}

// Keep the few broad tones of the printed illustration.
export function child(c: C) {
  oval(c, 92, 205, 82, 56, wash(c, 54, 170, 104, '#eb5541', '#bc3326', '#81231e'))
  c.fillStyle = '#e9b48c'
  c.fillRect(78, 132, 30, 30)
  c.fillStyle = '#f4dfbe'
  c.beginPath()
  c.moveTo(53, 155)
  c.lineTo(74, 145)
  c.lineTo(92, 164)
  c.lineTo(110, 145)
  c.lineTo(131, 155)
  c.lineTo(111, 179)
  c.lineTo(92, 165)
  c.lineTo(73, 179)
  c.fill()
  oval(c, 92, 94, 56, 60, wash(c, 72, 81, 78, '#ffdfb4', '#ebad83', '#b9684c'))
  // Bowl-cut hair and ears.
  c.fillStyle = wash(c, 65, 41, 53, '#564138', '#30231d', '#1d1512')
  c.beginPath()
  c.moveTo(32, 104)
  c.bezierCurveTo(22, 22, 70, 18, 96, 22)
  c.bezierCurveTo(148, 24, 162, 62, 152, 106)
  c.bezierCurveTo(146, 82, 138, 64, 128, 62)
  c.lineTo(58, 66)
  c.bezierCurveTo(46, 72, 40, 86, 32, 104)
  c.fill()
  for (const x of [36, 148]) oval(c, x, 108, 8, 13, '#e3a47e')
  for (const x of [72, 114]) { oval(c, x, 92, 7, 8, '#241812'); oval(c, x + 2, 89, 2.2, 2.2, '#ffffff') }
  for (const x of [60, 126]) oval(c, x, 112, 13, 8, '#e0826a70')
  c.strokeStyle = '#563325'
  c.lineWidth = 3
  c.lineCap = 'round'
  for (const x of [72, 114]) {
    c.beginPath()
    c.moveTo(x - 10, 82)
    c.quadraticCurveTo(x, 74, x + 9, 80)
    c.stroke()
  }
  c.strokeStyle = '#ad6046'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(91, 99)
  c.quadraticCurveTo(82, 110, 96, 108)
  c.stroke()
  // A wide mouth full of teeth.
  c.fillStyle = '#8e2420'
  c.beginPath()
  c.moveTo(66, 118)
  c.quadraticCurveTo(94, 162, 122, 116)
  c.quadraticCurveTo(94, 126, 66, 118)
  c.fill()
  c.fillStyle = '#fbf6e8'
  c.beginPath()
  c.moveTo(70, 120)
  c.quadraticCurveTo(94, 128, 118, 119)
  c.lineTo(112, 129)
  c.quadraticCurveTo(94, 136, 76, 129)
  c.fill()
  // The apple held up in one hand.
  oval(c, 144, 162, 32, 30, '#581a1466')
  c.fillStyle = wash(c, 136, 144, 42, '#ff8460', '#c32b1c', '#801216')
  c.beginPath()
  c.moveTo(148, 130)
  c.bezierCurveTo(105, 108, 110, 188, 141, 185)
  c.bezierCurveTo(148, 181, 155, 190, 165, 182)
  c.bezierCurveTo(184, 162, 184, 112, 148, 130)
  c.fill()
  oval(c, 139, 147, 9, 7, '#ff9a80b0', -.6)
  c.strokeStyle = '#3c5a20'
  c.lineWidth = 5
  c.beginPath(); c.moveTo(148, 128); c.quadraticCurveTo(152, 116, 164, 112); c.stroke()
  oval(c, 155, 203, 15, 42, '#d78a64', -.27)
  oval(c, 147, 190, 21, 15, '#eaa57a')
  for (let i = 0; i < 4; i++) {
    const x = 131 + i * 10, y = 181 + (i - 1.5) ** 2 * 2
    oval(c, x, y, 6, 11, wash(c, x - 2, y - 5, 13, '#ffdab1', '#e5966e', '#b66142'), .3)
  }
}

// The tube and a loaded brush.
export function tube(c: C, serif: string) {
  c.save()
  c.translate(96, 108)
  c.rotate(-.62)
  c.shadowColor = '#35312955'
  c.shadowOffsetY = 5
  c.shadowBlur = 6
  c.fillStyle = '#f1efe6'
  c.beginPath()
  c.moveTo(-88, -20); c.lineTo(58, -30); c.lineTo(72, -10); c.lineTo(72, 10); c.lineTo(58, 30); c.lineTo(-88, 20)
  c.fill()
  c.shadowColor = 'transparent'
  c.save()
  c.clip()
  c.fillStyle = '#b32a22'
  c.fillRect(-64, -23, 90, 46)
  c.fillStyle = '#ffffff'
  c.font = 'bold 34px ' + serif
  c.textAlign = 'center'
  c.fillText('\u56fa\u9f52', -19, 12)
  const foil = c.createLinearGradient(0, -30, 0, 30)
  foil.addColorStop(0, '#58463166')
  foil.addColorStop(.32, '#fffada66')
  foil.addColorStop(.55, '#ffffff00')
  foil.addColorStop(.92, '#33252488')
  foil.addColorStop(1, '#fffada55')
  c.fillStyle = foil
  c.fillRect(-90, -30, 164, 60)
  c.restore()
  c.fillStyle = '#85837b'
  c.fillRect(72, -12, 24, 24)
  c.fillStyle = '#d6d2bd'
  for (let x = 74; x < 96; x += 4) c.fillRect(x, -11, 2, 19)
  for (let x = -90; x < -76; x += 4) { c.fillStyle = '#9aa0a2'; c.fillRect(x, -20, 2, 40) }
  c.restore()
  c.save()
  c.translate(96, 186)
  c.rotate(-.08)
  c.fillStyle = '#2f7d6a'
  c.beginPath(); c.roundRect(-78, 8, 160, 13, 6); c.fill()
  c.fillStyle = '#f7f4ea'
  for (let x = -76; x < -20; x += 5) c.fillRect(x, -12, 3.4, 21)
  c.strokeStyle = '#ffffff'
  c.lineWidth = 9
  c.lineCap = 'round'
  c.beginPath(); c.moveTo(-74, -16); c.bezierCurveTo(-56, -30, -44, -6, -24, -20); c.stroke()
  c.restore()
}
