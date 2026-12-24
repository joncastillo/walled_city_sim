import * as T from 'three'
import { GOODS, type Materials, type Parts } from './kit'

// What stands inside each trade's shop. x0 to x1 is the clear width, front the shop line and back the rear wall.
// The goods are a period general picture of each trade: who traded in these bays in 1989 is not recorded.
export type Trade = 'rice' | 'medicine' | 'hardware' | 'grocer' | 'barber' | 'tailor' | 'stationer' | 'cafe' | 'bicycles' | 'parts' | 'food'
export type Room = { p: Parts, m: Materials, x0: number, x1: number, front: number, back: number, r: () => number, low: boolean }

// A row of packs, tins or jars standing along a shelf.
function row({ p, m, r, low }: Room, x0: number, x1: number, y: number, z: number, kinds: number[], size = 1) {
  for (let x = x0; x < x1 - .1;) {
    const w = (.09 + r() * .14) * size, h = (.12 + r() * .18) * size, cell = kinds[Math.floor(r() * kinds.length)]
    const round = r() < .4
    const g = round ? new T.CylinderGeometry(w * .48, w * .48, h, low ? 6 : 10) : new T.BoxGeometry(w * .94, h, w * (.7 + r() * .5))
    g.rotateY(round ? r() * 6 : (r() - .5) * .25).translate(x + w / 2, y + h / 2, z + (r() - .5) * .05)
    p.add(m.goods, p.packed(g, cell % GOODS))
    // Some stand two high.
    if (!low && !round && r() < .25) p.add(m.goods, p.packed(new T.BoxGeometry(w * .8, h * .6, w * .7).translate(x + w / 2, y + h * 1.3, z), cell))
    x += w + .012
  }
}

// Plank shelving against the back wall, on uprights.
function shelves(room: Room, x0: number, x1: number, levels: number[], kinds: number[], size = 1) {
  const { p, m, back } = room
  for (const x of [x0, (x0 + x1) / 2, x1]) p.box(m.wood, x - .025, x + .025, 0, levels[levels.length - 1] + .36, back + .02, back + .36)
  for (const y of levels) {
    p.box(m.wood, x0 - .03, x1 + .03, y - .03, y, back + .02, back + .38)
    row(room, x0 + .04, x1 - .02, y, back + .22, kinds, size)
  }
}

// A sack rolled open at the neck, slumped on the floor.
function sack({ p, m, r }: Room, x: number, z: number, y = 0) {
  const g = new T.LatheGeometry([[0, 0], [.19, .01], [.235, .09], [.225, .26], [.19, .4], [.15, .45], [.175, .5], [.15, .52], [0, .49]].map(([a, b]) => new T.Vector2(a, b)), 12)
  const at = g.attributes.position
  for (let i = 0; i < at.count; i++) { const k = 1 + .09 * Math.sin(at.getX(i) * 31 + at.getY(i) * 17 + at.getZ(i) * 23); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k * .9) }
  g.computeVertexNormals()
  p.add(m.goods, p.packed(g, r() < .5 ? 6 : 10).rotateY(r() * 6).translate(x, y, z))
}

// A counter with a plank top across part of the shop.
function counter(room: Room, x0: number, x1: number, z: number) {
  const { p, m } = room
  p.box(m.wood, x0, x1, .08, .92, z - .2, z + .2, 1)
  p.box(m.iron, x0 + .02, x1 - .02, 0, .08, z - .17, z + .17)
  for (let x = x0; x <= x1 + .01; x += (x1 - x0) / 4) p.box(m.wood, x - .015, x + .015, .1, .9, z + .2, z + .216, .5)
  p.box(m.wood, x0 - .04, x1 + .04, .92, .965, z - .25, z + .25, .7)
}

function stool({ p, m }: Room, x: number, z: number, y = .46) {
  p.add(m.wood, new T.CylinderGeometry(.15, .15, .045, 14).translate(x, y, z))
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.rod(m.iron, [x + a * .08, y - .02, z + b * .08], [x + a * .13, 0, z + b * .13], .013)
}

