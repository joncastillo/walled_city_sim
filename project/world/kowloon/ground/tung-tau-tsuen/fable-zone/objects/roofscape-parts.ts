import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { type Kit, type Rect, type Tint, type XYZ } from './lot-7-kit'
import { plant } from './lot-7-floors'
import { cloth, iron, matte } from './lot-7-paint'
import { bits, boards, BOARDS, CELL, galv, MARK, marks, NET, netting, tin, TIN } from './roofscape-paint'

// The things people built on the roofs of the Walled City's north face: shacks, tanks, a pigeon loft, washing,
// plants in tins and the lumber kept up there. All positions are in metres in the roofscape's own frame.
// None of it is recorded for these nine lots: the kinds of thing are from the brief and from period views of the
// city's roofs, and every placement, size and colour is invented.

const RUST = '#6e4a34', BAMBOO: Tint = ['#8f8468', '#b9a56c'], TIMBER = '#77695a'
// Sheet iron as it was found: bare zinc, rust, and old green, blue and red oxide paint.
export const SHEETS = ['#b9b7ac', '#a9a69a', '#9a6a4c', '#8a5a40', '#b3aea0', '#7f8f84', '#8496a2', '#a77a5e', '#c2c0b6', '#93543c']
const pick = <A>(r: () => number, list: A[]) => list[Math.floor(r() * list.length)]
// A random run from a seed. Seeds that are close together (7, 8, 9) must not give runs that start alike, so the
// seed is scrambled first.
export function rnd(seed: number) {
  let s = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b)
  s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35)
  return random((s ^ (s >>> 16)) >>> 0)
}

// The roof being built on, on plan. Marks are cut off at its edges: past them is the air over a lower roof or
// over the street. The roofscape sets this before it builds each roof.
let edge = { x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9 }
export function onRoof(x0: number, x1: number, z0: number, z1: number) { edge = { x0, x1, z0, z1 } }

// Tints for the marks: shade at a foot, rust washed off iron, damp where water stands, soot and dust.
export const SHADOW = '#14120f', RUSTY = '#6a3c20', DAMP = '#262b22', DUST = '#4c463c'
// A mark lying on the roof at height y: w by d about [x, z], one cell of the marks sheet. `turn` in quarter
// turns picks which way a drawn-out stain runs.
export function mark(k: Kit, x: number, y: number, z: number, w: number, d: number, cell: keyof typeof MARK, tint = SHADOW, turn = 0) {
  const x0 = Math.max(x - w / 2, edge.x0), x1 = Math.min(x + w / 2, edge.x1), z0 = Math.max(z - d / 2, edge.z0), z1 = Math.min(z + d / 2, edge.z1)
  if (x1 - x0 < .02 || z1 - z0 < .02) return
  const [l, t, rt, b] = MARK[cell], geo = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y + .006, (z0 + z1) / 2)
  const at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) {
    // Where this corner lies in the whole mark (0 to 1 each way), then turned.
    let u = (at.getX(i) - (x - w / 2)) / w, v = (at.getZ(i) - (z - d / 2)) / d
    for (let q = 0; q < turn % 4; q++) [u, v] = [v, 1 - u]
    uv.setXY(i, l + u * (rt - l), 1 - (t + v * (b - t)))
  }
  k.solid(marks(), geo, tint)
}
// What stands on a roof for years leaves two marks: close shade under it and a wider stain of what washes off.
function footprint(k: Kit, x: number, y: number, z: number, w: number, d: number, stain = RUSTY, seed = 0) {
  mark(k, x, y, z, w + .34, d + .34, 'soft')
  mark(k, x + .1, y, z + .12, w + .9, d + .9, 'blot', stain, seed)
}

// A sheet of corrugated iron standing in the x-y plane about its middle: waves across w, 9 mm deep.
function sheetGeo(w: number, h: number, shift = 0) {
  const n = Math.max(4, Math.round(w / .076) * 2), geo = new T.PlaneGeometry(w, h, n, 1)
  const at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) {
    at.setZ(i, Math.cos((i % (n + 1)) * Math.PI) * .009)
    uv.setXY(i, (at.getX(i) + w / 2) / TIN.wide + shift, 1 - (h / 2 - at.getY(i)) / TIN.long)
  }
  geo.computeVertexNormals()
  return geo
}

// A flat panel of upright boards in the x-y plane about its middle.
function boardGeo(w: number, h: number, shift = 0) {
  const geo = new T.PlaneGeometry(w, h), at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + w / 2) / BOARDS.wide + shift, 1 - (h / 2 - at.getY(i)) / BOARDS.long)
  return geo
}

