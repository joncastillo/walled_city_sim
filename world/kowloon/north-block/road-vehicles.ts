import * as T from 'three'
import { carton } from '../../../components/props/carton'
import { doubleDecker } from '../../../components/vehicles/double-decker'
import { taxi } from '../../../components/vehicles/taxi'
import { canvasMap } from '../../../materials/canvas-map'
import { motorbike } from '../../../components/vehicles/motorbike'
import { weather } from './road-grime'
import { road } from './road-plan'
import { fittings, glass, kit, lorry, paint, rubber, sill, std, steel, trim, van } from './vehicles'

// More of the 1980s traffic that stood along Tung Tau Tsuen Road, parked in the two kerb lanes: a public light bus and a
// white van (photo guide U04), a box lorry and a saloon (U24), a lorry with stake sides under a tarpaulin (U22), taxis
// waiting where their drivers ate (City of Darkness p. 83) and a double-decker at a stop (U25). The makes are not
// identified, and where each one stands is invented. Metres; rear at x 0, nose toward -x, wheels on y 0.
type Kit = ReturnType<typeof kit>

// A wheel of any size, for bodies wider than the van's. half is the body's half width.
function wheel(k: Kit, u: number, side: number, half: number, r: number) {
  const at = side * (half - .13)
  k.add(new T.CylinderGeometry(r, r, .24, 24).rotateX(Math.PI / 2), rubber, -u, r, at)
  k.add(new T.TorusGeometry(r * .84, r * .14, 6, 24), rubber, -u, r, at + side * .11)
  k.add(new T.CylinderGeometry(r * .56, r * .56, .03, 20).rotateX(Math.PI / 2), steel, -u, r, at + side * .13)
  for (let i = 0; i < 6; i++) k.add(new T.CircleGeometry(.024, 8), trim, -u + Math.cos(i * 1.047) * r * .36, r + Math.sin(i * 1.047) * r * .36, at + side * .147).rotation.y = side > 0 ? 0 : Math.PI
}

// The lower edge of a side profile with arches for wheels of radius r.
function sillFor(shape: T.Shape, axles: number[], length: number, r: number) {
  const arch = r + .07, lift = Math.asin((.42 - r) / arch)
  shape.moveTo(0, .42)
  for (const u of axles) { shape.lineTo(-u + arch * Math.cos(lift), .42); shape.absarc(-u, r, arch, lift, Math.PI - lift, false) }
  shape.lineTo(-length, .42)
}

function lettered(w: number, h: number, ground: string, draw: (c: CanvasRenderingContext2D) => void, seed: number) {
  return new T.MeshStandardMaterial({ roughness: .6, metalness: .15, map: canvasMap(w, h, c => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h)
    draw(c)
    weather(c, w, h, seed, .7)
  }) })
}

// A 16 seat public light bus: cream body, red roof, a destination box over the windscreen.
export function minibus() {
  const k = kit(), skin = paint('#e3d9b4'), red = paint('#a3261d'), side = new T.Shape(), half = .98
  sillFor(side, [1.25, 4.65], 5.92, .36)
  for (const [u, v] of [[6, .5], [6, 1.2], [5.92, 1.42], [5.62, 2.3], [5.42, 2.46], [.3, 2.48], [.07, 2.36], [0, 2]]) side.lineTo(-u, v)
  k.body(skin, side, half * 2 - .08)
  k.box(red, -2.86, 2.53, 0, 5.1, .07, 1.78)
  k.box(red, -5.3, 2.6, 0, .34, .2, 1.1)
  k.box(lettered(256, 64, '#f2ecd2', c => { c.fillStyle = '#1b1b1a'; c.font = '600 40px "Noto Serif TC", "PMingLiU", serif'; c.textAlign = 'center'; c.fillText('九龍城', 128, 46) }, 31), -5.475, 2.6, 0, .012, .15, .9)
  for (const s of [-1, 1]) {
    const z = s * (half + .018)
    for (let i = 0; i < 4; i++) k.pane([[.4 + i * 1.02, 1.42], [1.3 + i * 1.02, 1.42], [1.3 + i * 1.02, 2.16], [.4 + i * 1.02, 2.16]], z)
    k.pane([[4.5, 1.3], [5.5, 1.3], [5.3, 2.16], [4.5, 2.16]], z)
    k.box(red, -2.9, 1.2, z, 5.6, .09, .012)
    // The folding passenger door is on the kerb side only: Hong Kong drives on the left.
    if (s > 0) for (const u of [3.55, 4.4]) k.box(trim, -u, 1.25, z, .014, 1.7, .008)
    for (const u of [1.25, 4.65]) wheel(k, u, s, half, .36)
  }
  const screen = k.box(glass, -5.76, 1.86, 0, .02, .92, 1.72)
  screen.rotation.z = -.33
  k.box(glass, .04, 1.8, 0, .012, .6, 1.5)
  fittings(k, 6, 0, 1.5)
  return k.g
}

