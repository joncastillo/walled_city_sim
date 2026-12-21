import * as T from 'three'
import { box, rod, place, random, canvasMap, type Shop } from './kit'

// Two things read from the distant views of the block: a dentist's rooftop sign (P60, south facade) and a run of
// lit ground floor fronts at the south-west corner (P61). Sizes are estimates from storey heights.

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
  // Five painted panels on a rusty angle frame, read right to left.
  for (const [i, ch] of [...'祥國陳醫牙'].entries()) {
    const panel = face(256, 320, 600 + i, (c, w, h, s) => {
      c.fillStyle = '#eae6de'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c4261c'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '900 220px "DFKai-SB","KaiTi",serif'
      c.strokeStyle = '#c4261c'
      c.lineWidth = 7
      c.save()
      c.translate(w / 2, h / 2 + 8)
      c.scale(.98, 1.2)
      c.fillText(ch, 0, 0)
      c.strokeText(ch, 0, 0)
      c.restore()
      stains(c, w, h, s, .25)
    }, .12)
    const x = -1.21 + i * .6
    box(g, [x, 2, -.03], [.56, .72, .04], '#7a7a72')
    slab(g, x, 2, 0, .55, .71, panel)
  }
  const iron = new T.MeshStandardMaterial({ color: '#c9c6ba', roughness: .7 }), rust = new T.MeshStandardMaterial({ color: '#5a3a28', roughness: .8 })
  for (const y of [1.6, 2.4]) rod(g, [-1.55, y, -.08], [1.52, y, -.08], .022, rust, 6)
  for (const x of [-1.5, -.9, -.3, .3, .9, 1.45]) rod(g, [x, .6, -.1], [x, 2.4, -.1], .02, rust, 6)
  for (const [a, b] of [[-1.35, -.55], [-.55, -1.2], [.75, 1.5], [1.3, .55]]) rod(g, [a, .55, .1], [b, 1.58, -.06], .028, iron, 6)
  rod(g, [-1.5, 1.2, -.08], [1.45, 1.18, -.08], .016, iron, 5)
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

// Zoomed photo pixels (4 per source pixel) to metres: 130 to the metre, floor at pixel row 420.
const px = (x: number) => (x - 560) / 130
const py = (y: number) => (420 - y) / 130

