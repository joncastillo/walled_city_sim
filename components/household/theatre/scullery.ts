// Where instruments are boiled and the floor things are kept: a table with a pressure stove and steriliser, and a
// mop in its galvanised bucket. The table has its back on z 0; the mop's handle rests against the wall there.
import * as T from 'three'
import { cloth, flat, Parts, type XYZ } from '../../props/parts'
import { dull, enamel, label, lifted, rubber, rust, steel } from './finishes'
import { gauze } from './instruments'

export function steriliserTable() {
  const p = new Parts(), top = .72, z = .23, leg = lifted(enamel('#c9cabd'), .14), brass = lifted(flat('#b8964e', .3, .55), .2), tin = lifted(flat('#aeb1aa', .3, .45), .12)
  for (const x of [-.32, .32]) for (const d of [.05, .41]) {
    p.bar(leg, [x, .012, d], [x, top, d], .013)
    p.add(rubber(), new T.CylinderGeometry(.018, .02, .024, 10), [x, .012, d])
  }
  for (const y of [.22, top - .05]) { for (const d of [.05, .41]) p.bar(leg, [-.32, y, d], [.32, y, d], .009); for (const x of [-.32, .32]) p.bar(leg, [x, y, .05], [x, y, .41], .009) }
  p.box(leg, [.7, .022, .42], [0, top, z], .006)
  p.box(leg, [.66, .012, .38], [0, .232, z], .003)
  // The brass pressure stove: tank on three feet, pump, burner and the pan supports.
  const x = -.15, deck = top + .011
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; p.bar(dull(), [x + Math.cos(a) * .085, deck, z + Math.sin(a) * .085], [x + Math.cos(a) * .1, deck + .2, z + Math.sin(a) * .1], .005); p.bar(dull(), [x + Math.cos(a) * .1, deck + .2, z + Math.sin(a) * .1], [x + Math.cos(a) * .03, deck + .2, z + Math.sin(a) * .03], .004) }
  p.turned(brass, [[0, .018], [.055, .018], [.082, .035], [.085, .07], [.07, .098], [.022, .11], [.016, .15], [.03, .158], [.03, .17], [0, .17]], [x, deck, z], 28)
  p.add(rust(), new T.TorusGeometry(.046, .007, 8, 24).rotateX(Math.PI / 2), [x, deck + .176, z])
  p.bar(brass, [x + .07, deck + .07, z], [x + .15, deck + .078, z], .008)
  p.ball(rubber(), [.026, .026, .026], [x + .155, deck + .078, z], 10)
  // The steriliser on it, its lid pushed back and ringed instruments standing out of the water.
  const pan = deck + .205
  p.box(tin, [.3, .008, .15], [x, pan + .004, z])
  for (const s of [-1, 1]) { p.box(tin, [.3, .085, .006], [x, pan + .046, z + s * .072], .002); p.box(tin, [.006, .085, .15], [x + s * .147, pan + .046, z], .002); p.bar(rubber(), [x + s * .15, pan + .07, z - .035], [x + s * .175, pan + .07, z + .035], .006) }
  p.add(flat('#7d8f8a', .08, .2), new T.PlaneGeometry(.285, .138).rotateX(-Math.PI / 2), [x, pan + .06, z])
  p.add(tin, new T.BoxGeometry(.31, .008, .16).rotateX(-.5), [x, pan + .122, z - .095])
  for (let i = 0; i < 3; i++) {
    const u = x - .06 + i * .055
    p.bar(steel(), [u, pan + .03, z + .02], [u + .05, pan + .15, z + .045 - i * .012], .003)
    p.add(steel(), new T.TorusGeometry(.012, .0028, 6, 14), [u + .056, pan + .162, z + .048 - i * .012])
  }
  // A dressing drum, an enamel tray of gauze, the meths bottle and a box of matches.
  p.turned(tin, [[0, 0], [.085, 0], [.085, .12], [.09, .122], [.09, .132], [.02, .15], [.016, .165], [0, .167]], [.2, deck, .15], 28)
  p.box(enamel(), [.2, .012, .13], [.17, deck + .006, .32], .003)
  gauze(p, [.17, deck + .012, .32], 6, .09)
  p.turned(flat('#6a3a14', .12, .2), [[0, 0], [.028, 0], [.028, .1], [.012, .125], [.011, .15], [0, .15]], [.04, deck, .1], 16)
  p.add(label('火酒', '#8e2a20'), new T.CylinderGeometry(.0285, .0285, .05, 16, 1, true, -.9, 1.8), [.04, deck + .06, .1])
  p.box(flat('#b98a2a', .8), [.056, .018, .038], [-.02, deck + .009, .36], .002)
  // Under it: the kerosene tin and folded drapes.
  p.box(lifted(flat('#8a3a26', .45, .4), .14), [.17, .24, .17], [-.17, .358, z])
  p.add(label('火水', '#8e2a20'), new T.PlaneGeometry(.13, .09), [-.17, .36, z + .0865])
  p.add(tin, new T.CylinderGeometry(.022, .022, .02, 14), [-.21, .488, z - .03])
  for (let i = 0; i < 5; i++) p.box(lifted(flat(i % 2 ? '#c6cec4' : '#dcd8c8', .95), .14), [.26 - i * .008, .032, .24], [.14, .254 + i * .033, z + Math.sin(i * 3) * .008], .012)
  return p.group()
}

