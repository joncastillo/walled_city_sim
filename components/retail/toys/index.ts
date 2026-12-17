import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const plastic = (color: string) => new T.MeshPhongMaterial({ color, shininess: 60, specular: '#555555' })
let striped: T.Material | undefined

// All hanging pieces take their hook as origin and drop along -Y. Safe to batch.
export function netBalls(count = 3, seed = 1) {
  const g = new T.Group(), r = random(seed * 53 + 3)
  striped ??= new T.MeshPhongMaterial({ shininess: 50, map: canvasMap(256, 32, c => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f3d9b8' : '#d8452c'; c.fillRect(i * 16, 0, 16, 32) }
  }) })
  let y = -.2
  for (let i = 0; i < count; i++) {
    const size = .085 + r() * .02, x = (r() - .5) * .1, z = (r() - .5) * .08
    const ball = new T.Mesh(new T.SphereGeometry(size, 24, 16), striped)
    ball.position.set(x, y, z)
    ball.rotation.set(r() * 3, r() * 3, r() * 3)
    g.add(ball)
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5, grip = size * 1.03
      wire(g, [[0, y + size * 1.9, 0], [x + Math.cos(a) * grip * .75, y + size * .7, z + Math.sin(a) * grip * .75], [x + Math.cos(a + .3) * grip, y, z + Math.sin(a + .3) * grip],
        [x + Math.cos(a + .6) * grip * .6, y - size * .8, z + Math.sin(a + .6) * grip * .6], [x, y - size * 1.2, z]], .0012, '#4f9a4a')
    }
    y -= size * 1.75
  }
  rod(g, [0, 0, 0], [0, -.06, 0], .002, '#4f9a4a', 5)
  return g
}

export function pinwheels(count = 4) {
  const g = new T.Group(), tones = ['#c93a52', '#3f86b5', '#e4c14a', '#e8e1d2']
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * .12, y = -.12 - (i % 2) * .09
    rod(g, [x, 0, 0], [x, y, 0], .0012, '#8c7b5d', 4)
    for (let k = 0; k < 12; k++) {
      const petal = box(g, [0, 0, 0], [.052, .015, .002], tones[(i + k) % 2 ? i % 4 : 3]), a = k * Math.PI / 6
      petal.position.set(x + Math.cos(a) * .03, y + Math.sin(a) * .03, .004)
      petal.rotation.set(.5, 0, a, 'ZYX')
    }
    rod(g, [x, y, 0], [x, y, .012], .006, '#b3271e', 8)
  }
  return g
}

// Shopkeepers kept change in a tin hauled on a string.
export function moneyTin(drop = .5) {
  const g = new T.Group()
  rod(g, [0, 0, 0], [0, -drop, 0], .002, '#c3b48f', 5)
  wire(g, [[-.06, -drop - .09, 0], [-.04, -drop - .02, 0], [0, -drop, 0], [.04, -drop - .02, 0], [.06, -drop - .09, 0]], .0022, '#8d8a80')
  const label = new T.MeshLambertMaterial({ map: canvasMap(256, 128, c => {
    c.fillStyle = '#c93a1f'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#1c1512'
    c.textAlign = 'center'
    c.font = 'bold 48px "KaiTi",serif'
    for (const x of [64, 192]) { c.fillText('\u{5e38}', x, 56); c.fillText('\u{6eff}', x, 108) }
  }) })
  rod(g, [0, -drop - .27, 0], [0, -drop - .09, 0], .065, label, 24)
  rod(g, [0, -drop - .094, 0], [0, -drop - .086, 0], .067, '#a9a493', 24)
  return g
}