// A wall of sheets or boards from a to b on plan (x, z), standing on y0. Sheets lap, each a little proud of the
// last, and each has had its own life: a different colour, a different height.
export function sheetWall(k: Kit, a: [number, number], b: [number, number], y0: number, high: number | ((t: number) => number), seed: number, timber = false) {
  const r = rnd(seed * 131 + 3), long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
  // The outward side is to the left of a to b.
  const nx = (b[1] - a[1]) / long, nz = -(b[0] - a[0]) / long
  for (let s = 0, i = 0; s < long - .02; i++) {
    const w = Math.min(timber ? .9 : .68 + r() * .16, long - s), t = (s + w / 2) / long
    const h = (typeof high === 'number' ? high : Math.min(high(s / long), high((s + w) / long))) - (timber ? 0 : r() * .05), out = (i % 2) * .012 + .004
    const geo = (timber ? boardGeo(w + .001, h, Math.floor(r() * 6) / 6) : sheetGeo(w + .03, h, Math.floor(r() * 8) / 8)).rotateY(turn)
    geo.translate(a[0] + (b[0] - a[0]) * t + nx * out, y0 + h / 2, a[1] + (b[1] - a[1]) * t + nz * out)
    const base = timber ? pick(r, ['#8c8274', '#7d7466', '#9a8c74', '#6f7a70']) : pick(r, SHEETS)
    k.solid(timber ? boards() : tin(), geo, [shade(base, .72), base])
    s += w
  }
}

// A roof of corrugated sheets: middle at [x, y, z], w across the waves, d down the slope, falling by `fall`
// radians toward +z (or -z if negative). Laid in two or three widths that lap.
export function sheetRoof(k: Kit, x: number, y: number, z: number, w: number, d: number, fall: number, seed: number) {
  const r = rnd(seed * 57 + 1), n = Math.max(1, Math.round(w / .85)), each = w / n
  for (let i = 0; i < n; i++) {
    const base = pick(r, SHEETS), lift = (i % 2) * .012
    k.solid(tin(), sheetGeo(each + .05, d + (r() - .5) * .12, Math.floor(r() * 8) / 8).rotateX(-Math.PI / 2 + fall).translate(x - w / 2 + each * (i + .5), y + lift, z), [shade(base, .8), base])
  }
}

function shade(tint: string, by: number) { return '#' + new T.Color(tint).multiplyScalar(by).getHexString() }

// What holds a tin roof down in a typhoon: bricks, a lump of concrete, an old tyre, a length of timber.
export function roofWeights(k: Kit, x: number, y: number, z: number, w: number, d: number, fall: number, seed: number, count = 5) {
  const M = matte(), r = rnd(seed * 91 + 7)
  for (let i = 0; i < count; i++) {
    const px = x + (r() - .5) * (w - .4), pz = z + (r() - .5) * (d - .4), py = y - (pz - z) * Math.tan(fall) + .016, kind = r()
    if (kind < .5) k.solid(M, new T.BoxGeometry(.22, .07, .105).rotateY(r() * 3).rotateX(fall).translate(px, py + .035, pz), pick(r, ['#8e4c38', '#9a5a40', '#7c4634', '#8a8478']))
    else if (kind < .7) k.solid(M, new T.IcosahedronGeometry(.11, 0).rotateX(r() * 3).scale(1.2 + r() * .5, .5 + r() * .3, 1).rotateY(r() * 3).translate(px, py + .05, pz), '#8a877c')
    else if (kind < .85) k.solid(M, new T.TorusGeometry(.24, .075, 6, 14).rotateX(Math.PI / 2 + fall).translate(px, py + .07, pz), '#2c2b29')
    else k.solid(M, new T.BoxGeometry(.07, .05, 1.1 + r() * .6).rotateY(r() * .5 + 1.2).rotateX(fall).translate(px, py + .03, pz), TIMBER)
  }
}