export function nightFrontStudy(): Shop {
  const g = new T.Group(), r = random(61)
  const plaster = (seed: number, tone: string, self = 0) => face(512, 512, seed, (c, w, h, s) => {
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    stains(c, w, h, s, 1.2)
  }, self)
  const block = (x0: number, x1: number, y0: number, y1: number, z: number, m: T.Material) =>
    slab(g, px((x0 + x1) / 2), py((y0 + y1) / 2), z, (x1 - x0) / 130, (y1 - y0) / 130, m)
  // A lit room behind an opening: cold walls, shelving, bars and dark standing things.
  const inside = (seed: number, tone: string) => face(384, 512, seed, (c, w, h, s) => {
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    const deep = c.createLinearGradient(0, 0, w, h)
    deep.addColorStop(0, 'rgba(24,110,100,.55)'); deep.addColorStop(.55, 'rgba(120,200,190,.15)'); deep.addColorStop(1, 'rgba(20,70,70,.5)')
    c.fillStyle = deep
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(18,44,42,' + (.25 + s() * .45) + ')'; c.fillRect(s() * w, h * (.1 + s() * .5), 3 + s() * 9, h * (.2 + s() * .6)) }
    for (let y = 60; y < h * .7; y += 56) {
      c.fillStyle = 'rgba(40,96,92,.5)'
      c.fillRect(20, y, w * (.4 + s() * .5), 6)
      for (let x = 24; x < w * .8; x += 14 + s() * 26) { c.fillStyle = `rgba(${30 + s() * 90},${80 + s() * 80},${80 + s() * 60},.6)`; c.fillRect(x, y - 8 - s() * 26, 8 + s() * 14, 8 + s() * 26) }
    }
    c.fillStyle = 'rgba(240,255,250,.75)'
    c.fillRect(w * .66, h * .16, w * .22, h * .72)
    // Barred shutters and a doorframe deeper in.
    c.fillStyle = 'rgba(20,60,58,.55)'
    for (let x = w * .08; x < w * .4; x += 13) c.fillRect(x, h * .42, 4, h * .42)
    c.strokeStyle = 'rgba(24,52,50,.8)'
    c.lineWidth = 9
    c.strokeRect(w * .42, h * .24, w * .2, h * .62)
    c.fillStyle = 'rgba(36,70,66,.35)'
    c.fillRect(0, h * .84, w, h * .16)
  }, .75)
  const upper = plaster(611, '#8e948e')
  block(-60, 1180, -10, 70, -.02, plaster(612, '#687072'))
  block(0, 390, 60, 425, 0, upper)
  block(290, 470, 80, 420, .01, plaster(613, '#96cfca', .32))
  // Cold spill from the lamp over the wall, and the damp stains below the slab.
  const glow = canvasMap(256, 256, c => {
    const fade = c.createRadialGradient(128, 128, 8, 128, 128, 128)
    fade.addColorStop(0, '#d8fff8cc'); fade.addColorStop(1, '#d8fff800')
    c.fillStyle = fade
    c.fillRect(0, 0, 256, 256)
  })
  for (const [x, y, w, h] of [[420, 120, 3.6, 2.4], [700, 200, 2.8, 3], [940, 220, 1.8, 2.4], [330, 200, 2.2, 1.8], [560, 110, 2.4, 1.6]]) slab(g, px(x), py(y), .2, w, h, new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .28 }) as unknown as T.MeshStandardMaterial)
  // Doorway with a half drawn grille.
  block(462, 560, 90, 400, .02, inside(614, '#a8ded4'))
  for (let x = 468; x < 556; x += 11) rod(g, [px(x), py(160), .05], [px(x), py(400), .05], .008, '#7a8a86', 4)
  for (const y of [165, 260, 390]) rod(g, [px(464), py(y), .06], [px(556), py(y), .06], .01, '#7a8a86', 4)
  block(462, 560, 90, 160, .03, plaster(615, '#e6f4ee', .5))
  // Columns and the two further openings.
  const pier = plaster(615, '#8fb0aa', .2)
  for (const [x0, x1] of [[556, 606], [796, 882], [1006, 1040]]) {
    block(x0, x1, 62, 425, .08, pier)
    block(x0, x0 + 12, 62, 425, .09, plaster(640 + x0, '#5a5048'))
  }
  block(606, 796, 70, 392, -.06, inside(616, '#7cc8bc'))
  block(880, 1008, 95, 362, -.03, inside(617, '#c8f0e4'))
  for (const [x, y0, y1] of [[636, 120, 392], [700, 150, 392], [766, 80, 370], [936, 150, 355]]) rod(g, [px(x), py(y0), .02], [px(x), py(y1), .02], .018, '#24302c', 6)
  rod(g, [px(610), py(190), .03], [px(790), py(135), .03], .012, '#2c3a36', 5)
  for (const [x0, x1, y] of [[880, 1008, 98], [880, 1008, 360], [606, 796, 72]]) box(g, [px((x0 + x1) / 2), py(y), .04], [(x1 - x0) / 130, .05, .08], '#d8d4c8')
  block(908, 942, 168, 214, .0, plaster(618, '#c46a3a', .3))
  block(1036, 1180, 60, 425, 0, plaster(619, '#6a6a68'))
  block(1048, 1090, 110, 260, .01, inside(620, '#8ab8b0'))
  block(880, 1040, 362, 425, .01, plaster(621, '#8a847a'))
  // Three small lit panes over the notices, the teal gate and the red paper notices.
  for (const x of [158, 207, 256]) {
    block(x, x + 44, 128, 202, .03, plaster(622 + x, '#eafaf2', .8))
    box(g, [px(x + 22), py(165), .045], [.014, .57, .01], '#6a8a84')
  }
  for (const y of [126, 204]) box(g, [px(229), py(y), .05], [1.12, .03, .03], '#c8ccc4')
  block(18, 100, 212, 415, .02, plaster(626, '#1c4a50'))
  for (let x = 24; x < 100; x += 13) rod(g, [px(x), py(214), .05], [px(x), py(413), .05], .009, '#0e2a30', 4)
  rod(g, [px(100), py(212), .06], [px(170), py(212), .06], .012, '#3a3430', 4)
  rod(g, [px(168), py(212), .06], [px(168), py(415), .06], .014, '#3a3430', 4)
  const notices = face(512, 384, 627, (c, w, h, s) => {
    c.fillStyle = '#c2d2ca'
    c.fillRect(0, 0, w, h)
    stains(c, w, h, s, 1.5)
    for (let i = 0; i < 34; i++) {
      const x = s() * w * .9, y = s() * h * .85, a = 14 + s() * 34, b = 18 + s() * 46
      c.fillStyle = i % 3 === 0 ? '#e6ece4' : ['#a8281c', '#b83428', '#8a1c18'][i % 3]
      c.fillRect(x, y, a, b)
      c.fillStyle = i % 3 === 0 ? '#8a2a20' : '#e8c8a8'
      for (let k = 0; k < 3; k++) c.fillRect(x + 5, y + 6 + k * 11, a - 10, 3)
    }
    c.fillStyle = '#e8eee6'
    c.fillRect(w * .3, h * .08, w * .36, h * .26)
  }, .3)
  block(165, 372, 214, 372, .04, notices)
  block(96, 162, 240, 330, .015, plaster(628, '#b08a74'))
  block(120, 158, 265, 310, .025, plaster(629, '#a8382a'))
  // The lamp slung under the slab and what it lights.
  const lamp = new T.Mesh(new T.CylinderGeometry(.55, .9, .22, 20), new T.MeshBasicMaterial({ color: '#f4fff8' }))
  place(g, lamp, px(400), py(68), .12).scale.z = .35
  box(g, [px(400), py(42), .12], [1.5, .06, .3], '#b8c8c0')
  // The stepped cornice and small dark opening over the right hand front, and drain pipes down the wall.
  for (const [x0, x1, y, t] of [[856, 1070, 50, 10], [868, 1060, 76, 7]]) box(g, [px((x0 + x1) / 2), py(y), .12], [(x1 - x0) / 130, t / 130, .12], '#b8ac9c')
  block(866, 1062, -10, 46, .02, plaster(650, '#b0a08c', .08))
  block(912, 950, -4, 22, .03, plaster(651, '#14100e'))
  for (const x of [20, 852, 1066]) rod(g, [px(x), py(-10), .14], [px(x), py(415), .14], .035, '#4a3c34', 7)
  // Damp and soot blotch the whole front; the print's blue-green cast lies over it.
  const blot = face(1024, 400, 690, (c, w, h, s) => {
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = ['rgba(20,60,66,.13)', 'rgba(24,30,34,.12)', 'rgba(220,255,250,.1)', 'rgba(70,40,30,.09)'][i % 4]
      c.beginPath(); c.ellipse(s() * w, s() * h, 1 + s() * s() * 6, 1 + s() * s() * 12, 0, 0, 6.3); c.fill()
    }
  }, .12)
  blot.transparent = true; blot.depthWrite = false; blot.opacity = .55
  slab(g, px(560), py(208), .32, 9.6, 3.4, blot)
  // A passer-by in the glare, and dark green growth and junk at the right end.
  const coat = new T.MeshStandardMaterial({ color: '#1c302e', roughness: 1 })
  for (const [u, v, w, h] of [[462, 318, 18, 24], [462, 350, 30, 50], [455, 386, 12, 44], [472, 386, 11, 44]]) place(g, new T.Mesh(new T.CircleGeometry(.5, 16), coat), px(u), py(v), .3).scale.set(w / 130, h / 130, 1)
  for (let i = 0; i < 150; i++) place(g, new T.Mesh(new T.CircleGeometry(.02 + r() * .06, 6), new T.MeshStandardMaterial({ color: ['#2c4a44', '#1c2c2a', '#4a7068', '#7a9a90'][i % 4], roughness: 1 })), px(1045 + r() * 90), py(230 + r() * 180), .2 + r() * .1)
  // Conduits, a meter box, rubble and the fence posts in front.
  rod(g, [px(20), py(120), .08], [px(300), py(92), .08], .012, '#3a3430', 4)
  rod(g, [px(20), py(120), .08], [px(20), py(420), .08], .02, '#3a3430', 5)
  for (const [x, lean, top] of [[258, .02, 290], [392, -.06, 250], [462, .12, 290], [497, -.1, 235], [520, .16, 205], [700, .0, 170], [936, .02, 150]]) rod(g, [px(x), 0, .4], [px(x) + lean, py(top), .4], .022, '#2c2a28', 5)
  const earth = plaster(630, '#7a6a5c')
  box(g, [0, -.1, .3], [9.6, .2, .9], '#5a4a40')
  block(-60, 1180, 396, 432, .35, earth)
  for (let i = 0; i < 160; i++) box(g, [-4.3 + r() * 8.6, .0 + r() * .08, .45 + r() * .2], [.04 + r() * .14, .03 + r() * .09, .08], ['#8a7a6a', '#4a3c34', '#b4aca0', '#6a3a2c'][i % 4]).rotation.z = r() - .5
  return { group: g, footprint: { width: 9.4, depth: 1 }, solids: [] }
}