export function lollipops(seed = 1) {
  const g = new T.Group(), r = random(seed * 91 + 1), tones = ['#c92c2c', '#e58a2b', '#d9c23c', '#b84a86', '#6f3a1e'].map(plastic)
  rod(g, [0, 0, 0], [0, .11, 0], .05, '#b3271e', 20)
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, lean = .2 + (i / 34) * .95, length = .1 + r() * .03
    const tip = new T.Vector3(Math.cos(a) * Math.sin(lean) * length, .11 + Math.cos(lean) * length, Math.sin(a) * Math.sin(lean) * length)
    rod(g, [tip.x * .2, .1, tip.z * .2], [tip.x, tip.y, tip.z], .0015, '#ece5d4', 4)
    const pop = new T.Mesh(new T.SphereGeometry(.0135, 10, 8), tones[Math.floor(r() * 5)])
    pop.position.copy(tip)
    g.add(pop)
  }
  const badge = new T.Mesh(new T.CircleGeometry(.05, 24), new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasMap(128, 128, c => {
    c.fillStyle = '#f0b92c'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#c2261c'
    c.textAlign = 'center'
    c.font = 'italic bold 40px Georgia,serif'
    c.fillText('Pop', 64, 56)
    c.font = 'bold 36px "KaiTi",serif'
    c.fillText('\u{68d2}\u{68d2}\u{7cd6}', 64, 98, 112)
  }) }))
  badge.position.set(0, .31, 0)
  rod(g, [0, .1, -.004], [0, .27, -.004], .003, '#d9d0b8', 6)
  g.add(badge)
  return g
}

const covers: [string, string, string, string][] = [['\u{98db}\u{4fe0}', '#d9a52c', '#b3231b', '#1d3c73'], ['\u{6b66}\u{9928}', '#b8322a', '#f0d27a', '#1b1512'], ['\u{795e}\u{63a2}', '#2d6b86', '#f2dc9b', '#a82a20'], ['\u{5c0f}\u{9f8d}', '#4b7d3e', '#f4e3b0', '#8c1f1a']]
let comicLooks: T.Material[] | undefined

// Comic books pegged on a string along X, covers towards +Z.
export function comicLine(length: number, seed = 1) {
  const g = new T.Group(), r = random(seed * 61 + 5)
  comicLooks ??= covers.map(([name, ground, ink, figure], at) => new T.MeshLambertMaterial({ map: canvasMap(192, 256, c => {
    const s = random(at * 19 + 3)
    c.fillStyle = ground
    c.fillRect(0, 0, 192, 256)
    c.fillStyle = ink
    for (let i = 0; i < 18; i++) {
      c.beginPath()
      c.moveTo(96, 160)
      c.arc(96, 160, 210, i * Math.PI / 9, (i + .42) * Math.PI / 9)
      c.globalAlpha = .4
      c.fill()
    }
    c.globalAlpha = 1
    // A leaping fighter in flat colour.
    c.fillStyle = figure
    c.strokeStyle = figure
    c.lineCap = 'round'
    c.lineWidth = 24
    c.beginPath()
    c.moveTo(96, 128); c.lineTo(88, 176); c.lineTo(46 + s() * 20, 214)
    c.moveTo(88, 176); c.lineTo(140, 190); c.lineTo(168, 164 + s() * 30)
    c.stroke()
    c.lineWidth = 15
    c.beginPath()
    c.moveTo(96, 134); c.lineTo(48, 122 + s() * 24); c.lineTo(26, 94)
    c.moveTo(96, 134); c.lineTo(150, 124)
    c.stroke()
    c.fillStyle = '#e3b184'
    c.beginPath()
    c.arc(100, 102, 19, 0, 7)
    c.fill()
    c.fillStyle = '#17110e'
    c.beginPath()
    c.arc(100, 95, 20, Math.PI, 0)
    c.fill()
    c.textAlign = 'center'
    c.font = '900 64px "Microsoft JhengHei",sans-serif'
    c.lineWidth = 8
    c.strokeStyle = '#17110e'
    c.strokeText(name, 96, 64)
    c.fillStyle = ink
    c.fillText(name, 96, 64)
  }) }))
  wire(g, [[0, 0, 0], [length / 2, -.018, .006], [length, 0, 0]], .0014, '#a89a78')
  const n = Math.floor(length / .145)
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * length / n, y = -.016 * Math.sin(Math.PI * x / length)
    const book = box(g, [x, y - .094, .004 + (i % 2) * .006], [.13, .18, .005], comicLooks[Math.floor(r() * 4)])
    book.rotation.z = (r() - .5) * .07
    box(g, [x, y - .004, .014], [.009, .042, .011], '#c9a46a')
  }
  return g
}