// A light lorry with an aluminium box body, the hirer's name along the side. The name is invented.
export function boxLorry(color = '#c7cdd0') {
  const k = kit(), skin = paint(color), cab = new T.Shape(), half = .98
  cab.moveTo(-4.2, .42); cab.lineTo(-4.42, .42); cab.absarc(-4.85, .4, .47, .04, Math.PI - .04, false)
  for (const [u, v] of [[5.72, .42], [5.84, .56], [5.84, 1.3], [5.66, 2.16], [5.46, 2.3], [4.3, 2.3], [4.2, 2.16]]) cab.lineTo(-u, v)
  cab.lineTo(-4.2, .42)
  k.body(skin, cab, 1.86)
  const name = (c: CanvasRenderingContext2D) => {
    for (let x = 0; x < 1024; x += 64) { c.fillStyle = 'rgba(40,44,46,.16)'; c.fillRect(x, 0, 3, 512) }
    c.fillStyle = '#1f4f8a'; c.font = '700 150px "Noto Serif TC", "PMingLiU", serif'; c.textAlign = 'center'
    c.fillText('合興運輸公司', 512, 260)
    c.font = '600 64px sans-serif'; c.fillText('HOP HING TRANSPORT CO.   3-829164', 512, 380)
  }
  const sideSkin = lettered(1024, 512, '#d9dcd8', name, 53), plain = lettered(256, 256, '#d2d5d1', c => { for (let x = 0; x < 256; x += 32) { c.fillStyle = 'rgba(40,44,46,.16)'; c.fillRect(x, 0, 2, 256) } }, 54)
  const body = new T.Mesh(new T.BoxGeometry(4.08, 2.12, 2.02), [plain, plain, plain, plain, sideSkin, sideSkin])
  body.position.set(-2.06, 2.0, 0)
  k.g.add(body)
  // Roller shutter at the back, corner cappings, chassis rails, fuel tank and mudguards.
  for (let i = 0; i < 16; i++) k.box(steel, .012, 1.02 + i * .125, 0, .02, .11, 1.8)
  for (const s of [-1, 1]) {
    for (const u of [.02, 4.1]) k.box(steel, -u, 2, s * 1.01, .06, 2.14, .04)
    // The long rails are thinner than the corner cappings they meet, so their faces do not share a plane.
    k.box(steel, -2.06, 3.06, s * 1.01, 4.02, .05, .03); k.box(steel, -2.06, .95, s * 1.01, 4.02, .06, .03)
    k.box(trim, -2.3, .66, s * .42, 4.4, .16, .09)
    k.pane([[4.5, 1.42], [5.68, 1.42], [5.52, 2.1], [4.5, 2.1]], s * .988)
    for (const u of [4.32, 5.7]) k.box(trim, -u, 1.02, s * .988, .012, .74, .006)
    wheel(k, 1.15, s, half, .4); wheel(k, 4.85, s, half, .4)
    k.box(rubber, -.55, .5, s * .86, .03, .44, .3)
  }
  k.box(trim, -2.9, .58, .62, .7, .3, .34)
  // Just proud of the bevelled cab front, which stands about 5 cm outside the drawn outline.
  const screen = k.box(glass, -5.815, 1.78, 0, .02, .74, 1.62)
  screen.rotation.z = -.2
  k.box(trim, -4.16, 1.3, 0, .05, 1.8, 1.8)
  fittings(k, 5.84, 0, 1.5)
  return k.g
}

