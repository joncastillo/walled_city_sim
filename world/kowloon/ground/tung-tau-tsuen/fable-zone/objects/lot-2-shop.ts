import * as T from 'three'
import { zone } from '../plan'
import { Parts, footGrime, rng } from './lot-1-kit'
import type { Set } from './lot-1-fittings'
import { GROUND } from './lot-1-upper'
import { risingSteam, shopMaps } from './lot-2-paint'

// Lot 2 at pavement level: a noodle and congee shop with no front wall. The cook's steel counter stands at the
// shop mouth with its pots, folding tables and round stools run back into a tiled room, and a striped canvas
// blind slopes out over the pavement. Cook shops like it lined the city's edge; this one is invented.
const W = zone.lotWidth, BEAM = 2.7, DEEP = 4.4
// Where the two pots stand in the counter top, clear of the glass case in front of them.
const POT_Z = .15

// The blind: canvas laced to a pipe frame, sagging between its three rafters, a scalloped valance at the lip.
function blind(s: Set, canvas: Parts) {
  const x0 = .21, x1 = W - .21, top: [number, number] = [BEAM + .02, -.06], lip: [number, number] = [2.2, -1.17]
  const sheet = new T.PlaneGeometry(1, 1, 30, 7), at = sheet.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + .5, v = .5 - at.getY(i), sag = Math.abs(Math.sin(u * Math.PI * 2)) ** .8 * Math.sin(v * Math.PI * .9 + .1) * .05
    at.setXYZ(i, x0 + u * (x1 - x0), top[0] + (lip[0] - top[0]) * v - sag + Math.sin(u * 64) * .004, top[1] + (lip[1] - top[1]) * v)
  }
  sheet.computeVertexNormals()
  // Darker where rain water has stood in the sags and where it meets the greasy wall.
  const out = new T.Color()
  canvas.add(sheet, (x, _y, z) => out.setScalar(.72 + .28 * Math.abs(Math.cos((x - x0) / (x1 - x0) * Math.PI * 2)) - .22 * Math.max(0, 1 + z * 4)))
  const hang = new T.PlaneGeometry(1, 1, 42, 1), edge = hang.getAttribute('position')
  for (let i = 0; i < edge.count; i++) {
    const u = edge.getX(i) + .5, low = edge.getY(i) < 0
    edge.setXYZ(i, x0 + u * (x1 - x0), lip[0] - (low ? .2 - Math.abs(Math.sin(u * Math.PI * 14)) * .045 : 0) - Math.abs(Math.sin(u * Math.PI * 2)) ** .8 * .008, lip[1] - .012 + (low ? Math.sin(u * 47) * .018 : 0))
  }
  hang.computeVertexNormals()
  canvas.add(hang, '#d9d6cc')
  const pipe = '#6a665c'
  s.iron.rod([x0 - .03, lip[0] + .012, lip[1]], [x1 + .03, lip[0] + .012, lip[1]], .014, pipe, 6)
  for (const x of [x0, (x0 + x1) / 2, x1]) s.iron.rod([x, top[0] + .01, top[1]], [x, lip[0] + .012, lip[1]], .012, pipe, 6)
  // Stays from the piers hold the lip up; a cord at each end is lashed off on a cleat.
  for (const x of [x0, x1]) { s.iron.rod([x, GROUND - .1, -.06], [x, lip[0] + .02, lip[1] + .02], .008, pipe, 5); s.iron.box(x, GROUND - .1, -.058, .05, .08, .01, '#4a3a2c') }
}

// A round wooden stool: the shape is made once and copied to every place given.
function stools(g: T.Group, s: Set, at: [number, number, number][]) {
  const one = new Parts(s.plain.material, .6)
  one.add(new T.CylinderGeometry(.15, .145, .035, 14).translate(0, .44, 0), '#ffffff')
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .78
    one.rod([Math.cos(a) * .09, .43, Math.sin(a) * .09], [Math.cos(a) * .14, 0, Math.sin(a) * .14], .014, '#e0dccf', 6)
    one.rod([Math.cos(a) * .125, .14, Math.sin(a) * .125], [Math.cos(a + Math.PI / 2) * .125, .14, Math.sin(a + Math.PI / 2) * .125], .009, '#e0dccf', 5)
  }
  const mesh = new T.InstancedMesh(one.mesh('stool').geometry, s.plain.material, at.length), d = new T.Object3D()
  const woods = ['#8a6844', '#7a5a3a', '#96744c', '#6a4e34']
  at.forEach(([x, z, turn], i) => { d.position.set(x, 0, z); d.rotation.y = turn; d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, new T.Color(woods[i % 4])) })
  mesh.name = 'lot-2-stools'
  g.add(mesh)
}

