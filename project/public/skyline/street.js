function newspaper(x, y, angle, size = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size)
  rect(-12, -9, 24, 18, ink)
  rect(-10, -7, 20, 14, '#b6bcc6')
  rect(-10, -7, 18, 12, '#fff4cf')
  rect(-9, -6, 16, 3, red)
  rect(-9, -2, 6, 6, '#345072')
  for (let i = 0; i < 3; i++) rect(-2, -2 + i * 2, 9, 1, ink)
  c.restore()
}
function animal(x, y, cat, size, blink = false) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(size, size)
  const fur = blink ? white : cat ? '#9b92be' : '#e78943',
    dark = cat ? '#473957' : '#8f4737'
  const bob = Math.round(Math.sin(t * 14))
  rect(-7, 5, 14, 2, '#060919aa')
  rect(-4, -1, 8, 7, ink)
  rect(-3, 0, 6, 5, fur)
  for (const d of [-1, 1]) {
    const step = bob * d
    rect(3 * d - 2, 3 + step, 4, 4, ink)
    rect(3 * d - 1, 4 + step, 2, 2, white)
  }
  c.translate(0, bob)
  rect(-6, -6, 12, 9, ink)
  rect(-5, -5, 10, 7, fur)
  for (const d of [-1, 1]) {
    c.save()
    c.scale(d, 1)
    if (cat) {
      rect(3, -9, 3, 5, ink)
      rect(4, -8, 1, 4, '#ff779b')
      rect(5, 0, 3, 1, white)
      rect(6, -2, 2, 1, white)
    } else {
      rect(5, -5, 3, 6, ink)
      rect(5, -4, 2, 4, dark)
    }
    rect(2, -3, 2, 2, ink)
    rect(2, -3, 1, 1, cat ? gold : white)
    c.restore()
  }
  rect(-2, -1, 4, 3, white)
  rect(-1, -1, 2, 2, ink)
  rect(-1, 2, 2, 2, '#fc5774')
  c.restore()
}
function reader(e) {
  c.save()
  c.translate(Math.round(e.x), Math.round(e.y))
  c.scale(3, 3)
  rect(-8, 4, 16, 4, ink)
  rect(-6, 4, 12, 2, '#835148')
  rect(-6, -2, 12, 8, ink)
  rect(-5, -1, 10, 6, '#42887c')
  rect(-4, -8, 8, 7, ink)
  rect(-3, -7, 6, 5, '#f2ad7d')
  rect(-4, -10, 8, 3, '#ae4a44')
  rect(-5, -8, 10, 2, '#ee7854')
  rect(-2, -5, 1, 1, ink)
  rect(1, -5, 1, 1, ink)
  rect(-4, 1, 8, 3, '#dbc594')
  rect(-6, 0, 2, 2, '#f2ad7d')
  rect(4, 0, 2, 2, '#f2ad7d')
  c.restore()
  if (e.served) newspaper(e.x, e.y + 6, 0, 0.9)
  else text('PAPER?', e.x, e.y - 38, 13, aqua)
}
function drawStack() {
  rect(0, 42, 480, 27, '#070921ee')
  text('PAPERS ' + ammo + '/' + capacity(), 82, 55, 16, ammo ? white : red)
  for (let i = 0; i < capacity(); i++) {
    rect(155 + i * 16, 48, 13, 13, '#3a3c55')
    rect(155 + i * 16, 48, i < ammo ? 13 : i === ammo ? Math.floor(13 * refill) : 0, 13, i < ammo ? gold : aqua)
  }
  text(ammo ? 'SPACE / THROW' : 'REFILLING', 396, 55, 15, ammo ? white : gold)
}
