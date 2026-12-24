import * as T from 'three'
import { zone } from '../plan'
import { Bins, rectUV, seeded, type V3 } from './lot-5-kit'
import { GLASS, HARD, RENDER_TILE, STAIN, surfaces, type Surfaces } from './lot-5-surfaces'
import { aerialMast, branch, cable, cableDrop, cooler, plant, shade, stack, stain, steelWindow, tinSheet, wallFront, washPole, washRack, waterPipes, WALL_THICK, type Opening } from './lot-5-parts'
import { GROUND, riceShop } from './lot-6-shop'

// Lot 6: an 11 storey tenement (ground floor and 10 above) whose every upper floor has a cantilevered balcony with
// a green painted iron railing. Washing hangs on bamboo poles outside the rails and pushed out over them.
// Sources: balconies with rails, pole washing and plants are plain in Greg Girard's 1987 view of this road
// (public/references/study-5.jpg). The rail pattern, colours, door and window layout and all clutter are invented.
const STOREYS = 11, DEPTH = 8
const BALCONY = { x0: .12, x1: 2.98, out: .8, rail: 1.02 }
const GREENS = ['#3f6f52', '#4c7a5c', '#5e866c', '#44705e', '#587a54']

// Upright bars of every railing, drawn as one instanced mesh: [x, y of the foot, z, height, colour].
type Bar = [number, number, number, number, string]

export function build() {
  const g = new T.Group(), b = new Bins(6), s = surfaces(), wide = zone.lotWidth, r = seeded(606), bars: Bar[] = []
  const top = GROUND + (STOREYS - 1) * zone.storey
  riceShop(b, s, wide, '#b3aa8e')
  for (let floor = 1; floor < STOREYS; floor++) storey(b, s, floor, wide, r, bars)
  services(b, s, wide, top)
  roof(b, s, wide, top)
  b.slab(s.render, .004, wide - .004, GROUND, top, WALL_THICK, DEPTH, RENDER_TILE, '#9a9886')
  b.slab(s.render, .004, wide - .004, 0, GROUND, 4.5, DEPTH, RENDER_TILE, '#8f8c7c')
  for (const [x, turn] of [[0, 1], [wide, -1]] as const) for (let i = 0; i < 6; i++) {
    b.card(s.stain, STAIN.streak[i % 4], [x, top - 2.7 - (i % 3) * .5, .9 + i * 1.3], 1.5, 5.2 + (i % 3), '#ffffff', [0, turn * Math.PI / 2, 0])
    b.card(s.stain, i % 2 ? STAIN.damp : STAIN.patch, [x, top - 2 - i * 2.9, 1.4 + (i * 2.3) % 6], 1.6 + (i % 3) * .6, 1.4 + (i % 2), i % 2 ? '#ffffff' : '#b9b5a4', [0, turn * Math.PI / 2, 0])
  }
  b.into(g, 'lot-6')
  g.add(balusters(bars, s))
  return g
}