export type Shack = {
  x0: number, x1: number, z0: number, z1: number, y: number, high: number,
  // How much lower the roof is at the back (+z); negative if it falls to the front.
  drop?: number, door?: 'front' | 'back' | 'west' | 'east', timber?: string, flue?: boolean, seed: number,
  // False for a shack that stands on another's roof, not on the slab.
  marks?: boolean,
}
// A rooftop shack: timber posts and rails, walls of sheet iron (or boards on the sides named in `timber`:
// f, b, w, e), a board door with a hasp, a tin roof weighted down, sometimes a stove flue.
export function shack(k: Kit, s: Shack) {
  const M = matte(), I = iron(), r = rnd(s.seed * 17 + 9), drop = s.drop ?? .25, wide = s.x1 - s.x0, deep = s.z1 - s.z0
  const top = (z: number) => s.high - drop * (z - s.z0) / deep
  const timber = s.timber ?? ''
  if (s.marks !== false) {
    footprint(k, s.x0 + wide / 2, s.y, s.z0 + deep / 2, wide, deep, RUSTY, s.seed)
    // Rain off the low eave has cut a dark line along the back, and green has taken where it stays wet.
    mark(k, s.x0 + wide / 2, s.y, (drop < 0 ? s.z0 - .32 : s.z1 + .32), wide + .5, .5, 'run', DAMP, 1)
  }
  for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]]) {
    const ix = x + (x === s.x0 ? .045 : -.045), iz = z + (z === s.z0 ? .045 : -.045), h = top(z) - .02
    k.bar(M, ix, s.y + h / 2, iz, .07, h, .07, TIMBER)
  }
  sheetWall(k, [s.x1, s.z0], [s.x0, s.z0], s.y, top(s.z0), s.seed, timber.includes('f'))
  sheetWall(k, [s.x0, s.z1], [s.x1, s.z1], s.y, top(s.z1), s.seed + 1, timber.includes('b'))
  sheetWall(k, [s.x0, s.z0], [s.x0, s.z1], s.y, t => top(s.z0 + t * deep), s.seed + 2, timber.includes('w'))
  sheetWall(k, [s.x1, s.z1], [s.x1, s.z0], s.y, t => top(s.z1 - t * deep), s.seed + 3, timber.includes('e'))
  // Roof on two purlins, with an overhang all round.
  const fall = Math.atan2(drop, deep), mid = s.y + s.high - drop / 2 + .05
  for (const z of [s.z0 + .1, s.z1 - .1]) k.bar(M, s.x0 + wide / 2, s.y + top(z) + .005, z, wide + .2, .05, .07, TIMBER)
  sheetRoof(k, s.x0 + wide / 2, mid, s.z0 + deep / 2, wide + .36, (deep + .4) / Math.cos(fall), fall, s.seed + 4)
  roofWeights(k, s.x0 + wide / 2, mid, s.z0 + deep / 2, wide, deep, fall, s.seed + 5, 3 + Math.floor(r() * 4))
  // The door: boards on ledges, standing a little proud of the wall, with a hasp and padlock.
  const door = s.door ?? 'front', along = door === 'front' || door === 'back'
  const at = .5 + (r() - .5) * .3, dw = .68, dh = Math.min(1.78, top(door === 'back' ? s.z1 : s.z0) - .12)
  const dx = along ? s.x0 + .45 + at * (wide - .9) : door === 'west' ? s.x0 - .034 : s.x1 + .034
  const dz = along ? (door === 'front' ? s.z0 - .034 : s.z1 + .034) : s.z0 + .45 + at * (deep - .9)
  const spin = along ? 0 : Math.PI / 2, tint = pick(r, ['#5f7468', '#6a7f96', '#8a7a62', '#7a4a3a'])
  k.solid(boards(), boardGeo(dw, dh, 1 / 6).rotateY(spin).translate(dx, s.y + dh / 2 + .03, dz), [shade(tint, .7), tint])
  for (const h of [.25, dh - .2]) k.bar(M, dx, s.y + h, dz, along ? dw : .05, .09, along ? .05 : dw, shade(tint, .8))
  const side = along ? [dw / 2 - .08, 0] : [0, dw / 2 - .08], face = door === 'front' || door === 'west' ? -1 : 1
  k.bar(I, dx + side[0] + (along ? 0 : face * .03), s.y + dh * .52, dz + side[1] + (along ? face * .03 : 0), along ? .09 : .012, .03, along ? .012 : .09, '#4a4640')
  k.bar(I, dx + side[0] + (along ? 0 : face * .042), s.y + dh * .52 - .04, dz + side[1] + (along ? face * .042 : 0), .035, .045, .035, '#9a8a4a')
  if (s.flue) {
    const fx = s.x1 - .3, fz = s.z0 + deep * .6, fy = s.y + top(fz)
    k.pipe(I, [[fx, fy - .2, fz], [fx, fy + .9, fz]], .05, ['#5a3a2a', '#3c3834'], 8)
    k.solid(I, new T.ConeGeometry(.11, .08, 8).translate(fx, fy + .98, fz), '#4a4038')
  }
}