export function mopBucket() {
  const p = new Parts(), z = .19, zinc = lifted(flat('#8d938e', .42, .7), .12), wood = lifted(flat('#a07a4a', .7), .16)
  p.turned(zinc, [[0, .012], [.105, .012], [.112, .02], [.14, .25], [.147, .254], [.136, .256], [.105, .03], [0, .03]], [0, 0, z], 32)
  for (const y of [.07, .2]) p.add(zinc, new T.TorusGeometry(.115 + y * .12, .004, 6, 32).rotateX(Math.PI / 2), [0, y, z])
  p.add(flat('#4d4638', .06, .1), new T.CircleGeometry(.125, 32).rotateX(-Math.PI / 2), [0, .17, z])
  // The bail dropped to one side.
  p.cord(dull(), [[-.14, .235, z], [-.1, .2, z + .1], [0, .17, z + .155], [.1, .2, z + .1], [.14, .235, z]], .004)
  // The handle leans from the bucket to the wall; grey cotton strands hang over the rim.
  p.bar(wood, [.02, .16, z + .02], [-.03, 1.4, .014], .014)
  p.add(rust(), new T.CylinderGeometry(.02, .022, .05, 10), [.019, .18, z + .02])
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39, r = .02 + (i % 7) * .011, out: XYZ = [.02 + Math.cos(a) * r, .165 + (i % 3) * .008, z + .02 + Math.sin(a) * r]
    const over = i % 5 === 0
    p.cord(lifted(flat(i % 3 ? '#8a8474' : '#6e685a', .98), .12), over
      ? [[.02, .2, z + .02], [Math.cos(a) * .09, .235, z + Math.sin(a) * .09], [Math.cos(a) * .152, .254, z + Math.sin(a) * .152], [Math.cos(a) * .162, .17 - (i % 4) * .02, z + Math.sin(a) * .162]]
      : [[.02, .2, z + .02], [.02 + Math.cos(a) * r * .6, .21, z + .02 + Math.sin(a) * r * .6], out], .0042)
  }
  // A floor cloth wrung out over the rim.
  p.add(lifted(flat('#8f8268', .98), .1), cloth(.11, .12, 2, .01).rotateY(-.7), [-.09, .262, z + .113])
  return p.group()
}

// Two plank shelves on iron brackets for the clean linen, the enamel basins and the spare bottles. Back on z 0.
export function linenShelves() {
  const p = new Parts(), wood = lifted(flat('#8a6038', .6), .2), iron = lifted(flat('#4a433a', .6, .5), .2)
  for (const y of [1.55, 1.93]) {
    p.box(wood, [.86, .022, .26], [0, y, .13], .004)
    for (const x of [-.34, .34]) { p.box(iron, [.022, .2, .006], [x, y - .11, .003], .001); p.box(iron, [.022, .008, .22], [x, y - .015, .11], .001); p.bar(iron, [x, y - .2, .006], [x, y - .02, .19], .006) }
  }
  // Folded sheets, towels and drapes, no two stacks squared up alike.
  const cloth = ['#d8d5c6', '#b9c6bb', '#cfc9b6'].map(c => lifted(flat(c, .96), .2))
  for (const [x, count, wide] of [[-.27, 5, .25], [.02, 3, .22]] as const) for (let i = 0; i < count; i++)
    p.box(cloth[(i + count) % 3], [wide - i % 2 * .014, .037, .2], [x + Math.sin(i * 2.1) * .009, 1.58 + i * .038, .128 + Math.cos(i * 1.7) * .008], .016)
  const white = lifted(enamel(), .14)
  for (let i = 0; i < 3; i++) p.turned(white, [[0, .004], [.07, .004], [.12, .055], [.128, .057], [.118, .06], [.06, .012], [0, .012]], [.28, 1.561 + i * .022, .13])
  for (const [x, words, high, colour] of [[-.33, '紗布', .12, '#c9c2a8'], [-.19, '藥棉', .1, '#b89a6a']] as const) {
    p.box(lifted(flat(colour, .9), .18), [.12, high, .14], [x, 1.942 + high / 2, .12], .004)
    p.add(label(words, '#8e2a20'), new T.PlaneGeometry(.085, high * .6), [x, 1.942 + high / 2, .191])
  }
  gauze(p, [.02, 1.942, .13], 5, .12)
  for (const [x, r, high, colour] of [[.2, .035, .17, '#6a3a14'], [.3, .03, .14, '#9db8ad']] as const) {
    p.turned(lifted(flat(colour, .15, .2), .2), [[0, 0], [r, 0], [r, high * .72], [r * .4, high * .86], [r * .38, high], [0, high]], [x, 1.942, .12], 18)
    p.add(label('藥水', '#8e2a20'), new T.CylinderGeometry(r + .0006, r + .0006, high * .34, 18, 1, true, -.9, 1.8), [x, 1.942 + high * .36, .12])
  }
  return p.group()
}
