// Uniform and satchel based on the project's P09 study, /references/thumb-study-4.webp (Greg Girard).
function postman(x, y, scale, time, throwing = 0) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(throwing === -1 ? -scale : scale, scale)
  throwing = Math.abs(throwing)
  const step = Math.sin(time * 13),
    navy = '#253865',
    blue = '#4966a1',
    tan = '#ffb577',
    brown = '#91462f'
  rect(-8, 10, 16, 2, '#07091b99')
  function part(x, y, w, h, color) {
    rect(x - 1, y - 1, w + 2, h + 2, ink)
    rect(x, y, w, h, color)
  }
  for (const side of [-1, 1]) {
    const foot = side * step * 2
    part(side * 2 - 1, 3, 3, 6 + Math.round(foot), navy)
    rect(side * 2 - 1, 4, 1, 3, blue)
    rect(side * 2 - 1, 8 + foot, 4, 2, ink)
  }
  c.translate(0, Math.round(Math.abs(step)))
  part(-4, -3, 9, 7, white)
  rect(-4, 2, 9, 2, '#95c6d0')
  for (let i = 0; i < 8; i++) rect(3 - i, -4 + i, 2, 2, brown)
  part(-5, -9, 10, 5, tan)
  rect(-5, -9, 3, 4, ink)
  rect(-3, -8, 2, 3, '#342337')
  rect(-4, -7, 2, 2, '#dd7650')
  rect(-1, -8, 6, 1, '#e08552')
  rect(1, -8, 2, 2, ink)
  rect(5, -7, 1, 1, tan)
  rect(3, -6, 2, 1, brown)
  rect(0, -6, 1, 1, '#d7784a')
  rect(-1, -5, 2, 1, '#db7f4f')
  part(-5, -12, 10, 3, navy)
  rect(-3, -13, 7, 1, blue)
  rect(-4, -10, 10, 1, blue)
  rect(1, -9, 7, 1, ink)
  rect(2, -12, 2, 2, gold)
  part(-8, 0, 7, 7, brown)
  rect(-8, 0, 7, 3, '#cd7541')
  rect(-7, 1, 5, 1, white)
  rect(-6, 3, 2, 2, gold)
  for (const s of [-1, 1]) {
    const arm = throwing === s ? 4 : 0
    const wrist = arm ? -3 : Math.round(-step * s)
    part(s === 1 ? 5 : -7 - arm, -3, 3 + arm, 3, white)
    part(s === 1 ? 6 + arm : -7 - arm, wrist, 2, 3, tan)
  }
  c.restore()
}
function letter(x, y, size) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  rect(-9, -6, 18, 12, ink)
  rect(-8, -5, 16, 10, white)
  for (let i = 0; i < 4; i++) {
    rect(-8 + i * 2, -5 + i, 2, 2, '#5288b1')
    rect(6 - i * 2, -5 + i, 2, 2, '#5288b1')
  }
  rect(-2, -1, 4, 3, red)
  c.restore()
}
