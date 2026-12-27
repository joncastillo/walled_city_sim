import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Three old lane windows. Each is drawn in the pixel frame of its source view (top left origin,
// `unit` pixels to the metre), centred on x = 0, sitting on y = 0 with the wall face at z = 0.
function kit(o: T.Object3D, W: number, H: number, unit: number, seed: number) {
  const r = random(seed), X = (px: number) => (px - W / 2) / unit, Y = (py: number) => (H - py) / unit
  const patch = (base: string, spots = 260, streak = false) => new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(256, 512, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < spots; i++) { const x = r() * 256, y = r() * 512, R = 3 + r() * r() * 46, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(20,14,18,.3)' : 'rgba(225,215,220,.22)'); g.addColorStop(1, 'rgba(120,110,115,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    if (streak) for (let i = 0; i < 140; i++) { c.fillStyle = 'rgba(30,20,24,.18)'; c.fillRect(r() * 256, r() * 512, 1 + r() * 2, 20 + r() * 110) }
  }) })
  const at = (x0: number, y0: number, x1: number, y1: number, mat: T.Material, z = 0, d = .05) => box(o, [X((x0 + x1) / 2), Y((y0 + y1) / 2), z], [(x1 - x0) / unit, (y1 - y0) / unit, d], mat)
  const line = (pts: [number, number][], radius: number, mat: T.Material, z = .03) => { for (let i = 0; i + 1 < pts.length; i++) rod(o, [X(pts[i][0]), Y(pts[i][1]), z], [X(pts[i + 1][0]), Y(pts[i + 1][1]), z], radius / unit, mat, 6) }
  return { r, X, Y, patch, at, line }
}

/** Fine square mesh over a dark opening, in a heavy rendered surround (P33). */
export function screenWindow(o: T.Object3D, { seed = 21 } = {}) {
  const { r, patch, at, line } = kit(o, 134, 500, 250, seed)
  const wall = patch('#6c6a66', 420), dark = patch('#111110', 60), frame = patch('#262624', 160), wire = patch('#62605c', 30), stone = patch('#8e8c86', 300)
  at(0, 0, 24, 500, wall, -.02, .1); at(24, 0, 134, 26, wall, -.02, .1); at(102, 0, 134, 500, stone, -.01, .12); at(24, 462, 102, 500, wall, -.02, .1)
  at(24, 26, 102, 462, dark, -.13, .02)
  // Reveals, so the opening has a depth to look into from the side.
  at(24, 26, 29, 462, frame, -.06, .12); at(97, 26, 102, 462, dark, -.06, .12); at(24, 26, 102, 31, dark, -.06, .12)
  // Broken render and stone standing proud round the opening.
  const lump = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 150; i++) {
    const side = i % 5, t = r()
    const [px, py] = side < 2 ? [103 + r() * 26, t * 498] : side === 2 ? [r() * 22, t * 498] : side === 3 ? [24 + t * 90, 4 + r() * 20] : [24 + t * 90, 470 + r() * 24]
    const m = new T.Mesh(lump, i % 3 ? stone : wall)
    m.position.set((px - 67) / 250, (500 - py) / 250, .02 + r() * .02)
    m.scale.set((2 + r() * 7) / 250, (3 + r() * 11) / 250, (2 + r() * 5) / 250)
    m.rotation.set(r() * 3, r() * 3, r() * 3)
    o.add(m)
  }
  for (const [x0, y0, x1, y1] of [[24, 30, 32, 462], [96, 30, 102, 462], [24, 30, 102, 38], [24, 452, 102, 460]]) at(x0, y0, x1, y1, frame, .005, .03)
  // Old mesh, bellied and out of true.
  const wob = () => (r() - .5) * 2.6
  for (let px = 36; px < 96; px += 7.4) line([[px, 38], [px + wob(), 140], [px + wob(), 250], [px + wob(), 350], [px + wob(), 452]], .45, wire, -.012)
  for (let py = 46; py < 452; py += 11.5) line([[32, py], [48, py + wob()], [64, py + 1.5 + wob()], [80, py + wob()], [96, py]], .45, wire, -.01)
  line([[34, 300], [50, 344], [72, 352], [94, 330]], 1.1, frame, -.004)
  at(20, 24, 104, 32, stone, .03, .08); at(28, 464, 116, 484, stone, .04, .12)
  for (let i = 0; i < 40; i++) at(80 + r() * 14, 330 + r() * 100, 84 + r() * 16, 336 + r() * 108, patch('#cfcdc6', 4), -.06 + r() * .01, .004)
  line([[118, 0], [119, 200], [117, 500]], 13, stone, .07); at(101, 178, 138, 192, frame, .07, .14)
  at(100, 202, 134, 214, frame, .09, .12); at(108, 214, 134, 298, frame, .12, .06)
  for (let i = 0; i < 5; i++) line([[111 + i * 5, 222], [111 + i * 5, 292]], .8, wire, .155)
  for (let i = 0; i < 70; i++) at(r() * 20, r() * 490, 3 + r() * 20, 5 + r() * 500, patch(i % 2 ? '#8e8a84' : '#3c3a36', 6), .03, .008)
}