// One upper storey: the wall with a door and a window, the balcony slab and rail, and the household's things.
function storey(b: Bins, s: Surfaces, floor: number, wide: number, r: () => number, bars: Bar[]) {
  const y = GROUND + (floor - 1) * zone.storey, flip = floor % 3 === 1
  const wall = floor < 4 ? shade('#c4b998', .9 + r() * .12) : floor === 6 ? '#c7a79a' : shade('#a9b8b0', .9 + r() * .12)
  const green = GREENS[Math.floor(r() * GREENS.length)], frame = floor < 4 ? '#6f7a6a' : '#7c8a84'
  const at = (x: number) => flip ? wide - x : x, span = (a: number, c: number) => flip ? [wide - c, wide - a] : [a, c]
  // Three ways the flats were built or altered, so no two neighbouring floors match: a door and a wide window; a
  // pair of doors and a small high window; a door and two odd windows, one a bathroom light of wired glass.
  const layout = [0, 1, 0, 2, 1, 0, 2, 0, 1, 2][(floor - 1) % 10], glass = Object.values(GLASS), pick = () => glass[Math.floor(r() * 16)]
  const opening = (a: number, c: number, y0: number, y1: number): Opening => { const [x0, x1] = span(a, c); return { x0, x1, y0: y + y0, y1: y + y1 } }
  const door = layout === 1 ? opening(.3, 1.52, .03, 2.1) : opening(.34, 1.1, .03, 2.1)
  const windows: [Opening, number, typeof GLASS.dark][] = layout === 0 ? [[opening(1.52, 2.72, .95, 2.1), 3, pick()]]
    : layout === 1 ? [[opening(1.98, 2.74, 1.3, 2.1), 2, pick()]]
    : [[opening(1.46, 2.06, 1.02, 2.1), 1, pick()], [opening(2.3, 2.76, 1.5, 2.1), 1, GLASS.wired]]
  wallFront(b, s, 0, wide, y, y + zone.storey, [door, ...windows.map(([w]) => w)], wall)
  windows.forEach(([w, lights, pane], i) => steelWindow(b, s, { ...w, lights, frame, glass: pane, open: lights > 1 && r() < .5 ? Math.floor(r() * lights) : undefined, swing: .5 + r() * .7, seed: floor * 3 + i }, wall))
  if (layout === 1) {
    // Two leaves meeting in the middle; one usually stands open.
    const mid = (door.x0 + door.x1) / 2, open = r() < .6
    balconyDoor(b, s, { ...door, x1: mid }, frame, open && !flip, false)
    balconyDoor(b, s, { ...door, x0: mid }, frame, open && flip, true)
  } else balconyDoor(b, s, door, frame, r() < .45, flip)
  // The slab: a cantilever 0.8 m out, its soffit dark, its edge stained, a low kerb round the floor.
  const { x0, x1, out } = BALCONY
  b.slab(s.render, x0, x1, y - .12, y - .004, -out, 0, RENDER_TILE, shade(wall, .86))
  b.slab(s.render, x0 + .004, x1 - .004, y - .128, y - .12, -out + .004, 0, RENDER_TILE, shade(wall, .45))
  b.slab(s.render, x0, x1, y - .004, y + .05, -out, -out + .06, RENDER_TILE, shade(wall, .8))
  for (const x of [x0, x1 - .06]) b.slab(s.render, x, x + .06, y - .004, y + .05, -out + .06, 0, RENDER_TILE, shade(wall, .8))
  stain(b, s, STAIN.tide, x0 + .9 + r() * 1.1, y + .05, 1.7, .17, '#ffffff', -out - .004)
  stain(b, s, STAIN.streak[floor % 4], x0 + .3 + r() * 2.2, y + .05, .4, .17, '#ffffff', -out - .005)
  // Shade on the wall under the slab above, and the damp that creeps down from it.
  b.card(s.stain, STAIN.shade, [wide / 2, y + zone.storey - .12 - .35, -.004], wide, .7)
  if (r() < .6) stain(b, s, STAIN.damp, r() * wide, y + 2.4, 1.3, .9)
  stain(b, s, STAIN.foot, wide / 2, y + .4, wide, .4)
  railing(b, s, y, green, bars, floor % 4 === 2)
  household(b, s, floor, y, r, at, green)
}

// A steel balcony door: sheet below, six panes above. Open, it stands back into the room.
function balconyDoor(b: Bins, s: Surfaces, d: Opening, tint: string, open: boolean, hingeHigh: boolean) {
  const z = .09, wide = d.x1 - d.x0, high = d.y1 - d.y0, mid = (d.x0 + d.x1) / 2
  for (const x of [d.x0 + .02, d.x1 - .02]) b.box(s.hard, [x, d.y0 + high / 2, z], [.04, high, .05], HARD.paint, tint)
  b.box(s.hard, [mid, d.y1 - .02, z], [wide, .04, .05], HARD.paint, tint)
  b.slab(s.hard, d.x0, d.x1, d.y0 - .03, d.y0 + .01, -.02, WALL_THICK, HARD.concrete, '#a9a698')
  b.card(s.glass, GLASS.dark2, [mid, d.y0 + high / 2, WALL_THICK - .01], wide, high, open ? '#3a3a36' : '#8a8a84')
  b.card(s.stain, STAIN.shade, [mid, d.y1 - .13, z - .03], wide, .26)
  const leaf = wide - .08, angle = open ? 1.25 : 0, side = hingeHigh ? -1 : 1, hinge = hingeHigh ? d.x1 - .04 : d.x0 + .04
  const place = (along: number, py: number): V3 => [hinge + side * Math.cos(angle) * along, py, z + Math.sin(angle) * along]
  const turn = -side * angle
  const part = (along: number, py: number, sx: number, sy: number, skin = HARD.paint) => b.box(s.hard, place(along, py), [sx, sy, .028], skin, tint, [0, turn, 0])
  const y0 = d.y0 + .012, h = high - .06
  part(leaf / 2, y0 + h * .21, leaf, h * .42)
  part(.025, y0 + h * .71, .05, h * .58); part(leaf - .025, y0 + h * .71, .05, h * .58); part(leaf / 2, y0 + h - .025, leaf, .05)
  part(leaf / 2, y0 + h * .71, .018, h * .58)
  for (const t of [.56, .72, .86]) part(leaf / 2, y0 + h * t, leaf, .018)
  b.plate(s.glass, GLASS.net, place(leaf / 2, y0 + h * .7), [leaf - .06, h * .56, .004], '#ffffff', [0, turn, 0], true)
  b.box(s.hard, place(leaf - .06, y0 + h * .46), [.02, .11, .05], HARD.brass, '#8a7a56', [0, turn, 0])
}

