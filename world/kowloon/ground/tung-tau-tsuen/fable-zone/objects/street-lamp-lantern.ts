import * as T from 'three'
import { cellUV, creased, parts, sheet, type V3 } from './canvas-lorry-kit'
import { lampCell, lampSkins } from './street-lamp-skins'

// The lantern of the street lamp: a side-entry low-pressure sodium lantern for a 90 W lamp, of the general form
// of the British-made ones Hong Kong bought in the 1970s and 1980s (GEC Z9554 and its like): a one-piece cast
// aluminium canopy with a turned-down rim, the control gear under a tray at the column end, and a clear acrylic
// bowl whose side walls are moulded in upright prisms. Which make stood on this road is not recorded.
// Built along -z from its spigot at the origin; the joint between canopy and bowl is at y -0.02.
const LONG = 1.04, WIDE = .28, RIM = -.02
// Where things sit along the length, as a share of it: the gear tray, then the bowl.
const TRAY = [.06, .355], BOWL = [.375, .975]

// Half the lantern's width at a place along it (0 at the spigot, 1 at the nose): blunt at both ends.
const halfWide = (t: number) => Math.max(.002, WIDE / 2 * (1 - Math.abs(2 * t - 1) ** 3.4) ** .42)
const hump = (v: number, e: number, root: number) => Math.max(0, 1 - Math.abs(v) ** e) ** root

// The canopy: a shell over the whole length, highest over the gear, with the cast spine along its top, cooling
// fins across the gear end, and a rim that turns down 2 cm and back in, so it has an edge from below.
function canopy() {
  const along = 140, arc = 22
  const g = sheet(along + 1, arc + 5, (i, j) => {
    const t = i / along, w = halfWide(t), high = w / (WIDE / 2) * (.085 - .032 * t), z = -t * LONG
    // The first and last two columns are the rim; between them the arc goes over from +x to -x.
    const lip = Math.min(.009, w * .5)
    if (j < 2 || j > arc + 2) { const side = j < 2 ? 1 : -1, inner = j === 0 || j === arc + 4; return [[side * (w - (inner ? lip : 0)), RIM - .002, z], [inner ? .04 : .06, t * 1.5], null] }
    const s = Math.cos((j - 2) / arc * Math.PI), x = w * s
    let y = high * hump(s, 2.4, .5)
    const body = T.MathUtils.smoothstep(t, .04, .1) * (1 - T.MathUtils.smoothstep(t, .9, .97))
    y += .004 * Math.exp(-((x / .011) ** 2)) * body
    // Five fins over the gear, 35 mm apart, each a centimetre wide, dying out toward the rim.
    const f = (t * LONG - .1) / .035, on = f > 0 && f < 5 ? T.MathUtils.smoothstep(.5 - Math.abs(f % 1 - .5), .28, .42) : 0
    y += .005 * on * hump(s, 4, 1) * (Math.abs(s) < .8 ? 1 : 0)
    return [[x, RIM + y, z], [.5 + x / .3, t * 1.5], null]
  })
  return creased(g, .75)
}

// A pan hung under the rim between two places along the lantern: flat-bottomed for the gear tray, deep and
// round for the bowl. flute, when given, moulds upright prisms into its side walls.
function pan([from, to]: number[], deep: number, inset: number, square: number, rows: number, cols: number, flute = 0) {
  return sheet(rows + 1, cols + 1, (i, j) => {
    const p = i / rows, s = j / cols * 2 - 1, t = from + (to - from) * p
    const ends = hump(2 * p - 1, square, 1 / square * 1.4), w = (halfWide(t) - inset) * (.55 + .45 * ends)
    const drop = deep * hump(s, square, 1 / square * 1.5) * ends
    let x = w * s
    if (flute) {
      // Prisms only where the wall is steep, and not at the rounded ends.
      const wall = T.MathUtils.smoothstep(Math.abs(s), .5, .72) * (1 - T.MathUtils.smoothstep(Math.abs(s), .95, 1)) * T.MathUtils.smoothstep(ends, .7, .95)
      x += Math.sign(s) * .0032 * (i % 2 ? 1 : -.2) * wall
    }
    return [[x, RIM - drop, -t * LONG], [p, j / cols], null]
  })
}

// The line of the bowl's rim, for its frame and gasket.
function rimLine(inset: number, y: number): V3[] {
  const line: V3[] = [], n = 22
  for (let k = 0; k <= n; k++) { const p = k / n, t = BOWL[0] + (BOWL[1] - BOWL[0]) * p, w = (halfWide(t) - inset) * (.55 + .45 * hump(2 * p - 1, 3, 1 / 3 * 1.4)); line.push([w, y, -t * LONG]) }
  return line.concat(line.slice(1, -1).reverse().map(([x, yy, z]) => [-x, yy, z] as V3))
}

