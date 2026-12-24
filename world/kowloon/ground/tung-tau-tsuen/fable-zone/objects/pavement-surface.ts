import * as T from 'three'
import { Bag, random, type Rect } from './lot-9-kit'
import { lay } from './pavement-surface-brush'
import { ball, can, foamBox, fruitBox, ironBar, orange, packet, REST, sheet, smalls } from './pavement-surface-litter'
import { BROKEN, brokenLines, laid, skin, solidPaints } from './pavement-surface-solid'
import { fine, soft, stainPaints, water } from './pavement-surface-stains'
import { mound } from './road-surface'

// What lies on the city pavement of the zone: 27.8 m along the road (x -13.9 to 13.9) and 3.4 m from the kerb
// (z -1.7) to the shop fronts (z 1.7), about the origin. Flat layers lie within 1 cm of y 0; litter stays under
// 12 cm and out of the middle metre (z -0.5 to 0.5), where people walk. Only thin flat marks cross that metre.
// Nothing here is recorded: every stain, patch, cover and scrap is invented, placed by what each shop would leave
// (see the lot briefs in ../plan.ts) and by what already stands on the pavement (hawker, news stand, lamp, signal).
const KERB = -1.7, WALL = 1.7
// The middle of lot n (1 to 9) along x: lot 1 starts at the zone's west end, 13.94 m west of this origin.
const lot = (n: number) => -13.94 + (n - .5) * 3.1
// Heights of the flat layers, in the order they lie.
const Y = { laid: .0056, soft: .0064, fine: .007, water: .0076 }
type Paints = ReturnType<typeof solidPaints> & ReturnType<typeof stainPaints>

// Where litter with any height may not lie: [x from, x to, z from, z to]. The walking metre, the hawker's cart, the
// news stand, the lamp column, the signal post, the fruit box and the puddle.
const KEEP_OUT: [number, number, number, number][] = [[-14, 14, -.52, .52], [-6.9, -4.5, -1.7, -.25], [.7, 2.9, -1.7, -.35], [-1.45, -.95, -1.55, -1.05], [12.15, 12.65, -1.65, -1.15], [-9.1, -8.3, -1.55, -.85], [10, 11.5, -1.6, -.85]]
const free = (x: number, z: number) => !KEEP_OUT.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)

// One rectangle of a drawing as a surface with heights: `shape` gives triangles as points [u, v, height], u and v
// being shares of the rectangle from its top left; they are laid like lay() lays a flat piece.
function relief(b: Bag, m: T.Material, [rx, ry, rw, rh]: Rect, x: number, z: number, w: number, d: number, y: number, spin: number, points: [number, number, number][], tint = '#ffffff') {
  const map = (m as T.MeshStandardMaterial).map!.image as { width: number, height: number }, pos: number[] = [], uv: number[] = []
  for (const [u, v, h] of points) { pos.push((u - .5) * w, (.5 - v) * d, h); uv.push((rx + u * rw) / map.width, 1 - (ry + v * rh) / map.height) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals()
  b.put(m, geo, { at: [x, y, z], turn: [-Math.PI / 2, 0, spin], tint, fixedUV: true })
}

// The slab a lorry broke in four, as four real pieces: each has settled its own way, so each is a tilted plane,
// and where two meet one stands a few millimetres above the other with a dark broken face between. The corner
// that has gone is a low bed of dirt. Nothing rises more than 4.2 mm above the bed the flat layers lie on.
function brokenSlab(b: Bag, m: T.Material, x: number, z: number, size: number, y: number, spin: number) {
  const [left, top, right, bottom] = brokenLines(), back = (line: [number, number][]) => [...line].reverse(), [mx, my] = BROKEN.mid
  // Each piece: its outline, and its height at the middle of the slab with its slope along and across.
  const pieces: { rim: [number, number][], h: [number, number, number] }[] = [
    { rim: [...left, [0, 0], ...back(top)], h: [.0046, .004, .006] },
    { rim: [...top, [1, 0], ...back(right)], h: [.0018, .003, -.002] },
    { rim: [...right, ...BROKEN.gone, ...back(bottom)], h: [.004, -.004, .002] },
    { rim: [...bottom, [0, 1], ...back(left)], h: [.001, -.002, .004] },
  ]
  const points: [number, number, number][] = []
  for (const { rim, h } of pieces) {
    const high = (u: number, v: number) => T.MathUtils.clamp(h[0] + h[1] * (u - mx) + h[2] * (v - my), .0004, .0042)
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(rim.map(([u, v]) => new T.Vector2(u, v)), [])) {
      // Keep every piece facing up whichever way round its outline runs.
      const tri = [rim[i], rim[j], rim[k]], area = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[2][0] - tri[0][0]) * (tri[1][1] - tri[0][1])
      for (const [u, v] of area > 0 ? [tri[0], tri[2], tri[1]] : tri) points.push([u, v, high(u, v)])
    }
    // The broken faces and outer edges: a wall from the piece's top down to the bed, seen from both sides.
    rim.forEach(([u, v], n) => {
      const [u2, v2] = rim[(n + 1) % rim.length], a = high(u, v), c = high(u2, v2)
      points.push([u, v, a], [u2, v2, c], [u2, v2, 0], [u, v, a], [u2, v2, 0], [u, v, 0], [u, v, a], [u2, v2, 0], [u2, v2, c], [u, v, a], [u, v, 0], [u2, v2, 0])
    })
  }
  // The dirt where the corner has gone.
  const [g0, g1, g2, g3] = BROKEN.gone, corner: [number, number] = [1, 1]
  for (const [p, q] of [[g0, g1], [g1, g2], [g2, g3]] as const) points.push([...corner, .0006], [...q, .0003], [...p, .0003])
  relief(b, m, laid.brokenA, x, z, size, size, y, spin, points)
}