// The red lorry of the 1980s road photograph (P06): a board across the cab roof with two white characters. The
// characters in the photograph cannot be read, so these two are invented.
export function redLorry() {
  const g = boxLorry('#b3352a')
  // The two white brush characters are read by eye from a small photograph (P06) and may be wrong.
  const board = lettered(512, 160, '#b3352a', c => { c.fillStyle = '#f2ede0'; c.font = '700 124px "SignBrushEstate", "KaiTi", serif'; c.textAlign = 'center'; c.fillText('\u{904b}', 140, 124); c.fillText('\u{6cf0}', 372, 124) }, 57)
  // A rounded red hood over the cab roof, as wide as the cab: a bowed face with the top edge rolled back.
  const red = paint('#b3352a'), bow = new T.Shape(), half = .93, deep = .34
  bow.moveTo(0, -half)
  bow.quadraticCurveTo(-deep, -half, -deep, -half + .3); bow.lineTo(-deep, half - .3); bow.quadraticCurveTo(-deep, half, 0, half)
  bow.lineTo(.5, half); bow.lineTo(.5, -half)
  const hood = new T.Mesh(new T.ExtrudeGeometry(bow, { depth: .5, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 4, curveSegments: 10 }).rotateX(-Math.PI / 2), red)
  hood.position.set(-5.2, 2.3, 0)
  const head = new T.Mesh(new T.PlaneGeometry(1.25, .42), board)
  head.rotation.y = -Math.PI / 2
  head.position.set(-5.2 - deep - .075, 2.58, 0)
  g.add(hood, head)
  // Mud flaps behind the rear wheels, tail lamps on a rear bar, the exhaust and a towing eye.
  const k = kit(), iron = std('#24221f', .7)
  g.add(k.g)
  for (const s of [-1, 1]) {
    k.box(rubber, -.55, .36, s * .84, .025, .46, .34)
    k.box(iron, -.04, .6, s * .72, .05, .15, .3)
    k.box(std('#8f1d16', .3), -.01, .6, s * .66, .02, .1, .13)
    k.box(std('#c98a1e', .3), -.01, .6, s * .8, .02, .1, .11)
  }
  k.box(iron, -.06, .5, 0, .07, .09, 1.75)
  k.add(new T.CylinderGeometry(.045, .045, 1.1, 12).rotateZ(Math.PI / 2), iron, -.55, .4, -.45)
  k.add(new T.TorusGeometry(.06, .018, 6, 16), steel, .02, .44, .2)
  const band = lettered(512, 64, '#141516', c => { c.fillStyle = '#e8e6df'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.fillText('MITSUBISHI', 256, 46) }, 58)
  const grille = new T.Mesh(new T.BoxGeometry(.02, .2, 1.5), band)
  grille.position.set(-5.91, 1.04, 0)
  g.add(grille)
  return g
}

// The drop-side lorry with timber stakes and a tarpaulin tilt over its load, as parked beside the pavement tables.
export function stakeLorry(color = '#3e5a4c') {
  const g = lorry(color), wood = lettered(256, 256, '#7d6243', c => { for (let y = 0; y < 256; y += 9) { c.fillStyle = 'rgba(40,28,16,' + (.1 + (y % 4) * .05) + ')'; c.fillRect(0, y, 256, 2) } }, 61)
  const canvas = lettered(512, 512, '#77805f', c => {
    for (let i = 0; i < 512; i += 4) { c.fillStyle = 'rgba(30,34,22,' + (i % 8 ? .05 : .12) + ')'; c.fillRect(i, 0, 1, 512); c.fillRect(0, i, 512, 1) }
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(20,22,14,.22)'; c.fillRect(0, 40 + i * 56, 512, 3) }
  }, 62)
  const add = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const mesh = new T.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh }
  for (const s of [-1, 1]) {
    for (const u of [.08, .9, 1.7, 2.5]) add(new T.BoxGeometry(.07, 1.35, .05), wood, -u, 1.72, s * .86)
    for (const y of [1.5, 1.86, 2.22]) add(new T.BoxGeometry(2.5, .1, .03), wood, -1.29, y, s * .885)
    // The tilt hangs part of the way down each side and is roped to the stakes.
    add(new T.BoxGeometry(2.6, .62, .02), canvas, -1.29, 2.13, s * .91).rotation.x = s * .07
  }
  const top = add(new T.CylinderGeometry(.93, .93, 2.6, 18, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), canvas, -1.29, 2.4, 0)
  top.scale.y = .3
  ;(canvas as T.MeshStandardMaterial).side = T.DoubleSide
  add(new T.BoxGeometry(.02, 1.0, 1.74), canvas, -2.6, 1.95, 0)
  return g
}