// A folding table with a laminate top, and what stands on it: chopsticks in a tub, a soy bottle, sometimes a bowl.
function table(s: Set, steel: Parts, x: number, z: number, r: () => number) {
  const w = .7, d = .6, h = .74
  s.plain.box(x, h, z, w, .025, d, '#c9c0a8'); steel.box(x, h - .016, z, w + .012, .012, d + .012, '#b9bcba')
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.iron.rod([x + sx * (w / 2 - .05), h - .02, z + sz * (d / 2 - .05)], [x + sx * (w / 2 - .05), 0, z - sz * (d / 2 - .22)], .011, '#8f8f8a', 6)
  s.plain.add(new T.CylinderGeometry(.04, .035, .12, 10).translate(x + .2, h + .073, z - .15), '#b5482e')
  for (let i = 0; i < 7; i++) s.plain.rod([x + .2 + (r() - .5) * .04, h + .1, z - .15 + (r() - .5) * .04], [x + .2 + (r() - .5) * .09, h + .27, z - .15 + (r() - .5) * .09], .003, '#c9a86a', 4)
  s.plain.add(new T.CylinderGeometry(.022, .026, .11, 8).translate(x + .12, h + .068, z - .2), '#2a1c14')
  s.plain.add(new T.CylinderGeometry(.008, .014, .04, 6).translate(x + .12, h + .143, z - .2), '#a3221b')
  // A bowl someone has left, on the tables inside. At the pavement table the customers bring their own
  // (shop-people-west.ts); the numbers are still drawn so that everything after falls where it did.
  if (r() < .7) { const dx = r() * .1, dz = r() * .1; if (z > 0) bowl(s, x - .12 + dx, h + .013, z + .05 + dz, true) }
}

// A rice bowl of white ware with a blue line under the rim, turned on a foot ring, with a wall that has
// thickness and an inside. full: congee to near the rim. under: another bowl sits in it, so only its outside
// is made. The wall runs from 6 cm across at 4 cm up to 7.5 cm at the rim.
const BOWL_OUT = [[.03, 0], [.035, .002], [.036, .012], [.046, .022], [.06, .04], [.075, .06]], BOWL_IN = [[.0715, .0595], [.057, .041], [.043, .024], [.03, .016], [0, .014]]
function bowl(s: Set, x: number, y: number, z: number, full = false, under = false) {
  const turned = (line: number[][], sides: number) => new T.LatheGeometry(line.map(([r, h]) => new T.Vector2(r, h)), sides).translate(x, y, z)
  s.plain.add(turned(under ? BOWL_OUT.slice(2) : [...BOWL_OUT, ...(full ? BOWL_IN.slice(0, 1) : BOWL_IN)], under ? 12 : 16), '#e8e6dc')
  // The line is a band lying on the wall, a hair proud of it.
  s.plain.add(new T.CylinderGeometry(.0711, .0651, .008, under ? 12 : 16, 1, true).translate(x, y + .05, z), '#4a6a9a')
  if (full) s.plain.add(new T.CylinderGeometry(.069, .069, .003, 16).translate(x, y + .0555, z), '#ece6d2')
}

