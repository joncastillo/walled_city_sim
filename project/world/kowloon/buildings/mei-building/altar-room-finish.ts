// The 8/F altar room: floor, ceiling, door frames, skirting and what a household hall keeps beside its shrine. All
// of it is inferred (no photograph shows the room): red cement tiles worn from the door to the altar, smoke-browned
// lime on board-marked concrete and coils of incense hung from it. The walls are in altar-room-walls.ts. The east
// washroom takes the room's south-west corner.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { broom } from '../../../../components/household/broom'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { floorPlan, doorway, rect } from './layout'
import { floorY, toilets, toiletDoor } from './plan'
import { doorHead } from './rooms/module'
import { flatSheet, picture, worn, type Picture } from './worn-paint'

const e = .004

// 20 cm red cement tiles. The picture covers the whole room.
function floorPaint(wide: number, deep: number, walks: [number, number][], shade: [number, number, number, number][]) {
  return picture(wide, deep, 8808, b => {
    const { r } = b, tile = .2
    const Y = (z: number) => deep - z
    b.rect(0, 0, wide, deep, '#3c3027', .2, .95)
    for (let i = 0; i * tile < wide; i++) for (let j = 0; j * tile < deep; j++) {
      const x = i * tile + .0025, y = j * tile + .0025, v = r() * 24
      const lost = r() < .025
      b.rect(x, y, tile - .005, tile - .005, lost ? `rgb(${112 + v},${108 + v},${98 + v})` : `rgb(${112 + v},${55 + v * .6},${41 + v * .4})`, lost ? .4 : .6, lost ? .97 : .5 + r() * .14)
      b.soft(x + r() * tile, y + r() * tile, .08 + r() * .14, .08 + r() * .14, r() < .5 ? '48,20,12' : '176,110,82', .28)
      if (r() < .11) b.crack(x + r() * tile, y, tile * (.6 + r() * .5), Math.PI / 2 + (r() - .5), 'rgba(34,20,14,.85)')
      if (r() < .2) b.flake(x + (r() < .5 ? .008 : tile - .013), y + (r() < .5 ? .008 : tile - .013), .025 + r() * .02, '#8b7a69', .35, .95)
    }
    // Feet have worn the gloss off and the colour pale between the door, the altar and the table.
    for (let k = 1; k < walks.length; k++) {
      const [ax, az] = walks[k - 1], [bx, bz] = walks[k]
      for (let t = 0; t <= 1; t += .07) {
        b.soft(ax + (bx - ax) * t + (r() - .5) * .14, Y(az + (bz - az) * t + (r() - .5) * .14), .42, .42, '188,156,126', .11)
        for (let s = 0; s < 5; s++) b.flake(ax + (bx - ax) * t + (r() - .5) * .4, Y(az + (bz - az) * t + (r() - .5) * .4), .006 + r() * .012, 'rgba(196,170,144,.45)', .5, .9)
      }
    }
    for (let i = 0; i < 150; i++) b.soft(r() * wide, r() * deep, .08 + r() * .4, .08 + r() * .34, r() < .75 ? '30,18,10' : '142,132,116', .1 + r() * .18)
    // Shade where the furniture and the walls meet the floor.
    for (const [x, z, w, d] of shade) for (let k = 0; k < 3; k++) b.soft(x, Y(z), w * (1.5 - k * .22), d * (1.5 - k * .22), '10,6,4', .3)
    for (let i = 0; i < 70; i++) {
      const along = i / 70
      for (const [x, y, w, h] of [[along * wide, 0, .3, .18], [along * wide, deep, .3, .18], [0, along * deep, .18, .3], [wide, along * deep, .18, .3]])
        b.soft(x, y, w, h, '14,8,4', .35)
    }
    // Grit and joss-paper ash swept towards the walls, drips of red candle wax before the altar.
    for (let i = 0; i < 2400; i++) {
      const edge = r() < .65, side = Math.floor(r() * 4)
      const x = !edge ? r() * wide : side === 0 ? r() * r() * .25 : side === 1 ? wide - r() * r() * .25 : r() * wide
      const y = !edge ? r() * deep : side === 2 ? r() * r() * .25 : side === 3 ? deep - r() * r() * .25 : r() * deep
      b.flake(x, y, .003 + r() * r() * .012, ['#b5a68a', '#77706a', '#1e1712', '#c79b3c'][i % 7 > 3 ? 1 : i % 4], .62, .95)
    }
    for (let i = 0; i < 90; i++) b.flake(1.3 + r() * 1.9, Y(.45 + r() * 1.55), .006 + r() * .016, r() < .7 ? '#7d160d' : '#d8cbb0', .7, .3)
    b.grain(Math.round(wide * deep * 9000), .22, .1)
  })
}