// The slab something heavy was dropped on: its face is dished where the blow fell and chipped away at the spalled
// corner, and it stands a little proud at its edges, as a slab does when its bed has washed out.
function dishedSlab(b: Bag, m: T.Material, x: number, z: number, size: number, y: number, spin: number, tint: string) {
  const n = 12, points: [number, number, number][] = []
  const high = (u: number, v: number) => {
    const edge = Math.min(u, v, 1 - u, 1 - v), lip = T.MathUtils.smoothstep(edge, 0, .04), blow = Math.exp(-((u - .6) ** 2 + (v - .42) ** 2) / .03), spall = T.MathUtils.smoothstep(u + v, .2, .34)
    return .0004 + .0034 * lip * (1 - .85 * blow) * (.15 + .85 * spall)
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n
    points.push([u0, v0, high(u0, v0)], [u0, v1, high(u0, v1)], [u1, v0, high(u1, v0)], [u1, v0, high(u1, v0)], [u0, v1, high(u0, v1)], [u1, v1, high(u1, v1)])
  }
  relief(b, m, laid.brokenB, x, z, size, size, y, spin, points, tint)
}

// Repairs and failures of the paving itself.
function paving(b: Bag, p: Paints) {
  // A pipe trench across the whole pavement, floated in cement and dated; an older one along the kerb. Cement and
  // tar have real body: each rises a few millimetres from a lip at its edge to an uneven top (see mound).
  mound(b, p.laid, laid.trench, -11, 0, WALL - KERB, .5, Y.laid, Math.PI / 2, .002, .0014, 11, .03)
  mound(b, p.laid, laid.trenchOld, 7, -1.16, 3.4, .5, Y.laid, 0, .0016, .0018, 12, .03)
  // The stub of a vanished post, the lamp's and the signal's footings, a mortar spill by the hoarding, cold tar.
  mound(b, p.laid, laid.stub, -1.92, -1.28, .5, .5, Y.laid, .04, .0024, .0012, 13, .05)
  mound(b, p.laid, laid.footing, -1.2, -1.3, .62, .44, Y.laid, .1, .0022, .0012, 14, .05); mound(b, p.laid, laid.footing, 12.4, -1.4, .5, .36, Y.laid, 3.2, .0022, .0012, 15, .05)
  mound(b, p.laid, laid.mortar, -12.5, -1.0, .62, .6, Y.laid, 1, .0026, .0016, 16, .12); mound(b, p.laid, laid.tar, 4.1, -1.1, .9, .6, Y.laid, .05, .0022, .0016, 17, .1)
  // Broken and sunk slabs: two at the kerb by the corner, where lorries cut across, one before the barber's.
  lay(b, p.laid, laid.sunk, 10.75, -1.24, 1, .5, Y.laid, .02); brokenSlab(b, p.laid, 11.78, -1.22, .5, Y.laid, -.03)
  brokenSlab(b, p.laid, -10.1, -1.2, .5, Y.laid, Math.PI / 2 + .02); dishedSlab(b, p.laid, lot(7) + 1, .78, .5, Y.laid, .03, '#9c9c9a')
  // Cement thresholds before the two open-fronted shops (noodles, rice).
  for (const n of [2, 6]) mound(b, p.laid, laid.apron, lot(n), WALL - .25, 2.6, .5, Y.laid, 0, .0024, .0012, 20 + n, .04)
}

