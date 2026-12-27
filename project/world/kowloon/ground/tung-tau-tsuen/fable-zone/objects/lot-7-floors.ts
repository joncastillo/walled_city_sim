import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { drape, Kit, type XYZ } from './lot-7-kit'
import { cloth, glazing, iron, matte, pane, render, SHADE, shadeFilm } from './lot-7-paint'

// The upper floors of a 3.1 m tenement front, one storey at a time: a rendered wall with a steel window in a
// real reveal, an iron cage hung on it, and what people keep there. Sizes follow the 1987 facade photograph
// (public/references/study-5.jpg) judged by eye; which floor had what is not recorded, so each lot chooses.
export const W = 3.1, H = 2.72, GROUND = 3.2
const TILE: [number, number] = [W, H]
// Render lines up with the storey: the top of the picture sits under the slab above.
const rise = (shift = 0): [number, number] => [shift, -GROUND / H]
// Sheet iron is seen from below as well, so it is drawn on both sides.
let sheetIron: T.MeshStandardMaterial | undefined
export const sheet = () => sheetIron ??= Object.assign(iron().clone(), { side: T.DoubleSide })

// A colour taken down toward shade, for surfaces the sky does not reach.
const shade = (tint: string, by: number) => '#' + new T.Color(tint).multiplyScalar(by).getHexString()

export type Cage = { x0: number, x1: number, depth: number, low: number, high: number, tint: string, roof?: boolean, boarded?: number, cross?: boolean }
export type Storey = {
  wall: string, frame: string, lights: number, open?: number, glass: number,
  cage?: Cage, cooler?: number, wash?: 'out' | 'along', plants?: number,
  // An open balcony set back behind the wall line instead of a window.
  recess?: { parapet: number, rail?: string }
}

// One sheet of corrugated iron, w wide and d down the slope, lying flat about the origin.
export function corrugated(w: number, d: number) {
  const n = Math.max(8, Math.round(w / .076) * 2), geo = new T.PlaneGeometry(w, d, n, 1).rotateX(-Math.PI / 2), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setY(i, Math.cos((i % (n + 1)) * Math.PI) * .011)
  geo.computeVertexNormals()
  return geo
}

// Shade on the wall face (z 0, or `z`): its top edge at `top`, x from x0 to x1, `high` tall.
export function shadeOn(k: Kit, kind: keyof typeof SHADE, x0: number, x1: number, top: number, high: number, z = 0) {
  k.card(shadeFilm(), (x0 + x1) / 2, top - high / 2, z - .005, x1 - x0, high, SHADE[kind])
}