// A water tank on a frame of angle iron. `legs` is the height of the frame, `size` the tank's width.
// A round tank is rolled galvanised sheet with hoops and a cone lid; a square one is bolted pressed plates.
export function tank(k: Kit, x: number, y: number, z: number, o: { legs: number, size: number, round?: boolean, seed: number, deep?: number, to?: XYZ[] }) {
  const I = iron(), M = matte(), G = galv(), r = rnd(o.seed * 23 + 5), hw = o.size / 2, hd = (o.deep ?? o.size) / 2, L = o.legs
  // Under the frame: open shade, rust washed down each leg, and the long damp run of the overflow's drip.
  mark(k, x, y, z, o.size + .5, hd * 2 + .5, 'soft', L > 1.2 ? '#2a2722' : SHADOW)
  mark(k, x - hw - .16, y, z + .5, .7, 1.7, 'run', DAMP, o.seed)
  mark(k, x - hw - .16, y, z, .34, .34, 'round', '#1e241c')
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.bar(I, x + sx * hw, y + L / 2, z + sz * hd, .05, L, .05, RUST)
    k.bar(M, x + sx * hw, y + .012, z + sz * hd, .16, .024, .16, '#8a877c')
    mark(k, x + sx * hw, y, z + sz * hd, .3, .3, 'round')
    mark(k, x + sx * hw + .04, y, z + sz * hd + .06, .62, .62, 'blot', RUSTY, sx + sz + 2)
  }
  // Rails at the head and half way, and a brace across each side.
  for (const h of L > 1.2 ? [L - .025, L * .45] : [L - .025]) {
    for (const sz of [-1, 1]) k.bar(I, x, y + h, z + sz * hd, o.size, .045, .045, RUST)
    for (const sx of [-1, 1]) k.bar(I, x + sx * hw, y + h, z, .045, .045, hd * 2, RUST)
  }
  if (L > 1.2) {
    for (const sz of [-1, 1]) k.strut(I, [x - hw, y + .06, z + sz * hd], [x + hw, y + L * .45, z + sz * hd], .035, .008, '#5c4030')
    for (const sx of [-1, 1]) k.strut(I, [x + sx * hw, y + L * .45, z - hd], [x + sx * hw, y + L - .04, z + hd], .008, .035, '#5c4030')
  }
  for (const sz of [-.6, 0, .6]) k.bar(M, x, y + L + .035, z + sz * hd, o.size + .16, .07, .09, '#6b5a48')
  const foot = y + L + .07
  if (o.round) {
    const rad = hw * .96, high = o.size * 1.08, geo = new T.CylinderGeometry(rad, rad, high, 20, 1, true), uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(rad * 6.283 / .6), uv.getY(i) * high / .6)
    k.solid(G, geo.translate(x, foot + high / 2, z), ['#8a6a52', '#b9bab2'])
    for (const h of [.04, high * .5, high - .04]) k.drum(I, x, foot + h, z, rad + .007, rad + .007, .028, '#6a6258', 20, true)
    k.solid(G, new T.ConeGeometry(rad + .04, .16, 20).translate(x, foot + high + .08, z), '#9a9b94')
    k.bar(I, x + rad * .4, foot + high + .1, z, .2, .02, .2, '#6e6a60', [0, r(), .3])
    plumbing(k, [x - rad, foot + high - .12, z], [x, foot, z], o, y)
  } else {
    const high = o.size * .8
    k.block(G, x, foot + high / 2, z, o.size, high, hd * 2, ['#8f7058', '#b4b5ad'], [.6, .6], [r(), r()])
    // The flanges of the bolted plates stand out as ribs.
    for (let px = -hw; px <= hw + .01; px += o.size / Math.round(o.size / .6)) for (const sz of [-1, 1]) k.bar(I, x + px, foot + high / 2, z + sz * (hd + .008), .035, high + .02, .016, '#7b776c')
    for (let pz = -hd; pz <= hd + .01; pz += hd * 2 / Math.round(hd * 2 / .6)) for (const sx of [-1, 1]) k.bar(I, x + sx * (hw + .008), foot + high / 2, z + pz, .016, high + .02, .035, '#7b776c')
    k.bar(I, x, foot + high + .012, z, o.size + .06, .024, hd * 2 + .06, '#7f7c72')
    k.bar(I, x + hw * .4, foot + high + .034, z - hd * .3, .42, .02, .42, '#6a665c')
    plumbing(k, [x - hw, foot + high - .1, z], [x, foot, z], o, y)
  }
}

// The pipes of a tank: an overflow that has stained the side, and the supply dropping to the roof and away.
function plumbing(k: Kit, spout: XYZ, under: XYZ, o: { legs: number, size: number, to?: XYZ[] }, y: number) {
  const I = iron()
  k.pipe(I, [spout, [spout[0] - .16, spout[1], spout[2]], [spout[0] - .16, spout[1] - .1, spout[2]]], .016, '#7d7a70', 5)
  const hw = o.size / 2
  k.pipe(I, [[under[0], under[1] - .02, under[2] - hw * .5], [under[0], under[1] - .14, under[2] - hw * .5], [under[0] + hw - .06, under[1] - .14, under[2] - hw * .9], [under[0] + hw - .06, y + .08, under[2] - hw * .9], ...(o.to ?? [])], .017, '#77756c', 5)
}

