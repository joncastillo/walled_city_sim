const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d')
const ink = '#150f27',
  gold = '#ffce46',
  mint = '#54ffdb',
  pink = '#ff466c',
  white = '#fff3cf'
function box(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function oval(x, y, w, h, color, line = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, 7)
  c.fillStyle = color
  c.fill()
  if (line) {
    c.lineWidth = line
    c.strokeStyle = ink
    c.stroke()
  }
}
function path(d, color, width = 5, edge = ink) {
  const p = new Path2D(d)
  if (color) {
    c.fillStyle = color
    c.fill(p)
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke(p)
  }
}
function label(str, x, y, size, color = white, border = 0, font = 'Arial') {
  c.font = '900 ' + size + 'px ' + font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (border) {
    c.lineWidth = border
    c.strokeStyle = ink
    c.strokeText(str, x, y)
  }
  c.fillStyle = color
  c.fillText(str, x, y)
}
function street() {
  c.lineJoin = c.lineCap = 'round'
  const sky = c.createLinearGradient(0, 0, 0, 540)
  sky.addColorStop(0, '#162040')
  sky.addColorStop(0.8, '#a64165')
  sky.addColorStop(1, ink)
  box(0, 0, 960, 540, sky)
  for (let i = 0; i < 16; i++) {
    const x = i * 60,
      y = 195 - Math.abs(i - 7.5) * 35 + 25 * Math.sin(i * 8)
    box(x, y, 62, 450, i % 2 ? '#25213f' : '#323154')
    for (let j = 0; j < 11; j++) {
      box(x, y + j * 42, 60, 4, ink)
      for (let k = 0; k < 3; k++)
        box(
          x + 3 + k * 18,
          y + 8 + j * 42,
          14,
          24,
          [ink, '#43717d', '#dc8062', ink, '#ffce83'][(i * 3 + j * j + k * 7 + j * i) % 5],
        )
      box(x + 28, y + 24 + j * 42, 23, 12, '#655172')
      oval(x + 44, y + 30, 5, 5, ink)
    }
  }
  for (let s = 0; s < 2; s++) {
    c.save()
    if (s) {
      c.translate(960, 0)
      c.scale(-1, 1)
    }
    for (let x of [10, 28, 125, 310]) {
      box(x, 0, 12, 480, ink)
      box(x + 2, 0, 3, 480, '#776383')
      for (let y = 20; y < 480; y += 80) box(x - 3, y, 18, 6, ink)
    }
    for (let j = 0; j < 4; j++) path('M0 ' + j * 30 + ' Q450 ' + (220 + j * 10) + ' 960 ' + j * 9, null, j + 2)
    c.restore()
  }
  for (const [x, word, color] of [
    [67, '\u9f8d\u57ce\u7259\u79d1', pink],
    [892, '\u9b5a\u86cb\u7c89\u9eb5', mint],
    [345, '\u7406\u9aee', mint],
    [614, '\u51b0\u5ba4', pink],
  ]) {
    box(x - 29, 76, 58, word.length * 47 + 16, ink)
    c.shadowBlur = 14
    c.shadowColor = color
    c.strokeStyle = color
    c.lineWidth = 3
    c.strokeRect(x - 24, 81, 48, word.length * 47 + 6)
    Array.from(word).forEach((l, i) => label(l, x, 110 + 47 * i, 37, color))
    c.shadowBlur = 0
  }
  box(0, 408, 960, 132, '#201830')
  for (let i = 0; i < 180; i++)
    box((i * 319) % 960, 410 + ((i * 43) % 130), i % 60, 3, ['#573052', '#245063', '#382445'][i % 3])
  for (let y of [342, 395]) {
    box(0, y, 960, 11, ink)
    box(0, y + 2, 960, 4, '#bb495c')
  }
  box(0, 0, 960, 540, '#0c062841')
  const bg = document.createElement('canvas')
  bg.width = 960
  bg.height = 540
  bg.getContext('2d').drawImage(canvas, 0, 0)
  return bg
}
const alley = street()
function face(lady, hurt, charge) {
  const skin = lady ? '#ffaf82' : '#ed945e',
    shade = lady ? '#db6059' : '#ba5040'
  if (lady) {
    for (let i = 0; i < 11; i++) {
      let x = Math.cos(i * 0.39 + 2) * 107,
        y = Math.sin(i * 0.39 + 2) * 107
      oval(x, y, 48, 49, '#422444', 6)
      oval(x - 7, y - 10, 25, 24, '#79416a')
      oval(x, y, 15, 15, '#392039')
    }
  } else {
    oval(-66, -28, 63, 82, ink)
    path('M-33 -92 Q-71 -162 -2 -118 L-21 -148 Q19 -142 19 -97', ink)
  }
  path('M-88 8 Q-117 -110 3 -107 Q85 -109 84 -3 Q135 64 79 95 Q18 135 -57 90 Q-95 76 -88 8', shade, 7)
  oval(-3, -17, 86, 86, skin)
  oval(21, 42, 78, 57, skin)
  oval(-81, 23, 26, 34, skin, 5)
  path('M-92 20 Q-79 1 -72 30', null, 5, shade)
  if (lady) {
    oval(-82, 57, 12, 19, gold, 4)
    for (let i = 0; i < 4; i++) {
      oval(-65 + 37 * i, -91, 24, 32, '#ff5374', 5)
      oval(-60 + 37 * i, -97, 10, 17, '#ffabb0', 3)
    }
  } else {
    oval(4, -82, 23, 8, '#ffce92')
    path('M-28 -61 Q0 -55 27 -63 M-16 -50 L15 -50', null, 3, shade)
  }
  for (let x of [4, 68]) {
    oval(x, 1, 23, 24, shade)
    if (hurt) path('M' + (x - 14) + ' -15 l29 15 -26 6', null, 7)
    else {
      oval(x, -9, 21, 22, white, 4)
      oval(x + 9, -7, 9, 14, ink)
      oval(x + 12, -11, 3, 4, white)
    }
  }
  path('M-28 -41 L26 -22 M54 -23 L89 -43', null, 13)
  if (lady) path('M-15 -20 l-16 -7 M-14 -12 l-16 -3', null, 5)
  oval(-26, 25, 23, 11, shade)
  oval(49, 15, 31, 19, shade, 4)
  oval(58, 9, 14, 6, skin)
  oval(36, 20, 7, 4, ink)
  if (!lady) path('M51 34 Q2 13 -10 56 L45 42 L85 51 Q77 26 51 34', ink)
  oval(43, 63, 39, hurt || charge ? 30 : 16, lady ? '#d62050' : shade, 4)
  oval(43, 62, 32, hurt || charge ? 23 : 11, ink)
  box(21, hurt || charge ? 45 : 54, 15, 14, white)
  box(51, hurt || charge ? 45 : 54, 13, 11, gold)
  oval(-22, 50, 4, 4, ink)
  if (!lady) for (let i = 0; i < 11; i++) oval(-28 + i * 10, 89 + (i % 3) * 5, 2, 3, ink)
}
function drawUncleArm(front, block, uppercut, reach, skin) {
  const blend = (rest, extended) => rest + (extended - rest) * reach
  const sx = front ? blend(-104, -48) : 62
  const sy = blend(147, 119)
  const ex = blend(front ? -59 : 98, uppercut ? 214 : front ? 132 : 192)
  const ey = blend(block ? 154 : 194, uppercut ? 122 : 72)
  const x = blend(front ? (block ? 62 : 12) : 129, 304)
  const y = blend(front ? (block ? 37 : 125) : block ? -26 : 76, uppercut ? -48 : 5)
  const arm = `M${sx} ${sy} L${ex} ${ey} L${x} ${y}`
  path(arm, null, 72)
  path(arm, null, 60, skin)
  // Align the cuff with the forearm, even when the elbow drops for an uppercut.
  c.translate(x, y)
  c.rotate(Math.atan2(x - ex, ey - y))
  if (front) c.scale(-1, 1)
}
function fighter(lady, x, y, t, move, reach, hurt, block, charge, palm) {
  c.save()
  c.translate(x, y + Math.sin(t * 5 + Number(lady)) * 4)
  c.scale(lady ? -1 : 1, 1)
  const shirt = lady ? '#e72e59' : '#18b6ae',
    skin = lady ? '#ffaf82' : '#ed945e'
  c.rotate(hurt ? -0.24 : charge ? -0.12 : reach * 0.14)
  oval(-28, 219, 144, 146, shirt, 8)
  if (lady) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) oval(-105 + i * 40, 142 + j * 38, 8, 8, '#ff906f')
  } else path('M-88 97 Q5 223 66 92 L46 245 L-66 245Z', white)
  c.save()
  c.rotate(hurt ? -0.32 : 0)
  face(lady, hurt, charge)
  c.restore()
  for (let front of [false, true]) {
    const active = (move === 0) === front
    const r = active ? reach : 0
    c.save()
    if (!lady) {
      drawUncleArm(front, block, move === 2, r, skin)
    } else {
      let dx = front ? 5 : 108,
        dy = front ? 148 : 103
      if (block) {
        dx = front ? 93 : 128
        dy = front ? 21 : -55
      }
      if (charge && active) {
        dx = -128
        dy = -18
      }
      dx += (304 - dx) * r
      dy += ((move === 2 ? -48 : 5) - dy) * r
      let d = 'M' + (front ? -109 : 69) + ' 192 Q' + (dx - 85) + ' ' + (dy + 120) + ' ' + dx + ' ' + dy
      path(d, null, 73)
      path(d, null, 60, skin)
      c.translate(dx, dy)
      c.rotate(r * (move === 2 ? 0 : 1.25) + 0.2)
    }
    box(-35, 23, 70, 32, ink)
    box(-30, 28, 60, 21, shirt)
    box(-30, 33, 60, 5, white)
    oval(0, 0, 41, 36, skin, 5)
    for (let i = 0; i < 4; i++) {
      const h = r && palm && move !== 2 ? 16 + r * (33 - Math.abs(i - 2) * 7) : 16
      oval(-30 + i * 19, -12 - h, 12, h + 6, skin, 4)
    }
    oval(28, 3, 15, 23, skin, 4)
    c.restore()
  }
  c.restore()
}