// The rendered wall of one storey with its window opening, sill, steel casements and the slab edge below.
export function windowWall(k: Kit, y: number, s: Storey, seed: number) {
  const R = render(), M = matte(), I = iron(), G = glazing(), r = random(seed * 131 + 7)
  const a = .46, b = W - .46, sill = y + .92, head = y + 2.18, deep = .24, shift = rise()
  k.block(R, a / 2, y + H / 2, deep / 2, a, H, deep, s.wall, TILE, shift)
  k.block(R, W - a / 2, y + H / 2, deep / 2, a, H, deep, s.wall, TILE, shift)
  // The wall under the sill darkens upward into the shade of the cage.
  k.block(R, W / 2, (y + sill) / 2, deep / 2, b - a, sill - y, deep, s.cage ? [s.wall, shade(s.wall, .7)] : s.wall, TILE, shift)
  k.block(R, W / 2, (head + y + H) / 2, deep / 2, b - a, y + H - head, deep, s.wall, TILE, shift)
  // The slab edge and a drip sill, both bare concrete.
  k.block(M, W / 2, y - .02, -.03, W - .004, .15, .1, '#8e897c', [.9, .9])
  k.block(M, W / 2, sill - .028, -.015, b - a + .1, .056, .11, '#a39d8e', [.9, .9])
  // The slab edge and the sill each shade the wall beneath them.
  shadeOn(k, 'fall', .002, W - .002, y - .095, .34)
  shadeOn(k, 'soft', a - .06, b + .06, sill - .056, .2)
  // Steel casements: an outer frame, mullions, a transom, and glass set 13 cm back from the wall face.
  const zf = .13, wide = (b - a) / s.lights, bar = .042, trans = head - .36
  k.bar(I, W / 2, sill + bar / 2, zf, b - a, bar, .05, s.frame)
  k.bar(I, W / 2, head - bar / 2, zf, b - a, bar, .05, s.frame)
  k.bar(I, W / 2, trans, zf, b - a, .034, .05, s.frame)
  for (let i = 0; i <= s.lights; i++) k.bar(I, a + i * wide + (i === 0 ? bar / 2 : i === s.lights ? -bar / 2 : 0), (sill + head) / 2, zf, bar, head - sill, .05, s.frame)
  for (let i = 0; i < s.lights; i++) {
    const x = a + (i + .5) * wide, kind = Math.floor(r() * 8 + s.glass) % 8
    k.card(G, x, (trans + head) / 2, zf + .012, wide - .03, head - trans - .03, pane((kind + 3) % 8), Math.PI, ['#b4b4b4', '#6e6e6e'])
    if (i === s.open) {
      // A casement pushed out on its stay: frame and pane swung about the mullion.
      const t = .9, hx = a + i * wide + .03, w = wide - .06, cx = hx + Math.cos(t) * w / 2, cz = zf - Math.sin(t) * w / 2 - .03, h = trans - sill - .05, cy = (sill + trans) / 2
      k.card(G, cx, cy, cz, w, h, pane(kind), t + Math.PI)
      k.card(G, cx + .004, cy, cz + .004, w, h, pane(4), t)
      for (const e of [-1, 1]) {
        k.bar(I, cx, cy + e * h / 2, cz, w, .03, .03, s.frame, [0, t, 0])
        k.bar(I, cx + e * Math.cos(t) * w / 2, cy, cz - e * Math.sin(t) * w / 2, .03, h, .03, s.frame, [0, t, 0])
      }
      k.strut(I, [hx + .1, sill + .06, zf], [hx + Math.cos(t) * w * .7, sill + .05, zf - Math.sin(t) * w * .7], .012, .006, '#3a3630')
      k.card(G, x, cy, zf + .09, wide - .03, h, pane(5), Math.PI, '#5a5348')
    } else {
      k.card(G, x, (sill + trans) / 2, zf + .012, wide - .03, trans - sill - .03, pane(kind), Math.PI, ['#ffffff', '#b0b0b0'])
      k.bar(I, x, sill + (trans - sill) * .5, zf, wide - .04, .02, .04, s.frame)
    }
  }
}