// A pigeon loft on legs: a boarded box with a front of chicken wire in a timber frame, a landing board with a
// trap, a tin roof, perches inside and the birds. x0..x1 by z0..z1, floor at `floor` above y. It faces -z.
export function pigeonLoft(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, floor: number, high: number, seed: number) {
  const M = matte(), I = iron(), r = rnd(seed * 37 + 3), wide = x1 - x0, deep = z1 - z0, base = y + floor, wood = '#857a66'
  for (const x of [x0 + .04, x1 - .04]) for (const z of [z0 + .04, z1 - .04]) k.bar(M, x, y + (floor + high) / 2, z, .065, floor + high, .065, TIMBER)
  for (const z of [z0 + .04, z1 - .04]) k.strut(M, [x0 + .04, y + .05, z], [x1 - .04, base - .1, z], .04, .02, TIMBER)
  // Under a loft the roof is grey-white with droppings and dark with the shade of the box.
  mark(k, x0 + wide / 2, y, z0 + deep / 2, wide + .3, deep + .3, 'soft', '#2a2722')
  mark(k, x0 + wide / 2, y, z0 + deep / 2 + .1, wide + .8, deep + .9, 'blot', '#b9b6aa', 2)
  k.block(boards(), x0 + wide / 2, base - .02, z0 + deep / 2, wide, .04, deep, wood, [BOARDS.wide, BOARDS.wide])
  // Back and sides boarded; the back a few centimetres lower so the roof falls that way.
  sheetWall(k, [x0, z1], [x1, z1], base, high - .14, seed, true)
  sheetWall(k, [x0, z0 + .07], [x0, z1], base, t => high - .14 * t, seed + 1, true)
  sheetWall(k, [x1, z1], [x1, z0 + .07], base, t => high - .14 * (1 - t), seed + 2, true)
  // The wire front: a frame of battens with a mid rail and two uprights, netting behind them.
  const zf = z0 + .035
  for (const h of [.04, high * .42, high - .04]) k.bar(M, x0 + wide / 2, base + h, zf, wide - .06, .045, .04, wood)
  for (let i = 1; i < 3; i++) k.bar(M, x0 + wide * i / 3, base + high / 2, zf, .04, high, .04, wood)
  const net = new T.PlaneGeometry(wide - .1, high - .08), uv = net.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (wide - .1) / NET, uv.getY(i) * (high - .08) / NET)
  k.solid(netting(), net.translate(x0 + wide / 2, base + high / 2, zf + .024), '#c9c6ba')
  // Landing board on two brackets, and the trap: a row of bob wires the birds push in through.
  k.block(boards(), x0 + wide / 2, base + high * .42, z0 - .11, wide * .62, .025, .26, wood, [BOARDS.wide, BOARDS.wide])
  for (const sx of [-.26, .26]) k.strut(M, [x0 + wide / 2 + sx * wide, base + high * .42 - .02, z0 - .2], [x0 + wide / 2 + sx * wide, base + high * .42 - .26, z0 + .02], .03, .03, TIMBER)
  for (let i = 0; i < 9; i++) k.bar(I, x0 + wide / 2 - .18 + i * .045, base + high * .42 + .11, z0 - .004, .004, .2, .004, '#9c9a90')
  // Perches and nest boxes seen through the wire.
  for (const [h, z] of [[high * .3, .5], [high * .62, .65], [high * .8, .4]]) k.bar(M, x0 + wide / 2, base + h, z0 + deep * z, wide - .1, .025, .025, '#6f6250')
  for (let i = 0; i < 4; i++) k.block(boards(), x0 + .12 + (i + .5) * (wide - .24) / 4, base + high * .2, z1 - .15, (wide - .24) / 4 - .02, high * .36, .24, '#7a705e', [BOARDS.wide, BOARDS.long])
  sheetRoof(k, x0 + wide / 2, base + high - .02, z0 + deep / 2 - .05, wide + .3, deep + .42, Math.atan2(.14, deep), seed + 3)
  roofWeights(k, x0 + wide / 2, base + high - .02, z0 + deep / 2, wide, deep, Math.atan2(.14, deep), seed + 4, 3)
  // The birds: on the roof, on the landing board and on the perches.
  for (let i = 0; i < 7; i++) pigeon(k, x0 + .1 + r() * (wide - .2), base + high + .03 - .14 * (i % 3) * .2, z0 + (i % 3) * deep * .3, r() * 6.283, seed + i)
  for (let i = 0; i < 3; i++) pigeon(k, x0 + wide * (.28 + i * .2), base + high * .42 + .012, z0 - .12 - (i % 2) * .05, 2.2 + r() * 2, seed + 10 + i)
  for (let i = 0; i < 5; i++) pigeon(k, x0 + .2 + r() * (wide - .4), base + high * (i % 2 ? .62 : .3) + .012, z0 + deep * (i % 2 ? .65 : .5), 3.14 + (r() - .5), seed + 20 + i)
}

// A pigeon standing: body, breast, head, beak and tail. About 70 triangles; `turn` 0 faces +z.
export function pigeon(k: Kit, x: number, y: number, z: number, turn: number, seed: number) {
  const M = matte(), r = rnd(seed * 13 + 1)
  const tint = pick(r, ['#6f7884', '#7c838c', '#5d6672', '#8a8f96', '#d8d6cf', '#7a6252', '#666e7a'])
  const put = (geo: T.BufferGeometry, t: Tint) => k.solid(M, geo.rotateY(turn).translate(x, y, z), t)
  put(new T.SphereGeometry(.055, 7, 5).scale(.85, .8, 1.75).rotateX(-.35).translate(0, .085, 0), [shade(tint, .8), tint])
  put(new T.SphereGeometry(.027, 6, 4).translate(0, .155, .075), tint === '#d8d6cf' ? tint : '#4f6068')
  // Folded wings with the two dark bars of a street pigeon, and the green sheen of the neck.
  if (tint !== '#d8d6cf') {
    for (const s of [-1, 1]) for (const [back, wide] of [[-.02, .02], [-.055, .016]]) put(new T.BoxGeometry(.006, .05, wide).rotateX(-.35).translate(s * .043, .088 + back * .2, back), '#2e3238')
    put(new T.SphereGeometry(.031, 6, 4).scale(1, 1.2, 1).translate(0, .125, .06), '#4a6a5e')
  }
  put(new T.ConeGeometry(.008, .028, 4).rotateX(Math.PI / 2).translate(0, .152, .108), '#3a342e')
  put(new T.BoxGeometry(.05, .008, .09).rotateX(.3).translate(0, .06, -.115), shade(tint, .6))
  for (const s of [-.015, .015]) put(new T.BoxGeometry(.006, .045, .006).translate(s, .022, .005), '#a8584a')
}