// The railing on three sides: square posts, a top rail, a band of crossed flats under it, upright bars below.
// On some floors the tenant has carried bars on up to the slab above.
function railing(b: Bins, s: Surfaces, y: number, green: string, bars: Bar[], caged: boolean) {
  const { x0, x1, out, rail } = BALCONY, zf = -out + .03, band = y + rail - .24, foot = y + .13
  const iron = (ax: number, bx: number, ay: number, by: number, az: number, bz: number, rusty = false) => b.slab(s.hard, ax, bx, ay, by, az, bz, rusty ? HARD.rust : HARD.paint, green)
  const posts = [x0 + .03, x0 + .03 + (x1 - x0 - .06) / 3, x0 + .03 + (x1 - x0 - .06) * 2 / 3, x1 - .03]
  for (const x of posts) iron(x - .02, x + .02, y + .05, y + rail, zf - .02, zf + .02)
  for (const [ry, thick, deep] of [[y + rail, .03, .05], [band, .016, .03], [foot, .016, .03]]) {
    iron(x0 + .01, x1 - .01, ry - thick / 2, ry + thick / 2, zf - deep / 2, zf + deep / 2, ry === foot)
    for (const x of [x0 + .03, x1 - .03]) iron(x - deep / 2, x + deep / 2, ry - thick / 2, ry + thick / 2, zf, -.01, ry === foot)
  }
  // Crossed flats between band and top rail.
  const panes = 11, pitch = (x1 - x0 - .06) / panes
  for (let i = 0; i < panes; i++) for (const lean of [-1, 1]) {
    const cx = x0 + .03 + (i + .5) * pitch, long = Math.hypot(pitch, .21)
    b.box(s.hard, [cx, band + .115, zf + lean * .004], [.014, long, .005], HARD.paint, green, [0, 0, lean * Math.atan2(pitch, .21)])
  }
  // Upright bars along the front and down both sides.
  const count = Math.round((x1 - x0 - .06) / .105)
  for (let i = 1; i < count; i++) bars.push([x0 + .03 + (x1 - x0 - .06) * i / count, foot, zf, band - foot, green])
  for (const x of [x0 + .03, x1 - .03]) for (let z = zf + .11; z < -.05; z += .11) bars.push([x, foot, z, band - foot, green])
  if (!caged) return
  const head = y + zone.storey - .13
  for (let i = 0; i <= count; i += 1) bars.push([x0 + .03 + (x1 - x0 - .06) * i / count, y + rail, zf, head - y - rail, shade(green, .8)])
  iron(x0 + .01, x1 - .01, head - .5, head - .484, zf - .012, zf + .012, true)
  iron(x0 + .01, x1 - .01, head - .02, head, zf - .015, zf + .015)
}

// All the upright bars as one instanced box, tinted a railing at a time.
function balusters(bars: Bar[], s: Surfaces) {
  const geo = new T.BoxGeometry(.013, 1, .013), uv = geo.attributes.uv, white = new Float32Array(geo.attributes.position.count * 3).fill(1)
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...rectUV(HARD.paint, .1 + uv.getX(i) * .06, .05 + uv.getY(i) * .9))
  geo.setAttribute('color', new T.BufferAttribute(white, 3))
  const mesh = new T.InstancedMesh(geo, s.hard, bars.length), m = new T.Matrix4(), tint = new T.Color()
  bars.forEach(([x, y, z, high, colour], i) => {
    mesh.setMatrixAt(i, m.makeScale(1, high, 1).setPosition(x, y + high / 2, z))
    mesh.setColorAt(i, tint.set(colour))
  })
  mesh.name = 'lot-6-balusters'
  return mesh
}