// The cook's counter at the shop mouth: steel cabinet, a congee pot and a noodle boiler let into the top, a glass
// case of fried dough sticks and noodle nests toward the street, the price list on its front.
function counter(s: Set, steel: Parts, signs: Parts, rect: ReturnType<typeof shopMaps>['rect'], r: () => number) {
  const x0 = 1.5, x1 = 2.86, z0 = -.32, z1 = .42, top = .88
  steel.span(x0, x1, .1, top - .03, z0, z1, footGrime('#e4e6e4', .5, .35), undefined, [1, 4, 1])
  steel.span(x0 - .02, x1 + .01, top - .03, top, z0 - .025, z1 + .02, '#ffffff')
  for (const x of [x0 + .04, x1 - .04]) for (const z of [z0 + .04, z1 - .04]) steel.box(x, .05, z, .04, .1, .04, '#8f9290')
  signs.face((x0 + x1) / 2, .5, z0 - .004, 1.1, .66, rect('prices'))
  // Pots: the congee pot open with its ladle, the boiler lidded. Soot and scale colour their rims.
  for (const [x, rad, open] of [[1.86, .19, 1], [2.48, .22, 0]]) {
    steel.add(new T.CylinderGeometry(rad, rad, .15, 18, 1, true).translate(x, top + .075, POT_Z), '#d6d8d6')
    steel.add(new T.TorusGeometry(rad, .008, 5, 18).rotateX(Math.PI / 2).translate(x, top + .15, POT_Z), '#f2f2f0')
    if (open) {
      s.plain.add(new T.CylinderGeometry(rad - .005, rad - .005, .01, 18).translate(x, top + .12, POT_Z), '#efe9d6')
      steel.rod([x + .05, top + .1, POT_Z + .04], [x + .22, top + .42, POT_Z + .14], .006, '#d0d2d0', 5)
    } else {
      steel.add(new T.CylinderGeometry(.03, rad + .01, .06, 18).translate(x, top + .18, POT_Z), '#e2e4e2')
      s.plain.add(new T.CylinderGeometry(.018, .022, .03, 8).translate(x, top + .225, POT_Z), '#1c1a18')
    }
  }
  // The glass case, framed in steel angle.
  const c0 = x0 + .02, c1 = 2.2, cz0 = z0 + .02, cz1 = -.1, ch = top + .36
  s.glass.span(c0, c1, top, ch, cz0, cz0 + .005); s.glass.span(c0, c1, ch - .005, ch, cz0, cz1); s.glass.span(c0, c0 + .005, top, ch, cz0, cz1); s.glass.span(c1 - .005, c1, top, ch, cz0, cz1)
  for (const x of [c0, c1]) for (const z of [cz0, cz1]) steel.box(x, (top + ch) / 2, z, .012, ch - top, .012, '#d8dad8')
  for (const z of [cz0, cz1]) steel.box((c0 + c1) / 2, ch, z, c1 - c0, .012, .012, '#d8dad8')
  s.plain.box(c0 + .2, top + .012, (cz0 + cz1) / 2, .34, .016, .16, '#e8e6dc')
  // Fried dough sticks: each two ropes of dough stuck side by side, blistered and a little bent, piled in two
  // layers. Beside them nests of dried egg noodle: a few loose coils each, no two lying alike.
  for (let i = 0; i < 7; i++) {
    const layer = i % 2, zc = cz0 + .045 + i * .017, turn = (r() - .5) * .2, long = .25 + r() * .04, tone = ['#c58f3c', '#b87f30', '#cf9c48'][i % 3]
    for (const side of [-1, 1]) {
      const stick = new T.CapsuleGeometry(.0125, long, 3, 8, 6), at = stick.getAttribute('position')
      // Blisters and a slight bow along its length (the capsule's own y, before it is laid down).
      for (let n = 0; n < at.count; n++) { const y = at.getY(n), swell = 1 + .12 * Math.sin(y * 70 + i * 2 + side) * Math.cos(y * 43 + i); at.setXYZ(n, at.getX(n) * swell + .006 * Math.cos(y * 9), y, at.getZ(n) * swell) }
      stick.computeVertexNormals()
      s.plain.add(stick.rotateZ(Math.PI / 2).translate(0, 0, side * .0105).rotateY(turn).translate(c0 + .2 + (r() - .5) * .02, top + .034 + layer * .024, zc), tone)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = c0 + .44 + (i % 3) * .095, y = top + .012 + Math.floor(i / 3) * .028, z = cz0 + .06 + (i % 2) * .07
    for (let k = 0; k < 4; k++) s.plain.add(new T.TorusGeometry(.022 + k * .006 + r() * .004, .0055, 5, 14).rotateX(Math.PI / 2 + (r() - .5) * .5).rotateZ((r() - .5) * .4).translate(x + (r() - .5) * .008, y + .006 + k * .004, z + (r() - .5) * .008), k % 2 ? '#d8bf74' : '#cdb062')
  }
  // Stacked bowls, spoons in a tin, and the bottled gas beside the cabinet.
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4 + i; k++) bowl(s, 2.3 + i * .17, top + k * .022, -.2, false, k < 3 + i)
  s.plain.add(new T.CylinderGeometry(.05, .05, .13, 10).translate(2.72, top + .065, -.18), '#9aa0a0')
  s.iron.add(new T.CylinderGeometry(.15, .15, .5, 14).translate(1.3, .27, .2), '#a8482e')
  s.iron.add(new T.SphereGeometry(.15, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .5, 1).translate(1.3, .52, .2), '#a8482e')
  s.iron.add(new T.CylinderGeometry(.07, .07, .1, 10, 1, true).translate(1.3, .62, .2), '#8a3a26')
  s.iron.add(new T.CylinderGeometry(.16, .16, .03, 14).translate(1.3, .015, .2), '#4a3a30')
}