// A four door saloon (long) or a small hatchback, the private cars of the photographs.
export function car(color: string, hatch = false) {
  const k = kit(), skin = paint(color), side = new T.Shape(), nose = hatch ? 3.7 : 4.4, axles = hatch ? [.66, 2.98] : [.82, 3.46]
  sill(side, axles, nose - .1)
  const line: [number, number][] = hatch
    ? [[3.7, .5], [3.7, .74], [3.6, .86], [2.78, .94], [2.3, 1.36], [.6, 1.38], [.12, .96], [0, .8]]
    : [[4.4, .5], [4.4, .76], [4.3, .88], [3.3, .96], [2.78, 1.38], [1.38, 1.4], [.86, 1.02], [.06, 1], [0, .84]]
  for (const [u, v] of line) side.lineTo(-u, v)
  k.body(skin, side, 1.58)
  const front = line[4][0], back = line[5][0], mid = (front + back) / 2 + .1
  for (const s of [-1, 1]) {
    const z = s * .848
    k.pane([[mid + .04, 1], [front + .42, 1], [front + .02, 1.33], [mid + .04, 1.33]], z)
    k.pane([[back - (hatch ? .3 : .38), 1], [mid - .04, 1], [mid - .04, 1.33], [back + .04, 1.33]], z)
    for (const u of [mid, front + .5]) k.box(trim, -u, .78, z, .012, .44, .006)
    for (const u of [mid - .16, front + .3]) k.box(steel, -u, .9, z + s * .008, .12, .03, .018)
    k.box(steel, -nose / 2, .56, z, nose - 1.3, .035, .012)
    for (const u of axles) k.wheel(u, s)
  }
  // The glass stands just proud of the bevelled body, or the body would hide it.
  const screen = k.box(glass, -(front + .26) - .05, 1.17 + .06, 0, .02, .58, 1.4)
  screen.rotation.z = -.9
  const rear = k.box(glass, -(back - (hatch ? .24 : .26)) + .05, 1.19 + .06, 0, .02, hatch ? .62 : .52, 1.36)
  rear.rotation.z = hatch ? .84 : .93
  fittings(k, nose, 0, -5) // its tall van mirrors are kept out of sight under the road
  for (const s of [-1, 1]) {
    k.box(trim, -(front + .46), 1.03, s * .83, .05, .03, .1)
    k.box(trim, -(front + .46), 1.06, s * .91, .05, .1, .14)
  }
  return k.g
}