// What a family keeps on its balcony. Every floor differs; all of it is invented.
function household(b: Bins, s: Surfaces, floor: number, y: number, r: () => number, at: (x: number) => number, green: string) {
  const { x0, x1, out, rail } = BALCONY, zf = -out + .03
  // Washing: a rack of poles outside the rail on most floors, a pole or two pushed out over it on others.
  const pick = r()
  if (pick < .62) washRack(b, s, x0 + .2 + r() * .3, x1 - .2 - r() * .5, y + rail + .02, .34, floor * 11, 2, zf)
  if (pick > .45) for (let i = 0; i < 1 + Math.floor(r() * 2); i++) washPole(b, s, [x0 + .5 + r() * 2, y + rail + .03, -.25], .88, 'out', floor * 13 + i, 3)
  // A pole laid across the corner inside, under the slab, with the day's smalls.
  if (r() < .5) washPole(b, s, [x0 + .15, y + 2.25, -.5], x1 - x0 - .3, 'along', floor * 17, 4)
  // Plants along the kerb.
  const pots = 1 + Math.floor(r() * 4)
  for (let i = 0; i < pots; i++) plant(b, s, [x0 + .2 + r() * (x1 - x0 - .4), y + .05, -out + .1 + r() * .04], 1 + r() * .9, floor * 19 + i)
  // A red plastic bucket, a stool, a stack of cartons, a mop against the wall: some of these.
  if (r() < .7) b.lathe(s.hard, [[0, 0], [.11, 0], [.14, .26], [.145, .27], [.13, .27], [.1, .02]], HARD.paint, ['#b3423a', '#3f6a9e', '#c9c9bd'][floor % 3], [at(1.3) + (r() - .5) * .2, y, -.25], 12)
  if (r() < .6) b.lathe(s.hard, [[0, .3], [.14, .3], [.145, .28], [.03, .27], [.03, .02], [.12, 0]], HARD.wood, '#7a6448', [at(2.9) - (at(2.9) > 1.5 ? .25 : -.25), y, -.3], 10)
  if (r() < .55) for (let i = 0; i < 2 + Math.floor(r() * 2); i++) b.box(s.hard, [at(.2) + (at(.2) > 1.5 ? -.12 : .12), y + .14 + i * .27, -.45], [.4, .26, .32], HARD.wood, ['#b99a6a', '#a98a5c', '#c2a878'][i % 3], [0, (r() - .5) * .3, 0])
  if (r() < .5) {
    const mx = at(1.25)
    b.rod(s.hard, [mx, y + .02, -.14], [mx + .05, y + 1.3, -.03], .012, HARD.bamboo, '#ffffff', 6, true)
    b.lathe(s.hard, [[0, 0], [.07, 0], [.05, .16], [.015, .2]], HARD.tarp, '#b9b5a4', [mx, y + .01, -.15], 8)
  }
  // A bird cage hung from the slab above.
  if (r() < .35) {
    const cx = x0 + .5 + r() * 1.8, cy = y + 1.75, cz = -out + .22
    b.lathe(s.hard, [[.11, 0], [.115, .012], [0, .012]], HARD.wood, '#6a4a2c', [cx, cy, cz], 12)
    b.lathe(s.hard, [[.11, .24], [.07, .31], [0, .34]], HARD.mesh, '#c9b88a', [cx, cy, cz], 12)
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.rod(s.hard, [cx + Math.cos(a) * .11, cy, cz + Math.sin(a) * .11], [cx + Math.cos(a) * .11, cy + .24, cz + Math.sin(a) * .11], .0018, HARD.bamboo, '#c9b88a', 3) }
    b.rod(s.hard, [cx, cy + .34, cz], [cx, y + zone.storey - .13, cz], .002, HARD.steel)
    b.shape(s.hard, new T.SphereGeometry(.022, 6, 5).scale(1.5, 1, 1), HARD.brass, '#d9c24a', [cx + .02, cy + .1, cz])
  }
  // A cooler set in the wall over the door on a few floors, and a sheet of tin fixed as a sun screen on another.
  if (r() < .3) cooler(b, s, at(.72), y + 2.18, floor * 3, .52)
  if (floor % 5 === 3) tinSheet(b, s, [x0 + .75, y + zone.storey - .5, -out - .02], 1.4, .75, -Math.PI / 2 + .12, '#a9b5a0')
  void green
}

