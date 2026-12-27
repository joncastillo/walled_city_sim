import * as T from 'three'
import { placed, random, type Cell, type Finish, type Parts, type V3 } from './lot-3-kit'
import { blobCell, cloth, iron, sheet, stain, stainCell, wood } from './lot-3-finishes'
import { blob, dim, drip, plant, washingPole } from './lot-3-fittings'
import { buckets } from './lot-3-goods'

// The iron cage balconies of lot 4 and its doctor's sign. Cages of flat and square iron were bolted to nearly
// every front of the Walled City (public/references/study-5.jpg, city4.jpg); how each of these is boarded, and
// what is kept in it, is invented.
export type Cage = { x0: number, x1: number, y: number, deep: number, seed: number, tint: string, boarded: number }

// One cage: floor on two struts, corner posts, four hoops of flat iron, square bars, a tin roof. boarded 0 leaves
// it open, 1 sheets the lower half, 2 sheets the whole front but a window, 3 patches it with ply and a tarpaulin.
export function cage(p: Parts, bars: T.Matrix4[], barTints: string[], c: Cage) {
  const r = random(c.seed), metal = iron(), { x0, x1, y, deep, tint } = c, w = x1 - x0, high = 2.28, z = -deep
  const rust = dim(tint, .7)
  // Floor: planks on angle iron, carried by two struts back to the wall.
  p.span(wood(), [x0, y - .03, z], [x1, y - .005, 0], { tint: dim('#6a5a48', .7) })
  p.span(metal, [x0 - .01, y - .06, z - .01], [x1 + .01, y - .025, z + .03], { tint: rust })
  for (const x of [x0 + .15, x1 - .15]) {
    p.rod(metal, [x, y - .05, z + .06], [x, y - .5, 0], .012, { tint: '#4a3426', sides: 5 })
    p.span(metal, [x - .015, y - .06, z], [x + .015, y - .03, 0], { tint: '#4a3426' })
  }
  drip(p, x0, x1, y - .03, -.004, .7, c.seed % 3 === 0 ? 1 : 4)
  // The underside is what the street sees: bearers of angle iron under the planks, the dark gaps between the
  // planks, soot and damp on the boards, and rust weeping from the front angle.
  for (let i = 1, n = Math.max(2, Math.round(w / .5)); i < n; i++) p.span(metal, [x0 + w * i / n - .014, y - .058, z + .02], [x0 + w * i / n + .014, y - .03, -.01], { tint: rust })
  for (let i = 1, n = Math.round(deep / .14); i < n; i++) p.span(wood(), [x0 + .02, y - .0335, z + deep * i / n - .005], [x1 - .02, y - .0295, z + deep * i / n + .005], { tint: '#1c1814' })
  p.add(stain(), new T.PlaneGeometry(w, deep).rotateX(Math.PI / 2).translate((x0 + x1) / 2, y - .062, z / 2), { cell: blobCell((c.seed + 3) % 4) })
  p.add(stain(), new T.PlaneGeometry(w, .22).rotateX(Math.PI / 2).translate((x0 + x1) / 2, y - .0625, z + .12), { cell: stainCell(c.seed % 2 ? 1 : 5) })
  // Posts and hoops.
  for (const [px, pz] of [[x0, z], [x1, z], [x0, -.02], [x1, -.02]]) p.span(metal, [px - .016, y, pz - .016], [px + .016, y + high, pz + .016], { tint })
  for (const h of [.03, .95, 1.62, high]) {
    p.span(metal, [x0, y + h - .018, z - .005], [x1, y + h + .018, z + .005], { tint })
    for (const x of [x0, x1]) p.span(metal, [x - .005, y + h - .018, z], [x + .005, y + h + .018, 0], { tint })
  }
  // Bars: front and both sides. A boarded stretch keeps its bars behind the sheet, as they were there first.
  const n = Math.round(w / .105), m = Math.round(deep / .12)
  for (let i = 1; i < n; i++) bars.push(placed([x0 + w * i / n, y + .03, z], [0, 0, 0], [1, high - .03, 1]))
  for (const x of [x0, x1]) for (let i = 1; i < m; i++) bars.push(placed([x, y + .03, z + deep * i / m], [0, 0, 0], [1, high - .03, 1]))
  for (let i = 0; i < n - 1 + 2 * (m - 1); i++) barTints.push(tint)
  // Roof: a corrugated sheet tipped toward the road, with its run of rust down the front hoop.
  p.place([(x0 + x1) / 2, y + high + .05, z / 2 - .02], [-.07, 0, 0], () => p.box(sheet(), [0, 0, 0], [w + .1, .012, deep + .1], { tint: ['#8a7a68', '#a39d90', '#7a8a84'][c.seed % 3] }))
  const tin = sheet(), ply = wood(), out = z - .012
  const panel = (f: Finish, a: number, b: number, lo: number, hi: number, col: string) => {
    p.span(f, [a, y + lo, out - .006], [b, y + hi, out], { tint: [dim(col, .75), col] })
    p.add(stain(), new T.PlaneGeometry(b - a, Math.min(.8, hi - lo)).rotateY(Math.PI).translate((a + b) / 2, y + hi - Math.min(.8, hi - lo) / 2, out - .009), { cell: stainCell([0, 1, 2, 4, 5, 7][Math.floor(r() * 6)]) })
  }
  const paints = ['#a8b4a0', '#b8ae94', '#8f9ea8', '#b0a8a0', '#9a6a48']
  if (c.boarded === 1) { panel(tin, x0, x1, .04, .98, paints[c.seed % 5]); for (const x of [x0 - .012, x1 + .006]) p.span(tin, [x, y + .04, z], [x + .006, y + .98, -.05], { tint: dim(paints[c.seed % 5], .8) }) }
  if (c.boarded === 2) {
    const col = paints[(c.seed + 2) % 5], a = x0 + w * (.25 + r() * .2), b = a + .7
    panel(tin, x0, x1, .04, 1.05, col); panel(tin, x0, a, 1.05, high, col); panel(tin, b, x1, 1.05, high, col); panel(tin, a, b, 1.75, high, col)
    for (const x of [x0 - .012, x1 + .006]) p.span(tin, [x, y + .04, z], [x + .006, y + high, -.05], { tint: dim(col, .8) })
  }
  if (c.boarded === 3) {
    panel(ply, x0, x0 + w * .55, .04, 1.2, '#a08a64'); panel(tin, x0 + w * .5, x1, .04, .9, '#8a6a50')
    // A tarpaulin tied across the upper part, sagging between its cords.
    const g = new T.PlaneGeometry(w * .7, 1.1, 8, 3).rotateY(Math.PI), v = g.attributes.position as T.BufferAttribute
    for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin(v.getX(i) * 9 + c.seed) * .02 - Math.cos(v.getY(i) * 2.6) * .04)
    g.computeVertexNormals()
    p.add(cloth(), g.translate(x0 + w * .6, y + 1.7, out - .03), { tint: ['#4a6a8a', '#6a8a6a'][c.seed % 2] })
  }
  // Painted shade, since the lot casts none: the wall inside the cage is dim under its tin roof, the cage darkens
  // the wall beneath its floor, and dirt lies on the planks.
  p.card(stain(), [(x0 + x1) / 2, y + 1.5, -.008], w + .36, 2.7, blobCell(c.seed % 4))
  p.card(stain(), [(x0 + x1) / 2, y + 2.0, -.0095], w + .2, 1.1, blobCell((c.seed + 2) % 4))
  p.card(stain(), [(x0 + x1) / 2, y - .3, -.008], w + .3, .8, blobCell((c.seed + 1) % 4))
  blob(p, (x0 + x1) / 2, y - .004, z / 2, w * 1.1, deep * 1.2, c.seed % 4)
  // What the household keeps there.
  if (c.boarded !== 2) washingPole(p, [x0 + .05, y + 1.98, z * .55], [x1 - .05, y + 2.0, z * .5], c.seed + 5, Math.max(2, Math.round(w / .62)))
  if (!c.boarded) for (let i = 0; i < 1 + Math.floor(r() * 3); i++) plant(p, [x0 + .2 + r() * (w - .4), y, z + .13], .3 + r() * .3, c.seed * 3 + i)
  if (r() < .5) buckets(p, [x0 + .25 + r() * (w - .5), y, z + .3], ['#b8322a', '#3f6a9a', '#4a8a6a'][c.seed % 3], 1 + c.seed % 2)
  if (r() < .5) p.box(cloth(), [x1 - .3, y + .17, -.25], [.4, .34, .3], { tint: ['#8a7450', '#b89468'] })
}

