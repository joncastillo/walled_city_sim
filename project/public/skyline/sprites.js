const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d')
const aqua = '#54ffe0',
  gold = '#ffce57',
  red = '#ff4668',
  ink = '#090c21',
  white = '#f1fcff'
function rect(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function text(msg, x, y, size, color = white, font = 'monospace') {
  c.font = '900 ' + size + 'px ' + font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 5
  c.strokeStyle = ink
  c.strokeText(msg, x, y)
  c.fillStyle = color
  c.fillText(msg, x, y)
}
function glow(x, y, r, color) {
  c.shadowColor = color
  c.shadowBlur = 10
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
  c.shadowBlur = 0
}
function roofs(scroll) {
  rect(0, 0, 480, 700, '#11132d')
  for (let i = 0; i < 130; i++) {
    const y = ((i * 157 + scroll * 0.35) % 780) - 80,
      x = (i * 109) % 480
    rect(x, y, 45, 65, '#1c2241')
    rect(x + 4, y + 4, 37, 56, '#0d172f')
    for (let j = 0; j < 5; j++) rect(x + 6, y + 10 * j, 22, 4, (j + i) % 3 ? '#254057' : '#68485a')
  }
  rect(0, 0, 480, 700, '#05092374')
  for (let side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    for (let i = 0; i < 9; i++) {
      const y = ((i * 112 + scroll + side * 50) % 1008) - 160,
        w = 54 + ((i * 31 + side * 21) % 45)
      rect(0, y, w + 7, 112, ink)
      rect(0, y, w, 109, '#43506a')
      rect(0, y + 4, w - 4, 100, '#252d49')
      for (let j = 0; j < 7; j++) {
        rect(w - 17, y + 7 + j * 14, 9, 9, ink)
        rect(w - 15, y + 8 + j * 14, 5, 6, (i + j) % 4 ? '#36738c' : '#e2a65c')
      }
      rect(5, y + 14, 28, 34, '#5e6475')
      rect(8, y + 17, 22, 28, '#202441')
      for (let j = 0; j < 6; j++) rect(10, y + 20 + j * 4, 18, 2, '#455272')
      rect(0, y + 63, w - 23, 7, '#684858')
      rect(0, y + 64, w - 23, 2, '#bc7671')
      if (i % 3 === 0) {
        rect(w - 25, y, 29, 85, ink)
        const color = side ? '#38d0cd' : '#e04a78'
        rect(w - 24, y + 3, 2, 79, color)
        Array.from(side ? '\u9f8d\u57ce\u51b0\u5ba4' : '\u96fb\u5668\u7dad\u4fee').forEach((l, j) =>
          text(l, w - 10, y + 13 + j * 19, 16, color),
        )
      }
    }
    c.restore()
  }
  for (let i = 0; i < 50; i++) rect((i * 283) % 480, (i * 139 + scroll * 2) % 700, 1, 16, '#a7dbff38')
}
// Each row describes half a ship, from its left edge to its centre.
const ships = [
  [
    '......3',
    '......4',
    '.....34',
    '.....24',
    '.3..321',
    '.4..211',
    '.4.3244',
    '3432244',
    '4324423',
    '2212344',
    '1..21..',
  ],
  ['3....33', '43..344', '2433222', '.242112', '.324444', '..23443', '.31.22.', '21.....'],
  ['..3.333', '..44422', '.342234', '3421142', '.344222', '..23344', '...3244', '....223', '.....22'],
  [
    '33.......33333',
    '443....3344444',
    '2443..34222222',
    '14443342111111',
    '12444321333333',
    '14212324444444',
    '443.1224411111',
    '42..1322413333',
    '3..34312134444',
    '..342.32444444',
    '..42...3233333',
    '..2.....212222',
  ],
]
function ship(x, y, id, size, color, blink = false) {
  const rows = ships[id],
    colors = [ink, '#332553', '#67709f', color, white]
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] !== '.') {
        const dx = (row.length - 1 - i) * size,
          dy = y + (j - rows.length / 2) * size
        const paint = blink ? white : colors[row[i]]
        rect(x - dx - size / 2, dy, size, size, paint)
        rect(x + dx - size / 2, dy, size, size, paint)
      }
  })
}
function pilot(x, y, size, t) {
  for (let d of [-1, 1]) {
    const a = x + d * 3 * size
    rect(a - size / 2, y + 4 * size, size, size * (2 + Math.sin(t * 42)), gold)
    glow(a, y + 5 * size, size * 0.55, aqua)
  }
  ship(x, y, 0, size, aqua)
}
function banner(t) {
  rect(0, 0, 480, 700, '#060a2444')
  text('K O W L O O N   /   1 9 9 2', 240, 97, 17, aqua)
  c.save()
  c.translate(240, 216)
  c.transform(1, -0.09, -0.17, 1, 0, 0)
  for (let [word, y, color] of [
    ['SKYLINE', -35, white],
    ['EXPRESS', 36, gold],
  ]) {
    for (let i = 10; i >= 0; i -= 2) text(word, 0, y + i, 79, i ? '#bd315d' : color, 'Impact, Arial')
  }
  c.restore()
  for (let d of [-1, 1]) ship(240 + d * 148, 349 + Math.cos(t * 3) * 10, 1, 4, red)
  pilot(240, 400 + Math.sin(t * 3) * 9, 9, t)
  text('THREE DISTRICTS  /  ONE LAST DELIVERY', 240, 526, 16, aqua)
}