// An iron cage hung on the wall over the window: angle frame, flat uprights, plank floor, sometimes a tin roof.
export function cage(k: Kit, y: number, c: Cage, seed: number) {
  const I = iron(), M = matte(), r = random(seed * 61 + 3)
  const zf = -c.depth, w = c.x1 - c.x0, mid = (c.x0 + c.x1) / 2, yb = y + c.low, yt = y + c.high, tall = yt - yb, L = .034
  for (const yy of [yb, yt]) {
    k.bar(I, mid, yy, zf, w + L, L, L, c.tint)
    for (const x of [c.x0, c.x1]) k.bar(I, x, yy, zf / 2, L, L, c.depth, c.tint)
  }
  for (const x of [c.x0, c.x1]) k.bar(I, x, (yb + yt) / 2, zf, L, tall, L, c.tint)
  // Flat rails, then flat uprights a hand apart on the front and both ends.
  const rails = [.3, .62].map(t => yb + tall * t)
  for (const yy of rails) {
    k.bar(I, mid, yy, zf - .004, w, .028, .008, c.tint)
    for (const x of [c.x0, c.x1]) k.bar(I, x, yy, zf / 2, .008, .028, c.depth, c.tint)
  }
  const n = Math.round(w / .108)
  for (let i = 1; i < n; i++) k.bar(I, c.x0 + i * w / n, (yb + yt) / 2, zf + .006, .014, tall, .008, c.tint)
  const m = Math.round(c.depth / .11)
  for (let i = 1; i < m; i++) for (const x of [c.x0, c.x1]) k.bar(I, x, (yb + yt) / 2, -i * c.depth / m, .008, tall, .014, c.tint)
  // Crossed flats in the lower panel of the better cages.
  if (c.cross) {
    const cells = Math.round(w / .42), cw = w / cells
    for (let i = 0; i < cells; i++) for (const e of [-1, 1]) {
      const x0 = c.x0 + i * cw
      k.strut(I, [x0 + (e > 0 ? 0 : cw), yb, zf - .01], [x0 + (e > 0 ? cw : 0), rails[0], zf - .01], .02, .006, c.tint)
    }
  }
  // Floor of planks on two bearers let into the wall, and brackets under it.
  k.block(M, mid, yb + .03, zf / 2, w - .02, .026, c.depth - .03, '#6f6657', [.5, .5])
  // What the street sees from below: angle-iron bearers under the planks from the wall to the front frame,
  // the dark gaps between the planks, and soot and damp gathered toward the wall.
  const bearers = Math.max(3, Math.round(w / .55))
  for (let i = 0; i <= bearers; i++) {
    const x = c.x0 + .05 + i * (w - .1) / bearers
    k.bar(I, x, yb + .004, zf / 2, .034, .026, c.depth - .02, c.tint)
    k.bar(I, x + .014, yb - .012, zf / 2, .006, .03, c.depth - .02, c.tint)
  }
  const planks = Math.round((c.depth - .03) / .13)
  for (let i = 1; i < planks; i++) k.bar(M, mid, yb + .0165, -i * (c.depth - .03) / planks - .015 + (r() - .5) * .01, w - .03, .004, .007 + r() * .006, '#1f1b16')
  k.bar(M, mid, yb + .0155, -.05, w - .03, .003, .1, '#3d362c')
  for (const x of [c.x0 + .12, c.x1 - .12]) k.strut(I, [x, yb - .3, 0], [x, yb - .01, zf + .06], .03, .03, c.tint)
  if (c.boarded) {
    // Part of the front closed with sheet, wired on from inside.
    const bw = w * c.boarded, left = r() < .5
    k.solid(sheet(), corrugated(bw, tall * .62).rotateX(Math.PI / 2).translate(left ? c.x0 + bw / 2 + .02 : c.x1 - bw / 2 - .02, yb + tall * .33, zf + .03), ['#8f9388', '#7e8a92', '#9c8a74'][seed % 3])
  }
  if (c.roof) {
    const fall = .16
    k.solid(sheet(), corrugated(w + .16, c.depth + .2).rotateX(-fall).translate(mid, yt + .1, zf / 2 - .06), '#9a9c96')
    k.bar(I, mid, yt + .07 + Math.sin(fall) * (c.depth / 2 + .1), -.02, w, .03, .03, c.tint)
  }
}

// A window cooler set in the opening: steel case, louvred face, a drain hose, a bracket under it.
export function cooler(k: Kit, x: number, y: number, seed: number, wall = 0) {
  const M = matte(), I = iron(), body = ['#b9b5a6', '#a9ada6', '#c2b9a0'][seed % 3], zf = wall - .34
  k.block(M, x, y, zf + .22, .62, .4, .44, [new T.Color(body).multiplyScalar(.8).getStyle(), body], [.6, .6])
  k.block(M, x, y + .206, zf + .21, .66, .012, .47, '#8d897c')
  // The grille: a dark opening with slanted louvres standing in it, inside a raised surround.
  k.block(M, x + .09, y + .0, zf - .001, .42, .34, .006, '#24231f')
  for (let i = 0; i < 9; i++) k.bar(I, x + .09, y - .15 + i * .037, zf - .012, .4, .006, .028, '#5c5a52', [.6, 0, 0])
  for (const e of [-1, 1]) k.bar(M, x + .09 + e * .212, y, zf - .012, .014, .35, .026, body)
  for (const e of [-1, 1]) k.bar(M, x + .09, y + e * .172, zf - .012, .438, .014, .026, body)
  // The control panel: a darker plate with two knobs and a maker's strip.
  k.bar(M, x - .22, y, zf - .003, .13, .3, .008, '#6d6a60')
  for (const dy of [.07, -.02]) k.solid(M, new T.CylinderGeometry(.022, .026, .022, 10).rotateX(Math.PI / 2).translate(x - .22, y + dy, zf - .016), '#2c2b28')
  k.bar(I, x - .22, y - .11, zf - .008, .09, .018, .003, '#b9b6a8')
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) k.bar(I, x + e * .312, y + .1 - i * .04, zf + .12, .006, .014, .16, '#55524a')
  for (const e of [-1, 1]) { k.strut(I, [x + e * .24, y - .42, wall - .02], [x + e * .24, y - .215, zf + .1], .022, .022, '#5d4a3a'); k.bar(I, x + e * .24, y - .215, zf + .2, .022, .022, .4, '#5d4a3a') }
  k.pipe(M, [[x - .2, y - .2, zf + .1], [x - .2, y - .32, zf + .08], [x - .24, y - .9, wall - .02]], .009, '#b7b39f', 5)
}