// Board-marked concrete under thin lime, blackened over the altar, ringed where the floor above has leaked.
function ceilingPaint(wide: number, deep: number, smoke: [number, number, number][]) {
  return picture(wide, deep, 8809, b => {
    const { r } = b
    b.rect(0, 0, wide, deep, '#aa9c7a', .5, .95)
    for (let x = 0; x < wide; x += .24) {
      b.rect(x, 0, .235, deep, `rgba(${r() < .5 ? '92,72,44' : '236,226,196'},${.04 + r() * .09})`)
      b.rect(x, 0, .005, deep, 'rgba(60,46,28,.38)', .68, .95)
    }
    for (let i = 0; i < 160; i++) b.soft(r() * wide, r() * deep, .15 + r() * .7, .12 + r() * .5, r() < .65 ? '96,68,32' : '218,206,172', .12 + r() * .18)
    for (const [x, z, size] of smoke) for (let i = 0; i < 16; i++) b.soft(x + (r() - .5) * size * .7, deep - z + (r() - .5) * size * .5, size * (.5 + r() * .8), size * (.4 + r() * .7), '38,24,10', .2)
    for (let i = 0; i < 4; i++) {
      const x = r() * wide, y = r() * deep, size = .12 + r() * .24
      b.soft(x, y, size * 2.4, size * 1.8, '140,96,40', .4)
      for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2; b.flake(x + Math.cos(a) * size * (1 + .16 * Math.sin(a * 5 + i)), y + Math.sin(a) * size * .7, .012, 'rgba(116,76,30,.5)') }
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * wide, y = r() * deep
      for (let k = 0; k < 40; k++) b.flake(x + (r() - .5) * .2, y + (r() - .5) * .14, .01 + r() * .045, ['#776c5a', '#8d8068', '#c9bd9c'][k % 3], k % 3 === 2 ? .66 : .24, .97)
    }
    for (let i = 0; i < 9; i++) b.crack(r() * wide, r() * deep, .4 + r() * .9, r() * 6.3, 'rgba(36,26,14,.7)')
    b.grain(Math.round(wide * deep * 8000), .25, .12)
  })
}