// The colours of the washing: whites, work blues, faded reds.
const GARMENTS = ['#e8e4d8', '#d9dde2', '#7d93ad', '#c98f92', '#e6d9a8', '#4e5f7c', '#b9c7a6', '#f0eee6', '#a65348', '#8d8a84', '#d8c4a0', '#5f7a6a']
// One hanging piece of cloth, w wide and h long, its top edge on the line at y 0. It droops between its pegs,
// hangs in folds that open toward the hem, leans with the wind (`lean`, metres at the hem) and ends in an uneven
// hem. `taper` widens (+) or narrows (-) it toward the hem.
function hung(w: number, h: number, seed: number, lean: number, o: { taper?: number, cols?: number, folds?: number } = {}) {
  const cols = o.cols ?? 8, folds = o.folds ?? 1.6, geo = new T.PlaneGeometry(w, h, cols, 5), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5, v = .5 - at.getY(i) / h, pegs = Math.sin(u * Math.PI)
    at.setXYZ(i,
      (u - .5) * w * (1 + (o.taper ?? 0) * v) * (1 - .05 * v * Math.sin(seed * 5 + 1)) + Math.sin(v * 5 + seed) * .006,
      -v * h * (1 + .05 * Math.sin(u * 7 + seed * 3)) - (1 - v) * pegs * Math.min(.03, w * .05),
      lean * v * v * (1 + .3 * Math.sin(u * 3 + seed)) + Math.sin(u * folds * 6.283 + seed) * (.006 + .03 * v) * Math.min(1, w * 3) + pegs * (1 - v) * .008)
  }
  geo.computeVertexNormals()
  return geo
}

// Washing on a line from a to b: a wire between posts, or a bamboo (`pole`) with shirts threaded on it by their
// sleeves, the way it was dried all over Hong Kong. Towels and sheets are folded over the line; on a wire,
// shirts and trousers are pegged by the hem and the waist. Everything on one line leans the same way in the wind.
export function washLine(k: Kit, a: XYZ, b: XYZ, seed: number, o: { pole?: boolean, sag?: number, fill?: number } = {}) {
  const C = cloth(), r = rnd(seed * 29 + 11), long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
  const sag = o.pole ? 0 : o.sag ?? long * .035, at = (t: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]
  if (o.pole) k.pipe(matte(), [a, b], .017, BAMBOO, 6)
  else for (let i = 0; i < 8; i++) k.strut(iron(), at(i / 8), at((i + 1) / 8), .005, .005, '#4a4844')
  const wind = (r() < .5 ? -1 : 1) * (.05 + r() * .09), top = o.pole ? .017 : .004
  for (let s = .15; s < long - .35;) {
    if (r() > (o.fill ?? .8)) { s += .3; continue }
    const kind = r(), tint = pick(r, GARMENTS), w = kind < .2 ? .7 + r() * .5 : .34 + r() * .2, h = kind < .2 ? .8 + r() * .4 : .45 + r() * .3
    if (s + w > long - .1) break
    const p = at((s + w / 2) / long), lean = wind * h * (.7 + r() * .6), id = seed + s
    const hang = (geo: T.BufferGeometry, dx: number, dy: number, dz = 0, by = 1) => k.solid(C, geo.translate(dx, dy, dz).rotateY(turn).translate(...p), [shade(tint, .8 * by), shade(tint, by)])
    if (kind < .2 || kind > .75) {
      // A towel or sheet folded over the line: the long fall in front, the short one behind it.
      hang(hung(w, h, id, lean), 0, top, top + .002)
      hang(hung(w, h * (.35 + r() * .3), id + 3, lean * .4), 0, top, -top - .002, .9)
    } else if (kind < .5 && o.pole) {
      // A shirt with the bamboo through both sleeves: the sleeves lie along the pole, the body falls from the yoke.
      for (const z of [top + .003, -top - .003]) {
        hang(hung(w, h, id + z, lean, { taper: .06 }), 0, -.035, z, z > 0 ? 1 : .88)
        for (const side of [-1, 1]) hang(hung(.2, .15, id + side + z, 0, { cols: 2 }).rotateZ(side * .1), side * (w / 2 + .095), top, z, z > 0 ? 1 : .88)
      }
      hang(hung(w, .05, id + 5, 0, { cols: 2 }), 0, top, top + .003, .92)
    } else if (kind < .5) {
      // A shirt pegged by its tail: the body hangs head down and the sleeves fall past the collar.
      hang(hung(w, h, id, lean, { taper: .05 }), 0, 0)
      for (const side of [-1, 1]) hang(hung(.13, h * .55, id + side, lean * .3, { cols: 2, taper: -.2 }).rotateZ(side * .12), side * (w / 2 - .05), -h * .86, lean * .8 + .012 * side, .93)
    } else {
      // Trousers pegged by the waistband: the seat, then two legs that narrow to the cuff.
      const leg = w * .47, seat = .2
      hang(hung(w, seat, id, lean * .1, { cols: 4, folds: .8 }), 0, 0)
      for (const side of [-1, 1]) hang(hung(leg, h * 1.5 - seat, id + side, lean, { cols: 4, taper: -.22, folds: .9 }), side * (w - leg) / 2, -seat * .98, .004 * side, side > 0 ? 1 : .94)
    }
    s += w + .05 + r() * .2
  }
}

