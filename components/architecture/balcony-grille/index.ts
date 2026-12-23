import * as T from 'three'
import { box, rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A caged balcony seen from the street: green bars with heart scrolls, a corrugated lip,
// washing, boards and a pot shelf. The cage front is z = 0, centred on x, its floor at y = 0.
// Pixel positions below are read off a 754 x 480 view, 100 px to the metre.
export function balconyGrille(o: T.Object3D, { seed = 8 } = {}) {
  const r = random(seed)
  const flat = (color: string, roughness = .85, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
  const patchy = (base: string, spot: string) => new T.MeshStandardMaterial({ roughness: .7, metalness: .2, map: canvasMap(64, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 90; i++) { c.fillStyle = spot; c.beginPath(); c.arc(r() * 64, r() * 256, r() * r() * 9, 0, 7); c.fill() }
  }) })
  const green = patchy('#5a8a76', 'rgba(120,76,48,.45)'), rust = patchy('#94503a', 'rgba(50,30,20,.45)'), dark = flat('#1c1a18')
  const X = (px: number) => (px - 415) / 100, Y = (py: number) => (460 - py) / 100
  const at = (x0: number, y0: number, x1: number, y1: number, mat: T.Material, z = -.5, d = .04) => box(o, [X((x0 + x1) / 2), Y((y0 + y1) / 2), z], [(x1 - x0) / 100, (y1 - y0) / 100, d], mat)
  // The room behind: shadow, boarding and pale door frames.
  at(82, 80, 752, 460, flat('#6a5e50'), -.95)
  for (let i = 0; i < 90; i++) { const px = 90 + r() * 630, py = 95 + r() * 340; at(px, py, px + 8 + r() * 34, py + 6 + r() * 30, flat(['#8a7458', '#4a4238', '#a89a80', '#2a2622', '#96583c', '#c0b8a4'][i % 6]), -.8 - r() * .1) }
  for (const [x0, y0, x1, y1, tone] of [[92, 92, 180, 208, '#7a5236'], [92, 340, 200, 458, '#a87a54'], [225, 345, 300, 458, '#d8d0bc'], [305, 340, 420, 458, '#c89a5c'], [430, 250, 500, 458, '#d8d6cc'], [505, 120, 600, 330, '#4a4438'], [604, 350, 720, 458, '#b0805c'], [560, 330, 600, 458, '#d0ccc0'], [100, 250, 190, 330, '#6a5440']] as [number, number, number, number, string][])
    at(x0, y0, x1, y1, flat(tone), -.65 - r() * .1)
  // Hung washing: folded cloth with a ragged hem.
  const cloth = (px: number, py: number, w: number, h: number, color: string, z = -.22, skew = 0) => {
    const geo = new T.PlaneGeometry(w / 100, h / 100, 8, 8), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), low = .5 - y / (h / 100)
      p.setXYZ(i, x * (.65 + low * .55) + skew * low + Math.sin(y * 19 + px) * .02, y + (low > .9 ? (r() - .5) * .12 : 0), Math.sin(x * 34 + y * 5 + px) * .05)
    }
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, flat(color, .95)); m.material.emissive.set(color); m.material.emissiveIntensity = .12; m.position.set(X(px + w / 2), Y(py + h / 2), z); o.add(m)
  }
  for (const [px, py, w, h, c, s] of [[165, 96, 70, 95, '#8c8074', .1], [222, 100, 75, 85, '#a89c8c', -.15], [190, 185, 48, 80, '#4a4844', 0], [310, 145, 34, 100, '#e6e4de', 0], [338, 150, 26, 150, '#2a3040', 0], [360, 145, 34, 95, '#e2b41c', 0], [415, 148, 60, 62, '#e8e4da', 0], [430, 210, 46, 100, '#d8d4c8', 0], [512, 225, 40, 112, '#e0dcd2', .05], [520, 340, 30, 70, '#8890a0', 0], [530, 90, 150, 55, '#b4aca0', .3], [660, 140, 62, 150, '#cfc8ba', .12], [690, 150, 60, 80, '#b8b0a4', 0], [600, 222, 55, 45, '#e8e6e0', 0], [560, 220, 26, 70, '#e4e0d6', 0]] as [number, number, number, number, string, number][])
    cloth(px, py, w, h, c, -.2 - r() * .15, s)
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
    for (const s of [-1, 1]) {
      const pts = [[0, -26], [s * 2, -14], [s * 7, -2], [s * 12, 9], [s * 11, 19], [s * 6, 23], [s * 2, 18], [s * 3, 12], [s * 7, 13]].map(([dx, dy]) => new T.Vector3(X(px + dx), Y(py - dy), .03))
      o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, .012, 8), rust))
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
  // Corrugated lip over the cage and the slabs above and below.
  const tin = flat('#8a8478', .6, .4)
  for (let px = 72; px < 752; px += 11) rod(o, [X(px), Y(62), -.3], [X(px), Y(82), .22], .034, px % 33 ? tin : flat('#7a6a58', .7, .3), 8)
  const slab = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(1024, 128, c => {
    c.fillStyle = '#b4a890'; c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 3 ? 'rgba(52,40,28,.28)' : 'rgba(224,216,196,.3)'; c.beginPath(); c.arc(r() * 1024, r() * 128, 1 + r() * r() * 16, 0, 7); c.fill() }
  }) })
  at(40, 18, 760, 42, slab, -.1, .6); at(40, 462, 760, 500, flat('#3a352e'), -.2, .6); for (let i = 0; i < 60; i++) { const px = 48 + r() * 690, py = 468 + r() * 24; at(px, py, px + 4 + r() * 24, py + 2 + r() * 6, flat(['#5a5246', '#24211d', '#6a6254'][i % 3]), .102, .005) }; at(0, 460, 84, 500, slab, -.2, .5)
  for (let px = 110; px < 760; px += 118) at(px, 40, px + 16, 60, dark, -.05, .5)
  // White enamel pots on the left of the rack and a dark rag knotted above them.
  for (const [px, w] of [[108, 24], [140, 36], [172, 22]]) { const pot = new T.Mesh(new T.CylinderGeometry(w / 200, w / 260, w / 115, 14), flat('#d6d4cc', .4, .2)); pot.position.set(X(px + w / 2), Y(318) + w / 230, .2); o.add(pot) }
  cloth(188, 182, 58, 80, '#35322f', .06, -.1); cloth(196, 176, 40, 34, '#4a463f', .075, .2)
  // The awning cloth at the upper right is striped.
  for (let i = 0; i < 9; i++) rod(o, [X(532 + i * 17), Y(96 + i * 5), -.14], [X(520 + i * 17), Y(146 + i * 6), -.12], .011, '#4a4c54', 4)
  // Fine wire mesh closes the lower band.
  for (let px = 96; px < 750; px += 7) rod(o, [X(px), Y(456), -.03], [X(px), Y(345), -.03], .0022, '#77736a', 3)
  for (let py = 348; py < 456; py += 9) rod(o, [X(92), Y(py), -.03], [X(750), Y(py), -.03], .0022, '#77736a', 3)
  // A second cage floor shows along the top.
  for (let px = 105; px <= 750; px += 15) rod(o, [X(px), Y(18), .05], [X(px), Y(-20), .05], .01, green, 6)
  for (const [px, tone] of [[130, '#8a5a3c'], [300, '#d8d4c4'], [690, '#c0302a'], [520, '#4a6a58']] as [number, string][]) at(px, -6, px + 46, 16, flat(tone), -.15, .2)
  // Painted wall to the left: cream over ochre, with a grilled window edge.
  at(-20, 40, 84, 340, flat('#dcd2ac'), -.3, .2); at(0, 190, 84, 340, flat('#b8c8ba'), -.19, .02); at(-20, 340, 84, 500, flat('#d8b468'), -.3, .2)
  at(0, 196, 14, 338, dark, -.17, .03)
  for (let py = 210; py < 338; py += 26) at(0, py, 14, py + 3, green, -.14, .03)
  // Pot shelf on its wire rack.
  for (let px = 80; px <= 444; px += 9) rod(o, [X(px), Y(322), 0], [X(px), Y(318), .3], .006, dark, 4)
  for (const [py, z] of [[318, .3], [338, .32], [290, .3]]) rod(o, [X(78), Y(py), z], [X(445), Y(py), z], .016, dark, 6)
  for (let px = 80; px <= 444; px += 26) rod(o, [X(px), Y(290), .3], [X(px), Y(340), .32], .008, dark, 4)
  for (const [px, w, tone] of [[244, 46, '#c48884'], [290, 46, '#b87872'], [362, 26, '#3a6a48'], [388, 46, '#cc8a8a']] as [number, number, string][]) {
    const h = w > 30 ? .32 : .2, pot = new T.Mesh(new T.CylinderGeometry(w / 210, w / 280, h, 16), flat(tone, .7)); pot.position.set(X(px + w / 2), Y(318) + h / 2, .2); o.add(pot)
    const rim = new T.Mesh(new T.TorusGeometry(w / 210, .016, 6, 18).rotateX(Math.PI / 2), pot.material); rim.position.set(pot.position.x, pot.position.y + h / 2, .2); o.add(rim)
  }
  for (let i = 0; i < 26; i++) rod(o, [X(265), Y(290), .18], [X(265 + (r() - .5) * 60), Y(215 + r() * 40), .1 + r() * .2], .005, '#4a3a28', 4)
  // A red basin, a long hose and the slanting line that crosses the whole front.
  const basin = new T.Mesh(new T.CylinderGeometry(.28, .2, .16, 18), flat('#c02a22', .5)); basin.position.set(X(520), Y(448), -.15); o.add(basin)
  o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[440, 270], [430, 330], [400, 420], [385, 430]].map(([px, py]) => new T.Vector3(X(px), Y(py), -.1))), 24, .022, 6), flat('#a83a30', .6)))
  rod(o, [X(622), Y(5), .4], [X(475), Y(480), .4], .009, flat('#e4dcc4'), 5)
  rod(o, [X(440), Y(240), .08], [X(440), Y(340), .08], .03, dark, 8)
}