/** A tall timber window of small dark lights, seen with its pale jambs (U14). */
export function gridWindow(o: T.Object3D, { seed = 22 } = {}) {
  const { r, patch, at, line } = kit(o, 215, 500, 300, seed)
  const wall = patch('#a48ea4', 300, true), jamb = patch('#c0acbc', 200, true), wood = patch('#8a7286', 220, true), glass = patch('#3c3040', 140)
  at(0, 8, 26, 500, patch('#7c6a80', 200), -.03, .06); at(26, 8, 56, 470, jamb, .02, .1); at(178, 8, 215, 500, jamb, .02, .12); at(56, 462, 178, 500, wall, .0, .1)
  at(56, 8, 178, 462, glass, -.08, .02)
  for (let i = 0; i < 26; i++) at(60 + r() * 100, 20 + r() * 420, 68 + r() * 118, 30 + r() * 440, patch(i % 2 ? '#4a3c4c' : '#1a141c', 20), -.066 + r() * .004, .002)
  for (const [x, w] of [[60, 8], [92, 12], [132, 12], [174, 8]]) at(x - w / 2, 8, x + w / 2, 462, wood, -.03, .035)
  for (const y of [44, 170, 300, 420]) line([[56, y + 12], [178, y - 6]], 5.5, wood, -.012)
  // The haze on the old panes, paler toward the top.
  const haze = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, 'rgba(205,185,210,.34)'); g.addColorStop(.55, 'rgba(160,140,165,.16)'); g.addColorStop(1, 'rgba(120,100,125,.08)')
    c.fillStyle = g; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(210,195,215,' + r() * .1 + ')'; c.fillRect(r() * 64, r() * 256, 1 + r() * 6, 4 + r() * 30) }
  }) })
  at(56, 8, 178, 462, haze, .006, .002)
  at(160, 8, 178, 462, patch('#76607a', 120, true), .0, .03)
  for (let i = 0; i < 18; i++) at(150 + r() * 10, 60 + r() * 120, 154 + r() * 12, 66 + r() * 130, glass, .028, .004)
  line([[20, 0], [8, 44], [2, 52]], 5, glass, .08); at(0, 60, 16, 300, glass, .04, .03)
  for (let i = 0; i < 26; i++) line([[30 + r() * 20, r() * 440], [32 + r() * 20, r() * 470]], .7, glass, .074)
}

/** A shut louvred shutter in a rendered recess with cables below (U14). */
export function louvreShutter(o: T.Object3D, { seed = 23 } = {}) {
  const { r, patch, at, line } = kit(o, 602, 500, 500, seed)
  const wall = patch('#90788a', 500), right = patch('#9484c0', 120), slat = patch('#4a3c4a', 90), back = patch('#17111a', 40), cable = patch('#2c2230', 40), head = patch('#8c7c80', 300)
  at(0, 0, 144, 500, wall, -.02, .06); at(144, 0, 470, 74, head, -.02, .06); at(470, 0, 602, 500, right, .03, .12); at(144, 420, 470, 500, wall, -.02, .06)
  at(144, 74, 470, 420, back, -.08, .02)
  for (let py = 86; py < 416; py += 15) at(150, py, 466, py + 9, slat, -.045, .03)
  for (const x of [147, 305, 466]) line([[x, 74], [x, 420]], 4, slat, -.02)
  for (const y of [80, 314, 414]) line([[147, y], [466, y]], 4, slat, -.02)
  at(120, 410, 470, 428, head, .03, .1)
  line([[112, 82], [112, 24], [130, 4], [460, 4]], 6, cable, .03)
  line([[0, 140], [18, 210], [56, 320], [78, 388], [100, 414]], 2.4, cable, .04)
  line([[0, 436], [110, 428], [220, 446], [260, 478], [340, 470], [452, 440], [602, 386]], 8, cable, .09)
  line([[0, 458], [160, 448], [240, 470], [400, 452], [602, 452]], 5, cable, .07)
  line([[0, 424], [90, 418], [200, 440], [300, 414], [466, 394]], 3.5, head, .1)
  line([[0, 488], [220, 492]], 7, cable, .08); line([[218, 440], [236, 492]], 9, head, .09)
  for (let i = 0; i < 90; i++) { const x = r() * 130, y = 410 + r() * 90; line([[x, y], [x + 20 + r() * 40, y + (r() - .5) * 22]], 1.5, cable, .05 + r() * .03) }
}