// Iron let into the slabs: a telephone duct cover, water and gas boxes, two drain channels from wall to kerb.
function covers(b: Bag, p: Paints) {
  const flat = REST - .0002
  // Telephone: the frame and the bar between the trays stand a little proud.
  { const x = -.3, z = -.95
    lay(b, p.skin, skin.phone, x, z, .9, .6, flat)
    for (const s of [-1, 1]) { ironBar(b, p.skin, x, z + s * .293, .9, .014, .0098); ironBar(b, p.skin, x + s * .443, z, .014, .572, .0098) }
    ironBar(b, p.skin, x, z, .016, .572, .0096) }
  lay(b, p.skin, skin.valve, -9.3, -.8, .2, .2, flat, .2); lay(b, p.skin, skin.valve, 12.95, -.85, .2, .2, flat, 1.7); lay(b, p.skin, skin.gas, 6.9, -.78, .27, .27, flat, .6)
  // Channels at the party walls of lots 2 and 3, and 6 and 7, in half-metre lengths. The last piece is cut short.
  for (const x of [lot(2) + 1.55, lot(6) + 1.55]) {
    for (let i = 0; i < 3; i++) lay(b, p.skin, skin.channel, x, WALL - .5 - i, 1, .2, flat, i % 2 ? Math.PI / 2 : -Math.PI / 2)
    lay(b, p.skin, [skin.channel[0], skin.channel[1], 144, 120], x, WALL - 3.12, .24, .2, flat, Math.PI / 2)
    for (const s of [-1, 1]) ironBar(b, p.skin, x + s * .104, WALL - 1.62, .008, 3.24, .0094)
  }
}

