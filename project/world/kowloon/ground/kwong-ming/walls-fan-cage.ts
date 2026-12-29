import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { scan } from '../../../../materials/scans'
import { sprig } from './walls-plants'
import { cageBack, cloth, drape, windows } from './walls-fan-cage-back'
import { fanCover, fanCoverDepth } from './walls-fan-cage-cover'

// Two bays of teal cage with gold heart scrolls, a pot shelf and a big round fan cover (P42).
// Placed on one photo crop 972 by 600 pixels wide, 2.9 m across; the bars run on to fill both bays.
const S = .00298
const X = (px: number) => (px - 486) * S, Y = (py: number) => (600 - py) * S

export const fanCageWidth = 4.16

// Where paint has come off the house wall: centre and half size in photo pixels, kept to open wall between the
// windows, the string course and the lining boards.
const bare = [[95, 300, 34], [245, 352, 22], [858, 335, 30], [30, 515, 40], [160, 478, 18], [800, 505, 30], [935, 548, 24]] as const

// A torn flat patch about two units across, for crusts and flaked paint.
function ragged(seed: number) {
  const q = random(seed), shape = new T.Shape()
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, d = .35 + q() * .65; shape[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d) }
  return new T.ShapeGeometry(shape)
}

export function fanCage() {
  const o = new T.Group(), r = random(4201)
  const W = fanCageWidth, D = .42, H = Y(0)
  const teal = new T.MeshStandardMaterial({ map: painted('grimycream').map, color: '#d8fff8', emissive: '#3c6a64', emissiveIntensity: .35, roughness: .8 })
  teal.userData.grain = .5
  // Old gold paint, browned and flaked to rust.
  const giltMap = canvasMap(256, 128, c => {
    const q = random(4204)
    c.fillStyle = '#c99a48'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(104,54,24,.55)', 'rgba(244,212,130,.45)', 'rgba(70,48,26,.4)'][i % 3]; c.beginPath(); c.arc(q() * 256, q() * 128, .6 + q() * q() * 7, 0, 7); c.fill() }
  })
  const gold = new T.MeshStandardMaterial({ map: giltMap, emissive: '#ffffff', emissiveMap: giltMap, emissiveIntensity: .22, roughness: .55, metalness: .3 })
  gold.userData.grain = .4
  const rusty = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#8a7462', roughness: 1 })
  rusty.userData.grain = .5

  // The rooms behind: dark openings, teal plaster with runs, and pale lining boards along the foot.
  const px = W / S, wallMap = canvasMap(1024, 440, c => {
    const k = 1024 / px, v = 440 / 600, at = (x: number) => (x - 486 + px / 2) * k
    const paint = (x: number, y: number, w: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(at(x), y * v, w * k, h * v) }
    paint(-260, 0, 1500, 600, '#1c5a54')
    paint(-260, 410, 1500, 190, '#186660')
    paint(30, 450, 160, 80, '#1c4454')
    // Damp blotches, then runs below the sills and green-black mould at the foot.
    for (let i = 0; i < 260; i++) { const x = at(-250 + r() * 1480), y = r() * 440, s = 6 + r() * r() * 60, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, ['rgba(8,28,24,.4)', 'rgba(150,190,174,.2)', 'rgba(110,70,40,.22)'][i % 3]); g.addColorStop(1, 'rgba(20,60,50,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2) }
    for (let i = 0; i < 500; i++) paint(-250 + r() * 1480, 380 + r() * 180, 2 + r() * r() * 9, 8 + r() * r() * 90, ['rgba(6,20,18,.3)', 'rgba(120,70,36,.22)', 'rgba(190,220,206,.1)'][i % 3])
    // Trowelled plaster grain.
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.22)' : 'rgba(200,230,220,.14)'; c.beginPath(); c.arc(at(-250 + r() * 1480), r() * 440, .4 + r() * r() * 1.8, 0, 7); c.fill() }
    // The damp shade held under each sill, and dirty runs from its two ends where the water drips off.
    for (const { x, y, w, h } of windows) {
      const top = (y + h + 8) * v, g = c.createLinearGradient(0, top, 0, top + 34)
      g.addColorStop(0, 'rgba(2,14,12,.7)'); g.addColorStop(1, 'rgba(2,14,12,0)'); c.fillStyle = g; c.fillRect(at(x - 6), top, (w + 12) * k, 34)
      for (const end of [x - 4, x + w - 6]) for (let i = 0; i < 6; i++) {
        const len = 24 + r() * 100, run = c.createLinearGradient(0, top, 0, top + len)
        run.addColorStop(0, i % 3 ? 'rgba(14,24,18,.5)' : 'rgba(112,66,32,.55)'); run.addColorStop(1, 'rgba(14,24,18,0)'); c.fillStyle = run; c.fillRect(at(end + r() * 14 - 4), top, 1 + r() * 4, len)
      }
    }
    // Paint fallen away to older limewash and render, darkest under the upper lip of each break. Each break is a
    // cluster of torn scraps with chips scattered round it, so no smooth outline shows.
    for (const [x, y, size] of bare) {
      const q = random(x * 7 + y)
      const torn = (cx: number, cy: number, d: number, tone: string) => {
        c.fillStyle = tone; c.beginPath()
        for (let i = 0; i < 29; i++) { const a = i / 29 * Math.PI * 2, far = d * (.35 + q() * .9); c[i ? 'lineTo' : 'moveTo'](at(cx) + Math.cos(a) * far * k * 1.2, cy * v + Math.sin(a) * far * v) }
        c.fill()
      }
      for (let n = 0; n < 5; n++) {
        const px = x + (q() - .5) * size * 1.5, py = y + (q() - .5) * size * .9, d = size * (.3 + q() * .3)
        torn(px, py - 3, d * 1.08, '#0a241f'); torn(px, py, d, '#45645a'); torn(px, py + 3, d * .55, '#5c6a5c')
      }
      for (let n = 0; n < 45; n++) torn(x + (q() - .5) * size * 3.4, y + (q() - .5) * size * 2.2, 1 + q() * q() * 6, n % 3 ? '#45645a' : '#0e2c26')
      for (let n = 0; n < 160; n++) { c.fillStyle = n % 2 ? 'rgba(10,26,22,.45)' : 'rgba(170,184,164,.3)'; c.fillRect(at(x + (q() - .5) * size * 1.7), (y + (q() - .5) * size) * v, 1.5, 1.5) }
    }
  })
  const back = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: wallMap, bumpMap: wallMap, bumpScale: 1.5, emissive: '#ffffff', emissiveMap: wallMap, emissiveIntensity: .12, roughness: 1 }))
  back.position.set(0, H / 2, .012); o.add(back)
  // Loose paint curling off the upper edges of the breaks, standing clear of the plaster.
  const curl = new T.MeshStandardMaterial({ color: '#2c7268', emissive: '#0c2824', roughness: .85, side: T.DoubleSide }), curls = [4801, 4802, 4803].map(seed => ragged(seed))
  for (const [x, y, size] of bare) for (let i = 0; i < 9; i++) {
    const a = .35 + r() * 2.45, flake = new T.Mesh(curls[i % 3], curl)
    flake.position.set(X(x + Math.cos(a) * size * .9), Y(y - Math.sin(a) * size * .6), .0205)
    flake.scale.set(.006 + r() * .012, .005 + r() * .009, 1); flake.rotation.set(-.2 - r() * .25, (r() - .5) * .4, r() * 6, 'YXZ'); o.add(flake)
  }
  cageBack(o, S, X, Y, rusty)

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
  // Split bamboo ribs stand proud of the weave.
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; rod(o, [X(40) + Math.sin(a) * .093, Y(345) + .004, zs + Math.cos(a) * .093], [X(40) + Math.sin(a) * .133, Y(345) + .19, zs + Math.cos(a) * .133], .0045, wicker, 5) }
  const basket = new T.Mesh(new T.CylinderGeometry(.13, .09, .19, 16), wicker)
  basket.position.set(X(40), Y(345) + .095, zs); o.add(basket)
  for (let k = 0; k < 5; k++) { const hoop = new T.Mesh(new T.TorusGeometry(.095 + k * .0085, .007, 4, 20), wicker); hoop.rotation.x = Math.PI / 2; hoop.position.set(X(40), Y(345) + .012 + k * .042, zs); o.add(hoop) }
  const bloom = new T.MeshStandardMaterial({ color: '#b09a84', roughness: 1 })
  const lime = [4701, 4702, 4703].map(seed => ragged(seed))
  for (const [x, w, h, tone] of [[112, 46, 34, '#d8d0b8'], [155, 50, 44, '#c07858'], [214, 48, 52, '#b06448'], [258, 40, 40, '#e0c8b0'], [292, 34, 56, '#a87868']] as const) {
    const pot = new T.Mesh(new T.CylinderGeometry(w * S / 2, w * S * .36, h * S, 12), new T.MeshStandardMaterial({ map: painted('barecement').map, color: tone, emissive: tone, emissiveIntensity: .1, roughness: .9 }))
    pot.position.set(X(x), Y(346) + h * S / 2, zs); o.add(pot)
    const rim = new T.Mesh(new T.TorusGeometry(w * S / 2, .006, 4, 14), rusty); rim.rotation.x = Math.PI / 2; rim.position.set(X(x), Y(346) + h * S, zs); o.add(rim)
    const soil = new T.Mesh(new T.CircleGeometry(w * S / 2 - .004, 12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#241a10', roughness: 1 }))
    soil.position.set(X(x), Y(346) + h * S - .006, zs); o.add(soil)
    if (x !== 258) sprig(o, r, X(x), Y(346) + h * S - .008, zs, x > 200 ? 18 : 10, x === 214 ? .2 : .12, .045)
    // The white bloom of lime at the foot of each pot: ragged crusts lying on the clay, thickest at the bottom.
    for (let k = 0; k < 14; k++) {
      const a = -1.3 + r() * 2.6, up = r() * r() * h * S * .45, out = S * w * (.36 + .14 * (up + .004) / (h * S)) + .0015
      const crust = new T.Mesh(lime[k % 3], bloom)
      crust.position.set(X(x) + Math.sin(a) * out, Y(346) + .008 + up, zs + Math.cos(a) * out); crust.rotation.set(0, a, r() * 6, 'YXZ')
      crust.scale.set(.004 + r() * .008, .003 + r() * .007, 1); o.add(crust)
    }
  }
  // Heaped junk at the back of the shelf, and a netful of things over the basket.
  for (let i = 0; i < 26; i++) { const w = 18 + r() * 34, h = 14 + r() * 36; box(o, [X(60 + r() * 250), Y(346) + h * S / 2, zs - .09 + r() * .04], [w * S, h * S, .05], ['#8a7050', '#54443a', '#a89878', '#6a3c2c', '#44585a'][i % 5]).rotation.z = (r() - .5) * .5 }
  for (let k = 0; k < 40; k++) { const x = 5 + r() * 85, y = 232 + r() * 65; wire(o, [[X(x), Y(y), zs], [X(x + (r() - .5) * 60), Y(y + r() * 40), zs + .02]], .0045, k % 3 ? gold : rusty) }
  for (let k = 0; k < 14; k++) wire(o, [[X(80 + r() * 220), Y(345), zs], [X(90 + r() * 220), Y(270 + r() * 60), zs - .04]], .004, rusty)

  // The round cover stands behind the bars on two blocks, held by a wire tie to the rail above.
  const R = 163 * S, cx = X(808), cy = Y(432), cz = D - .016 - fanCoverDepth
  const cover = fanCover(R, rusty)
  cover.position.set(cx, cy, cz); o.add(cover)
  // The inside corners of the blocks come closest to the curved rim.
  const offset = .15, width = .06, foot = .001
  const seat = cy - Math.sqrt(R * R - (offset - width / 2) ** 2) - .0005
  const cement = painted('barecement', '#8a8070', .5)
  for (const dx of [-offset, offset]) {
    box(o, [cx + dx, (seat + foot) / 2, cz + .004], [width, seat - foot, .05], cement)
  }
  wire(o, [[cx - .03, cy + R - .012, cz + .023], [cx, Y(198) - .02, cz + .08], [cx + .01, Y(198), D]], .003, rusty)
  // The shade the cover throws on the wall behind it.
  const shade = canvasMap(64, 64, c => { const g = c.createRadialGradient(32, 32, 20, 32, 32, 32); g.addColorStop(0, 'rgba(2,8,8,.75)'); g.addColorStop(1, 'rgba(2,8,8,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
  // Crop the soft shadow at the slab without stretching it.
  const span = R * 2.7, height = cy - .06 + span / 2 - foot
  shade.repeat.y = height / span
  shade.offset.y = 1 - shade.repeat.y
  const shadow = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  const behind = new T.Mesh(new T.PlaneGeometry(span, height), shadow)
  behind.position.set(cx, foot + height / 2, .128)
  o.add(behind)
  // Rust where the rails cross the posts and bleeds from under them: ragged patches, no two alike.
  const blot = (color: string, seed: number) => ({ geometry: ragged(seed), material: new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .12, roughness: 1 }) })
  const flakes = [blot('#6e3e22', 1), blot('#83502c', 2), blot('#4e2c1c', 3)]
  for (const [y, from, to] of [[30, -W, W], [198, -W, W], [393, X(350), X(955)], [592, -W, W]]) for (let x = 486 - px / 2 + 12; x < 486 + px / 2; x += 33.5) {
    if (r() < .6 || X(x) < from || X(x) > to) continue
    const kind = flakes[Math.floor(r() * 3)], flake = new T.Mesh(kind.geometry, kind.material)
    flake.position.set(X(x), Y(y), D + .0285); flake.scale.set(.004 + r() * r() * .024, .005 + r() * .009, 1); flake.rotation.z = r() * 6; o.add(flake)
    if (r() < .4) box(o, [X(x), Y(y) - .035, D + .009], [.006, .03 + r() * .05, .002], '#7a4a2a')
  }
  // Cords slung across the bars.
  for (const [a, b, c2] of [[[40, -5], [170, 130], [338, 192]], [[350, 205], [480, 262], [640, 203]]]) wire(o, [a, b, c2].map(([x, y]) => [X(x), Y(y), D + .034] as XYZ), .005, rusty)
  // Rags knotted to the rails and a dried bunch by the middle post.
  const rags = [cloth('#b08872', 4601), cloth('#8c949c', 4602), cloth('#c8bca4', 4603)]
  for (const [x, y, w, h, tone] of [[368, 455, 36, 120, 0], [650, 396, 30, 56, 2], [884, 200, 26, 66, 1]]) {
    const rag = drape(w * S, h * S, .013, rags[tone], 4610 + x)
    rag.position.set(X(x), Y(y) - h * S / 2 - .008, D + .047); o.add(rag)
    const knot = new T.Mesh(new T.SphereGeometry(.014, 8, 6), rags[tone])
    knot.scale.set(1.4, 1, .8); knot.position.set(X(x), Y(y), D + .045); o.add(knot)
  }
  wire(o, [[X(366), Y(200), D + .02], [X(368), Y(455), D + .02]], .004, rusty)
  for (let k = 0; k < 40; k++) { const x = 378 + (r() - .5) * 40, y = 225 + (r() - .5) * 60; wire(o, [[X(378), Y(200), D + .02], [X(x), Y(y), D + .03]], .004, k % 2 ? rusty : gold) }
  return o
}
