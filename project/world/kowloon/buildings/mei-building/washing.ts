import * as T from 'three'
import { about, tag } from '../../../../../engine/tag'
import { rod, type XYZ } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { clothesPeg } from '../../../../components/household/clothes-peg'
import { cordKnot, lineProp, twistedCord } from '../../../../components/household/clothesline/cord'
import { hangingCloth } from '../../../../components/household/clothesline'
import { shirtOnLine, singletOnLine, socksOnLine, towelOverLine, trousersOnLine,
  type Line } from '../../../../components/household/line-wash'

// A cord slung between two masts, knotted at each end, sometimes propped. Washing and spare pegs ride on it.
export function roofLine(g: T.Group, a: number, b: number, z: number, y: number, sag: number,
  prop?: { at: number, lift: number }) {
  // The prop pushes the sag up into two spans.
  const raised = (t: number) => !prop ? 0 : prop.lift * (t < prop.at ? t / prop.at : (1 - t) / (1 - prop.at))
  const line = (t: number): XYZ => [a + (b - a) * t, y - 4 * sag * t * (1 - t) + raised(t), z]
  about(g, 'home-roof-washing-line', () => {
    twistedCord(g, line, b - a)
    cordKnot(g, [a, y, z], 1, Math.round(a * 31))
    cordKnot(g, [b, y, z], -1, Math.round(b * 37))
    // The foot stands back toward the middle of the roof.
    if (prop) lineProp(g, [line(prop.at)[0] + .08, .004, z + (z > 0 ? -.42 : .42)], line(prop.at), Math.round(a * 7 + 20))
    for (const x of [a, b]) rod(g, [x, y - .05, z], [x, y + .03, z], .011, aged('#55514a'), 8)
  })
  const taken = z > 0 ? wash(g, a, b, z, (x: number) => line((x - a) / (b - a))[1]) : []
  for (const t of [.12, .19, .22, .54, .86]) {
    const [px, py, pz] = line(t)
    if (taken.some(([from, to]) => px > from && px < to)) continue
    const peg = clothesPeg(px * 7 + z + t)
    peg.position.set(px, py, pz)
    // Left empty, a peg leans and twists on its own.
    const slope = Math.atan((line(t + .01)[1] - line(t - .01)[1]) / (.02 * (b - a)))
    peg.rotation.set(Math.sin(t * 40 + a) * .35, 0, Math.sin(t * 22) * .24 + slope)
    g.add(tag(peg, 'home-clothes-pegs'))
  }
}

// Washing day on a south roof line from a to b. Returns the spans in use, so no spare peg lands in them.
function wash(g: T.Group, a: number, b: number, z: number, height: Line) {
  const taken: [number, number][] = []
  // Places are shares of the line; anything too wide for a short line stays indoors.
  const put = (share: number, half: number, hang: (x: number) => void) => {
    const x = a + (b - a) * share
    taken.push([x - half, x + half])
    about(g, 'home-roof-laundry', () => { hang(x) })
  }
  if (b - a > 2.5) {
    put(.12, .25, x => shirtOnLine(g, x, height, z, '#8fa0a8', 3))
    put(.30, .2, x => trousersOnLine(g, x, height, z, '#3d4a63', 8))
    put(.52, .36, x => hangingCloth(g, x, height, z, .66, .9, '#8c635c', '#cbb59b', true))
    put(.71, .17, x => towelOverLine(g, x, height, z))
    put(.875, .19, x => singletOnLine(g, x, height, z, 5))
  } else if (b - a > 1.4) {
    put(.34, .36, x => shirtOnLine(g, x, height, z, '#b7a27e', 11))
    put(.74, .12, x => socksOnLine(g, x, height, z, '#59605a', 2))
  }
  return taken
}