// What each shop leaves in front of itself, lot by lot. Flat marks only, so goods and people may stand on them.
function shopFronts(b: Bag, p: Paints) {
  // 1, the dentist: a mopped doorstep, drips from his board, the dark of a much-used door.
  lay(b, p.soft, soft.doorway, lot(1), 1.02, 1.2, 1.36, Y.soft); lay(b, p.soft, soft.drips, lot(1) - .1, .82, 2.4, .36, Y.soft)
  lay(b, p.water, water.wet[0], lot(1) - .3, 1.0, 1.0, .72, Y.water, .2)
  // 2, the noodle shop: grease, the run of its wash water to the kerb, husks and ends where customers sit.
  lay(b, p.soft, soft.grease, lot(2) + .2, 1.0, 2.3, 1.3, Y.soft); lay(b, p.soft, soft.runoff, lot(2) - .7, -.2, 2.7, .56, Y.soft, Math.PI / 2)
  lay(b, p.fine, fine.husks, lot(2) - 1, .82, .6, .6, Y.fine); lay(b, p.fine, fine.ends, lot(2) + 1.1, .78, .6, .6, Y.fine, 1)
  lay(b, p.water, water.wet[1], lot(2) + .6, .86, 1.2, .8, Y.water, -.2)
  // 3, hardware: paint, rust rings under the stacked tins, scrapes from dragged goods.
  lay(b, p.fine, fine.paint, lot(3) - .5, .95, .8, .8, Y.fine); lay(b, p.fine, fine.paint, lot(3) + 1.1, .72, .5, .5, Y.fine, 2.2)
  lay(b, p.fine, fine.rust, lot(3) + .7, 1.08, .9, .9, Y.fine, .4); lay(b, p.fine, fine.scrapes, lot(3), .76, 2, .5, Y.fine, .06)
  // 4, herbal tea: brown pools of tea and dregs, a wet patch under the urns, husks.
  lay(b, p.soft, soft.tea, lot(4) + .3, 1.0, 1.5, 1.3, Y.soft); lay(b, p.soft, soft.tea, lot(4) - .9, .76, .8, .7, Y.soft, 2)
  lay(b, p.water, water.wet[2], lot(4) + .5, .82, 1.0, .72, Y.water); lay(b, p.fine, fine.husks, lot(4) + 1.1, .72, .55, .55, Y.fine, 3)
  // 5, the stair and the watch kiosk: the blackened way in, drips from the coolers above, pigeons, damp at the wall.
  lay(b, p.soft, soft.doorway, lot(5) - .7, 1.0, 1.3, 1.4, Y.soft); lay(b, p.soft, soft.drips, lot(5) + .6, .86, 2.2, .34, Y.soft, Math.PI)
  lay(b, p.fine, fine.birds, lot(5) + .9, .72, .7, .7, Y.fine); lay(b, p.fine, fine.ends, lot(5) - .9, .74, .5, .5, Y.fine, 4)
  lay(b, p.soft, soft.kerbBand, lot(5), WALL - .28, 3.1, .56, Y.soft, Math.PI)
  // 6, rice and oil: oil, spilt rice, sack scrapes, and the wheels of the handcart that brings the sacks.
  lay(b, p.soft, soft.oil, lot(6) - .8, 1.0, 1.1, 1.1, Y.soft); lay(b, p.fine, fine.rice, lot(6) + .4, .95, .7, .7, Y.fine); lay(b, p.fine, fine.rice, lot(6) + 1.1, .7, .5, .5, Y.fine, 1)
  lay(b, p.fine, fine.scrapes, lot(6), .8, 2.2, .5, Y.fine, .1); lay(b, p.fine, fine.wheels, lot(6) - .2, -.1, 2.6, .6, Y.fine, Math.PI / 2 + .06)
  // 7, the barber: a bucket of soapy water thrown toward the kerb, hair swept to the wall.
  lay(b, p.soft, soft.wash, lot(7), .72, 1.6, 1.6, Y.soft); lay(b, p.water, water.wet[0], lot(7) + .1, .95, 1.1, .8, Y.water, 2.8)
  lay(b, p.fine, fine.hair, lot(7) - .9, 1.3, .6, .6, Y.fine); lay(b, p.fine, fine.hair, lot(7) + .8, 1.22, .5, .5, Y.fine, 2)
  // 8, provisions: rust rings, a pool of soy, scrapes, gum.
  lay(b, p.fine, fine.rust, lot(8) - .6, 1.1, .9, .9, Y.fine, 1); lay(b, p.soft, soft.tea, lot(8) + .7, 1.0, 1, .9, Y.soft, 1.2, '#8a7a70')
  lay(b, p.fine, fine.scrapes, lot(8), .76, 2, .5, Y.fine, 3.1); lay(b, p.fine, fine.gumA, lot(8), .78, .8, .8, Y.fine, 1); lay(b, p.fine, fine.ends, lot(8) + 1, .72, .5, .5, Y.fine, 2)
  // 9, the corner store: spilt soft drinks, crown caps and straws, the wet under the chest cooler, drips, gum.
  lay(b, p.soft, soft.soda, lot(9) - .5, .96, 1.1, 1.1, Y.soft); lay(b, p.soft, soft.soda, lot(9) + .8, .72, .7, .7, Y.soft, 2.5)
  lay(b, p.fine, fine.caps, lot(9) - .9, .76, .6, .6, Y.fine); lay(b, p.fine, fine.caps, lot(9) + .5, 1.1, .6, .6, Y.fine, 1); lay(b, p.fine, fine.gumA, lot(9), .74, .8, .8, Y.fine, 2)
  lay(b, p.water, water.wet[1], lot(9) + .6, 1.1, 1.2, .8, Y.water, .5); lay(b, p.soft, soft.drips, lot(9), .86, 2.4, .36, Y.soft)
}

