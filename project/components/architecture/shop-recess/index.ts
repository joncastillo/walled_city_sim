import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'
import { wallClock } from '../../household/wall-clock'

// The inside of a small ground-floor shop: its rear wall and its floor. Metres.

// Terrazzo cast in squares with thin metal strips, and grime along the back.
export function terrazzoFloor(width: number, depth: number, seed = 1) {
  const r = random(seed * 191 + 3)
  const px = 220, w = Math.round(width * px), h = Math.round(depth * px)
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#8b8673'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w * h / 45; i++) {
      c.fillStyle = ['#d8d2bc', '#4c493e', '#8a4a34', '#b7b09a', '#2f3a30'][Math.floor(r() * 5)]
      c.globalAlpha = .65
      c.beginPath()
      c.ellipse(r() * w, r() * h, .8 + r() * 2.6, .6 + r() * 1.8, r() * 3, 0, 6.3)
      c.fill()
    }
    c.globalAlpha = 1
    for (let x = 0; x < w; x += px * .6) { c.fillStyle = '#4a4232'; c.fillRect(x, 0, 3, h) }
    for (let y = h % (px * .6); y < h; y += px * .6) { c.fillStyle = '#4a4232'; c.fillRect(0, y, w, 3) }
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() < .6 ? r() * h * .25 : r() * h, reach = 8 + r() ** 2 * 80
      const stain = c.createRadialGradient(x, y, 0, x, y, reach)
      stain.addColorStop(0, '#2b23165c')
      stain.addColorStop(1, '#2b231600')
      c.fillStyle = stain
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .38, metalness: 0 })
}

// Painted plaster with a darker dado, a calendar, a clock and goods on nails.
// Origin at the centre of the wall face on the floor, facing -Z.
export function shopBackwall(width: number, seed = 1, height = 2.46) {
  const g = new T.Group(), r = random(seed * 829 + 17)
  const px = 200, w = Math.round(width * px), h = Math.round(height * px)
  const paint = ['#a9b39a', '#c2b490', '#9fb0ac', '#b9a78c'][seed % 4]
  const dado = ['#4d6a56', '#6b4a34', '#3f5f66', '#5c4a3c'][seed % 4]
  const map = canvasMap(w, h, c => {
    c.fillStyle = paint
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 240; i++) {
      const x = r() * w, y = r() * h, reach = 6 + r() ** 2 * 90
      const stain = c.createRadialGradient(x, y, 0, x, y, reach)
      stain.addColorStop(0, r() < .7 ? '#54422833' : '#f1ead028')
      stain.addColorStop(1, '#54422800')
      c.fillStyle = stain
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    c.fillStyle = dado
    c.fillRect(0, h - 1.02 * px, w, 1.02 * px)
    c.fillStyle = '#2b2018'
    c.fillRect(0, h - 1.04 * px, w, .022 * px)
    // Paint flaked to render along the skirting and in patches.
    for (let i = 0; i < 900; i++) {
      const low = r() < .75
      c.fillStyle = r() < .5 ? '#8f8878' : '#6d675a'
      c.beginPath()
      c.ellipse(r() * w, low ? h - r() ** 3 * .34 * px : r() * h, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 26; i++) { c.fillStyle = '#4a371f30'; c.fillRect(r() * w, 0, 2 + r() * 7, 40 + r() * 190) }
  })
  const wall = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .85 }))
  wall.rotation.y = Math.PI
  wall.position.y = height / 2
  g.add(wall)
  box(g, [0, .05, -.012], [width, .1, .02], reclaimed(3))
  box(g, [0, 2.06, -.016], [width, .05, .024], reclaimed(seed))
  calendar(g, -width * .34, 1.82, seed)
  const clock = wallClock(seed % 2 ? 'round' : 'square', ['#a8322a', '#2f5a48', '#2d4a70'][seed % 3])
  clock.position.set(width * .3, 2.2, -.002)
  clock.rotation.y = Math.PI
  clock.traverse(o => { o.userData.live = true })
  g.add(clock)
  // Cords of dried goods and a feather duster on nails above the shelving.
  const iron = aged('#4a4238'), straw = new T.MeshStandardMaterial({ color: '#8d6c3c', roughness: .9 })
  for (let i = 0; i < 5; i++) {
    const x = -width / 2 + .65 + i * .22 + r() * .06, y = 2.04, drop = .09 + r() * .09
    rod(g, [x, y, 0], [x, y, -.035], .004, iron, 5)
    rod(g, [x, y, -.03], [x, y - drop, -.03], .0022, straw, 4)
    for (let k = 0; k < 5; k++) {
      const bead = new T.Mesh(new T.SphereGeometry(.022, 8, 6), straw)
      bead.scale.set(1, 1.25, .7)
      bead.position.set(x + (r() - .5) * .03, y - drop - k * .026, -.032)
      g.add(bead)
    }
  }
  return g
}

// A one-page calendar with its pad of days.
function calendar(g: T.Group, x: number, y: number, seed: number) {
  const map = canvasMap(256, 384, c => {
    c.fillStyle = '#e8dfc4'
    c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#a8261c'
    c.fillRect(12, 12, 232, 176)
    c.fillStyle = '#f1d27a'
    c.textAlign = 'center'
    c.font = 'bold 110px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(seed % 2 ? '\u798f' : '\u8ca1', 128, 142)
    c.fillStyle = '#2a2018'
    c.font = 'bold 30px "Noto Serif CJK TC",serif'
    c.fillText('\u4e00\u4e5d\u516b\u4e5d\u5e74', 128, 224)
    c.font = 'bold 96px Georgia,serif'
    c.fillText(String(3 + seed * 5 % 26), 128, 316)
    c.font = 'bold 24px Arial'
    c.fillText('APRIL 1989', 128, 356)
    for (let i = 0; i < 500; i++) { c.fillStyle = '#6a52301c'; c.fillRect((i * 97) % 256, (i * 57) % 384, 2 + i % 6, 2 + i % 4) }
  })
  const sheet = new T.PlaneGeometry(.27, .405, 6, 8), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) if (at.getY(i) < -.12) at.setZ(i, (-.12 - at.getY(i)) * .25 * (at.getX(i) / .135) ** 2)
  sheet.computeVertexNormals()
  const page = new T.Mesh(sheet, new T.MeshStandardMaterial({ map, roughness: .75 }))
  page.position.set(x, y, -.008)
  page.rotation.y = Math.PI
  g.add(page)
  box(g, [x, y + .212, -.012], [.285, .022, .012], aged('#55503f'))
}