export function noodleShop(g: T.Group, s: Set) {
  const maps = shopMaps(), signs = new Parts(maps.signs), canvas = new Parts(maps.canvas, .28), steel = new Parts(maps.steel, .5), lamp = new Parts(maps.glow), r = rng(404)
  const pier = footGrime('#b0aa9a', .9, .6)
  // Piers, beam and the walls of the block at street level.
  s.render.span(0, .2, 0, GROUND, -.05, .3, pier, { drip: .43 }, [1, 10, 1])
  s.render.span(W - .2, W, 0, GROUND, -.05, .3, pier, { drip: .87 }, [1, 10, 1])
  s.render.span(.2, W - .2, BEAM, GROUND, -.03, .3, '#a8a292', { drip: .7 })
  s.render.span(.2, W - .2, 0, GROUND, DEEP, 8, '#8f8a7e', { drip: .2 })
  for (const x of [0, W - .2]) s.render.span(x, x + .2, 0, GROUND, .3, 8, footGrime('#99958a', .9, .5), { drip: .37 }, [1, 8, 1])
  // The room: terrazzo floor, white tiles to head height, greasy distemper and a ceiling above.
  for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) s.sheet.span(.2 + i * .9, 1.1 + i * .9, 0, .03, k * .88, (k + 1) * .88, footGrime('#e2e2da', .03, 0), { rect: s.rect('terrazzo') })
  s.sheet.span(.2, W - .2, 0, .03, -.04, 0, '#c8c8c0', { rect: s.rect('terrazzo') })
  for (let row = 0; row < 2; row++) {
    // Cooking grease has yellowed the upper tiles; the mop has greyed the lowest course.
    const shade = row ? '#d6cfb6' : footGrime('#e6e3d6', .5, .35)
    for (let i = 0; i < 4; i++) for (const [x, turn] of [[.201, -Math.PI / 2], [W - .201, Math.PI / 2]]) s.sheet.face(x, .03 + row * 1.2 + .6, .3 + (i + .5) * (DEEP - .3) / 4, (DEEP - .3) / 4, 1.2, s.rect('tiles'), turn, shade)
    for (let i = 0; i < 3; i++) s.sheet.face(.2 + (i + .5) * .9, .03 + row * 1.2 + .6, DEEP - .001, .9, 1.2, s.rect('tiles'), 0, shade)
  }
  s.plain.span(.2, W - .2, 2.43, BEAM, DEEP - .02, DEEP, '#cfc6a8')
  for (const x of [.2, W - .21]) s.plain.span(x, x + .01, 2.43, BEAM, .3, DEEP, '#cfc6a8')
  s.plain.span(.2, W - .2, BEAM, BEAM + .1, .3, DEEP, '#d2cbb4')
  // Tube lamps, a ceiling fan, the kitchen door, dish slips and a calendar on the back wall.
  for (const z of [1.0, 2.9]) { s.plain.box(1.55, BEAM - .025, z, 1.3, .05, .09, '#d8d6c8'); lamp.add(new T.CylinderGeometry(.016, .016, 1.2, 8).rotateZ(Math.PI / 2).translate(1.55, BEAM - .07, z), '#ffffff') }
  s.iron.rod([1.55, BEAM, 2.0], [1.55, BEAM - .3, 2.0], .012, '#c9c7be', 6); s.iron.add(new T.CylinderGeometry(.09, .09, .12, 12).translate(1.55, BEAM - .34, 2.0), '#d2d0c6')
  for (let i = 0; i < 3; i++) s.iron.add(new T.BoxGeometry(.55, .008, .12).translate(.33, 0, 0).rotateY(i * 2.094 + .4).translate(1.55, BEAM - .36, 2.0), '#b9b29c')
  s.sheet.face(2.42, 1.0, DEEP - .012, .76, 1.94, s.rect('door'), 0, '#7f9a84')
  s.plain.span(2.02, 2.82, .03, 2.0, DEEP - .01, DEEP, '#6a655a')
  signs.face(1.1, 1.75, DEEP - .006, 1.0, .75, maps.rect('slips'))
  signs.face(1.85, 1.6, DEEP - .006, .2, .28, maps.rect('calendar'))

  // Against the walls: a shelf of bowls and sauce bottles over the cook, a refrigerator, and the earth god's
  // red box with its joss pot on the floor at the back.
  s.plain.span(W - .46, W - .21, 1.5, 1.53, .5, 1.7, '#8a6a48')
  for (const z of [.55, 1.65]) s.iron.rod([W - .22, 1.5, z], [W - .44, 1.5, z], .008, '#4a3a2c', 4)
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) bowl(s, W - .33, 1.53 + k * .022, .62 + i * .16, false, k < 4)
  for (let i = 0; i < 5; i++) {
    s.plain.add(new T.CylinderGeometry(.03, .032, .2, 8).translate(W - .32, 1.63, 1.26 + i * .09), ['#2a1c14', '#6a2a1a', '#3a4a2a', '#2a1c14', '#8a6a2a'][i])
    s.plain.add(new T.CylinderGeometry(.012, .02, .07, 6).translate(W - .32, 1.765, 1.26 + i * .09), '#a3221b')
  }
  steel.span(.24, .84, .03, 1.5, DEEP - .62, DEEP - .04, footGrime('#e8e8e2', .4, .3), undefined, [1, 4, 1])
  steel.box(.54, 1.02, DEEP - .625, .58, .012, .01, '#6a6c6a'); steel.box(.3, 1.2, DEEP - .64, .02, .22, .02, '#8f9290')
  s.plain.box(1.35, .2, DEEP - .12, .3, .34, .2, '#a3221b'); s.plain.box(1.35, .16, DEEP - .2, .22, .2, .06, '#3a1410')
  s.plain.add(new T.CylinderGeometry(.04, .03, .06, 8).translate(1.35, .06, DEEP - .3), '#9a8a5a')
  for (let i = 0; i < 3; i++) s.plain.rod([1.33 + i * .02, .09, DEEP - .3], [1.325 + i * .025, .27, DEEP - .31], .002, '#8a3a2a', 3)

  counter(s, steel, signs, maps.rect, r)
  // Tables: one out on the pavement under the blind, the rest inside. Stools round each.
  const places: [number, number][] = [[.65, -.5], [.62, 1.2], [.62, 2.7], [2.3, 2.6]], seats: [number, number, number][] = []
  for (const [x, z] of places) {
    table(s, steel, x, z, r)
    for (const [dx, dz] of [[-.02, -.47], [.05, .47], [.5, .02]]) if (r() < .85 && !(z < 0 && dz < 0)) seats.push([x + dx + (r() - .5) * .1, z + dz + (r() - .5) * .08, r() * 3])
  }
  seats.push([1.2, -.72, .4])
  stools(g, s, seats)
  // A washing-up bucket at the east pier, and the name board on the beam above the blind.
  s.plain.add(new T.CylinderGeometry(.15, .12, .26, 14, 1, true).translate(2.72, .13, -.52), '#b5402f')
  s.plain.add(new T.CylinderGeometry(.14, .14, .01, 14).translate(2.72, .2, -.52), '#8f9a94')
  s.plain.add(new T.CylinderGeometry(.12, .12, .01, 14).translate(2.72, .006, -.52), '#8f3426')
  s.plain.box(W / 2, 2.965, -.06, 2.56, .44, .04, '#5a3a2a')
  signs.face(W / 2, 2.965, -.082, 2.5, .4, maps.rect('board'))
  blind(s, canvas)
  g.add(signs.mesh('lot-2-signs'), canvas.mesh('lot-2-blind'), steel.mesh('lot-2-steel'), lamp.mesh('lot-2-lamps'))
  // Steam: a tall plume off the open congee pot and a thinner one leaking round the boiler's lid. Each is a few
  // sheets standing crossed, and on them wisps that rise, sway and thin out as they go (lot-2-paint.ts).
  const vapour = risingSteam()
  for (const [x, y, wide, high, n] of [[1.86, 1.0, .5, .95, 5], [2.48, 1.07, .34, .55, 3]]) for (let i = 0; i < n; i++) {
    const sheet = new T.PlaneGeometry(wide, high), uv = sheet.getAttribute('uv')
    // Whole numbers added to u tell the sheets apart, so that no two carry the same wisps.
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) + i + x * 10)
    const puff = new T.Mesh(sheet, vapour.material)
    puff.position.set(x + (i % 2 ? .015 : -.015), y + high / 2, POT_Z + (i > 1 ? .015 : -.01))
    puff.rotation.y = i * Math.PI / n + .3
    puff.renderOrder = 3
    puff.name = 'lot-2-steam'
    puff.onBeforeRender = vapour.tick
    g.add(puff)
  }
}