// The strip along the kerb, where nobody walks and everything gathers.
function kerbStrip(b: Bag, p: Paints) {
  const r = random(19)
  for (let i = 0; i < 8; i++) lay(b, p.soft, soft.kerbBand, -12.16 + i * 3.475, KERB + .44, 3.475, .58, Y.soft)
  // Gum, thickest where people wait: at the stand, the hawker and the crossing.
  for (let x = -13.2; x < 13.6; x += 1.15 + r() * .5) lay(b, p.fine, r() < .5 || (x > 7 && x < 11) ? fine.gumA : fine.gumB, x, -1.42 + r() * .64, .8, .8, Y.fine, r() * 6.3)
  for (const [x, z, size] of [[3.2, -.95, .6], [-7.3, -1.02, .6], [-4.2, -1.1, .55], [12, -1.05, .6], [6, -1.2, .5], [.4, -1.38, .5]]) lay(b, p.fine, fine.ends, x, z, size, size, Y.fine, r() * 6.3)
  lay(b, p.fine, fine.sauce, -7.25, -.95, .7, .7, Y.fine); lay(b, p.fine, fine.sauce, -4.15, -.9, .7, .7, Y.fine, 2)
  lay(b, p.fine, fine.birds, -1.3, -1, .7, .7, Y.fine); lay(b, p.fine, fine.birds, 5.4, -1.1, .7, .7, Y.fine, 2); lay(b, p.fine, fine.birds, -10.4, .8, .6, .6, Y.fine, 4)
  lay(b, p.fine, fine.scraps, -11.9, -1.1, .7, .7, Y.fine); lay(b, p.fine, fine.scraps, 8.6, -1.2, .7, .7, Y.fine, 1); lay(b, p.fine, fine.scraps, -2, .74, .6, .6, Y.fine, 3)
  // A hopscotch court chalked between the hawker and the lamp.
  lay(b, p.fine, fine.chalk, -3.32, -1, 2, 1, Y.fine, .03)
  // The puddle in the sunk slabs, the wet round the hawker's bucket, and juice under the dropped fruit.
  lay(b, p.water, water.puddle, 10.75, -1.22, 1.3, .65, Y.water); lay(b, p.water, water.wet[2], -4.4, -1.22, .8, .6, Y.water, 1)
  lay(b, p.soft, soft.tea, -8.5, -1.1, .8, .7, Y.soft, 1, '#c9a070')
}

