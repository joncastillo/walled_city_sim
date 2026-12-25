// The glazed instrument cupboard on the wall: two doors, their stores showing behind the glass, two iron brackets
// under it and the bundles put away on top, as the drawing gives its form. The contents and wear are analogues of
// period clinics. Back on z 0, centred on x, heights above the floor built in.
import * as T from 'three'
import { flat, Parts, type XYZ } from '../../props/parts'
import { dull, enamel, glass, label, rubber, rust, steel } from './finishes'
import { bottle, gauze, kidneyDish, swabJar } from './instruments'

const wide = .72, deep = .25, low = 1.46, high = 1.98, board = .022

export function cupboard() {
  const p = new Parts(), paint = enamel('#c9cbb8'), edge = enamel('#aeb5a2'), brass = flat('#8d7538', .42, .75)
  const half = wide / 2, mid = (low + high) / 2, inner = low + board, shelf = low + .25

  // The case: boarded back, sides, floor, one shelf and a top that oversails as a plain cornice.
  p.box(edge, [wide - board, high - low, .012], [0, mid, .008], .002)
  for (const x of [-half + board / 2, half - board / 2]) p.box(paint, [board, high - low, deep], [x, mid, deep / 2], .004)
  p.box(paint, [wide, board, deep], [0, low + board / 2, deep / 2], .004)
  p.box(paint, [wide - board * 2, .014, deep - .035], [0, shelf, deep / 2 - .01], .002)
  p.box(paint, [wide, board, deep], [0, high - board / 2, deep / 2], .004)
  p.box(edge, [wide + .045, .02, deep + .032], [0, high + .01, (deep + .032) / 2], .007)
  p.box(edge, [wide + .02, .014, deep + .012], [0, low - .006, (deep + .012) / 2], .005)

  // Two framed doors on butt hinges; reeded glazing bar across each, a knob apiece and the hasp that locks them.
  const door = wide / 2 - .004, front = deep + .009, stile = .036
  for (const s of [-1, 1]) {
    const x = s * (door / 2 + .002)
    for (const side of [-1, 1]) p.box(paint, [stile, high - low - .048, .018], [x + side * (door - stile) / 2, mid, front], .004)
    for (const [y, tall] of [[low + .044, .04], [high - .04, .032]]) p.box(paint, [door - stile * 2, tall, .018], [x, y, front], .004)
    p.box(edge, [door - stile * 2, .009, .012], [x, shelf + .006, front], .002)
    p.add(glass('#d6e6de', .13), new T.PlaneGeometry(door - stile * 1.7, high - low - .09), [x, mid, front - .002])
    for (const y of [low + .11, high - .1]) {
      p.bar(dull(), [s * (half - .002), y - .03, front + .01], [s * (half - .002), y + .03, front + .01], .0055)
      for (const dy of [-.018, .018]) p.ball(rust(), [.007, .007, .005], [s * (half - .016), y + dy, front + .01], 6)
    }
    p.ball(brass, [.022, .022, .022], [s * .03, mid + .035, front + .022], 12)
    p.bar(brass, [s * .03, mid + .035, front + .006], [s * .03, mid + .035, front + .018], .005)
    p.box(dull(), [.05, .022, .004], [s * .026, mid - .02, front + .011], .001)
  }
  p.add(dull(), new T.TorusGeometry(.009, .0028, 6, 14), [0, mid - .025, front + .018])
  p.add(steel(), new T.TorusGeometry(.012, .0035, 8, 18, Math.PI), [0, mid - .044, front + .022])
  p.box(brass, [.036, .038, .018], [0, mid - .064, front + .022], .005)
  p.box(rubber(), [.005, .012, .002], [0, mid - .066, front + .0315], .001)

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

  // Angle-iron brackets screwed to the wall, rusting at the screws.
  for (const x of [-.27, .27]) {
    p.box(dull(), [.028, .2, .006], [x, low - .113, .004], .001)
    p.box(dull(), [.028, .006, .2], [x, low - .016, .1], .001)
    p.bar(dull(), [x, low - .19, .008], [x, low - .022, .178], .0065)
    for (const y of [low - .045, low - .19]) p.ball(rust(), [.015, .015, .012], [x, y, .009], 8)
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
  return p.group()
}
