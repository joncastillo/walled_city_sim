import * as T from 'three'
import { about } from '../../../../engine/tag'
import { hangingCloth } from '../../../../components/household/clothesline'
import { shirtOnLine, singletOnLine, socksOnLine, towelOverLine, trousersOnLine,
  type Line } from '../../../../components/household/line-wash'

// Washing day on a south roof line from a to b. Returns the spans in use, so no spare peg lands in them.
export function wash(g: T.Group, a: number, b: number, z: number, height: Line) {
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
