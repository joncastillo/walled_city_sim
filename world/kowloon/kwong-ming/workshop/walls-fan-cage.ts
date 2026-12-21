import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { scan } from '../../../../materials/scans'

// Two bays of teal cage with gold heart scrolls, a pot shelf and a big round fan cover (P42).
// Placed on one photo crop 972 by 600 pixels wide, 2.9 m across; the bars run on to fill both bays.
const S = .00298
const X = (px: number) => (px - 486) * S, Y = (py: number) => (600 - py) * S

export const fanCageWidth = 4.16

export function fanCage() {
  const o = new T.Group(), r = random(4201)
  const W = fanCageWidth, D = .42, H = Y(0)
  const teal = new T.MeshStandardMaterial({ map: painted('grimycream').map, color: '#d8fff8', emissive: '#3c6a64', emissiveIntensity: .35, roughness: .8 })
  teal.userData.grain = .5
  const gold = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#f0c488', emissive: '#4a2a10', emissiveIntensity: .35, roughness: .8, envMapIntensity: .35 })
  gold.userData.grain = .4
  const rusty = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#8a7462', roughness: 1 })
  rusty.userData.grain = .5

  // The rooms behind: dark openings, teal plaster with runs, and pale lining boards along the foot.
  const px = W / S, wallMap = canvasMap(1024, 440, c => {
    const k = 1024 / px, v = 440 / 600, at = (x: number) => (x - 486 + px / 2) * k
    const paint = (x: number, y: number, w: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(at(x), y * v, w * k, h * v) }
    paint(-260, 0, 1500, 600, '#123f3c')
    for (const [x, y, w, h] of [[-200, 40, 200, 340], [20, 40, 300, 190], [362, 40, 122, 345], [500, 40, 250, 345], [770, 40, 170, 230], [1000, 60, 190, 320]]) paint(x, y, w, h, '#0e1614')
    for (const x of [0, 330, 484, 760, 945]) paint(x, 30, 22, 560, '#1c6a62')
    paint(-260, 390, 1500, 80, '#14706a')
    paint(215, 466, 500, 134, '#bfe2d8'); paint(-260, 500, 230, 100, '#9cc4b8'); paint(1000, 480, 230, 120, '#a8c8bc')
    for (let x = 215; x < 715; x += 34 + r() * 16) paint(x, 466, 4 + r() * 5, 134, 'rgba(18,70,66,.7)')
    paint(30, 405, 200, 62, '#1c4454')
    for (let i = 0; i < 700; i++) { const x = -250 + r() * 1480, y = r() * 600; paint(x, y, 2 + r() * r() * 20, 6 + r() * r() * 70, ['rgba(6,20,18,.35)', 'rgba(120,70,36,.22)', 'rgba(190,220,206,.12)'][i % 3]) }
    for (let i = 0; i < 4000; i++) paint(-250 + r() * 1480, r() * 600, 3, 3, i % 2 ? 'rgba(0,0,0,.3)' : 'rgba(200,230,220,.18)')
  })
  const back = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: wallMap, emissive: '#ffffff', emissiveMap: wallMap, emissiveIntensity: .12, roughness: 1 }))
  back.position.set(0, H / 2, .012); o.add(back)
  // Window frames stand proud of the dark.
  for (const x of [200, 362, 640, 860]) box(o, [X(x), Y(210), .03], [.035, 1.0, .03], painted('teal', '#3c8a80', .8))

  // Slab, drip edge and the hood above.
  box(o, [0, -.05, D / 2 + .02], [W, .1, D + .06], painted('barecement', '#6a6458', 1))
  box(o, [0, -.105, D + .05], [W, .03, .012], rusty)
  box(o, [0, H + .04, D / 2 + .03], [W, .06, D + .1], rusty)
  box(o, [0, H + .085, D / 2 + .06], [W, .03, D + .16], painted('barecement', '#b8ac98', .9))

  // Gold scrolls: a heart curled outward at the head, its strokes crossing to a second pair at the foot.
  const scroll = (x: number, top: number, foot: number) => {
    const cx = X(x), a = Y(top), b = Y(foot), h = a - b, z = D - .012
    for (const s of [-1, 1]) {
      const p = (u: number, t: number) => [cx + s * u * S, b + t * h, z] as XYZ
      wire(o, [p(7, .8), p(11, .9), p(20, .93), p(27, .84), p(22, .7), p(9, .52), p(-6, .34), p(-19, .18), p(-21, .08), p(-13, .04), p(-7, .11)], .0062, gold)
      // Inner curls at head and waist, as the smith turned them.
      wire(o, [p(20, .72), p(13, .76), p(10, .7), p(15, .66)], .0045, gold)
      wire(o, [p(3, .5), p(14, .42), p(18, .34), p(12, .28), p(8, .34)], .0045, gold)
    }
    box(o, [cx, b + h * .42, z], [.028, .022, .016], gold)
  }
  const row = (xs: number[], top: number, foot: number) => { for (const x of xs) scroll(x + (r() - .5) * 5, top, foot) }
  row([55, 150, 248, 430, 525, 620, 715, 808, 902], 40, 160)
  row([105, 182, 275, 378, 462, 558, 648, 742, 838, 932], 234, 358)
  row([52, 142, 430, 522, 618, 815, 900], 444, 558)
  row([-140, -45, 1035, 1125], 40, 160)
  row([-140, 1105], 444, 558)

  const bar = (a: XYZ, b: XYZ, rad = .0065, m: T.Material = teal) => rod(o, a, b, rad, m, 6)
  // Upright bars, then the heavier posts and rails of the frame.
  for (let x = 486 - px / 2 + 12; x < 486 + px / 2; x += 33.5) bar([X(x), 0, D], [X(x + (r() - .5) * 3), H, D])
  for (const x of [486 - px / 2 + 5, 345, 955, 486 + px / 2 - 5]) box(o, [X(x), H / 2, D + .004], [.055, H, .035], teal)
  box(o, [X(491), Y(215), D + .012], [.035, Y(30) - Y(392), .026], teal)
  for (const y of [30, 198, 592]) box(o, [0, Y(y), D + .016], [W, .03, .022], teal)
  box(o, [X(652), Y(393), D + .016], [616 * S, .036, .024], teal)
  box(o, [X(150), Y(470), D - .02], [330 * S, .012, .012], teal)
  for (const x of [-W / 2, W / 2]) for (const y of [0, Y(198), H]) bar([x, y, .02], [x, y, D], .012)
  wire(o, [[X(14), Y(-10), D + .02], [X(8), Y(300), D + .03], [X(12), Y(610), D + .02]], .014, rusty)

  // Shelf on the left with a basket, clay pots and odds and ends.
  const zs = D + .09
  box(o, [X(150), Y(362), zs - .03], [340 * S, .045, .2], rusty)
  box(o, [X(150), Y(382), zs + .06], [340 * S, .025, .012], painted('barecement', '#7a6a50', .5))
  for (const x of [20, 300]) bar([X(x), Y(380), zs + .05], [X(x), Y(470), D], .007, rusty)
  const wicker = new T.MeshStandardMaterial({ map: painted('sacking').map, color: '#e0a850', emissive: '#4a3010', emissiveIntensity: .3, roughness: 1 })
  const basket = new T.Mesh(new T.CylinderGeometry(.13, .09, .19, 16), wicker)
  basket.position.set(X(40), Y(345) + .095, zs); o.add(basket)
  for (let k = 0; k < 5; k++) { const hoop = new T.Mesh(new T.TorusGeometry(.095 + k * .0085, .007, 4, 20), wicker); hoop.rotation.x = Math.PI / 2; hoop.position.set(X(40), Y(345) + .012 + k * .042, zs); o.add(hoop) }
  for (const [x, w, h, tone] of [[112, 46, 34, '#d8d0b8'], [155, 50, 44, '#c07858'], [214, 48, 52, '#b06448'], [258, 40, 40, '#e0c8b0'], [292, 34, 56, '#a87868']] as const) {
    const pot = new T.Mesh(new T.CylinderGeometry(w * S / 2, w * S * .36, h * S, 12), new T.MeshStandardMaterial({ map: painted('barecement').map, color: tone, emissive: tone, emissiveIntensity: .1, roughness: .9 }))
    pot.position.set(X(x), Y(346) + h * S / 2, zs); o.add(pot)
    const rim = new T.Mesh(new T.TorusGeometry(w * S / 2, .006, 4, 14), rusty); rim.rotation.x = Math.PI / 2; rim.position.set(X(x), Y(346) + h * S, zs); o.add(rim)
  }
  // Heaped junk at the back of the shelf, and a netful of things over the basket.
  for (let i = 0; i < 26; i++) { const w = 18 + r() * 34, h = 14 + r() * 36; box(o, [X(60 + r() * 250), Y(346) + h * S / 2, zs - .09 + r() * .04], [w * S, h * S, .05], ['#8a7050', '#54443a', '#a89878', '#6a3c2c', '#44585a'][i % 5]).rotation.z = (r() - .5) * .5 }
  for (let k = 0; k < 40; k++) { const x = 5 + r() * 85, y = 232 + r() * 65; wire(o, [[X(x), Y(y), zs], [X(x + (r() - .5) * 60), Y(y + r() * 40), zs + .02]], .0045, k % 3 ? gold : rusty) }
  for (let k = 0; k < 14; k++) wire(o, [[X(80 + r() * 220), Y(345), zs], [X(90 + r() * 220), Y(270 + r() * 60), zs - .04]], .004, rusty)

  // The round cover: old pressed sheet, faded pink white, with rings, spokes and rust.
  const face = canvasMap(512, 512, c => {
    const q = random(4202)
    c.fillStyle = '#d8c4bc'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 160; i++) { const x = q() * 512, y = q() * 512, R = 10 + q() * q() * 90, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, ['rgba(150,110,96,.22)', 'rgba(246,234,228,.4)', 'rgba(110,120,116,.16)'][i % 3]); g.addColorStop(1, 'rgba(200,180,170,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    c.strokeStyle = 'rgba(130,100,90,.4)'
    for (const [R, w] of [[240, 7], [222, 2], [150, 2], [60, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(256, 256, R, 0, 7); c.stroke() }
    c.lineWidth = 1.5
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.moveTo(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60); c.lineTo(256 + Math.cos(a) * 222, 256 + Math.sin(a) * 222); c.stroke() }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(120,88,70,.28)' : 'rgba(255,246,240,.35)'; c.fillRect(q() * 512, q() * 512, 1 + q() * 3, 1 + q() * 3) }
    for (let i = 0; i < 30; i++) { const x = q() * 512, y = q() * 380; c.fillStyle = 'rgba(140,76,40,' + (.15 + q() * .3) + ')'; c.fillRect(x, y, 2 + q() * 4, 20 + q() * 110) }
  })
  const R = 163 * S
  const skin = new T.MeshStandardMaterial({ map: face, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: .14, roughness: .7, metalness: .1 })
  const disc = new T.Mesh(new T.CircleGeometry(R, 48), skin)
  disc.position.set(X(808), Y(432), D - .045); o.add(disc)
  const lip = new T.Mesh(new T.TorusGeometry(R, .014, 6, 48), skin)
  lip.position.copy(disc.position); o.add(lip)
  // Cords slung across the bars.
  for (const [a, b, c2] of [[[40, -5], [190, 190], [330, 335]], [[672, 430], [720, 500], [815, 592]], [[700, 440], [800, 520], [850, 596]]]) wire(o, [a, b, c2].map(([x, y]) => [X(x), Y(y), D + .025] as XYZ), .005, rusty)
  // A cloth bundle and a dried bunch hang by the middle post.
  const rag = new T.MeshStandardMaterial({ map: painted('sacking').map, color: '#c89878', emissive: '#4a2a1c', emissiveIntensity: .25, roughness: 1 })
  for (const [x, y, w, h] of [[368, 500, 34, 72], [366, 455, 22, 32], [650, 378, 24, 20], [800, 368, 15, 22]]) {
    const lump = new T.Mesh(new T.SphereGeometry(.5, 9, 7), rag)
    lump.scale.set(w * S, h * S, .07); lump.position.set(X(x), Y(y), D + .02); o.add(lump)
  }
  wire(o, [[X(366), Y(200), D + .02], [X(368), Y(455), D + .02]], .004, rusty)
  for (let k = 0; k < 40; k++) { const x = 378 + (r() - .5) * 40, y = 225 + (r() - .5) * 60; wire(o, [[X(378), Y(200), D + .02], [X(x), Y(y), D + .03]], .004, k % 2 ? rusty : gold) }
  return o
}
