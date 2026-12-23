import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Torn paper lying about. Headlines and brands are invented; nothing copies a real publication.

// Cut a ragged outline out of a filled canvas.
function tear(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, bite: number) {
  c.globalCompositeOperation = 'destination-in'
  c.fillStyle = '#000'
  c.beginPath()
  const edge = () => bite * r() * r()
  for (let x = 0; x <= w; x += 14) c.lineTo(x, edge())
  for (let y = 0; y <= h; y += 14) c.lineTo(w - edge(), y)
  for (let x = w; x >= 0; x -= 14) c.lineTo(x, h - edge())
  for (let y = h; y >= 0; y -= 14) c.lineTo(edge(), y)
  c.fill()
  c.globalCompositeOperation = 'source-over'
}

function soil(c: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  for (let i = 0; i < 34; i++) {
    c.fillStyle = 'rgba(92,70,36,' + r() * .2 + ')'
    c.beginPath()
    c.ellipse(r() * w, r() * h, 4 + r() * r() * 90, 3 + r() * r() * 60, r() * 3, 0, 6.3)
    c.fill()
  }
}

const sheet = (map: T.Texture) => new T.MeshLambertMaterial({ map, color: '#cfc9bd', side: T.DoubleSide, alphaTest: .5 })

export function newsprint(n: number) {
  const r = random(331 + n * 53)
  return sheet(canvasMap(512, 448, c => {
    c.fillStyle = n % 2 ? '#c8bea1' : '#d3cbb3'
    c.fillRect(0, 0, 512, 448)
    c.textAlign = 'center'
    c.fillStyle = '#8c2a1c'
    c.fillRect(18, 16, 476, 54)
    c.fillStyle = '#efe4c8'
    c.font = 'bold 40px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(['\u{6771}\u{65b9}\u{665a}\u{5831}', '\u{8857}\u{574a}\u{65e5}\u{5831}'][n % 2], 256, 57)
    c.fillStyle = '#1d1b16'
    c.font = 'bold 54px "Noto Serif CJK TC",serif'
    c.fillText(['\u{7c73}\u{50f9}\u{4eca}\u{8d77}\u{8abf}\u{5347}', '\u{5929}\u{6587}\u{53f0}\u{639b}\u{98a8}\u{7403}'][n % 2], 256, 130, 470)
    const photo = n % 2 ? 20 : 272
    c.fillStyle = '#77735f'
    c.fillRect(photo, 150, 220, 140)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = r() < .5 ? '#3f3d33aa' : '#a9a48daa'
      c.fillRect(photo + r() * 200, 150 + r() * 120, 3 + r() * 22, 3 + r() * 30)
    }
    // Columns set downwards, as strokes too small to read.
    for (let x = 486; x > 20; x -= 13) for (let y = 148; y < 430; y += 10) {
      if (x > photo - 6 && x < photo + 224 && y < 296) continue
      if (r() < .1) continue
      c.fillStyle = '#35322acc'
      for (let k = 0; k < 4; k++) c.fillRect(x + r() * 6, y + r() * 6, 2 + r() * 5, 1.4)
    }
    for (const y of [142, 302]) c.fillRect(20, y, 472, 2)
    soil(c, 512, 448, r)
    tear(c, 512, 448, r, 56)
  }))
}

// Wrapping paper, a cigarette carton flap, a handbill and brown bag paper.
export function wrapper(n: number) {
  const r = random(907 + n * 41)
  return sheet(canvasMap(256, 224, c => {
    c.fillStyle = ['#9b764c', '#d8d1bf', '#b9a6a0', '#8f8574'][n]
    c.fillRect(0, 0, 256, 224)
    c.textAlign = 'center'
    if (n === 1) {
      c.fillStyle = '#a5271f'
      c.fillRect(0, 62, 256, 92)
      c.fillStyle = '#f0dfae'
      c.font = 'bold 52px "KaiTi",serif'
      c.fillText('\u{51a0}\u{83ef}\u{9905}\u{5bb6}', 128, 128)
    } else if (n === 2) {
      c.fillStyle = '#6d1d2a'
      c.font = 'bold 46px "KaiTi",serif'
      c.fillText('\u{5927}\u{6e1b}\u{50f9}', 128, 70)
      for (let y = 96; y < 200; y += 18) c.fillRect(34, y, 120 + r() * 68, 5)
    } else for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .5 ? '#3a2c1a33' : '#e8dcc033'
      c.fillRect(r() * 256, r() * 224, 1 + r() * 9, 1)
    }
    c.strokeStyle = '#00000030'
    for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.moveTo(r() * 256, r() * 224)
      c.lineTo(r() * 256, r() * 224)
      c.stroke()
    }
    soil(c, 256, 224, r)
    tear(c, 256, 224, r, 46)
  }))
}
