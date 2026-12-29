import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
import { washing } from './washing'
import { shelf } from './shelf'
import { pots } from './pots'
import { enclosedBay } from './bay'
import { hood } from './hood'
import { canvasMap } from '../../../materials/canvas-map'

// A caged balcony seen from the street: green bars with heart scrolls, a corrugated lip,
// washing, boards and a pot shelf. The cage front is z = 0, centred on x, its floor at y = 0.
// Pixel positions below are read off a 754 x 480 view, 100 px to the metre.
export function balconyGrille(o: T.Object3D, { seed = 8, squash = 1, enclosed = false } = {}) {
  const r = random(seed)
  // Nothing out here is one clean colour: soot, rain tracks and grit lie over every surface.
  const grit = canvasMap(256, 256, c => {
    const q = random(seed + 5)
    c.fillStyle = '#f2eee6'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 70; i++) { const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(62,48,32,.32)' : 'rgba(255,255,248,.4)'); g.addColorStop(1, 'rgba(120,100,70,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(48,36,24,${.08 + q() * .22})`; c.fillRect(q() * 256, q() * 200, 1 + q() * 3, 14 + q() * q() * 120) }
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(34,26,18,${q() * .45})`; c.fillRect(q() * 256, q() * 256, 1 + q() * 2, 1 + q() * 2) }
  })
  // Old boarding: separate planks, open joints, grain and nail heads.
  const planks = canvasMap(256, 256, c => {
    const q = random(seed + 6)
    c.drawImage(grit.image as HTMLCanvasElement, 0, 0, 256, 256)
    for (let x = 0; x < 256; x += 36 + q() * 16) {
      c.fillStyle = `rgba(70,40,18,${q() * .35})`; c.fillRect(x, 0, 44, 256)
      c.fillStyle = 'rgba(14,8,4,.85)'; c.fillRect(x, 0, 3, 256); c.fillStyle = 'rgba(255,240,215,.35)'; c.fillRect(x + 3, 0, 2, 256)
      for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(60,34,16,.35)'; c.fillRect(x + 5 + q() * 30, q() * 120, 1.5, 60 + q() * 160) }
      for (const y of [16, 132, 238]) { c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(x + 14, y + q() * 6, 3, 0, 7); c.fill() }
    }
  })
  const flat = (color: string, roughness = .85, metalness = 0, map = grit) => new T.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: .7, roughness, metalness, side: T.DoubleSide })
  const patchy = (base: string, spot: string) => new T.MeshStandardMaterial({ roughness: .7, metalness: .2, map: canvasMap(64, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 90; i++) { c.fillStyle = spot; c.beginPath(); c.arc(r() * 64, r() * 256, r() * r() * 9, 0, 7); c.fill() }
  }) })
  const faded = patchy('#8d7560', 'rgba(94,44,20,.6)')
  const green = patchy('#5a8a76', 'rgba(120,76,48,.45)'), rust = patchy('#94503a', 'rgba(50,30,20,.45)'), dark = flat('#1c1a18')
  const X = (px: number) => (px - 415) / 100, Y = (py: number) => (460 - py) / 100
  const at = (x0: number, y0: number, x1: number, y1: number, mat: T.Material, z = -.5, d = .04) => box(o, [X((x0 + x1) / 2), Y((y0 + y1) / 2), z], [(x1 - x0) / 100, (y1 - y0) / 100, d], mat)
  if (!enclosed) {
    // The room behind: shadow, boarding and pale door frames.
    at(82, 80, 752, 460, flat('#6a5e50'), -.95)
    for (let i = 0; i < 90; i++) { const px = 90 + r() * 630, py = 95 + r() * 340; at(px, py, px + 8 + r() * 34, py + 6 + r() * 30, flat(['#8a7458', '#4a4238', '#a89a80', '#2a2622', '#96583c', '#c0b8a4'][i % 6]), -.8 - r() * .1) }
    for (const [x0, y0, x1, y1, tone] of [[92, 92, 180, 208, '#7a5236'], [92, 340, 200, 458, '#a87a54'], [225, 345, 300, 458, '#d8d0bc'], [305, 340, 420, 458, '#c89a5c'], [430, 250, 500, 458, '#d8d6cc'], [505, 120, 600, 330, '#4a4438'], [604, 350, 720, 458, '#b0805c'], [560, 330, 600, 458, '#d0ccc0'], [100, 250, 190, 330, '#6a5440']] as [number, number, number, number, string][])
      at(x0, y0, x1, y1, flat(tone, .85, 0, planks), -.65 - r() * .1)
  }
  washing(o, ([
    ['towel', 165, 110, 76, 90, '#8c8074'], ['shirt', 262, 116, 68, 92, '#a89c8c'], ['trousers', 318, 142, 44, 150, '#2a3040'],
    ['shirt', 372, 146, 52, 80, '#e2b41c'], ['shirt', 442, 150, 66, 96, '#e8e4da'], ['towel', 448, 268, 44, 100, '#d8d4c8'],
    ['trousers', 522, 222, 42, 150, '#8890a0'], ['towel', 590, 108, 130, 58, '#b4aca0'], ['shirt', 662, 152, 74, 108, '#cfc8ba'],
    ['trousers', enclosed ? 712 : 724, 190, 40, 160, '#4a4844'], ['towel', 590, 232, 60, 56, '#e8e6e0']] as const)
    .map(([kind, px, py, w, h, colour], i) => [kind, X(px), Y(py), -.3 + (i % 3) * .06, w / 100, h / 100, colour]))
  for (let i = 0; i < 16; i++) rod(o, [X(532 + i * 9), Y(92 + i * 2), -.12], [X(505 + i * 9), Y(132 + i * 3), -.1], .006, '#5a5650', 4)
  // Meat safe mesh and a lamp in the doorway.
  at(540, 250, 604, 300, flat('#8a8478'), -.4); at(600, 232, 628, 256, flat('#e8d8a0'), -.3)
  for (const [px, py, s] of [[118, 262, .14], [148, 255, .17], [288, 200, .12]]) { const m = new T.Mesh(new T.CylinderGeometry(s * .8, s, s * 1.6, 12), flat('#c8ccd0', .35, .7)); m.position.set(X(px), Y(py), -.25); o.add(m) }
  rod(o, [X(95), Y(282), -.25], [X(230), Y(282), -.25], .018, '#b8b0a0')
  // Upright bars, rails and the frame posts.
  for (let px = 90; px <= 752; px += 14.4) rod(o, [X(px), Y(458), 0], [X(px), Y(88), 0], .011, green, 6)
  for (const py of [88, 213, 339, 458]) box(o, [X(420), Y(py), .005], [6.68, .055, .045], green)
  for (const px of [86, 232, 375, 520, 660, 752]) box(o, [X(px), Y(273), .012], [.06, 3.76, .05], green)
  for (const py of [288, 345]) box(o, [X(262), Y(py), .02], [3.5, .03, .03], green)
  // Heart scrolls in three bands.
  const curl = (px: number, py: number) => {
    // Most scrolls have weathered to rust; here and there one still holds its paint.
    const finish = r() < .28 ? green : r() < .5 ? rust : faded
    for (const s of [-1, 1]) {
      const pts = [[0, -26], [s * 2, -14], [s * 7, -2], [s * 12, 9], [s * 11, 19], [s * 6, 23], [s * 2, 18], [s * 3, 12], [s * 7, 13]].map(([dx, dy]) => new T.Vector3(X(px + dx), Y(py - dy), .03))
      o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, .012, 8), finish))
    }
    // Both halves of a heart are welded to the bar behind: a knob at the foot and a collar at the waist.
    for (const [dy, size] of [[-26, .022], [-14, .015]]) {
      const weld = new T.Mesh(new T.SphereGeometry(size, 8, 6), rust)
      weld.position.set(X(px), Y(py - dy), .028)
      o.add(weld)
    }
  }
  for (const py of [138, 262, 385]) for (let px = 98; px < 750; px += 41) curl(px + 7 + (r() - .5) * 3, py)
  // Round the flat look off the frame: a bead along each rail, bolted shoes where the posts meet the wall.
  for (const py of [88, 213, 339, 458]) rod(o, [X(86), Y(py - 1), .032], [X(755), Y(py - 1), .032], .016, green, 8)
  for (const px of [86, 232, 375, 520, 660, 752]) {
    rod(o, [X(px), Y(456), .012], [X(px), Y(88), .045], .017, green, 8)
    for (const py of [88, 458]) {
      at(px - 8, py - 7, px + 8, py + 7, rust, .036, .02)
      for (const dx of [-4.5, 4.5]) rod(o, [X(px + dx), Y(py), .046], [X(px + dx), Y(py), .064], .017, dark, 6)
    }
  }
  // Spear points finish the upper bars.
  for (let px = 105; px <= 750; px += 15) {
    const tip = new T.Mesh(new T.ConeGeometry(.021, .075, 6), green)
    tip.position.set(X(px), Y(-23.5), .05)
    o.add(tip)
  }
  // Corrugated lip over the cage, and the slabs above and below.
  hood(o, X(72), X(752), Y(52), .3)
  const slab = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(1024, 128, c => {
    c.fillStyle = '#b4a890'; c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 3 ? 'rgba(52,40,28,.28)' : 'rgba(224,216,196,.3)'; c.beginPath(); c.arc(r() * 1024, r() * 128, 1 + r() * r() * 16, 0, 7); c.fill() }
  }) })
  // Rust from the post shoes and dirty water off the floor slab have run down the wall under the cage.
  const runs = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(1024, 320, c => {
    const q = random(seed + 9)
    const run = (x: number, long: number, wide: number, tone: string, a: number) => {
      const g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, `rgba(${tone},${a})`); g.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = g; c.fillRect(x, 0, wide, long)
    }
    for (let i = 0; i < 170; i++) run(20 + q() * 984, 20 + q() * q() * 250, 1 + q() * q() * 16, '12,10,8', .2 + q() * .4)
    for (const px of [86, 232, 375, 520, 660, 752]) for (let i = 0; i < 6; i++) run((px - 60) / 720 * 1024 + (q() - .5) * 18, 90 + q() * 220, 1.5 + q() * 4, '132,70,34', .45 + q() * .4)
  }) })
  const wall = new T.Mesh(new T.PlaneGeometry(7.2, 1.7), runs); wall.position.set(X(420), -.42 - .85, -.96); o.add(wall)
  if (enclosed) {
    enclosedBay(o, { green, rust, slab, boards: flat('#956d4d', .85, 0, planks), grit })
  } else {
    at(40, 18, 760, 42, slab, -.1, .6); at(40, 462, 760, 500, flat('#3a352e'), -.2, .6); for (let i = 0; i < 60; i++) { const px = 48 + r() * 690, py = 468 + r() * 24; at(px, py, px + 4 + r() * 24, py + 2 + r() * 6, flat(['#5a5246', '#24211d', '#6a6254'][i % 3]), .102, .005) }; at(0, 460, 84, 500, slab, -.2, .5)
    for (let px = 110; px < 760; px += 118) at(px, 40, px + 16, 60, dark, -.05, .5)
  }
  // A dark cloth thrown over its pole above the rack.
  washing(o, [['towel', X(216), Y(186), .09, .56, .72, '#3b3732']], 92)
  // The awning cloth at the upper right is striped.
  for (let i = 0; i < 9; i++) rod(o, [X(532 + i * 17), Y(96 + i * 5), -.14], [X(520 + i * 17), Y(146 + i * 6), -.12], .011, '#4a4c54', 4)
  // Fine wire mesh closes the lower band.
  for (let px = 96; px < 750; px += 7) rod(o, [X(px), Y(456), -.03], [X(px), Y(345), -.03], .0022, '#77736a', 3)
  for (let py = 348; py < 456; py += 9) rod(o, [X(92), Y(py), -.03], [X(750), Y(py), -.03], .0022, '#77736a', 3)
  // A second cage floor shows along the top.
  for (let px = 105; px <= 750; px += 15) rod(o, [X(px), Y(18), .05], [X(px), Y(-20), .05], .01, green, 6)
  for (const [px, tone] of [[130, '#8a5a3c'], [300, '#d8d4c4'], [690, '#c0302a'], [520, '#4a6a58']] as [number, string][]) at(px, -6, px + 46, 16, flat(tone), -.15, .2)
  if (!enclosed) {
    // Painted wall to the left: cream over ochre, with a grilled window edge.
    at(-20, 40, 84, 340, flat('#dcd2ac'), -.3, .2); at(0, 190, 84, 340, flat('#b8c8ba'), -.19, .02); at(-20, 340, 84, 500, flat('#d8b468'), -.3, .2)
    at(0, 196, 14, 338, dark, -.17, .03)
    for (let py = 210; py < 338; py += 26) at(0, py, 14, py + 3, green, -.14, .03)
  }
  // Pot shelf on its wire rack.
  shelf(o, X(78), X(445), Y(318), .76)
  // White enamel pots on the left of the rack, the planted ones to the right.
  pots(o, ([[108, 24, '#d6d4cc'], [140, 36, '#d6d4cc'], [172, 22, '#c9c5b6'], [244, 46, '#c48884'], [290, 46, '#b87872'], [362, 26, '#3a6a48'], [388, 46, '#cc8a8a']] as const)
    .map(([px, w, tone]) => [X(px + w / 2), Y(318) + .015, .42, w / 215, w > 30 ? .32 : .2, tone]), squash)
  // A red basin, a long hose and the slanting line that crosses the whole front.
  const red = flat('#b0342a', .45)
  const profile = [[0, -.07], [.19, -.08], [.2, -.065], [.27, .065], [.29, .08], [.305, .07]]
  const basin = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 28), red)
  basin.position.set(X(520), Y(enclosed ? 457 : 448), enclosed ? -.37 : -.15)
  o.add(basin)
  o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[440, 270], [430, 330], [400, 420], [385, 430]].map(([px, py]) => new T.Vector3(X(px), Y(py), -.1))), 24, .022, 6), flat('#a83a30', .6)))
  rod(o, [X(622), Y(5), .4], [X(475), Y(480), .4], .009, flat('#e4dcc4'), 5)
  rod(o, [X(440), Y(240), .08], [X(440), Y(340), .08], .03, dark, 8)
}
