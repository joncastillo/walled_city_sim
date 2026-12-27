import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { lashing, weatheredPost } from '../../../../components/household/rooftop-washing'
import { washing, type Cloth, type Item, type Kind, type Line } from '../../../../components/household/washing/pegged'
import { aged } from '../../../../materials/oxidation'
import { stain } from '../../../../materials/stains'
import { floorY, inner, top } from './plan'

// Washing day on Mei's roof, after the foreground of public/references/blue2.png. The photograph is not of this
// lot: its rows, colours and kinds of washing are followed, their places here are invented.
// The lines run parapet to parapet between posts standing on the two copings, and every hem clears Mei's head.
// Only the pair of props by the south parapet stands on the deck. The rows leave a gap round the lashed mast.

const c = (color: string): Cloth => ({ color })
const print = (name: string, fit = false): Cloth => ({ print: 'wash-' + name, fit })
const navy = c('#2b3048'), black = c('#242327'), white = c('#d8d5ca'), salmon = print('salmon-dots')
// Knitwear, a crocheted table cover and cotton worn thin: the light comes through these.
const open = (weave: NonNullable<Cloth['weave']>, color: string): Cloth => ({ weave, color })
const stringVest = open('string', '#e4e0d4'), worn = open('thin', '#d5cfda')

type Piece = [kind: Kind, x: number, wide: number, drop: number, cloth: Cloth]
const hung = (pieces: Piece[]): Item[] => pieces.map(([kind, x, wide, drop, cloth]) => ({ id: 'home-roof-laundry', kind, x, wide, drop, cloth }))