export const trades: Record<Trade, (room: Room) => void> = {
  rice(room) {
    const { p, m, x0, x1, front, back, r } = room
    shelves(room, x1 - 1.4, x1 - .08, [.9, 1.35, 1.8], [2, 6, 1, 3])
    // Wooden rice bins with heaped grain and a price stick, sacks stacked behind.
    for (let i = 0; i < 3; i++) {
      const x = x0 + .42 + i * .56, z = front - .42
      p.box(m.wood, x - .25, x + .25, 0, .5, z - .24, z + .24, .6)
      p.add(m.enamel, new T.SphereGeometry(.23, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .32, 1).translate(x, .5, z))
      p.box(m.wood, x - .008, x + .008, .5, .74, z, z + .014)
      p.add(m.goods, p.packed(new T.BoxGeometry(.13, .09, .012).translate(x, .77, z + .01), 3))
    }
    for (let i = 0; i < 4; i++) sack(room, x0 + .3 + i * .48 + r() * .08, back + .35)
    for (let i = 0; i < 2; i++) sack(room, x0 + .55 + i * .5, back + .36, .45)
  },
  medicine(room) {
    const { p, m, x0, x1, front, back } = room
    // The wall of small drawers, each with its brass pull and label, jars along the top.
    for (let x = x0 + .1; x < x1 - .4; x += .3) for (let y = .55; y < 1.85; y += .19) {
      p.box(m.wood, x, x + .28, y, y + .17, back + .02, back + .3, .4)
      p.add(m.goods, p.packed(new T.PlaneGeometry(.12, .055).translate(x + .14, y + .115, back + .303), 3))
      p.add(m.steel, new T.SphereGeometry(.014, 6, 5).translate(x + .14, y + .055, back + .31))
    }
    row(room, x0 + .12, x1 - .45, 2.07, back + .18, [3, 13, 7, 4], 1)
    counter(room, x0 + .15, x0 + 2.1, front - .5)
    row(room, x0 + .25, x0 + 1.2, .965, front - .5, [13, 3, 7], .9)
  },
  hardware(room) {
    const { p, m, x0, x1, front, back, r } = room
    shelves(room, x0 + .08, x0 + 1.7, [.5, .95, 1.4, 1.85], [9, 15, 1, 11, 5])
    // Enamel basins stacked, pails hung from a rail, brooms upright by the door and coils of rope.
    for (let i = 0; i < 5; i++) p.add(i % 2 ? m.steel : m.enamel, new T.CylinderGeometry(.25, .17, .075, 18).translate(x1 - .5, .05 + i * .065, front - .4))
    p.rod(m.iron, [x0 + 1.75, 2.28, front - .3], [x1 - .1, 2.28, front - .3], .016)
    for (let x = x0 + 2; x < x1 - .2; x += .34) {
      const drop = 1.82 + r() * .14
      p.add(r() < .5 ? m.steel : m.enamel, new T.CylinderGeometry(.14, .11, .24, 14).translate(x, drop, front - .3))
      p.rod(m.iron, [x, 2.28, front - .3], [x, drop + .11, front - .3], .004, 4)
      p.add(m.rubber, new T.TorusGeometry(.145, .008, 5, 16).rotateX(Math.PI / 2).translate(x, drop + .12, front - .3))
    }
    for (let i = 0; i < 4; i++) {
      const x = x1 - .12 - i * .09, lean = front - .22 - i * .04
      p.rod(m.wood, [x, .3, lean], [x - .02, 1.45, lean - .2], .014)
      p.add(m.goods, p.packed(new T.ConeGeometry(.09, .34, 9).translate(x, .17, lean), 6))
    }
    for (let i = 0; i < 4; i++) p.add(m.goods, p.packed(new T.TorusGeometry(.17, .045, 7, 18).rotateX(Math.PI / 2).translate(x0 + 2.2, .05 + i * .085, front - .55), 10))
    shelves(room, x0 + 1.95, x1 - .1, [.45, .9, 1.35], [15, 11, 2, 6])
  },
  grocer(room) {
    const { p, m, x0, x1, front, back, r } = room
    shelves(room, x0 + .08, x1 - .08, [.45, .86, 1.27, 1.68, 2.05], [0, 1, 2, 3, 4, 5, 7, 8, 12, 13])
    counter(room, x0 + .1, x0 + 1.25, front - .45)
    for (let i = 0; i < 4; i++) {
      const x = x0 + .28 + i * .25
      p.add(m.mirror, new T.CylinderGeometry(.085, .085, .2, 12).translate(x, 1.075, front - .45))
      p.add(m.steel, new T.CylinderGeometry(.06, .06, .03, 10).translate(x, 1.19, front - .45))
    }
    // Cartons stacked at the door and an open crate of bottles.
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) p.add(m.goods, p.packed(new T.BoxGeometry(.44, .3, .36).rotateY((r() - .5) * .12).translate(x1 - .3 - j * .46 - i * .2, .15 + i * .31, front - .3), 0))
    sack(room, x0 + 1.55, front - .35)
  },
  barber(room) {
    const { p, m, x0, x1, front, back } = room
    for (let i = 0; i < 2; i++) {
      const x = x0 + .85 + i * 1.55, z = back + .75
      p.box(m.wood, x - .42, x + .42, .9, 1.92, back + .01, back + .04, .6)
      p.add(m.mirror, new T.PlaneGeometry(.72, .9).translate(x, 1.41, back + .045))
      p.box(m.enamel, x - .5, x + .5, .82, .86, back + .02, back + .24)
      row(room, x - .4, x + .25, .86, back + .13, [3, 9, 14, 7], .7)
      p.add(m.steel, new T.CylinderGeometry(.24, .28, .05, 20).translate(x, .03, z))
      p.add(m.steel, new T.CylinderGeometry(.055, .055, .4, 12).translate(x, .25, z))
      p.box(m.rubber, x - .27, x + .27, .46, .57, z - .24, z + .26)
      p.box(m.rubber, x - .24, x + .24, .62, 1.22, z + .24, z + .33)
      for (const s of [-1, 1]) { p.box(m.enamel, x + s * .28 - .035, x + s * .28 + .035, .7, .75, z - .2, z + .24); p.rod(m.steel, [x + s * .28, .52, z - .14], [x + s * .28, .71, z - .14], .016) }
      p.rod(m.steel, [x, .3, z - .24], [x, .16, z - .46], .016)
      p.box(m.steel, x - .18, x + .18, .14, .17, z - .54, z - .42)
    }
    stool(room, x1 - .3, front - .4)
    p.rod(m.iron, [x0 + .15, 1.9, back + .06], [x0 + .15, 1.9, back + .5], .012)
    p.box(m.enamel, x0 + .12, x0 + .18, 1.3, 1.88, back + .2, back + .46)
  },
  tailor(room) {
    const { p, m, x0, x1, front, back, r } = room
    // Bolts of cloth end on in racks, a cutting table and two jackets on hangers.
    for (let y = .75; y < 2.1; y += .26) {
      p.box(m.wood, x0 + .06, x0 + 2.05, y - .15, y - .12, back + .02, back + .5)
      for (let x = x0 + .18; x < x0 + 2; x += .17 + r() * .03) p.add(m.goods, p.packed(new T.CylinderGeometry(.075, .075, .48, 10).rotateX(Math.PI / 2).translate(x, y - .045, back + .27), [2, 7, 8, 11, 14, 15, 9][Math.floor(r() * 7)]))
    }
    counter(room, x1 - 1.6, x1 - .15, front - .65)
    for (let i = 0; i < 3; i++) p.add(m.goods, p.packed(new T.CylinderGeometry(.06, .06, .8, 10).rotateZ(Math.PI / 2).rotateY(.3 * i).translate(x1 - .9, 1.03 + i * .05, front - .65), 8 + i * 3))
    p.rod(m.iron, [x0 + 2.2, 2.2, back + .35], [x1 - .08, 2.2, back + .35], .014)
    for (let i = 0; i < 4; i++) {
      const x = x0 + 2.38 + i * .32
      const coat = new T.Shape([[-.05, 0], [-.2, -.07], [-.24, -.62], [-.15, -.62], [-.14, -.24], [-.15, -.78], [.15, -.78], [.14, -.24], [.15, -.62], [.24, -.62], [.2, -.07], [.05, 0], [0, -.09]].map(([a, b]) => new T.Vector2(a, b)))
      p.add(m.goods, p.packed(new T.ExtrudeGeometry(coat, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .02, bevelSegments: 2 }).scale(1, 1, 1), [15, 11, 14, 3][i]).rotateY(.5).translate(x, 2.08, back + .35))
      p.rod(m.steel, [x, 2.08, back + .35], [x, 2.21, back + .35], .005, 4)
    }
  },
  stationer(room) {
    const { x0, x1, front, p, m, r } = room
    shelves(room, x0 + .08, x1 - .08, [.55, .85, 1.15, 1.45, 1.75, 2.05], [2, 3, 4, 8, 9, 13, 14], .72)
    counter(room, x0 + .6, x1 - .6, front - .45)
    row(room, x0 + .7, x1 - .7, .965, front - .45, [1, 5, 9, 12], .65)
    // Paper kites, bags and toys pegged on strings across the head of the shop.
    p.rod(m.iron, [x0, 2.3, front - .18], [x1, 2.3, front - .18], .004, 4)
    for (let x = x0 + .15; x < x1 - .15; x += .16 + r() * .1) {
      const long = .16 + r() * .26
      p.add(m.goods, p.packed(new T.BoxGeometry(.11, long, .02).rotateY((r() - .5) * .8).translate(x, 2.29 - long / 2, front - .18), Math.floor(r() * 16)))
    }
  },
  cafe(room) {
    const { p, m, x0, x1, front, back, r } = room
    shelves(room, x0 + .08, x0 + 1.4, [1.2, 1.6, 2.0], [3, 4, 12, 13, 7])
    counter(room, x0 + .1, x0 + 1.4, back + .75)
    for (let i = 0; i < 2; i++) p.add(m.steel, new T.CylinderGeometry(.14, .14, .34, 16).translate(x0 + .42 + i * .36, 1.14, back + .75))
    for (let y = .97; y < 1.2; y += .045) p.add(m.enamel, new T.CylinderGeometry(.05, .04, .04, 12).translate(x0 + 1.15, y, back + .75))
    // Round folding tables with stools, a cup or two left standing.
    for (const [x, z] of [[x1 - .55, front - .5], [x1 - 1.55, front - .85]]) {
      p.add(m.enamel, new T.CylinderGeometry(.33, .33, .035, 24).translate(x, .72, z))
      p.add(m.steel, new T.TorusGeometry(.33, .012, 6, 28).rotateX(Math.PI / 2).translate(x, .72, z))
      for (const s of [-1, 1]) { p.rod(m.iron, [x - .2 * s, 0, z - .15], [x + .2 * s, .71, z + .1], .016); stool(room, x + s * .46, z + (r() - .5) * .2) }
      p.add(m.enamel, new T.CylinderGeometry(.04, .03, .07, 10).translate(x + .1, .775, z + .05))
    }
  },
  food(room) {
    const { x0, x1, front, p, m } = room
    trades.grocer(room)
    for (let i = 0; i < 3; i++) p.add(m.steel, new T.CylinderGeometry(.14, .14, .34, 14).translate(x0 + 1.9 + i * .3, .17, front - .7))
    void x1
  },
  bicycles(room) {
    const { p, m, x0, x1, front, back, r } = room
    // Wheels hung in a row on the back wall, tyres on a rail, a work stand and tins of grease on a bench.
    const wheel = (x: number, y: number, z: number, radius: number) => {
      p.add(m.rubber, new T.TorusGeometry(radius, .022, 7, 30).translate(x, y, z))
      p.add(m.steel, new T.TorusGeometry(radius - .03, .009, 5, 30).translate(x, y, z))
      p.add(m.steel, new T.CylinderGeometry(.028, .028, .09, 10).rotateX(Math.PI / 2).translate(x, y, z))
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; p.rod(m.steel, [x, y, z + (k % 2 ? .03 : -.03)], [x + Math.cos(a) * (radius - .03), y + Math.sin(a) * (radius - .03), z], .0022, 3) }
    }
    for (let x = x0 + .42; x < x1 - .2; x += .68) wheel(x, 1.72 + (r() - .5) * .1, back + .09 + r() * .05, .31)
    p.rod(m.iron, [x0, 2.3, front - .35], [x1, 2.3, front - .35], .016)
    for (let x = x0 + .3; x < x0 + 1.7; x += .24 + r() * .12) p.add(m.rubber, new T.TorusGeometry(.26, .02, 6, 26).rotateY(Math.PI / 2 + (r() - .5) * .3).translate(x, 2.04, front - .35))
    shelves(room, x1 - 1.3, x1 - .08, [.45, .85], [11, 15, 5])
    counter(room, x0 + .1, x0 + 1.5, back + .6)
    row(room, x0 + .2, x0 + 1.35, .965, back + .6, [11, 5, 15, 1], .7)
  },
  parts(room) {
    const { x0, x1, front, p, m } = room
    shelves(room, x0 + .08, x1 - .08, [.4, .8, 1.2, 1.6, 2], [0, 0, 11, 15, 2, 5], 1.15)
    counter(room, x0 + .9, x1 - .9, front - .55)
    for (let i = 0; i < 3; i++) p.add(m.rubber, new T.TorusGeometry(.2, .075, 8, 22).rotateX(Math.PI / 2).translate(x1 - .42, .08 + i * .15, front - .4))
  },
}