// A leaf: a pointed blade bent along its length and creased down the middle, its tip drooping.
// It lies along +z from its stalk at the origin.
function leafBlade(size: number, droop: number) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], steps = 3
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, half = size * .3 * Math.sin(Math.PI * Math.min(1, t * .92 + .06)) ** .8, y = -droop * size * t * t
    // Three points across: the two edges lifted a little above the midrib.
    for (const e of [-1, 0, 1]) { pos.push(e * half, y + Math.abs(e) * half * .35, size * t); uv.push(.5 + e * .5, t) }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < 2; j++) { const p = i * 3 + j, q = p + 3; index.push(p, p + 1, q, p + 1, q + 1, q) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals()
  return geo
}

// A plant in a tin or a pot: a few stems arching out of the soil, leaves set along them in turn, larger and
// darker low down, small and pale at the tips. The tin has a rolled rim and the soil lies below it.
export function plant(k: Kit, x: number, y: number, z: number, seed: number) {
  const M = matte(), C = cloth(), r = random(seed * 17 + 5), tin = r() < .5, high = .2 + r() * .22
  k.drum(M, x, y + .09, z, .085, tin ? .085 : .06, .18, tin ? ['#8a8d88', '#a4564a', '#5d7f96'][seed % 3] : '#9a5c3e', 12, true)
  k.solid(M, new T.CylinderGeometry(.08, tin ? .08 : .056, .17, 12, 1, true).scale(-1, 1, 1).translate(x, y + .092, z), '#4a4038')
  k.solid(M, new T.TorusGeometry(.086, .006, 5, 12).rotateX(Math.PI / 2).translate(x, y + .18, z), tin ? '#9a9c96' : '#a8684a')
  k.drum(M, x, y + .158, z, .08, .08, .006, '#3a2f24', 12)
  const leaf = new T.Object3D(), stems = 4 + Math.floor(r() * 3)
  for (let s = 0; s < stems; s++) {
    const turn = s / stems * 6.283 + r() * .8, lean = .12 + r() * .5, long = (high + .12) * (.7 + r() * .5), path: XYZ[] = []
    const at = (t: number): XYZ => [x + Math.cos(turn) * (.03 + Math.sin(t * 1.3) * lean * long), y + .16 + t * long * Math.cos(lean * t * .9), z + Math.sin(turn) * (.03 + Math.sin(t * 1.3) * lean * long)]
    for (let i = 0; i <= 3; i++) path.push(at(i / 3))
    for (let i = 0; i < 3; i++) k.strut(M, path[i], path[i + 1], .007, .007, i ? '#5a6a38' : '#4a4a2c')
    const leaves = 5 + Math.floor(r() * 3)
    for (let i = 0; i < leaves; i++) {
      const t = .18 + .82 * (i + r() * .4) / leaves, size = (.11 - .05 * t) * (.8 + r() * .5), p = at(t)
      leaf.position.set(...p)
      // Leaves stand out from the stem to alternate sides and tip downward with their weight.
      leaf.rotation.set(.1 + r() * .5, -turn + Math.PI / 2 + (i % 2 ? 1 : -1) * (1 + r() * .7), (r() - .5) * .5, 'YXZ')
      leaf.updateMatrix()
      const shade = ['#3f5a34', '#4c6a38', '#566f2e', '#5d7a3c', '#6c8344'][Math.min(4, Math.floor(t * 4 + r() * 1.5))]
      k.solid(C, leafBlade(size, .25 + r() * .5).applyMatrix4(leaf.matrix), [new T.Color(shade).multiplyScalar(.8).getStyle(), shade])
    }
  }
}