// A tin with something growing in it. Kinds: a kerosene, biscuit or oil tin with leaves cut from the sheet, or a
// small plant in a pot (the leafy one of the lot fronts).
export function tinPlant(k: Kit, x: number, y: number, z: number, seed: number) {
  const B = bits(), r = rnd(seed * 41 + 7), kind = Math.floor(r() * 5)
  if (kind === 4) return plant(k, x, y, z, seed)
  const cell = [CELL.kerosene, CELL.biscuit, CELL.oil, CELL.bare][kind], w = kind === 1 ? .2 : .235, h = kind === 1 ? .16 : .2 + r() * .14
  // Sun and rain have dulled the print, most at the foot where the tin has rusted through.
  k.solid(B, cellBox(w, h, w, cell).rotateY(r() * .5 - .25).translate(x, y + h / 2, z), ['#8a7862', '#c6beac'])
  k.solid(matte(), new T.BoxGeometry(w - .02, .01, w - .02).translate(x, y + h - .006, z), '#3a3026')
  const leaf = [CELL.broad, CELL.blades, CELL.bush][Math.floor(r() * 3)], size = .32 + r() * .34, tone = pick(r, ['#ffffff', '#d8e0c8', '#c9d0b0', '#e6e0c0'])
  for (let i = 0; i < 3; i++) k.card(B, x, y + h + size / 2 - .02, z, size, size, leaf, i * 1.05 + r(), tone)
}

// A box whose every side shows one cell of the sheet.
function cellBox(w: number, h: number, d: number, cell: Rect) {
  const geo = new T.BoxGeometry(w, h, d), uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, cell[0] + uv.getX(i) * (cell[2] - cell[0]), 1 - cell[3] + uv.getY(i) * (cell[3] - cell[1]))
  return geo
}

// A ladder of bamboo or timber from foot to head; `across` is the direction of the rungs on plan.
export function ladder(k: Kit, foot: XYZ, head: XYZ, across: [number, number], seed: number) {
  const M = matte(), long = Math.hypot(head[0] - foot[0], head[1] - foot[1], head[2] - foot[2]), half = .2
  mark(k, foot[0], foot[1], foot[2], .2 + Math.abs(across[0]) * .4, .2 + Math.abs(across[1]) * .4, 'round')
  for (const s of [-1, 1]) k.pipe(M, [[foot[0] + across[0] * half * s, foot[1], foot[2] + across[1] * half * s], [head[0] + across[0] * half * s, head[1], head[2] + across[1] * half * s]], .024, BAMBOO, 6)
  for (let d = .3, i = 0; d < long - .1; d += .31, i++) {
    const t = d / long, x = foot[0] + (head[0] - foot[0]) * t, y = foot[1] + (head[1] - foot[1]) * t, z = foot[2] + (head[2] - foot[2]) * t
    k.strut(M, [x - across[0] * (half + .04), y, z - across[1] * (half + .04)], [x + across[0] * (half + .04), y + ((seed + i) % 5 === 0 ? .02 : 0), z + across[1] * (half + .04)], .03, .022, '#8a7c62')
  }
}

