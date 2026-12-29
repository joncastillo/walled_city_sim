import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { pictureMaterial } from '../../../materials/picture-material'

export { pinwheels } from './pinwheels'

const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

const plastic = (color: string) => new T.MeshPhongMaterial({ color, shininess: 60, specular: '#555555' })

export { netBalls, netBag } from './net-balls'

let tinPlate: T.Material | undefined

// Tinplate gone dull, with rust freckles that gather into patches.
function tarnished() {
  return tinPlate ??= new T.MeshStandardMaterial({ roughness: .42, metalness: .65, envMapIntensity: .8, map: canvasMap(512, 64, c => {
    const r = random(541)
    c.fillStyle = '#aaa595'
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? '#4e473a38' : '#e6e1d030'; c.fillRect(r() * 512, r() * 64, 2 + r() * 18, 1) }
    for (let patch = 0; patch < 13; patch++) {
      const x = r() * 512, y = r() * 64
      for (let i = 0; i < 38; i++) {
        c.fillStyle = ['#7a4520b0', '#9a5f2a90', '#4a2a1690'][i % 3]
        c.beginPath(); c.arc(x + (r() - .5) * r() * 60, y + (r() - .5) * 30, .5 + r() * 2.4, 0, 7); c.fill()
      }
    }
  }) })
}

// Shopkeepers kept change in a tin hauled on a string.
export function moneyTin(drop = .5) {
  const g = new T.Group()
  rod(g, [0, 0, 0], [0, -drop, 0], .002, '#c3b48f', 5)
  wire(g, [[-.07, -drop - .108, 0], [-.04, -drop - .02, 0], [0, -drop, 0], [.04, -drop - .02, 0], [.07, -drop - .108, 0]], .0022, '#8d8a80')
  // The cord is knotted round the top of the handle, and the handle's ends are turned down outside the ears.
  const knot = new T.Mesh(new T.SphereGeometry(.0052, 10, 8), new T.MeshLambertMaterial({ color: '#b5a57e' }))
  knot.position.y = -drop
  g.add(knot)
  for (const s of [-1, 1]) {
    wire(g, [[s * .07, -drop - .108, 0], [s * .0732, -drop - .112, 0], [s * .0736, -drop - .125, 0]], .0022, '#8d8a80')
  }
  // An old milk-powder tin: the label wraps it with one diamond toward the front (-Z) and one behind.
  const y = -drop - .18, label = pictureMaterial(pictures, 'money-tin', .08, { roughness: .42, metalness: .25 })
  const bare = tarnished()
  const coinSilver = new T.MeshStandardMaterial({ color: '#a9a493', roughness: .34, metalness: .75, envMapIntensity: .8 })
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
    const coin = new T.Mesh(new T.CylinderGeometry(.011, .011, .0022, 12), r() < .5 ? brass : coinSilver)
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

export { comicLine } from './comics'