// Litter with height, kept clear of the walking metre and of what stands on the pavement.
function litter(b: Bag, p: Paints) {
  const r = random(8), m = p.skin
  // Painted contact shadows, a little toward the side away from the sun.
  const shade = (x: number, z: number, w: number, d: number, spin = 0) => lay(b, p.soft, soft.shade, x + .012, z + .02, w, d, Y.water + .0003, -spin)
  shade(-8.75, -1.2, .86, .66, .35); shade(-8.28, -1.4, .17, .17); shade(-8.42, -.94, .17, .17); shade(3.05, -1.38, .26, .17, .5); shade(-11.6, -1.2, .27, .19, 2.1); shade(9.55, -1.4, .26, .17, 1.2); shade(-4.32, -1.44, .4, .32, .5)
  fruitBox(b, m, -8.75, -1.2, .35, r)
  orange(b, m, -8.28, -1.4); orange(b, m, -8.42, -.94, .3)
  for (const [x, z, spin] of [[-8.9, -.86, .4], [-8.36, -1.14, 2], [-8.72, -1.22, 1.1]]) sheet(b, m, skin.tissue, x, z, .17, .11, spin, r, x === -8.72 ? .03 : .014)
  can(b, m, 3.05, -1.38, .5, .4); can(b, m, -11.6, -1.2, 2.1); can(b, m, 9.55, -1.4, 1.2, .45)
  foamBox(b, m, -4.32, -1.44, .5)
  packet(b, m, 3.4, -.8, .7); packet(b, m, -12.9, -1.18, 2.2); packet(b, m, 11.4, .62, 4)
  // Newspaper, handbills off the hoarding, carton board from the stand's bundles.
  for (const [x, z, spin] of [[-12.3, -1.22, .3], [-9.6, -1.38, 1.9], [-1.9, -.72, 2.6], [3.7, -1.36, .2], [8.9, -1.36, 3.4], [13.2, -1.2, 1.2]]) sheet(b, m, skin.news, x, z, .42, .3, spin, r, .016, x > 0 ? '#d2ccbc' : '#c2bca9')
  for (const [x, z, spin] of [[-11.6, -1.26, 1.3], [-12.75, -.8, 2.9], [5.9, -1.4, .1]]) sheet(b, m, skin.bill, x, z, .37, .25, spin, r, .02, '#cfc9b8')
  sheet(b, m, skin.card, 3.25, -1.12, .5, .33, .4, r, .008); sheet(b, m, skin.card, 8.3, -1.28, .42, .28, 2, r, .008)
  // Small paper and screwed-up balls, wherever there is room along the kerb.
  for (let i = 0, put = 0; put < 30 && i < 400; i++) {
    const x = -13.6 + r() * 27.2, z = -1.5 + r() * .95
    if (!free(x, z)) continue
    if (put++ % 5 === 4) ball(b, m, r() < .5 ? skin.news : skin.plain, x, z, .022 + r() * .02, r, '#d8d2c0')
    else sheet(b, m, skin.slips[put % 3], x, z, .07 + r() * .03, .08 + r() * .03, r() * 6.3, r, .006)
  }
  // Cigarette ends: a thin scatter along the kerb and knots where people stand and smoke.
  const ends: Parameters<typeof smalls>[2] = [], caps: typeof ends = [], skewers: typeof ends = []
  const drop = (list: typeof ends, x: number, z: number, y: number, tint: string) => { if (free(x, z)) list.push({ p: [x, y, z], turn: r() * 6.3, tint }) }
  const knots: [number, number, number, number][] = [[.5, -1.05, .35, 16], [3.05, -1.0, .35, 16], [-7.2, -1.0, .35, 12], [-4.2, -1.0, .3, 10], [-1.3, -.9, .3, 10], [lot(9), .85, 1.2, 22], [lot(5) - .7, 1.2, .5, 14], [lot(7), .8, .8, 12], [lot(2), .8, 1.2, 16], [lot(4), .75, .9, 10]]
  for (let i = 0; i < 70; i++) drop(ends, -13.7 + r() * 27.4, -1.5 + r() * r() * .95, REST + .0038, r() < .3 ? '#b9b3a4' : '#ffffff')
  for (const [x, z, spread, n] of knots) for (let i = 0; i < n; i++) drop(ends, x + (r() - .5) * 2 * spread, z + (r() - .5) * spread, REST + .0038, r() < .3 ? '#b9b3a4' : '#ffffff')
  // Crown caps before the corner store and the hawker; skewers thrown down round the cart.
  for (let i = 0; i < 34; i++) drop(caps, i < 24 ? lot(9) + (r() - .5) * 2.8 : -7.4 + r() * 3.4, i < 24 ? (r() < .7 ? .56 + r() * .8 : -1.5 + r() * .9) : -1.5 + r() * .9, REST + .0028, ['#ffffff', '#d9b95e', '#c9463a', '#9aa3a8'][i % 4])
  for (let i = 0; i < 18; i++) drop(skewers, r() < .5 ? -7.45 + r() * .5 : -4.45 + r() * .5, -1.5 + r() * .95, REST + .0014, r() < .7 ? '#c9b27a' : '#9a8250')
  smalls(b, m, ends, caps, skewers)
}

export function build(): T.Object3D {
  const b = new Bag(), p = { ...solidPaints(), ...stainPaints() }
  paving(b, p); covers(b, p); shopFronts(b, p); kerbStrip(b, p); litter(b, p)
  const g = b.finish()
  // The see-through layers are drawn in the order they lie: repairs, soft stains, small marks, water.
  for (const child of g.children) { const m = (child as T.Mesh).material as T.Material; if (m.transparent) child.renderOrder = m.userData.order as number }
  g.name = 'pavement-surface'
  return g
}