// What people keep in a cage: cartons, a bucket, a basin on edge, tins, a bird cage hung from the top.
export function clutter(k: Kit, y: number, c: Cage, seed: number) {
  const M = matte(), I = iron(), r = random(seed * 43 + 9), floor = y + c.low + .045, z = -c.depth / 2
  for (let x = c.x0 + .2; x < c.x1 - .3; x += .3 + r() * .5) {
    const kind = Math.floor(r() * 5)
    if (kind === 0) {
      const w = .26 + r() * .16, h = .2 + r() * .16
      k.block(M, x, floor + h / 2, z - .02, w, h, .26, ['#a98a5c', '#b59a6a', '#8f7a56'][seed % 3], [.5, .5])
      if (r() < .5) k.block(M, x + .02, floor + h + .09, z - .01, w * .8, .18, .22, '#a08660', [.5, .5])
    } else if (kind === 1) k.drum(M, x, floor + .13, z - .04, .13, .1, .26, ['#a43a2e', '#3f6f9a', '#d9c9a0'][Math.floor(r() * 3)], 12, true)
    else if (kind === 2) k.solid(M, new T.CylinderGeometry(.2, .16, .07, 14).rotateX(Math.PI / 2 - .25).translate(x, floor + .19, z + .1), ['#c9cdd0', '#6f9a86', '#b8452e'][Math.floor(r() * 3)])
    else if (kind === 3) for (let i = 0; i < 3; i++) k.drum(I, x + i * .11, floor + .1, z - .08 + (i % 2) * .09, .05, .05, .2, ['#9a9d98', '#b9a35a', '#7c8f6a'][i], 8)
    else {
      // A song bird's cage of split bamboo on a hook.
      const top = y + c.high - .1, bz = -c.depth + .16
      k.drum(M, x, top - .32, bz, .1, .1, .012, '#8a6a40', 10)
      k.drum(M, x, top - .1, bz, .03, .1, .08, '#8a6a40', 10, true)
      for (let i = 0; i < 10; i++) k.bar(M, x + Math.cos(i * .628) * .1, top - .22, bz + Math.sin(i * .628) * .1, .004, .2, .004, '#a8884e')
      k.bar(I, x, top - .03, bz, .004, .08, .004, '#3a3630')
    }
  }
}

const garments = ['#e8e4d8', '#d9dde2', '#7d93ad', '#c98f92', '#e6d9a8', '#4e5f7c', '#b9c7a6', '#f0eee6', '#a65348', '#8d8a84']
// Washing on bamboo: along the cage front, or on poles pushed straight out over the street.
export function washing(k: Kit, y: number, c: Cage, how: 'out' | 'along', seed: number) {
  const M = matte(), C = cloth(), r = random(seed * 29 + 11), bamboo = '#b59a5e', zf = -c.depth
  if (how === 'along') {
    const yy = y + c.high - .16, z = zf - .07
    k.pipe(M, [[c.x0 - .1, yy, z], [c.x1 + .12, yy + .02, z]], .016, bamboo, 6)
    for (let x = c.x0 + .08; x < c.x1 - .3;) {
      const w = .3 + r() * .32, h = .42 + r() * .5
      k.solid(C, drape(w, h, 1.5 + r() * 2, .025, seed + x).translate(x + w / 2, yy - .014, z - .012), garments[Math.floor(r() * garments.length)])
      x += w + .04 + r() * .2
    }
    return
  }
  for (const t of [.22, .7]) {
    const x = c.x0 + (c.x1 - c.x0) * (t + r() * .1), yy = y + c.high - .22 - r() * .2, end = -1.18
    k.pipe(M, [[x, yy + .05, -.05], [x, yy, end]], .017, bamboo, 6)
    for (let z = zf - .1; z > end + .25;) {
      const w = .22 + r() * .2, h = .45 + r() * .45
      k.solid(C, drape(w, h, 1 + r() * 2, .03, seed + z).rotateY(Math.PI / 2).translate(x + .012, yy - .012 + (z + .05) * .04, z - w / 2), garments[Math.floor(r() * garments.length)])
      z -= w + .03 + r() * .08
    }
  }
}