// Joss paper: coarse yellow squares with a panel of gold or silver foil, seen on top of a stack.
function jossFace(foil: string, seed: number) {
  return canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#c7a45c'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(96,66,24,.3)' : 'rgba(250,232,176,.3)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 8, 1) }
    c.fillStyle = foil; c.fillRect(60, 60, 136, 136)
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,240,.35)' : 'rgba(80,60,20,.28)'; c.fillRect(62 + r() * 126, 62 + r() * 126, 2 + r() * 10, 2 + r() * 5) }
    c.strokeStyle = '#98231a'; c.lineWidth = 6; c.strokeRect(74, 74, 108, 108)
    c.beginPath(); c.arc(128, 128, 30, 0, 7); c.stroke()
  })
}
// The edges of a stack: hundreds of thin sheets, none quite square with the next.
function jossEdge() {
  return canvasMap(128, 128, c => {
    const r = random(77)
    c.fillStyle = '#b99a58'; c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 3) {
      c.fillStyle = `rgba(${r() < .5 ? '84,58,22' : '236,214,156'},${.25 + r() * .5})`
      c.fillRect(r() * 8 - 4, y, 128 + r() * 8, 1 + r())
    }
  })
}
function rusty(seed: number) {
  return canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#6a6258'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['rgba(122,62,28,.45)', 'rgba(64,32,18,.5)', 'rgba(160,96,46,.35)', 'rgba(30,26,24,.4)'][i % 4]
      c.beginPath(); c.arc(r() * 256, i % 3 ? 256 - r() * r() * 200 : r() * 256, 1 + r() * r() * 16, 0, 7); c.fill()
    }
    // Scorched black round the belly where the paper burns.
    const g = c.createLinearGradient(0, 40, 0, 256)
    g.addColorStop(0, 'rgba(12,9,8,0)'); g.addColorStop(.7, 'rgba(12,9,8,.55)'); g.addColorStop(1, 'rgba(12,9,8,.2)')
    c.fillStyle = g; c.fillRect(0, 0, 256, 256)
  })
}
function reed() {
  return canvasMap(512, 256, c => {
    const r = random(56)
    c.fillStyle = '#8a7040'; c.fillRect(0, 0, 512, 256)
    for (let y = 0; y < 256; y += 5) {
      c.fillStyle = `rgb(${146 + r() * 38},${120 + r() * 30},${70 + r() * 22})`; c.fillRect(0, y, 512, 4)
      for (let x = r() * 30; x < 512; x += 34) { c.fillStyle = 'rgba(70,50,22,.5)'; c.fillRect(x, y, 2, 4) }
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(52,34,16,${.08 + r() * .2})`; c.beginPath(); c.ellipse(r() * 512, r() * 256, 8 + r() * 40, 5 + r() * 22, r() * 3, 0, 7); c.fill() }
    for (const y of [3, 243]) { c.fillStyle = '#6e1f18'; c.fillRect(0, y, 512, 10) }
  })
}

function finishes() {
  const m = (color: string, roughness: number, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness, ...more })
  const edge = m('#ffffff', .95, { map: jossEdge() })
  return {
    frame: m('#4a2a1a', .55), skirt: m('#3a1f18', .5), lacquer: m('#7c1c12', .34), gold: m('#c29a3f', .4, { metalness: .65 }),
    brass: m('#8d6f34', .42, { metalness: .8 }), iron: m('#3f3a34', .6, { metalness: .6 }), tin: m('#ffffff', .62, { metalness: .45, map: rusty(31), side: T.DoubleSide }),
    ash: m('#8a857d', 1), ember: m('#2a0d06', .8, { emissive: '#ff5a14', emissiveIntensity: 1.2 }),
    slip: m('#b02a20', .8, { emissive: '#4a100a' }), foil: m('#c9a23f', .5, { metalness: .3, emissive: '#3a2a0a' }),
    incense: m('#a8622c', .95, { emissive: '#4a2a10' }), red: m('#a3201a', .75), pink: m('#c85a66', .9), paper: m('#cdb477', .95, { side: T.DoubleSide }),
    edge, gilt: m('#ffffff', .6, { map: jossFace('#cfa436', 12) }), silver: m('#ffffff', .6, { map: jossFace('#b9bbb4', 13) }),
    straw: m('#a98a4f', .95), skin: m('#c2a374', .7), oil: m('#7a5a16', .18, { transparent: true, opacity: .85 }),
    enamel: m('#d9d5c2', .28), blue: m('#2d4a68', .3), white: m('#cfc8b2', .9), black: m('#1b1815', .45),
    mat: m('#ffffff', .9, { map: reed() }), brick: m('#83503a', .95),
  }
}

export function altarRoomFinish(parent: T.Object3D) {
  const placed = floorPlan(8).find(p => p.name === 'Altar room')!
  const a = rect(placed), y = floorY(8), tall = floorY(9) - .2 - y, gate = doorway(placed), wc = toilets[1]
  const g = new T.Group()
  const m = finishes(), mid = (wc.west + wc.east) / 2

  // Floor and ceiling, round the washroom.
  const local = (x: number, z: number): [number, number] => [x - a.west, z - a.north]
  const wide = a.east - a.west, deep = a.south - a.north
  const floor = floorPaint(wide, deep, [local(gate.west + .42, a.north), local(-3.9, .55), local(-2.8, .75), local(-3.5, 2.1), local(-4.3, 1.65)],
    [[...local(-2.73, -.28), 2, .55], [...local(-3.28, 1.52), 1.05, .5], [...local(-2.13, 1.52), 1.05, .5], [...local(-2.35, 2.86), 1.05, .6],
      [...local(-3.4, 2.32), .42, .42], [...local(-4.82, 1.4), .36, 1.05], [...local(-1.79, 2.32), .46, .46]])
  const ceiling = ceilingPaint(wide, deep, [[...local(-2.73, -.1), 1.7], [...local(-3.3, .9), 1.1], [...local(-4.2, 1.2), .6], [...local(-2.2, 2.45), .6]])
  for (const part of [[a.west, a.east, a.north, wc.north], [wc.east, a.east, wc.north, a.south]]) {
    flatSheet(g, true, y + e, part, worn(floor, .06, 1.6), floor, a.west, a.north)
    flatSheet(g, false, y + tall - e, part, worn(ceiling, .09, 2), ceiling, a.west, a.north)
  }

  const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, finish: T.Material) =>
    box(g, [(x0 + x1) / 2, y + (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], finish)

  // Skirting, broken at the doors.
  // The boards along z are 2 mm lower than those along x, so their tops do not share a plane at the corners.
  const skirt = (x0: number, x1: number, z0: number, z1: number) => slab(x0, x1, x1 - x0 < z1 - z0 ? .003 : .002, x1 - x0 < z1 - z0 ? .073 : .075, z0, z1, m.skirt)
  skirt(a.west, gate.west, a.north, a.north + .016)
  skirt(gate.east, a.east, a.north, a.north + .016)
  skirt(a.east - .016, a.east, a.north, a.south)
  skirt(wc.east, a.east, a.south - .016, a.south)
  skirt(a.west, a.west + .016, a.north, wc.north)
  skirt(a.west, mid - toiletDoor / 2, wc.north - .016, wc.north)
  skirt(mid + toiletDoor / 2, wc.east, wc.north - .016, wc.north)
  skirt(wc.east, wc.east + .016, wc.north, a.south)

  // Both doorways get a frame: two posts, a head and the stops the leaf shuts on.
  const frame = (from: number, to: number, z0: number, z1: number) => {
    for (const x of [from, to]) slab(x - .03, x + .03, 0, doorHead + .03, z0, z1, m.frame)
    slab(from - .032, to + .032, doorHead - .02, doorHead + .045, z0 - .002, z1 + .002, m.frame)
    for (const [x, h] of [[from, .28], [from, 1.05], [from, 1.8]]) rod(g, [x + .033, y + h, z1 - .012], [x + .033, y + h + .09, z1 - .012], .008, m.iron, 8)
  }
  frame(gate.west, gate.east, gate.north - .006, a.north + .012)
  frame(mid - toiletDoor / 2, mid + toiletDoor / 2, wc.north - .012, wc.north + .056)

  // A concrete beam along the street wall, and the surface wiring to a switch beside the washroom.
  const beam = flatPaint(ceiling)
  slab(a.east - .14, a.east, tall - .16, tall - .002, a.north, a.south, beam)
  const wx = a.west + .012
  wire(g, [[wx, y + 1.36, .72], [wx, y + 1.9, .73], [wx, y + 2.42, .72], [wx, y + 2.43, .1], [wx, y + 2.42, -.36]], .006, '#cfc8b2')
  for (const h of [1.6, 2.1]) slab(a.west, a.west + .02, h, h + .012, .71, .745, m.white)
  slab(a.west, a.west + .025, 1.27, 1.37, .68, .76, m.enamel)
  slab(a.west + .025, a.west + .036, 1.3, 1.34, .708, .732, m.black)

  coils(g, m, y, tall)
  bench(g, m, y, a.west)
  cornerShelf(g, m, y, a.east)
  drum(g, m, y, a.east - .2, 2.32)
  burner(g, m, y, a.east - .2, 2.83)

  // A woven mat where people kneel before the altar.
  slab(-4.2, -2.0, e, e + .007, .72, 1.34, m.mat)

  const brush = broom(83)
  brush.position.set(wc.east + .13, y, a.south - .14)
  brush.rotation.y = Math.PI * .75
  g.add(brush)

  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}

// The beam is painted with the ceiling's own picture.
function flatPaint(p: Picture) {
  return new T.MeshStandardMaterial({ map: p.map, roughness: .93, color: '#d8d2c4', emissive: '#ffffff', emissiveMap: p.map, emissiveIntensity: .05 })
}

type Finishes = ReturnType<typeof finishes>

function turned(g: T.Object3D, [x, y, z]: XYZ, profile: [number, number][], finish: T.Material, sides = 24) {
  const m = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), sides), finish)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
function block(g: T.Object3D, at: XYZ, size: XYZ, finish: T.Material, turn = 0, soft = .006) {
  const m = new T.Mesh(new RoundedBoxGeometry(...size, 2, Math.min(soft, Math.min(...size) * .4)), finish)
  m.position.set(...at)
  m.rotation.y = turn
  g.add(m)
  return m
}
function shade(g: T.Object3D, x: number, y: number, z: number, wide: number, deep: number) {
  const s = contactShadow(wide, deep, .006)
  s.position.set(x, y + .012, z)
  g.add(s)
}

// Great coils of incense hung over the worshippers, each burning from the end of its outer turn.
function coils(g: T.Group, m: Finishes, y: number, tall: number) {
  for (const [x, z, drop, radius, seed] of [[-4.3, .62, .2, .17, 1], [-4.22, 1.42, .3, .15, 2], [-2.18, 2.42, .26, .18, 3], [-3.25, 2.52, .18, .14, 4]]) {
    const top = y + tall - drop, turns = 8, high = .24
    const points = Array.from({ length: turns * 28 + 1 }, (_, i) => {
      const t = i / (turns * 28), a = t * turns * Math.PI * 2 + seed, rr = .018 + (radius - .018) * t
      return new T.Vector3(x + Math.cos(a) * rr, top - high * t, z + Math.sin(a) * rr)
    })
    const curve = new T.CatmullRomCurve3(points)
    g.add(new T.Mesh(new T.TubeGeometry(curve, turns * 56, .0058, 5), m.incense))
    const end = points[points.length - 1]
    const tip = new T.Mesh(new T.SphereGeometry(.0075, 8, 6), m.ember)
    tip.position.copy(end)
    g.add(tip)
    rod(g, [x, y + tall, z], [x, top, z], .0018, m.iron, 4)
    rod(g, [x, y + tall - .006, z], [x, y + tall, z], .02, m.iron, 10)
    // Three threads hold the coil level, and a red slip with the giver's wish hangs below.
    for (let k = 0; k < 3; k++) {
      const p = points[points.length - 1 - k * 9]
      rod(g, [x, top + .03, z], [p.x, p.y, p.z], .0009, m.paper, 3)
    }
    rod(g, [x, top, z], [x, top - high - .06, z], .0009, m.paper, 3)
    block(g, [x, top - high - .17, z], [.085, .23, .002], m.slip, seed * .7, .001)
    block(g, [x, top - high - .17, z], [.05, .17, .0035], m.foil, seed * .7, .001)
    block(g, [x, top - high - .17, z], [.036, .15, .0048], m.slip, seed * .7, .001)
    turned(g, [x, top - high - .34, z], [[0, 0], [.008, .02], [.014, .05], [.004, .058], [0, .058]], m.gold, 10)
  }
}

// A plank bench along the west wall: stacks of joss paper, incense in its wrappers and the red box for gifts.
function bench(g: T.Group, m: Finishes, y: number, west: number) {
  const x = west + .16, from = .5, to = 1.52, top = .46, wood = reclaimed(1)
  block(g, [x, y + top, (from + to) / 2], [.28, .034, to - from], wood)
  for (const z of [from + .06, to - .06]) for (const dx of [-.11, .11]) block(g, [x + dx, y + (top - .017) / 2, z], [.038, top - .017, .045], wood)
  block(g, [x, y + .16, (from + to) / 2], [.03, .045, to - from - .12], wood)
  shade(g, x, y, (from + to) / 2, .42, 1.2)
  const r = random(61)
  const stack = (at: XYZ, high: number, face: T.Material, turn: number) => {
    const size: XYZ = [.17, high, .2]
    block(g, [at[0], at[1] + high / 2, at[2]], size, m.edge, turn, .002)
    block(g, [at[0], at[1] + high + .001, at[2]], [.166, .002, .196], face, turn, .0005)
    for (const along of [-.045, .045]) block(g, [at[0] + Math.sin(turn) * along, at[1] + high / 2, at[2] + Math.cos(turn) * along], [.174, high + .004, .006], m.red, turn, .002)
  }
  const bed = y + top + .017
  stack([x - .02, bed, .64], .11, m.gilt, .06)
  stack([x, bed + .114, .65], .08, m.silver, -.11)
  stack([x - .03, bed, .87], .07, m.silver, -.05)
  stack([x - .02, bed + .074, .87], .09, m.gilt, .16)
  // Loose sheets fanned out where someone was folding them.
  for (let i = 0; i < 5; i++) block(g, [x + .01 + r() * .03, bed + .002 + i * .0016, 1.05 + r() * .04], [.13, .0012, .13], m.gilt, r() * 1.4, .0005)
  // Two bundles of sticks in pink paper, the red ends showing.
  for (const [dx, dz] of [[-.05, 1.2], [.015, 1.21]]) {
    rod(g, [x + dx, bed + .029, dz - .08], [x + dx, bed + .029, dz + .08], .028, m.pink, 12)
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, rr = .023 * Math.sqrt(i / 24)
      rod(g, [x + dx + Math.cos(a) * rr, bed + .029 + Math.sin(a) * rr, dz + .08], [x + dx + Math.cos(a) * rr, bed + .029 + Math.sin(a) * rr, dz + .145], .0016, m.red, 4)
    }
    for (const at of [-.04, .04]) rod(g, [x + dx, bed + .029, dz + at - .006], [x + dx, bed + .029, dz + at + .006], .0292, m.gold, 12)
  }
  // The gift box: red lacquer, gilt corners, a slot and a small brass lock.
  const bz = 1.39
  block(g, [x, bed + .1, bz], [.2, .2, .2], m.lacquer)
  block(g, [x, bed + .207, bz], [.215, .014, .215], m.lacquer)
  block(g, [x, bed + .2148, bz], [.012, .002, .1], m.black, 0, .0005)
  for (const s of [-1, 1]) block(g, [x + .101, bed + .1, bz + s * .09], [.004, .2, .014], m.gold, 0, .001)
  block(g, [x + .103, bed + .12, bz], [.004, .08, .08], m.gold, 0, .001).rotation.x = Math.PI / 4
  block(g, [x + .108, bed + .045, bz], [.012, .035, .03], m.brass)
  // Under it, two round straw kneeling cushions and a tin of candles.
  for (const [i, h] of [0, .058].entries()) {
    turned(g, [x, y + .006 + h, .74 + i * .012], [[0, 0], [.11, 0], [.128, .016], [.128, .04], [.108, .056], [.04, .06], [0, .055]], m.straw)
    for (const rr of [.04, .075, .108]) { const ring = new T.Mesh(new T.TorusGeometry(rr, .004, 5, 30), m.straw); ring.position.set(x, y + .064 + h, .74 + i * .012); ring.rotation.x = Math.PI / 2; g.add(ring) }
  }
  block(g, [x, y + .09, 1.22], [.19, .17, .24], m.tin, .08, .012)
}

// A shelf by the altar for lamp oil, matches and the teapot that fills the offering cups.
function cornerShelf(g: T.Group, m: Finishes, y: number, east: number) {
  const x = east - .095, top = y + 1.12, wood = reclaimed(3)
  block(g, [x, top, .08], [.17, .025, .56], wood)
  for (const z of [-.14, .3]) {
    rod(g, [east, top - .018, z], [east - .16, top - .018, z], .007, m.iron, 6)
    rod(g, [east, top - .17, z], [east - .14, top - .022, z], .007, m.iron, 6)
  }
  const bed = top + .0125
  for (const [z, tall, finish] of [[-.14, .24, m.oil], [-.05, .21, m.oil]] as const) {
    turned(g, [x, bed, z], [[0, 0], [.036, 0], [.038, tall * .66], [.015, tall * .82], [.013, tall], [0, tall]], finish)
    turned(g, [x, bed + tall, z], [[0, 0], [.015, 0], [.015, .018], [0, .02]], m.red, 12)
    block(g, [x - .037, bed + tall * .35, z], [.003, .07, .045], m.paper, 0, .001)
  }
  turned(g, [x, bed, .12], [[0, 0], [.045, 0], [.072, .04], [.068, .09], [.035, .115], [.03, .12], [0, .125]], m.enamel)
  turned(g, [x, bed + .122, .12], [[0, 0], [.012, 0], [.016, .014], [0, .022]], m.blue, 12)
  wire(g, [[x - .01, bed + .06, .18], [x - .015, bed + .085, .215], [x - .02, bed + .11, .235]], .011, '#d9d5c2')
  wire(g, [[x, bed + .1, .06], [x, bed + .08, .025], [x, bed + .045, .045]], .007, '#d9d5c2')
  for (const [i, z] of [.27, .325].entries()) block(g, [x + .01 * i, bed + .02, z], [.055, .038, .036], m.red, i * .4)
}

// The temple drum, its two skins nailed round, on a crossed stand with its stick across the top.
function drum(g: T.Group, m: Finishes, y: number, x: number, z: number) {
  const wood = reclaimed(1)
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    block(g, [x, y + .46, z], [.36, .045, .045], wood, turn)
    for (const s of [-1, 1]) rod(g, [x + Math.cos(turn) * s * .17, y, z - Math.sin(turn) * s * .17], [x + Math.cos(turn) * s * .1, y + .46, z - Math.sin(turn) * s * .1], .017, wood, 8)
  }
  turned(g, [x, y + .483, z], [[0, 0], [.13, 0], [.158, .06], [.168, .13], [.158, .2], [.13, .26], [0, .26]], m.lacquer, 32)
  for (const [h, up] of [[.483, -1], [.743, 1]]) {
    turned(g, [x, y + h - .004, z], [[0, 0], [.135, 0], [.135, .008], [0, .009 + (up > 0 ? .004 : 0)]], m.skin, 32)
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2, stud = new T.Mesh(new T.SphereGeometry(.0075, 8, 6), m.brass)
      stud.position.set(x + Math.cos(a) * .138, y + h - up * .018, z + Math.sin(a) * .138)
      g.add(stud)
    }
  }
  rod(g, [x - .14, y + .765, z + .05], [x + .1, y + .765, z - .07], .011, wood, 8)
  const head = new T.Mesh(new T.SphereGeometry(.026, 12, 10), m.red)
  head.position.set(x + .11, y + .776, z - .075)
  g.add(head)
  shade(g, x, y, z, .46, .46)
}

// The drum for burning paper offerings, on three bricks, full of grey ash and curled black ends.
function burner(g: T.Group, m: Finishes, y: number, x: number, z: number) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + .4
    block(g, [x + Math.cos(a) * .085, y + .028, z + Math.sin(a) * .085], [.1, .056, .058], m.brick, -a)
  }
  turned(g, [x, y + .056, z], [[0, 0], [.135, 0], [.14, .012], [.134, .03], [.148, .17], [.152, .185], [.146, .2], [.158, .3], [.168, .312], [.158, .318], [.146, .3], [.13, .09], [0, .08]], m.tin, 32)
  turned(g, [x, y + .2, z], [[0, .045], [.05, .038], [.1, .016], [.136, 0]], m.ash, 28)
  const r = random(19)
  for (let i = 0; i < 26; i++) {
    const a = r() * 7, d = r() * .1
    const scrap = block(g, [x + Math.cos(a) * d, y + .243 - d * .25 + r() * .006, z + Math.sin(a) * d], [.02 + r() * .03, .0015, .015 + r() * .025], i % 4 ? m.black : m.paper, r() * 6, .0005)
    scrap.rotation.x = (r() - .5) * .8
  }
  for (let i = 0; i < 3; i++) { const ember = new T.Mesh(new T.SphereGeometry(.005, 6, 4), m.ember); ember.position.set(x + (r() - .5) * .12, y + .243, z + (r() - .5) * .12); g.add(ember) }
  for (const s of [-1, 1]) wire(g, [[x + s * .158, y + .32, z - .05], [x + s * .2, y + .3, z], [x + s * .158, y + .32, z + .05]], .006, '#4a4038')
  shade(g, x, y, z, .46, .46)
}
