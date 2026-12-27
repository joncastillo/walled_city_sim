import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/surfaces'

// Small things a keeper pins, hangs and lays about an open shop. All invented.

// Hand-written price slips folded over the shelf edges. Faces -Z; x0 to x1 along the shelf run.
const slips = new Map<string, T.Material>()
function slip(price: string, red: boolean) {
  let m = slips.get(price + red)
  if (!m) slips.set(price + red, m = new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasMap(96, 64, c => {
    c.fillStyle = red ? '#c4432f' : '#e3d9b8'; c.fillRect(0, 0, 96, 64)
    c.fillStyle = red ? '#f6e6b0' : '#8a2216'; c.font = 'bold 40px "Noto Serif CJK TC",serif'; c.textAlign = 'center'
    c.fillText(price, 48, 46, 86)
    c.fillStyle = 'rgba(90,70,30,.25)'; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % 96, (i * 53) % 64, 3, 2)
  }) }))
  return m
}
export function priceSlips(x0: number, x1: number, heights: number[], z: number, seed: number) {
  const g = new T.Group(), r = random(seed * 67 + 5)
  const prices = ['5\u6beb', '8\u6beb', '$1', '$1.5', '$2', '$3', '\u7279\u50f9']
  for (const y of heights) for (let x = x0 + .14; x < x1 - .1; x += .26 + r() * .22) {
    const tag = new T.Mesh(new T.PlaneGeometry(.085, .055), slip(prices[Math.floor(r() * prices.length)], r() < .25))
    tag.position.set(x, y - .036, z - .006)
    tag.rotation.set(0, Math.PI, (r() - .5) * .16)
    g.add(tag)
  }
  return g
}

// A coir mat at a shop's threshold, its pile rubbed pale where people step, with sweepings caught at its edge.
let coir: T.Material | undefined
export function doorMat(seed: number) {
  const g = new T.Group(), r = random(seed * 41 + 9)
  coir ??= new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(256, 128, c => {
    const q = random(77)
    c.fillStyle = '#7a5c33'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 5200; i++) { c.fillStyle = ['#a9844c', '#4d3a1f', '#93703d'][i % 3]; c.fillRect(q() * 256, q() * 128, 1, 2 + q() * 4) }
    c.strokeStyle = '#3b2a16'; c.lineWidth = 7; c.strokeRect(9, 9, 238, 110)
    c.fillStyle = '#6e1f16'; c.font = 'bold 46px "Noto Serif CJK TC",serif'; c.textAlign = 'center'; c.fillText('\u51fa\u5165\u5e73\u5b89', 128, 80)
    const worn = c.createRadialGradient(128, 64, 8, 128, 64, 90)
    worn.addColorStop(0, 'rgba(196,172,128,.55)'); worn.addColorStop(1, 'rgba(196,172,128,0)')
    c.fillStyle = worn; c.fillRect(0, 0, 256, 128)
  }) })
  const mat = new T.Mesh(new T.BoxGeometry(.62, .012, .34), coir)
  mat.position.y = .012
  g.add(mat)
  g.rotation.y = (r() - .5) * .12
  for (let i = 0; i < 26; i++) box(g, [(r() - .5) * .75, .009 + r() * .004, .19 + r() * .05], [.006 + r() * .022, .003, .005 + r() * .012],
    ['#c9b98c', '#8a6a3a', '#4c5230', '#d8d2c0'][Math.floor(r() * 4)]).rotation.y = r() * 3
  return g
}

// Beside a hung tube: a sticky fly paper coiled from the ceiling, and the surface conduit down to a brown switch.
let paper: T.Material | undefined
export function tubeFittings(seed: number) {
  const g = new T.Group(), r = random(seed * 23 + 3)
  paper ??= new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .2, metalness: .1, map: canvasMap(32, 512, c => {
    const q = random(5)
    c.fillStyle = '#b08a2c'; c.fillRect(0, 0, 32, 512)
    for (let i = 0; i < 150; i++) { c.fillStyle = '#1d1810'; c.beginPath(); c.ellipse(q() * 32, q() * 512, 1 + q() * 2, 1 + q() * 3, q() * 3, 0, 7); c.fill() }
  }) })
  const strip = new T.PlaneGeometry(.042, .52, 1, 60), p = strip.attributes.position
  for (let i = 0; i < p.count; i++) {
    const turn = (p.getY(i) + .26) * 17, x = p.getX(i)
    p.setXYZ(i, x * Math.cos(turn), p.getY(i), x * Math.sin(turn))
  }
  strip.computeVertexNormals()
  const coil = new T.Mesh(strip, paper)
  coil.position.set(0, -.3 - r() * .06, 0)
  g.add(coil)
  box(g, [0, -.02, 0], [.028, .05, .028], '#8c2a1c')
  wire(g, [[0, 0, 0], [0, .08, 0]], .0012, '#2a2620')
  return g
}

export function wallSwitch(top: number) {
  const g = new T.Group()
  rod(g, [0, 1.42, 0], [0, top, 0], .008, '#8d8a7c', 6)
  for (let y = 1.7; y < top; y += .34) box(g, [0, y, 0], [.03, .012, .02], '#55523f')
  box(g, [0, 1.38, -.006], [.075, .11, .035], '#3d2416')
  rod(g, [0, 1.38, -.022], [0, 1.395, -.045], .007, '#d9d2bc', 8)
  return g
}