// An open balcony behind the wall line: a parapet or rail at the front, a back wall with a door and a window.
export function recess(k: Kit, y: number, s: Storey, seed: number) {
  const R = render(), M = matte(), I = iron(), G = glazing(), deep = 1.05, pier = .2, shift = rise(seed * .37 % 1), p = s.recess!
  for (const x of [pier / 2, W - pier / 2]) k.block(R, x, y + H / 2, deep / 2, pier, H, deep, s.wall, TILE, shift)
  k.block(R, W / 2, y + H - .19, .11, W - pier * 2, .38, .22, s.wall, TILE, shift)
  k.block(M, W / 2, y - .02, -.03, W - .004, .15, .1, '#8e897c', [.9, .9])
  k.block(M, W / 2, y + .035, deep / 2, W - pier * 2, .07, deep, '#77736a', [.7, .7])
  k.block(R, W / 2, y + H - .03, deep / 2 + .11, W - pier * 2, .06, deep - .22, '#77736a', TILE, shift)
  // Back wall: a door at one end, a window beside it.
  const back = deep + .1, door = seed % 2 ? pier + .12 : W - pier - .92
  k.block(R, W / 2, y + H / 2, back, W - pier * 2, H, .2, [shade(s.wall, .78), shade(s.wall, .5)], TILE, [shift[0] + .4, shift[1]])
  // The inner faces of the piers fall into the same shade.
  for (const e of [-1, 1]) k.block(R, W / 2 + e * (W / 2 - pier - .004), y + H / 2, deep / 2 + .06, .006, H - .1, deep - .1, [shade(s.wall, .8), shade(s.wall, .55)], TILE, shift)
  k.block(M, door + .4, y + 1.06, back - .104, .8, 1.98, .012, '#4a4238', [.5, .5])
  k.card(G, door + .4, y + 1.5, back - .112, .6, .9, pane(seed + 1))
  for (const e of [0, .8]) k.bar(I, door + e, y + 1.06, back - .11, .05, 2.02, .03, s.frame)
  k.bar(I, door + .4, y + 2.07, back - .11, .85, .05, .03, s.frame)
  k.bar(I, door + .4, y + .98, back - .112, .8, .1, .02, s.frame)
  const wx = seed % 2 ? W - pier - .85 : pier + .85
  k.card(G, wx, y + 1.55, back - .104, 1.2, 1.0, pane(seed + 4))
  for (const e of [-.6, 0, .6]) k.bar(I, wx + e, y + 1.55, back - .108, .04, 1.04, .03, s.frame)
  for (const e of [-.5, .5]) k.bar(I, wx, y + 1.55 + e, back - .108, 1.24, .04, .03, s.frame)
  if (p.parapet) {
    k.block(R, W / 2, y + p.parapet / 2 + .05, .06, W - pier * 2, p.parapet, .12, s.wall, TILE, shift)
    k.block(M, W / 2, y + p.parapet + .075, .05, W - pier * 2 + .04, .05, .17, '#9c968a', [.9, .9])
  }
  if (p.rail) {
    const top = y + 1.02
    k.bar(I, W / 2, top, .05, W - pier * 2, .035, .035, p.rail)
    for (let x = pier + .12; x < W - pier - .05; x += .12) k.bar(I, x, (y + p.parapet + .1 + top) / 2, .05, .014, top - y - p.parapet - .1, .014, p.rail)
  }
}