// Pipes and wires: stacks in the gaps beside the balconies, leads across the soffits.
function services(b: Bins, s: Surfaces, wide: number, top: number) {
  stack(b, s, 3.04, .1, top + .1, .048, '#7d7868', 6, -.085, wide)
  stack(b, s, .06, .3, top + .9, .038, '#8a8474', 7, -.085, wide)
  b.box(s.hard, [.07, top + .95, -.09], [.14, .16, .16], HARD.galv, '#8f8d82')
  b.tube(s.hard, [[.06, .32, -.085], [.06, .2, -.085], [.06, .09, -.16], [.06, .05, -.2]], .038, HARD.rust, '#ffffff', 8)
  cableDrop(b, s, 1.28, top + .7, GROUND + .3, 7, 6)
  const flats: [number, number][] = []
  for (let floor = 2; floor < STOREYS; floor += 2) flats.push([GROUND + (floor - 1) * zone.storey + 2.3, 1.9 + (floor % 3) * .2])
  waterPipes(b, s, 1.36, top + .7, flats, 6)
  const r = seeded(67)
  for (let i = 0; i < 7; i++) {
    const y = GROUND + 2.3 + Math.floor(r() * (STOREYS - 2)) * zone.storey + r() * .2
    cable(b, s, [0, y, -.03 - r() * .3], [wide, y + (r() - .5) * .3, -.03 - r() * .3], .1 + r() * .2, 60 + i, .005, i % 3 ? '#2a2926' : '#4a4840')
  }
}

// The roof edge: parapet, a tin canopy over the top balcony, a hut, tanks and aerials.
function roof(b: Bins, s: Surfaces, wide: number, top: number) {
  const wall = '#a3a898'
  b.slab(s.render, 0, wide, top, top + .9, 0, .14, RENDER_TILE, wall)
  b.slab(s.render, 0, wide, top + .9, top + .96, -.03, .17, RENDER_TILE, shade(wall, .8))
  stain(b, s, STAIN.tide, wide / 2, top + .9, wide, .6)
  stain(b, s, STAIN.streak[1], 2.2, top + .9, .5, 2.2)
  // The canopy: corrugated sheet on a frame of angle iron standing on the top balcony's rail posts.
  tinSheet(b, s, [wide / 2, top - .08, -.44], 2.9, 1, -.16, '#a9a48e')
  for (const x of [BALCONY.x0 + .03, BALCONY.x1 - .03]) {
    b.rod(s.hard, [x, top - 2.72 + BALCONY.rail, -BALCONY.out + .03], [x, top - .16, -BALCONY.out + .03], .012, HARD.rust)
    b.box(s.hard, [x, top - .12, -.42], [.03, .03, .86], HARD.rust, '#ffffff', [.16, 0, 0])
  }
  b.slab(s.hard, 1.5, 2.95, top, top + 1.9, 1, 3, HARD.corrugated, '#9aa39a')
  tinSheet(b, s, [2.22, top + 1.98, 2], 1.7, 2.3, -.08, '#8f8a78')
  b.slab(s.hard, .25, 1.15, top + .5, top + 1.5, .8, 1.7, HARD.galv, '#a3a59e')
  for (const [x, z] of [[.3, .85], [1.1, .85], [.3, 1.65], [1.1, 1.65]]) b.box(s.hard, [x, top + .25, z], [.05, .5, .05], HARD.rust)
  aerialMast(b, s, [2.6, top + .96, .09], 3.2, 6, -.2)
  aerialMast(b, s, [.45, top + .96, .1], 2.2, 7, .3)
  for (const [i, x] of [1.2, 1.5, 1.9].entries()) plant(b, s, [x, top + .96, .07], 1.2, 60 + i)
  branch(b, s, 3.04, top - 1, 2.9, .028, '#7d7868')
}
