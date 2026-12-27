// Binding twine and wire kept on the wall of a brush works: a board with two turned pegs, a thick hank of hemp
// lashed in two places with its end trailing, and a coil of galvanised wire or black flex beside it. Back at z = 0;
// the board is at head height, so no floor contact. Inferred from the trade, not from a photograph.
import { parts, type Parts, type XYZ } from './kit'

// One loop hung from 'top', drooping under its own weight, standing 'out' from the wall.
function loop({ tube, rng }: Parts, name: 'cord' | 'steel' | 'black', top: XYZ, wide: number, long: number, out: number, thick: number) {
  const points: XYZ[] = []
  const lean = (rng() - .5) * .018
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2
    // Pinched where it bears on the peg and fullest low down.
    const fall = (1 - Math.cos(a)) / 2
    points.push([top[0] + Math.sin(a) * wide * (.35 + .65 * Math.sqrt(fall)) + lean * fall + (rng() - .5) * .006,
      top[1] - fall * long + (rng() - .5) * .006, top[2] + out * fall + (rng() - .5) * .005])
  }
  tube(name, points, thick, 5, true)
}

function peg({ rod, ball }: Parts, x: number, y: number) {
  rod('darkwood', [x, y, .018], [x, y + .012, .098], .012, 10, .01)
  ball('darkwood', .016, [x, y + .013, .1])
}

export function cordCoil(seed = 1) {
  const p = parts(seed), { box, rod, tube, rng } = p
  const other = seed % 2 ? 'steel' : 'black'
  box('plank', [.46, .07, .018], [0, 1.77, .011])
  for (const x of [-.2, .2]) rod('iron', [x, 1.77, .02], [x, 1.77, .025], .008, 8)
  peg(p, -.11, 1.762)
  peg(p, .13, 1.762)
  // Hemp hank: many turns lying on one another, none quite alike.
  const hank: XYZ = [-.11, 1.79, .052]
  for (let i = 0; i < 17; i++) {
    loop(p, 'cord', [hank[0] + (rng() - .5) * .012, hank[1] - (i % 3) * .004, hank[2] + (i % 6) * .006], .082 + rng() * .022,
      .37 + rng() * .08, .012 + rng() * .02, .0048)
  }
  // Lashed with a few turns of darker twine on each side.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const y = 1.6 - k * .0052, x = hank[0] + side * .088
      const ring: XYZ[] = []
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2
        ring.push([x + Math.cos(a) * .017, y + Math.sin(a * 2) * .0015, hank[2] + .024 + Math.sin(a) * .028])
      }
      tube('fibre', ring, .0028, 4, true)
    }
  }
  tube('cord', [[-.05, 1.44, .085], [-.02, 1.3, .06], [-.045, 1.16, .045], [-.02, 1.04, .03], [-.035, .98, .022]], .0045)
  // A frayed end.
  for (let i = 0; i < 9; i++) rod('cord', [-.035, .98, .022], [-.035 + (rng() - .5) * .04, .93 - rng() * .02, .022 + (rng() - .5) * .02], .0012, 3, .0004)
  // The wire or flex on the second peg.
  for (let i = 0; i < 9; i++) {
    loop(p, other, [.13 + (rng() - .5) * .01, 1.788 - (i % 2) * .003, .05 + i * .0045], .08 + rng() * .02, .24 + rng() * .05,
      .014 + rng() * .02, other === 'steel' ? .0024 : .0042)
  }
  tube(other, [[.17, 1.57, .085], [.19, 1.46, .07], [.165, 1.38, .06], [.19, 1.33, .05]], other === 'steel' ? .0022 : .004)
  if (other === 'black') {
    box('white', [.034, .05, .022], [.192, 1.308, .05])
    for (const x of [.184, .2]) rod('brass', [x, 1.283, .05], [x, 1.265, .05], .0028, 6)
  }
  // A stock ticket on a thread.
  rod('cord', [-.11, 1.765, .098], [-.175, 1.69, .105], .001, 3)
  box('paper', [.045, .065, .0015], [-.178, 1.66, .106], [0, .2, .12], 0)
  return p.build('cord-coil')
}
