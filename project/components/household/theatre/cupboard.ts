// The glazed instrument cupboard on the wall: two doors, their stores showing behind the glass, two iron brackets
// under it and the bundles put away on top, as the drawing gives its form. The contents and wear are analogues of
// period clinics. Back on z 0, centred on x, heights above the floor built in.
import * as T from 'three'
import { flat, Parts, type XYZ } from '../../props/parts'
import { board as plank, oldPaint, overlay } from './cupboard-finish'
import { dull, glass, label, lifted, rubber, rust, steel } from './finishes'
import { bottle, gauze, kidneyDish, swabJar } from './instruments'

const wide = .72, deep = .25, low = 1.46, high = 1.98, board = .022

// A slotted iron screw head on a face looking into the room.
function screw(p: Parts, [x, y, z]: XYZ, turn: number) {
  p.add(dull(), new T.CylinderGeometry(.0038, .0045, .0024, 10).rotateX(Math.PI / 2), [x, y, z + .001])
  p.add(rubber(), new T.PlaneGeometry(.0065, .0011).rotateZ(turn), [x, y, z + .0024])
}

export function cupboard() {
  const p = new Parts(), paint = oldPaint('#c9cbb8'), edge = oldPaint('#aeb5a2'), brass = lifted(flat('#8d7538', .42, .75), .2)
  const half = wide / 2, mid = (low + high) / 2, inner = low + board, shelf = low + .25

  // The case: boarded back, sides, floor, one shelf and a top under a stepped cornice.
  plank(p, edge, [wide - board, high - low, .012], [0, mid, .008], .002)
  for (const x of [-half + board / 2, half - board / 2]) plank(p, paint, [board, high - low, deep], [x, mid, deep / 2])
  plank(p, paint, [wide, board, deep], [0, low + board / 2, deep / 2])
  plank(p, paint, [wide - board * 2, .014, deep - .035], [0, shelf, deep / 2 - .01], .002)
  plank(p, paint, [wide, board, deep], [0, high - board / 2, deep / 2])
  plank(p, paint, [wide + .018, .009, deep + .016], [0, high + .0045, (deep + .016) / 2], .004)
  plank(p, edge, [wide + .048, .011, deep + .034], [0, high + .0145, (deep + .034) / 2], .0045)
  plank(p, edge, [wide + .02, .014, deep + .012], [0, low - .006, (deep + .012) / 2], .005)
  // A planted moulding frames a panel on each end, seen from along the wall.
  for (const s of [-1, 1]) {
    const x = s * (half + .0015)
    for (const z of [.045, deep - .04]) plank(p, edge, [.005, high - low - .09, .014], [x, mid, z], .002)
    for (const y of [low + .05, high - .05]) plank(p, edge, [.005, .014, deep - .099], [x, y, (deep + .005) / 2], .002)
  }

  // Two framed doors on butt hinges, the panes held in beads; a glazing bar across each and a turned knob apiece.
  const door = wide / 2 - .004, front = deep + .009, stile = .036
  const paneLow = low + .064, paneHigh = high - .056
  for (const s of [-1, 1]) {
    const x = s * (door / 2 + .002), open = door - stile * 2
    for (const side of [-1, 1]) plank(p, paint, [stile, high - low - .048, .018], [x + side * (door - stile) / 2, mid, front], .004)
    for (const [y, tall] of [[low + .044, .04], [high - .04, .032]]) plank(p, paint, [open, tall, .018], [x, y, front], .004)
    for (const side of [-1, 1]) plank(p, edge, [.006, paneHigh - paneLow, .008], [x + side * (open / 2 - .003), (paneLow + paneHigh) / 2, front + .002], .0025)
    for (const y of [paneLow + .003, paneHigh - .003]) plank(p, edge, [open - .012, .006, .008], [x, y, front + .002], .0025)
    plank(p, edge, [open, .009, .012], [x, shelf + .006, front], .002)
    p.add(glass('#d6e6de', .1), new T.PlaneGeometry(door - stile * 1.7, high - low - .09), [x, mid, front - .002])
    for (const y of [low + .11, high - .1]) {
      p.bar(dull(), [s * (half - .002), y - .03, front + .01], [s * (half - .002), y + .03, front + .01], .0055)
      for (const dy of [-.01, .01]) p.add(rubber(), new T.TorusGeometry(.0056, .0007, 4, 12).rotateX(Math.PI / 2), [s * (half - .002), y + dy, front + .01])
      // The leaf of the hinge let into the stile, with its two screws.
      p.box(dull(), [.02, .05, .002], [s * (half - .017), y, front + .0095], .0008)
      for (const dy of [-.015, .015]) screw(p, [s * (half - .017), y + dy, front + .0105], dy * 60 + s)
    }
    // Rose and knob, turned in one profile.
    const knob = [[0, 0], [.012, 0], [.012, .0025], [.0055, .005], [.0048, .011], [.0105, .016], [.0115, .021], [.0085, .025], [0, .0265]]
    p.add(brass, new T.LatheGeometry(knob.map(([r, h]) => new T.Vector2(r, h)), 20).rotateX(Math.PI / 2), [s * .03, mid + .035, front + .009])
  }

  // Hasp and padlock: the strap hinged on the left door, shut over the staple on the right one.
  const lock = .022, plate = mid - .022, iron = front + .009
  p.box(dull(), [.03, .026, .003], [-.022, plate, iron + .0015], .001)
  for (const y of [-.007, .007]) screw(p, [-.026, plate + y, iron + .003], y * 90)
  p.bar(dull(), [-.006, plate - .013, iron + .004], [-.006, plate + .013, iron + .004], .0034)
  p.box(dull(), [.04, .02, .003], [.012, plate, iron + .005], .0012)
  p.add(rubber(), new T.PlaneGeometry(.007, .016), [lock, plate, iron + .0067])
  p.add(steel(), new T.TorusGeometry(.0072, .0022, 6, 14).rotateY(Math.PI / 2), [lock, plate, iron + .009])
  // The shackle hangs through the staple; the body below it, with rivets and keyway.
  const nose = iron + .012
  p.add(steel(), new T.TorusGeometry(.0105, .0032, 8, 18, Math.PI), [lock, plate - .014, nose])
  for (const x of [-.0105, .0105]) p.bar(steel(), [lock + x, plate - .03, nose], [lock + x, plate - .014, nose], .0032)
  p.box(brass, [.036, .034, .016], [lock, plate - .045, nose], .006)
  p.add(rubber(), new T.CircleGeometry(.0036, 12), [lock, plate - .044, nose + .0082])
  p.add(rubber(), new T.PlaneGeometry(.0026, .009), [lock, plate - .05, nose + .0082])
  for (const x of [-.012, .012]) p.ball(dull(), [.0036, .0036, .002], [lock + x, plate - .033, nose + .008], 8)

  // Lower shelf: the round dressing drum with its band of vents, a stacked linen, a kidney dish and an instrument tin.
  const drum: XYZ = [-.225, inner, .125]
  p.turned(steel(), [[0, 0], [.082, 0], [.086, .008], [.086, .13], [.092, .134], [.092, .15], [.05, .166], [0, .17]], drum, 36)
  for (const y of [.035, .105]) p.add(dull(), new T.TorusGeometry(.0875, .004, 6, 40).rotateX(Math.PI / 2), [drum[0], inner + y, drum[2]])
  for (let i = -4; i <= 4; i++) {
    const a = i * .26
    p.ball(rubber(), [.011, .024, .006], [drum[0] + Math.sin(a) * .086, inner + .07, drum[2] + Math.cos(a) * .086], 8)
  }
  p.box(dull(), [.04, .012, .012], [drum[0], inner + .176, drum[2]], .004)
  gauze(p, [-.03, inner, .13], 14, .12)
  p.box(steel(), [.21, .045, .11], [.19, inner + .023, .15], .012)
  p.box(dull(), [.214, .008, .114], [.19, inner + .046, .15], .003)
  p.add(label('手術器械', '#7a1f16'), new T.PlaneGeometry(.09, .028), [.19, inner + .022, .2063])
  kidneyDish(p, [.19, inner + .05, .15], .08)

  // Upper shelf: spirit and iodine, injection stock, swabs and rolled bandages.
  const up = shelf + .007
  for (const [x, words, r, tall, colour] of [[-.3, '酒精', .034, .17, '#9fc0b2'], [-.225, '碘酒', .027, .14, '#4a1f06'],
    [-.16, '紅藥水', .024, .12, '#5a120c'], [-.055, '針劑', .02, .085, '#5a2e0c'], [-.01, '針劑', .02, .085, '#5a2e0c']] as const) bottle(p, [x, up, .12 + (r - .025) * 2], words, r, tall, colour)
  swabJar(p, [.09, up, .125])
  for (const [x, y] of [[.19, 0], [.255, 0], [.305, 0], [.222, .056], [.282, .056]]) {
    p.add(flat('#dedac8', 1), new T.CylinderGeometry(.029, .029, .09, 20).rotateX(Math.PI / 2), [x, up + .029 + y, .12])
    p.add(flat('#bdb7a0', 1), new T.TorusGeometry(.013, .0035, 6, 16), [x, up + .029 + y, .166])
  }

  // Angle-iron brackets screwed to the wall, a welded diagonal under each, rusting at the screws.
  for (const x of [-.27, .27]) {
    p.box(dull(), [.028, .2, .006], [x, low - .113, .004], .001)
    p.box(dull(), [.028, .006, .2], [x, low - .016, .1], .001)
    p.bar(dull(), [x, low - .19, .008], [x, low - .022, .178], .0065)
    for (const y of [low - .045, low - .178]) {
      p.add(rust(), new T.CylinderGeometry(.0075, .0085, .005, 6).rotateX(Math.PI / 2), [x, y, .0095])
      p.add(rubber(), new T.PlaneGeometry(.01, .0018).rotateZ(x * 4 + y * 9), [x, y, .0122])
    }
  }

  // Put away on top: two cartons and a bundle of washed linen knotted in a cloth.
  const top = high + .02
  p.box(flat('#a9854e', .9), [.25, .14, .2], [-.21, top + .07, .12], .008)
  p.box(flat('#c2a56f', .7), [.052, .002, .201], [-.21, top + .141, .12], 0)
  p.add(label('脫脂棉', '#31446a'), new T.PlaneGeometry(.14, .07), [-.21, top + .068, .2205])
  p.box(flat('#c9c2a8', .9), [.19, .085, .17], [-.19, top + .183, .11], .008)
  p.add(label('手套', '#8e2a20'), new T.PlaneGeometry(.11, .05), [-.19, top + .182, .1955])
  // Washed sheets folded and tied with tape, each fold showing at the front.
  for (let i = 0; i < 4; i++) p.box(flat(i % 2 ? '#c6c4b2' : '#b4bcaa', 1), [.27 - i * .006, .034, .2 - i * .004], [.16 + Math.sin(i * 4) * .006, top + .017 + i * .033, .12], .016)
  const tape = flat('#6b5f46', 1)
  for (const x of [.09, .23]) {
    for (const z of [.018, .221]) p.box(tape, [.012, .134, .004], [x, top + .067, z], .001)
    p.box(tape, [.012, .004, .207], [x, top + .134, .12], .001)
  }
  p.cord(tape, [[.2, top + .134, .17], [.23, top + .15, .2], [.255, top + .137, .222], [.262, top + .09, .228]], .0035)
  const g = p.group()
  // Grime round the knobs and hasp, rust run from the hinges and bracket screws, dust on the panes.
  const face = front + .0096
  for (const s of [-1, 1]) {
    overlay(g, 'hands', .036, .15, [s * .02, mid - .005, face])
    overlay(g, 'rust', .026, .07, [s * (half - .017), low + .062, face + .0012])
    overlay(g, 'dust', door - stile * 2 - .012, paneHigh - paneLow - .012, [s * (door / 2 + .002), (paneLow + paneHigh) / 2, front - .0012])
    overlay(g, 'rust', .05, .17, [s * .27, low - .265, .0018])
  }
  // The shade the case and its brackets throw on the wall, falling below the lamps.
  overlay(g, 'shade', wide + .11, high - low + .2, [0, mid - .065, .001])
  return g
}