// The 90 W lamp: a clear outer glass 53 cm long on a bayonet cap, and in it the arc tube bent back on itself.
function lamp(k: ReturnType<typeof parts>, z0: number) {
  const s = lampSkins(), y = RIM - .05
  // Bulkhead between gear and bowl, the porcelain holder on it, the lamp's cap.
  k.put(s.plates, cellUV(new T.BoxGeometry(WIDE - .11, .046, .005), lampCell('back')), [0, RIM - .024, z0 + .004])
  k.put(s.plates, cellUV(new T.CylinderGeometry(.027, .03, .05, 14).rotateX(Math.PI / 2), lampCell('white')), [0, y, z0 - .025])
  k.put(s.plates, cellUV(new T.CylinderGeometry(.021, .021, .03, 14).rotateX(Math.PI / 2), lampCell('dark')), [0, y, z0 - .062])
  k.put(s.glass, new T.CapsuleGeometry(.033, .44, 6, 16).rotateX(Math.PI / 2), [0, y, z0 - .075 - .253])
  // The arc tube: two legs side by side and the bend at the far end. Its glass is dimpled; the dimples are paint.
  const legs = .4, far = z0 - .09 - legs
  for (const x of [-.011, .011]) k.put(s.tube, new T.CylinderGeometry(.0085, .0085, legs, 10).rotateX(Math.PI / 2).rotateZ(x > 0 ? 0 : Math.PI), [x, y, z0 - .09 - legs / 2])
  const bend = new T.TorusGeometry(.011, .0085, 8, 12, Math.PI).rotateX(Math.PI / 2)
  const uv = bend.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + uv.getX(i) * .1, uv.getY(i))
  k.put(s.tube, bend, [0, y, far])
  // A sprung wire ring carries the free end of the glass from the canopy.
  k.put(s.plates, cellUV(new T.TorusGeometry(.0345, .0025, 6, 18), lampCell('back')), [0, y, far - .03])
  k.rod(s.plates, [0, y + .034, far - .03], [0, RIM + .012, far - .03], .0025, 6, 4)
}

export function lantern() {
  const s = lampSkins(), k = parts()
  k.put(s.canopy, canopy())
  // Inside the canopy: the white-painted lining that the lamp shines against.
  k.put(s.plates, cellUV(sheet(41, 2, (i, j) => { const t = i / 40, w = halfWide(t) - .008; return [[(j ? 1 : -1) * w, RIM + .0005 + .03 * hump(2 * t - 1, 2, 1), -t * LONG], [j, t], null] }), lampCell('white')))
  // The tray takes the sooty lower part of the canopy's picture: no bird has sat under it.
  const tray = pan(TRAY, .052, .012, 7, 26, 18), tuv = tray.attributes.uv
  for (let i = 0; i < tuv.count; i++) tuv.setY(i, tuv.getY(i) * .35 + .02)
  k.put(s.canopy, creased(tray, .7))
  // Two quarter-turn screws hold the gear tray up.
  for (const t of [.12, .3]) k.put(s.plates, cellUV(new T.CylinderGeometry(.007, .007, .005, 8), lampCell('dark')), [0, RIM - .0535, -t * LONG])
  const bowl = new T.Mesh(creased(pan(BOWL, .105, .017, 3, 132, 24, 1), .5), s.bowl)
  bowl.name = 'street-lamp-bowl'
  bowl.renderOrder = 2
  // The bowl's aluminium frame and the dark gasket it shuts against.
  k.pipe(s.canopy, rimLine(.012, RIM - .006), .007, 6, .5, .3, true, .04)
  k.pipe(s.plates, rimLine(.012, RIM + .001), .005, 5, .5, 4, true, .05).attributes.uv.array.forEach((_, i, a) => { a[i] = i % 2 ? .8 : .9 })
  // Hinge knuckles on one side, two sprung toggle catches on the other.
  for (const t of [.5, .85]) {
    const w = halfWide(t) - .004, z = -t * LONG
    k.put(s.plates, cellUV(new T.CylinderGeometry(.006, .006, .05, 8).rotateX(Math.PI / 2), lampCell('back')), [w, RIM - .004, z])
    k.put(s.plates, cellUV(new T.BoxGeometry(.006, .04, .022), lampCell('back')), [-w - .002, RIM - .002, z], [0, 0, .12])
    k.put(s.plates, cellUV(new T.TorusGeometry(.011, .002, 5, 10).rotateY(Math.PI / 2), lampCell('back')), [-w - .003, RIM - .022, z])
  }
  lamp(k, -BOWL[0] * LONG - .012)
  // Spigot socket on the end of the arm, with its two clamp bolts.
  k.put(s.canopy, new T.CylinderGeometry(.05, .056, .2, 14).rotateX(Math.PI / 2), [0, RIM + .012, .03])
  for (const z of [.02, .08]) k.put(s.plates, cellUV(new T.CylinderGeometry(.008, .008, .02, 6), lampCell('dark')), [0, RIM + .07, z])
  const g = k.finish('street-lamp-lantern')
  g.add(bowl)
  return g
}