// Lumber of the roof. Each stands on y at [x, z].
export function bricks(k: Kit, x: number, y: number, z: number, seed: number, count = 14) {
  const M = matte(), r = rnd(seed * 19 + 3)
  mark(k, x + .12, y, z + .08, .62, .72, 'soft')
  mark(k, x + .15, y, z + .1, 1.0, 1.1, 'blot', '#5e3a2c', seed)
  for (let i = 0; i < count; i++) {
    const layer = Math.floor(i / 5), n = i % 5
    k.solid(M, new T.BoxGeometry(.22, .07, .105).rotateY((r() - .5) * .3 + (layer % 2) * Math.PI / 2).translate(x + (n % 3) * .12 * (layer % 2 ? 0 : 1) + (layer % 2 ? (n % 2) * .12 : 0) + (r() - .5) * .03, y + .035 + layer * .071, z + (layer % 2 ? n * .115 - .2 : (n > 2 ? .24 : 0)) + (r() - .5) * .03), pick(r, ['#8e4c38', '#9a5a40', '#7c4634', '#8f5642']))
  }
}
export function bambooStack(k: Kit, x: number, y: number, z: number, long: number, turn: number, seed: number, count = 7) {
  const r = rnd(seed * 53 + 1), dx = Math.cos(turn), dz = Math.sin(turn)
  mark(k, x, y, z, Math.abs(dx) * long + .34, Math.abs(dz) * long + .34, 'soft')
  mark(k, x, y, z, Math.abs(dx) * long + .7, Math.abs(dz) * long + .7, 'blot', DUST, seed)
  for (let i = 0; i < count; i++) {
    const off = (i % 4) * .05 - .08 + r() * .02, up = y + .025 + Math.floor(i / 4) * .045, len = long * (.7 + r() * .3), skew = (r() - .5) * .08, slide = (r() - .5) * .4
    k.pipe(matte(), [[x - dz * off + dx * (slide - len / 2), up, z + dx * off + dz * (slide - len / 2)], [x - dz * (off + skew) + dx * (slide + len / 2), up + r() * .02, z + dx * (off + skew) + dz * (slide + len / 2)]], .02 + r() * .008, BAMBOO, 5)
  }
}
export function oilDrum(k: Kit, x: number, y: number, z: number, seed: number) {
  const I = iron(), tint = ['#4a6a7c', '#8a4a38', '#5d6f52', '#7a766c'][seed % 4]
  mark(k, x, y, z, .86, .86, 'round')
  mark(k, x + .05, y, z + .08, 1.15, 1.15, 'blot', RUSTY, seed)
  k.drum(I, x, y + .44, z, .29, .29, .88, [shade(tint, .6), tint], 16)
  for (const h of [.03, .3, .58, .85]) k.drum(I, x, y + h, z, .298, .298, .03, shade(tint, .75), 16, true)
}
export function bucket(k: Kit, x: number, y: number, z: number, seed: number) {
  const tint = ['#b03a30', '#2f6aa0', '#d8cfae', '#3f8a5a'][seed % 4]
  mark(k, x, y, z, .42, .42, 'round')
  mark(k, x + .1, y, z + .1, .7, .6, 'blot', DAMP, seed)
  k.drum(matte(), x, y + .13, z, .15, .11, .26, tint, 12, true)
  k.drum(matte(), x, y + .012, z, .11, .11, .02, shade(tint, .7), 12)
  k.solid(iron(), new T.TorusGeometry(.15, .005, 4, 10, Math.PI).rotateY(seed).rotateX(.9).translate(x, y + .25, z), '#8a8a84')
}
export function planks(k: Kit, x: number, y: number, z: number, long: number, turn: number, seed: number, count = 5) {
  const r = rnd(seed * 61 + 5)
  mark(k, x, y, z, Math.abs(Math.cos(turn)) * long + .3, Math.abs(Math.sin(turn)) * long + .46, 'soft')
  for (let i = 0; i < count; i++) k.solid(boards(), new T.BoxGeometry(long * (.7 + r() * .3), .028, .16).rotateY(turn + (r() - .5) * .12).translate(x + (r() - .5) * .08, y + .014 + i * .029, z + (r() - .5) * .08), pick(r, ['#8c8274', '#7d7466', '#9a8c74']))
}
// A stool and a folding chair for sitting out in the evening.
export function stool(k: Kit, x: number, y: number, z: number, seed: number) {
  const M = matte(), tint = ['#8a6a48', '#a03a30', '#3f6a8a'][seed % 3]
  mark(k, x, y, z, .5, .5, 'round', '#2a2722')
  k.bar(M, x, y + .4, z, .3, .03, .3, tint, [0, seed, 0])
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.strut(M, [x + sx * .14, y, z + sz * .14], [x + sx * .1, y + .39, z + sz * .1], .03, .03, shade(tint, .8))
}

// A screen of sheet iron on steel angles along a roof edge, from a to b on plan.
export function screen(k: Kit, a: [number, number], b: [number, number], y: number, high: number, seed: number) {
  const I = iron(), long = Math.hypot(b[0] - a[0], b[1] - a[1])
  mark(k, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + .5, Math.abs(b[1] - a[1]) + .5, 'soft')
  mark(k, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + .9, Math.abs(b[1] - a[1]) + .9, 'run', RUSTY, 1)
  for (let s = 0; s <= long + .01; s += long / Math.max(1, Math.round(long / 1.1))) {
    const t = s / long
    k.bar(I, a[0] + (b[0] - a[0]) * t, y + high / 2, a[1] + (b[1] - a[1]) * t, .04, high, .04, RUST)
  }
  sheetWall(k, [a[0] + (b[1] - a[1]) / long * .03, a[1] - (b[0] - a[0]) / long * .03], [b[0] + (b[1] - a[1]) / long * .03, b[1] - (b[0] - a[0]) / long * .03], y + .12, high - .1, seed)
}