// The solid of the building behind the front, and the roof edge: parapet, tin hut, tank and aerials.
export function body(k: Kit, storeys: number, tint: string, seed: number, shopDeep: number, front = .28) {
  const R = render(), M = matte(), I = iron(), top = GROUND + (storeys - 1) * H, r = random(seed * 71 + 2)
  k.block(R, W / 2, (GROUND + top) / 2, (8 + front) / 2, W, top - GROUND, 8 - front, tint, TILE, rise())
  k.block(R, W / 2, GROUND / 2, (8 + shopDeep) / 2, W, GROUND, 8 - shopDeep, tint, TILE, rise())
  // Roof: bitumen, a parapet with a coping, the edge stained where water stands.
  k.block(M, W / 2, top + .03, 4, W - .3, .06, 7.7, '#4b4942', [1.2, 1.2])
  for (const [x, z, w, d] of [[W / 2, .075, W, .15], [W / 2, 7.925, W, .15], [.075, 4, .15, 7.7], [W - .075, 4, .15, 7.7]]) {
    k.block(R, x, top + .45, z, w, .9, d, tint, TILE, rise(.3))
    k.block(M, x, top + .925, z, w + .05, .05, d + .05, '#8b867a', [.9, .9])
  }
  // A tin hut, as nearly every roof here carried.
  const hx = .9 + r() * .5, hz = 2.2, hw = 1.5, hd = 2.2, hh = 2.0
  k.block(M, hx, top + hh / 2, hz, hw, hh, hd, ['#7d8f8a', '#8c8272', '#6f7f96'][seed % 3], [.5, .9])
  k.solid(sheet(), corrugated(hw + .2, hd + .3).rotateX(-.1).translate(hx, top + hh + .1, hz - .05), '#8e8f88')
  // Round riveted water tank on a frame.
  const tx = W - .75, tz = 1.3
  k.drum(I, tx, top + 1.25, tz, .52, .52, 1.1, '#8a8d86', 18)
  k.drum(I, tx, top + 1.82, tz, .54, .54, .04, '#6e6a60', 18)
  for (const ex of [-.36, .36]) for (const ez of [-.36, .36]) k.bar(I, tx + ex, top + .35, tz + ez, .05, .7, .05, '#6a4a36')
  k.pipe(I, [[tx - .5, top + .8, tz], [tx - .75, top + .8, tz], [tx - .75, top + .1, tz], [tx - .75, top + .1, .2]], .02, '#77756c', 6)
  // Fishbone television aerials on long poles, all turned the same way.
  for (let i = 0; i < 3; i++) {
    const ax = .35 + i * 1.1 + r() * .3, az = .5 + r() * 2.6, high = 2.6 + r() * 2.2, ay = top + high
    k.bar(I, ax, top + high / 2, az, .03, high, .03, '#8b8880')
    k.bar(I, ax, ay - .1, az, 1.3, .018, .018, '#a9a8a0', [0, .5, 0])
    for (let e = 0; e < 7; e++) {
      const t = -.6 + e * .2
      k.bar(I, ax + Math.cos(.5) * t, ay - .1, az - Math.sin(.5) * t, .008, .008, .62 - e * .05, '#b4b3aa', [0, .5, 0])
    }
    k.strut(I, [ax, top + high * .6, az], [ax + .7, top + .9, az + .9], .006, .006, '#55524c')
  }
  return top
}

// Pipes down the front: a cast iron soil stack with collars and a bundle of small water pipes, as on every front here.
export function stacks(k: Kit, top: number, x: number, waterX: number, foot = GROUND + .25) {
  const I = iron(), M = matte()
  k.pipe(I, [[x, top + .3, -.085], [x, foot, -.085], [x, foot - .25, .1]], .052, '#5a5048', 10)
  for (let y = foot + .6; y < top; y += H) {
    k.drum(I, x, y, -.085, .064, .064, .09, '#4c4238', 10)
    k.bar(I, x, y + .12, -.04, .16, .025, .09, '#5c4a3a')
  }
  ;[0, 1, 2].forEach(i => {
    const px = waterX + i * .045, z = -.03 - (i % 2) * .012
    k.pipe(i === 1 ? M : I, [[px, top - .4 - i * H, z], [px, foot + .1 + i * .2, z], [px, foot + .1 + i * .2, .08]], .014, ['#8b8d88', '#b5b09c', '#6e6258'][i], 6)
  })
  for (let y = foot + 1.2; y < top - 1; y += H) k.bar(I, waterX + .045, y, -.03, .16, .02, .05, '#55483c')
  // A waste pipe from each floor's sink runs across to the stack, and each flat's cable drops to the next.
  const toStack = x > W / 2 ? -1 : 1
  for (let y = GROUND + .55, i = 0; y < top - 1; y += H, i++) {
    if (i % 3 !== 1) k.pipe(I, [[x + toStack * .26, y + .12, .02], [x + toStack * .26, y + .12, -.06], [x + toStack * .1, y, -.06], [x, y, -.07]], .024, '#6a5a4c', 6)
    const cx = waterX + .2 + (i % 3) * .03
    k.bar(M, cx, y + H / 2 - .3, -.012, .009, H * (.5 + (i % 4) * .12), .009, '#22201c', [0, 0, (i % 2 ? .012 : -.01)])
  }
}
