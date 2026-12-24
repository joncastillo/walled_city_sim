import * as T from 'three'
import { box, rod, place, random, canvasMap, type Shop } from './kit'
import { rooftopSign } from '../../../../components/signs/rooftop-sign'

// A dentist's rooftop sign read from the distant views of the block (P60, south facade), with the roofs round it.
// Sizes are estimates from storey heights. The lit fronts of P61 are in night-front.ts.

type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void
function face(w: number, h: number, seed: number, paint: Paint, self = 0) {
  const map = canvasMap(w, h, c => paint(c, w, h, random(seed)))
  map.anisotropy = 8
  const m = new T.MeshStandardMaterial({ map, roughness: .85 })
  if (self) { m.emissive.set('#ffffff'); m.emissiveMap = map; m.emissiveIntensity = self }
  return m
}
function stains(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, amount = 1) {
  for (let i = 0; i < 220 * amount; i++) {
    c.fillStyle = r() < .72 ? 'rgba(46,32,20,.09)' : 'rgba(228,214,190,.09)'
    c.beginPath()
    c.ellipse(r() * w, r() * h, 2 + r() * r() * w * .07, 2 + r() * r() * h * .07, 0, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 40 * amount; i++) {
    c.fillStyle = 'rgba(38,28,18,.14)'
    c.fillRect(r() * w, r() * h * .7, 1 + r() * 5, 20 + r() * h * .4)
  }
}
const slab = (g: T.Object3D, x: number, y: number, z: number, w: number, h: number, m: T.Material) => place(g, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z)

export function roofSignStudy(): Shop {
  const g = new T.Group(), r = random(60)
  // The sign itself is the one that stands on the road front roof in the game.
  const sign = rooftopSign('\u7259\u91ab\u9673\u570b\u7965', { lift: 1.05, braced: false })
  sign.position.y = .59
  g.add(sign)
  const rust = new T.MeshStandardMaterial({ color: '#5a3a28', roughness: .8 })
  // Two figures up among the huts.
  for (const [x, y, shirt] of [[-1.86, 2.04, '#d8d4c8'], [-1.62, 1.98, '#4a5a78']] as const) {
    box(g, [x, y, -.18], [.07, .16, .05], shirt); box(g, [x, y - .14, -.18], [.055, .13, .04], '#2a2420')
    place(g, new T.Mesh(new T.SphereGeometry(.035, 8, 6), new T.MeshStandardMaterial({ color: '#8a6a50' })), x, y + .12, -.18)
  }
  const tank = face(128, 128, 680, (c, w, h, s) => { c.fillStyle = '#a89a80'; c.fillRect(0, 0, w, h); stains(c, w, h, s, 2) })
  for (const [x, y, w, h] of [[.95, 2.5, .34, .24], [1.42, 2.44, .22, .36], [-.55, 2.46, .42, .14], [2.15, 2.2, .3, .3]]) box(g, [x, y, -.4], [w, h, .08], tank).rotation.z = (r() - .5) * .14
  // Pale sheds and tanks crowd in at both ends, with washing and odd timber along the parapet.
  const pale = face(256, 192, 670, (c, w, h, s) => {
    c.fillStyle = '#c8c0b0'
    c.fillRect(0, 0, w, h)
    for (let x = 20; x < w; x += 56) { c.fillStyle = '#2a241c'; c.fillRect(x, 50 + s() * 30, 26, 40) }
    c.fillStyle = '#7a4a34'; c.fillRect(0, 0, w, 16)
    stains(c, w, h, s, 1.6)
  })
  slab(g, -1.9, 1.62, -.3, .72, .66, pale); slab(g, -2.2, 2.12, -.34, .4, .36, pale); slab(g, 1.86, 1.86, -.32, .46, .5, pale)
  for (let i = 0; i < 34; i++) box(g, [-2.3 + r() * 1.0 + (i % 3 ? 0 : 3.6), 1.0 + r() * 1.3, -.2], [.03 + r() * .2, .02 + r() * .09, .02], ['#e0dcd0', '#8a4a34', '#38302a', '#6a7a86'][i % 4]).rotation.z = (r() - .5) * .7
  for (let i = 0; i < 10; i++) { const x = -2.2 + r() * 4.4; rod(g, [x, .7 + r() * .4, -.16], [x + (r() - .5) * 1.1, 1.5 + r() * .5, -.16], .012 + r() * .012, rust, 5) }
  // The roofs round it: stained walls with dark openings, huts, a washing line and a thicket of aerials.
  const roof = new T.MeshStandardMaterial({ color: '#1c1814', roughness: 1 })
  for (const [x, y, w, h] of [[-1.7, 2.2, 1.6, .55], [-1.15, 2.42, .8, .3], [1.45, 2.05, 1.5, .5], [1.9, 2.4, .7, .28], [.1, 2.2, 1.2, .4]]) slab(g, x, y, -.55 - w * .02, w, h, roof)
  for (let i = 0; i < 46; i++) box(g, [-2.35 + r() * 4.7, 2.0 + r() * .55, -.5], [.06 + r() * .2, .04 + r() * .16, .03], ['#6a5a48', '#a8967a', '#38302a', '#8a4a34'][i % 4])
  const hut = face(256, 192, 660, (c, w, h, s) => {
    c.fillStyle = '#8a7a62'
    c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 22) { c.fillStyle = '#00000030'; c.fillRect(x, 0, 6, h) }
    c.fillStyle = '#1a1612'; c.fillRect(30, 60, 70, 90); c.fillRect(150, 70, 60, 60)
    stains(c, w, h, s, 1.4)
  })
  slab(g, .72, 2.5, -.45, .5, .42, hut); slab(g, -1.05, 2.3, -.44, .55, .34, hut); slab(g, 1.55, 2.3, -.43, .42, .3, hut)
  const wall = (seed: number, tone: string) => face(384, 384, seed, (c, w, h, s) => {
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    for (let y = 70; y < h; y += 96) for (let x = 18; x < w; x += 92) {
      c.fillStyle = s() < .5 ? '#14120f' : '#2e2a24'
      c.fillRect(x, y, 58, 52)
      c.fillStyle = '#8a8474'
      for (let k = 0; k < 4; k++) c.fillRect(x + k * 18, y, 3, 52)
    }
    c.fillStyle = 'rgba(20,14,8,.55)'
    c.fillRect(0, 0, w, 22)
    stains(c, w, h, s, 1.4)
  })
  slab(g, -1.95, .93, -.3, 1.7, 1.75, wall(61, '#4a4238'))
  slab(g, -1.9, 2.02, -.5, 1.5, .5, wall(62, '#2a2622'))
  slab(g, 1.95, .8, -.4, 1.4, 1.6, wall(63, '#8a6e52'))
  slab(g, 1.75, 1.72, -.6, 1.2, .45, wall(64, '#27221e'))
  slab(g, .0, .3, -.5, 3, 1.1, wall(65, '#b09668'))
  slab(g, -.2, 1.02, -.3, 3.3, .14, face(512, 32, 66, (c, w, h, s) => { c.fillStyle = '#1c1a16'; c.fillRect(0, 0, w, h); stains(c, w, h, s) }))
  for (const [x, y, rad] of [[-.2, 2.62, .12], [-2.25, 1.9, .09], [-2.05, 1.85, .07]]) {
    place(g, new T.Mesh(new T.SphereGeometry(rad, 12, 10), new T.MeshStandardMaterial({ color: '#d8d0c4' })), x, y, -.3).scale.y = 1.3
  }
  box(g, [-1.83, 1.72, -.28], [.1, .2, .05], '#a82c20')
  for (let i = 0; i < 38; i++) {
    const x = -2.4 + r() * 4.8, foot = 1.9 + r() * .35, top = foot + .4 + r() * .9, z = -.8 - r() * 1.4
    rod(g, [x, foot, z], [x + (r() - .5) * .14, top, z], .004 + r() * .004, '#4a4440', 4)
    for (let k = 0; k < 3; k++) { const y = top - .05 - k * .09, half = .05 + r() * .12; rod(g, [x - half, y, z], [x + half, y - (r() - .5) * .04, z], .003, '#544c46', 3) }
  }
  const sky = face(64, 256, 67, (c, w, h) => {
    const fall = c.createLinearGradient(0, 0, 0, h)
    fall.addColorStop(0, '#24487c')
    fall.addColorStop(1, '#5a86b8')
    c.fillStyle = fall
    c.fillRect(0, 0, w, h)
  }, 1)
  sky.color.set('#000000')
  slab(g, 0, 2.6, -2.6, 9, 4.4, sky)
  return { group: g, footprint: { width: 4.8, depth: 1 }, solids: [] }
}
