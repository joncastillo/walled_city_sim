// Three painted boards on iron brackets by the east window, holding the clinic's spare stock: cartons and bottles with
// printed labels, paper dose envelopes, an ampoule box, gauze and bandage. Back to the wall at z 0, floor at y 0.
// The boards and their heights follow the drawn prop it replaces; what stands on them is inferred.
import * as T from 'three'
import { flat, Parts, type XYZ } from '../../props/parts'
import { pressureGauge } from '../surgery'
import { bottle, carton, painted, shade } from './kit'

const wide = .62, deep = .2, thick = .022, gap = .002

function board(p: Parts, y: number) {
  p.box(painted('#8fa08c'), [wide, thick, deep], [0, y - thick / 2, gap + deep / 2], .004)
  for (const x of [-.24, .24]) {
    const iron = flat('#2e2b26', .55, .5)
    p.box(iron, [.022, .15, .004], [x, y - thick - .075, gap + .002], .001)
    p.box(iron, [.022, .004, deep * .82], [x, y - thick - .003, gap + .004 + deep * .41], .001)
    p.bar(iron, [x, y - thick - .13, gap + .006], [x, y - thick - .006, gap + deep * .7], .0045, .0045, 8)
    for (const dy of [.03, .12]) p.ball(flat('#6e4326', .8, .3), [.008, .008, .004], [x, y - thick - dy, gap + .006], 8)
  }
}

// A stack of folded paper dose envelopes, each a little out of line.
function envelopes(p: Parts, [x, y, z]: XYZ, n: number) {
  for (let i = 0; i < n; i++)
    p.add(flat(i % 4 ? '#e2d6b4' : '#cdbd94', .95), new T.BoxGeometry(.062, .0034, .09).rotateY(Math.sin(i * 7.3) * .14), [x + Math.sin(i * 3.1) * .003, y + .0019 + i * .0036, z])
}

export function shelf() {
  const p = new Parts(), upper = 1.72, lower = 1.35, gaugeBoard = 2.05
  board(p, upper); board(p, lower)
  const z = gap + deep * .55

  // Upper board: cartons in ranks, two of them doubled up, and tall bottles.
  carton(p, [-.25, upper, z], [.085, .12, .05], 0, .06)
  carton(p, [-.158, upper, z + .012], [.08, .12, .05], 1, -.1)
  carton(p, [-.205, upper + .12, z + .004], [.11, .045, .06], 15, .12)
  bottle(p, [-.075, upper, z - .01], .032, .165, 0, '#4a2208', '#25221d', .1)
  bottle(p, [-.006, upper, z + .018], .029, .15, 9, '#5a2c0c', '#8f241c', -.25)
  carton(p, [.072, upper, z], [.072, .095, .045], 2, .03, '#c7a85e')
  carton(p, [.072, upper + .095, z], [.072, .095, .045], 2, -.14, '#c7a85e')
  bottle(p, [.155, upper, z - .02], .036, .19, 6, '#b9cfc4', '#b9bbb2', .15)
  bottle(p, [.243, upper, z + .006], .032, .17, 8, '#d5dccf', '#8f241c', -.1)

  // Lower board: the things reached for every day.
  envelopes(p, [-.262, lower, z + .016], 16)
  carton(p, [-.18, lower, z - .028], [.075, .14, .055], 10, .18)
  for (const [i, x] of [-.115, -.067].entries()) bottle(p, [x, lower, z + .03 - i * .03], .022, .09 + i * .014, 11 + i * 2, '#4a2208', '#d9d5c6', i * .2 - .1)
  // An open ampoule box: a card tray with its row of sealed glass necks.
  p.box(flat('#b9a678', .9), [.11, .012, .075], [.012, lower + .006, z + .02], .001)
  for (const s of [-1, 1]) p.box(flat('#b9a678', .9), [.11, .022, .003], [.012, lower + .023, z + .02 + s * .036], .001)
  for (let i = 0; i < 8; i++) {
    const x = -.034 + i * .0132
    p.turned(flat(i % 5 ? '#c9b27a' : '#7a4a1c', .08, .3), [[0, 0], [.0055, .001], [.0055, .036], [.0022, .042], [.0032, .048], [.0012, .058], [0, .059]], [x, lower + .012, z + .02], 10)
  }
  carton(p, [.012, lower, z - .058], [.12, .085, .03], 5, 0, '#d6d2c2')
  // Cotton wool in its blue paper, and rolled bandages.
  p.add(flat('#e6e4da', 1), new T.CylinderGeometry(.038, .038, .1, 20).rotateZ(Math.PI / 2).rotateY(.2), [.125, lower + .038, z - .02])
  p.add(flat('#31507a', .8), new T.CylinderGeometry(.0385, .0385, .046, 20, 1, true).rotateZ(Math.PI / 2).rotateY(.2), [.125, lower + .0385, z - .02])
  for (const [i, [x, y, out]] of ([[.21, 0, .03], [.258, 0, .022], [.232, .04, .026]] as const).entries()) {
    p.turned(flat('#ddd8c6', 1), [[.006, 0], [.022, .001], [.023, .004], [.023, .038], [.022, .041], [.006, .042]], [x, lower + y, z + out], 18)
    if (i === 2) p.box(flat('#ddd8c6', 1), [.018, .0015, .04], [x + .012, lower + .0828, z + out + .012], .0005)
  }
  carton(p, [.235, lower, z - .058], [.11, .06, .04], 13, -.08)

  // A third board above, for the pressure gauge in its case: the television stands below.
  board(p, gaugeBoard)
  pressureGauge(p, -.1, gaugeBoard)

  const g = p.group()
  // Years of dust shadow on the wall, and each board's own shade under it.
  const grime = shade('#2a1e10', .55, wide * 1.25, .72, true, 5)
  grime.position.set(0, 1.55, .0012)
  g.add(grime)
  for (const y of [upper, lower]) {
    const under = shade('#0c0804', .8, wide * 1.08, .12, true, 9)
    under.position.set(.02, y - .075, .0016)
    const dust = shade('#3a2c18', .7, wide * .94, deep * .9, false, 11)
    dust.position.set(0, y + .0008, gap + deep / 2)
    g.add(under, dust)
  }
  return g
}
