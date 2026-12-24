import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import { pictureMaterial } from '../../../materials/picture-material'

const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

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
  wire(g, [[-.07, -drop - .108, 0], [-.04, -drop - .02, 0], [0, -drop, 0], [.04, -drop - .02, 0], [.07, -drop - .108, 0]], .0022, '#8d8a80')
  // An old milk-powder tin: the label wraps it with one diamond toward the front (-Z) and one behind.
  const y = -drop - .18, label = pictureMaterial(pictures, 'money-tin', .08, { roughness: .42, metalness: .25 })
  const bare = new T.MeshStandardMaterial({ color: '#a9a493', roughness: .34, metalness: .75, envMapIntensity: .8 })
  const inside = new T.MeshStandardMaterial({ color: '#6c665a', roughness: .55, metalness: .6, side: T.BackSide })
  const wall = new T.CylinderGeometry(.065, .065, .18, 40, 8, true), at = wall.attributes.position
  // One knock in its side from years of swinging into the shelves.
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
    const hit = Math.max(0, 1 - Math.hypot(px - .045, py + .035, pz + .047) / .04)
    at.setXYZ(i, px * (1 - hit * .14), py, pz * (1 - hit * .14))
  }
  wall.computeVertexNormals()
  for (const finish of [label, inside]) {
    const shell = new T.Mesh(wall, finish)
    shell.position.y = y
    g.add(shell)
  }
  for (const [up, thick] of [[.09, .0038], [.074, .0018], [-.074, .0018], [-.09, .0042]]) {
    const rim = new T.Mesh(new T.TorusGeometry(.0655, thick, 6, 40), bare)
    rim.position.y = y + up
    rim.rotation.x = Math.PI / 2
    g.add(rim)
  }
  rod(g, [0, y - .089, 0], [0, y - .084, 0], .064, bare, 32)
  // Ears for the handle, and the day's coins showing over the rim.
  for (const s of [-1, 1]) rod(g, [s * .064, y + .072, 0], [s * .071, y + .072, 0], .009, bare, 10)
  const r = random(377), brass = new T.MeshStandardMaterial({ color: '#b08a42', roughness: .35, metalness: .8 })
  rod(g, [0, y + .03, 0], [0, y + .062, 0], .061, '#4c4232', 24)
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .049
    const coin = new T.Mesh(new T.CylinderGeometry(.011, .011, .0022, 12), r() < .5 ? brass : bare)
    coin.position.set(Math.cos(a) * d, y + .063 + r() * .012, Math.sin(a) * d)
    coin.rotation.set((r() - .5) * .9, 0, (r() - .5) * .9)
    g.add(coin)
  }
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
  const badge = new T.Mesh(new T.CircleGeometry(.05, 24), new T.MeshLambertMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#f0b92c'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#c2261c'
    c.textAlign = 'center'
    c.font = 'italic bold 40px Georgia,serif'
    c.fillText('Pop', 64, 56)
    c.font = 'bold 36px "KaiTi",serif'
    c.fillText('\u{68d2}\u{68d2}\u{7cd6}', 64, 98, 112)
  }) }))
  // Printed on both faces of the card, the stick between them, so neither side reads in mirror writing.
  badge.position.set(0, .31, .004)
  const back = badge.clone()
  back.position.z = -.004
  back.rotation.y = Math.PI
  rod(g, [0, .1, 0], [0, .27, 0], .003, '#d9d0b8', 6)
  g.add(badge, back)
  return g
}

let comicLooks: T.Material[] | undefined

// Comic books pegged on a string along X, covers towards +Z.
export function comicLine(length: number, seed = 1) {
  const g = new T.Group(), r = random(seed * 61 + 5)
  // Covers painted with P-H3-Image.
  comicLooks ??= (['comic1', 'comic2', 'comic3'] as const).map(name => new T.MeshLambertMaterial({ map: paintedMap(name, 'color') }))
  wire(g, [[0, 0, 0], [length / 2, -.018, .006], [length, 0, 0]], .0014, '#a89a78')
  const n = Math.floor(length / .145)
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * length / n, y = -.016 * Math.sin(Math.PI * x / length)
    const book = box(g, [x, y - .094, .004 + (i % 2) * .006], [.13, .18, .005], comicLooks[Math.floor(r() * 3)])
    book.rotation.z = (r() - .5) * .07
    box(g, [x, y - .004, .014], [.009, .042, .011], '#c9a46a')
  }
  return g
}