// The doctor's board: a double faced sheet sign standing out from the wall, edge on to the road so that it reads
// along the pavement, on three iron arms with stays above.
export function doctorSign(p: Parts, face: Finish, cell: Cell, x: number, y0: number, y1: number, tint = '#5a5e58') {
  const metal = iron(), zin = -.2, zout = -1.16, mid = (zin + zout) / 2, deep = zin - zout, high = y1 - y0
  p.box(metal, [x, (y0 + y1) / 2, mid], [.05, high, deep], { tint: '#d8d4c8' })
  for (const s of [-1, 1]) p.place([x + s * .027, (y0 + y1) / 2, mid], -s * Math.PI / 2, () => p.card(face, [0, 0, 0], deep - .03, high - .03, cell))
  for (const zz of [zin, zout]) p.box(metal, [x, (y0 + y1) / 2, zz], [.066, high + .03, .03], { tint })
  for (const yy of [y0, y1]) p.box(metal, [x, yy, mid], [.066, .03, deep], { tint })
  const arms: V3[] = [[x, y1 - .1, 0], [x, (y0 + y1) / 2, 0], [x, y0 + .1, 0]]
  for (const [ax, ay] of arms) {
    p.span(metal, [ax - .02, ay - .02, zin], [ax + .02, ay + .02, 0], { tint })
    p.box(metal, [ax, ay, -.006], [.12, .12, .012], { tint: '#4a3426' })
    drip(p, ax - .1, ax + .1, ay - .06, -.004, .9, 1)
  }
  for (const s of [-1, 1]) p.rod(metal, [x, y1, zout + .05], [x + s * .5, y1 + .9, -.01], .006, { tint: '#3a342c', sides: 4 })
  p.rod(metal, [x, y0, zout + .05], [x, y0 - .7, -.01], .008, { tint, sides: 4 })
}