export function roofWashing(parent: T.Group) {
  const g = new T.Group(), y = floorY(top)
  g.userData.storey = top
  parent.add(g)
  const west = inner.west - .075, east = inner.east + .075
  const iron = aged('#4a453d'), cement = aged('#87837a'), bamboo = aged('#86683c')
  // Every line ties to one of two bamboo rails on each side, each rail on two posts.
  const rails = [{ from: -1.68, to: .24, high: 2.64 }, { from: 2.16, to: 2.66, high: 2.74 }]
  const line = (z: number, sag: number, more: Partial<Line> = {}): Line => {
    const high = y + rails.find(r => z >= r.from && z <= r.to)!.high - .02
    return { from: [west, high], to: [east, high], z, sag, ...more }
  }
  const row = (l: Line, pieces: Piece[]) => about(g, 'home-roof-washing-line', () => washing(g, l, hung(pieces)))

  // Far row: the striped blanket and the small things beside it, on a dark pole lashed along the south side.
  row(line(2.58, .05, { pole: true, cord: '#3b3128' }), [
    ['sheet', -7.02, 1.02, 1.12, { stripes: true }],
    ['shirt', -6.14, .56, .62, print('lettered', true)],
    ['strip', -5.7, .09, .3, c('#d9ab2c')],
    ['sock', -5.5, .12, .26, c('#d8ccaa')],
    ['shirt', -5.12, .48, .78, c('#b7a8c6')],
    ['trousers', -4.5, .42, .72, navy],
  ])
  // The long-sleeved shirts and blouses.
  row(line(2.24, .09), [
    ['shirt', -2.45, .72, .76, print('floral-blue')],
    ['shirt', -3.28, .68, .74, print('mauve')],
    ['fold', -3.93, .4, .72, open('knit', '#a2594e')],
    ['shirt', -4.55, .62, .72, print('navy-print')],
    ['trousers', -5.18, .42, .68, print('navy-print')],
    ['vest', -5.7, .42, .5, print('floral-blue')],
  ])
  // The red towel blanket, with a singlet beside it.
  row(line(.14, .09), [
    ['vest', -2.66, .5, .7, stringVest],
    ['towel', -5.02, 2.6, 1.02, c('#c22a24')],
  ])
  // The salmon sheet, dotted, and a pale pink cloth.
  row(line(-.36, .09), [
    ['fold', -2.58, .74, .9, salmon],
    ['sheet', -4.18, 2.3, .94, salmon],
    ['fold', -5.82, .52, .84, c('#e2c9c6')],
  ])
  // Dark things.
  row(line(-.85, .1), [
    ['shorts', -2.12, .42, .42, c('#b9abc8')],
    ['shirt', -2.66, .5, .46, open('knit', '#77806a')],
    ['shorts', -3.12, .34, .38, navy],
    ['fold', -3.55, .42, .5, print('dark-print')],
    ['shorts', -4.02, .42, .42, c('#4d4b50')],
    ['trousers', -4.46, .32, .7, print('dark-print')],
    ['shirt', -4.92, .46, .5, print('dark-print')],
    ['shorts', -5.44, .42, .44, print('flower-motif', true)],
    ['fold', -5.95, .42, .84, c('#4b2c3e')],
    ['trousers', -6.46, .4, .86, black],
    ['strip', -6.82, .08, .62, c('#b9861f')],
  ])
  // The nearest line: the bags and the small white wash, on a bamboo pole at the east end and cord beyond.
  const near = -1.34, joint = -4.55, high = y + 2.62
  row({ from: [joint, high], to: [east, high], z: near, sag: 0, pole: true }, [
    ['bag', -2.02, .62, .56, { color: '#d9a324', trim: '#17140f' }],
    ['bag', -2.7, .38, .44, c('#d6a52a')],
    ['towel', -3.2, .4, .5, open('crochet', '#e8e2cf')],
    ['shorts', -3.62, .3, .3, c('#c4aeb8')],
    ['strip', -3.9, .1, .52, c('#3d7a72')],
    ['shorts', -4.3, .36, .34, white],
  ])
  row({ from: [west, high], to: [joint, high], z: near, sag: .09 }, [
    ['shorts', -4.86, .3, .3, white],
    ['towel', -5.22, .3, .46, white],
    ['vest', -5.58, .3, .42, stringVest],
    ['towel', -5.92, .27, .4, c('#cfd0cc')],
    ['fold', -6.3, .38, .5, c('#48464b')],
    ['sheet', -6.98, .84, .72, worn],
    ['towel', -7.62, .32, .44, white],
    ['towel', -7.98, .3, .38, c('#d9d2c0')],
  ])
  // Spare cords, red, white and brown, strung between the rows.
  for (const [z, tone] of [[-.6, '#8e3128'], [-1.1, '#cfcabc'], [-1.6, '#6b4a30']] as const)
    about(g, 'home-roof-washing-line', () => washing(g, line(z, .13, { cord: tone }), []))

  about(g, 'home-roof-washing-line', () => {
    // The pole's free end hangs from an arm lashed on the stair head roof.
    rod(g, [joint, y + 2.43, -2.25], [joint, y + 2.86, near], .014, iron, 8)
    wire(g, [[joint, y + 2.86, near], [joint, high + .015, near]], .004, '#4a453d')
    box(g, [joint, y + 2.442, -2.22], [.09, .05, .12], cement)
    // Posts on the coping, set in a lump of cement and strapped back to it, with the rail lashed across.
    for (const [x, into] of [[west, 1], [east, -1]]) for (const rail of rails) {
      rod(g, [x, y + rail.high, rail.from - .05], [x, y + rail.high, rail.to + .05], .021, bamboo, 8)
      for (const z of [rail.from, rail.to]) {
        rod(g, [x, y + 1, z], [x, y + rail.high - .02, z], .019, iron, 8)
        box(g, [x, y + 1.028, z], [.11, .06, .11], cement)
        rod(g, [x, y + 1.3, z], [x + into * .07, y + 1.003, z], .007, iron, 5)
        box(g, [x, y + rail.high - .02, z], [.052, .035, .052], cement)
      }
    }
  })
  // A leaning pair of old props, lashed where they cross, takes the weight of the far pole.
  about(g, 'home-roof-washing-line', () => {
    weatheredPost(g, [-3.35, y, 2.93], [-2.865, y + 2.635, 2.611], .028)
    weatheredPost(g, [-2.45, y, 2.93], [-2.935, y + 2.635, 2.549], .026, true)
    lashing(g, [-2.9, y + 2.445, 2.605], .054, 6)
  })
  // Drips from the wet wash darken the deck under the near rows.
  about(g, 'home-roof-floor', () => {
    for (const [i, [x, z, wide]] of ([[-7, -1.3, 1], [-5.4, -1.36, .9], [-4.4, -.33, 1.5], [-3.1, -.82, .6], [-5.2, .2, 1.2], [-2.5, 2.3, .8]] as const).entries())
      stain(g, 'smudge', [x, y + .012 + i * .001, z], [wide, .34], 'y+', '#161a17', .5)
  })
  g.traverse(o => { o.userData.excludeFromBake = true })
}