// A flat platform trolley loaded with cartons, the kind pushed from a lorry to a shop door.
export function handcart(seed = 3) {
  const g = new T.Group(), deck = lettered(256, 256, '#5f6f86', c => { for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(210,205,190,.25)'; c.fillRect((i * 37) % 250, (i * 91) % 250, 9, 2) } }, 70 + seed)
  const add = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const mesh = new T.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh }
  add(new T.BoxGeometry(.92, .035, .6), deck, 0, .2, 0)
  for (const x of [-.36, .36]) for (const z of [-.23, .23]) {
    add(new T.CylinderGeometry(.065, .065, .04, 14).rotateX(Math.PI / 2), rubber, x, .065, z)
    add(new T.BoxGeometry(.05, .1, .06), steel, x, .14, z)
  }
  // The tube handle: two uprights and a cross bar at the pushing end.
  for (const z of [-.26, .26]) add(new T.CylinderGeometry(.014, .014, .78, 8), steel, .44, .6, z)
  add(new T.CylinderGeometry(.014, .014, .52, 8).rotateX(Math.PI / 2), steel, .44, .99, 0)
  const stack: [number, number, number, number, number, number][] = [[-.2, .22, -.02, .44, .3, .5], [.24, .22, .02, .4, .26, .46], [-.14, .52, 0, .46, .28, .42], [-.1, .8, .03, .36, .22, .34]]
  stack.forEach(([x, y, z, w, h, d], i) => { const boxed = carton(w, h, d, seed * 7 + i); boxed.position.set(x, y, z); boxed.rotation.y = (i % 2 ? .06 : -.05); g.add(boxed) })
  return g
}

// A bus stop post with a round flag, on the far kerb. Its place is invented: U24 shows people waiting on that side.
export function busStop() {
  const g = new T.Group(), post = std('#b9b7ae', .5, .3)
  const pole = new T.Mesh(new T.CylinderGeometry(.04, .04, 2.7, 10), post); pole.position.y = 1.35; g.add(pole)
  const flag = new T.Mesh(new T.CylinderGeometry(.24, .24, .03, 24).rotateX(Math.PI / 2), lettered(128, 128, '#a3261d', c => { c.fillStyle = '#f2ecd2'; c.font = '700 44px sans-serif'; c.textAlign = 'center'; c.fillText('BUS', 64, 58); c.fillText('STOP', 64, 100) }, 80))
  flag.position.y = 2.5; g.add(flag)
  return g
}

type Block = { x: number, z: number, hw: number, hd: number }

// Park the vehicles. Each takes a kerb lane and a length of it. The lanes between stay clear for moving traffic, the
// pavement keeps its walking width, and nothing stands across the mouth of alley B (x 0).
export function roadVehicles(root: T.Group, blockers: Block[], low: boolean) {
  const group = new T.Group(), taken: Block[] = []
  group.name = 'road-vehicles'
  // Already at the city kerb: the van matched to the photograph (photo-signs.ts) and the two lorries (street-props.ts).
  for (const [x0, x1] of [[-23.5, -19.4], [-33.1, -28.9], [30.9, 35.1]]) taken.push({ x: (x0 + x1) / 2, z: road.lanes[0], hw: (x1 - x0) / 2, hd: 1 })
  const overlaps = (a: Block, b: Block) => Math.abs(a.x - b.x) < a.hw + b.hw + .25 && Math.abs(a.z - b.z) < a.hd + b.hd + .1
  // model: nose toward -x with its rear at the origin, or centred (taxis, bus) when mid is set.
  const left: string[] = (globalThis as { roadVehiclesLeftOut?: string[] }).roadVehiclesLeftOut = []
  // The first clear place at or east of x, a metre at a time. Props placed by other modules move when the lots do.
  const clearFrom = (name: string, x: number, z: number, hw: number, hd: number, keepMouth: boolean) => {
    for (let step = 0; step < 16; step++) {
      const space = { x: x + step, z, hw, hd }
      if (keepMouth && Math.abs(space.x) < hw + 3) continue // never across the mouth of alley B
      if (!taken.concat(blockers).some(b => overlaps(space, b))) return space
    }
    // Left out, and named so a capture script can report it: the kerb is full here.
    left.push(name)
    return null
  }
  const park = (model: T.Object3D, name: string, wanted: number, lane: 0 | 3, length: number, width: number, mid = false) => {
    const z = road.lanes[lane], space = clearFrom(name, wanted, z, length / 2, width / 2, lane === 0)
    if (!space) return
    const x = space.x
    taken.push(space)
    blockers.push(space)
    // The far lane runs east, so those vehicles are turned round.
    const east = lane === 3
    model.rotation.y = mid ? (east ? 0 : Math.PI) : (east ? Math.PI : 0)
    model.position.set(mid ? x : x + (east ? -length / 2 : length / 2), 0, z)
    model.name = name
    group.add(model)
  }
  park(taxi(), 'road-taxi-rank-1', 9.5, 0, 4.7, 1.8, true)
  park(boxLorry(), 'road-box-lorry', -12.5, 0, 5.9, 2.1)
  park(car('#7d8791'), 'road-saloon-silver', 42, 0, 4.4, 1.7)
  park(minibus(), 'road-minibus', 14, 3, 6, 2)
  park(doubleDecker(), 'road-bus-at-stop', -22, 3, 10.4, 2.5, true)
  if (!low) {
    park(taxi(), 'road-taxi-rank-2', -52, 0, 4.7, 1.8, true)
    park(stakeLorry(), 'road-stake-lorry', 23.6, 0, 4.1, 1.8)
    park(car('#2f3f58', true), 'road-hatchback-blue', -39, 0, 3.7, 1.7)
    park(car('#b9b29c'), 'road-saloon-beige', 30, 3, 4.4, 1.7)
    park(van('#d7d9d2'), 'road-van-far', 39.5, 3, 4.1, 1.8)
    park(car('#7a2a22', true), 'road-hatchback-red', -6, 3, 3.7, 1.7)
    park(redLorry(), 'road-red-lorry', 21.5, 3, 5.9, 2.1)
  }
  const stop = busStop()
  stop.position.set(-16, .09, road.farKerb - .7)
  group.add(stop)
  // Small things at the kerb edge: a motorbike between the taxis and the lorry, a loaded trolley by the box lorry.
  const small = (model: T.Object3D, name: string, x: number, z: number, hw: number, hd: number, yaw: number) => {
    const space = clearFrom(name, x, z, hw, hd, false)
    if (!space) return
    taken.push(space); blockers.push(space)
    model.position.set(space.x, z > road.kerb ? .09 : 0, z); model.rotation.y = yaw; model.name = name
    group.add(model)
  }
  small(handcart(3), 'road-handcart-cartons', -13.6, -1.95, .55, .36, .12)
  if (!low) {
    small(motorbike('#8a2f25'), 'road-motorbike-kerb', 19.4, -3.5, .3, .95, Math.PI / 2 + .25)
    small(handcart(5), 'road-handcart-far', 3, road.farKerb - 1.6, .55, .36, 1.3)
  }
  root.add(group)
}
