import * as T from 'three'
import { rod } from '../../../../../../../engine/objects'
import { about } from '../../../../../../../engine/tag'
import { aged } from '../../../../../../../materials/oxidation'
import { bucketAndScoop, rationedFrom, shower, wallBasin } from '../../../../../../../components/plumbing/wet-kit'
import { bays, corridor, toiletEnd, toiletSide, top } from '../../../plan'
import { towelRail } from './wash-wall'
import { wingProp } from '../../../../../../../components/household/wing-props'
import { cistern, floorPan, porcelainBasin, showerRose, washPail } from './wash'
import { soft } from '../../../../../../../components/household/fittings'
import { squatPan } from '../../../../../interiors/washroom'
import type { Room } from '../../module'

// The toilet by the door: its own walls to the ceiling, a door, a squat pan, a high cistern and a bucket.
export function toilet({ kit, n, bay, y, ceiling }: Room) {
  const { g, bare, tiles, wood, iron, span, solid, wallZ, washCoat } = kit
  const north = bays[bay][0] + .05, side = toiletSide(bay), west = corridor + .05
  about(g, 'wing-toilet', () => {
    const partition = n === top - 1 ? bare : washCoat
    wallZ(toiletEnd, north, side + .03, y, ceiling - y, .06, partition)
    solid(n, toiletEnd - .03, toiletEnd + .03, north, side + .03)
    const a = west + .22, b = west + .9
    for (const [from, to] of [[west, a], [b, toiletEnd - .03]]) {
      span(from, to, side - .03, side + .03, y, ceiling, partition)
      solid(n, from, to, side - .03, side + .03)
    }
    span(a, b, side - .03, side + .03, y + 2.02, ceiling, partition)
    // The door stands open against the inside wall.
    if (n === 1) {
      soft(g, 'Painted door', [a - .02, y + .99, side - .365], [.04, 1.98, .67], .005, aged('#5d7062'))
      for (const h of [.15, 1.71]) span(a, a + .01, side - .115, side - .03, y + h, y + h + .088, iron)
      rod(g, [a, y + .97, side - .61], [a + .05, y + .97, side - .61], .016, iron)
      rod(g, [a + .05, y + .97, side - .61], [a + .05, y + .97, side - .49], .012, iron)
    } else span(a - .04, a, side - .7, side - .03, y, y + 1.98, '#5d7062')
    solid(n, a - .04, a, side - .7, side - .03)
    // Keep the thin repair skim on the two backing walls. U15 shows
    // flaking plaster down to the floor, without a grid of wall tiles.
    const lining = n === top - 1 ? tiles : washCoat
    span(west, west + .012, north, side - .03, y, y + 1.6, lining)
    span(west + .012, toiletEnd - .03, north, north + .012, y, y + 1.6, lining)
    // U15: a raised pan, ribbed foot rests and two high vent grilles.
    span(west + .2, west + .75, north + .17, north + .73, y, y + .072, tiles)
    const pan = new T.Group()
    if (n === 1) floorPan(pan)
    else squatPan(pan, 0, 0)
    pan.rotation.y = Math.PI / 2
    pan.position.set(west + .475, y + .072, north + .45)
    g.add(pan)
    for (const z of [north + .28, north + .52]) {
      span(west, west + .012, z - .10, z + .10, y + 2.18, y + 2.36, '#252825')
      for (let i = 0; i < 5; i++) {
        const at = y + 2.2 + i * .034
        span(west + .012, west + .023, z - .10, z + .10, at, at + .009, iron)
      }
    }
    if (n === 1 && bay === 0) {
      towelRail(g, west + .681, y + 1.47, north + .012, bay)
      // U15. The origin is the centre of the tank base. The back meets
      // the west wall and the outlet elbow enters the raised pan.
      const tank = wingProp('cistern')
      tank.rotation.y = Math.PI / 2
      tank.position.set(west + .104, y + 1.8, north + .4)
      g.add(tank)
    } else {
      if (n === 1) cistern(g, west, y, north + .4, ceiling, bay)
      else span(west, west + .2, north + .2, north + .6, y + 1.8, y + 2.08, '#dcd8ca')
      rod(g, [west + .08, y + .05, north + .4], [west + .08, y + 1.8, north + .4], .018, iron, 6)
      rod(g, [west + .08, y + .05, north + .4], [west + .2, y + .05, north + .4], .018, iron, 6)
      // The flush chain and its handle, hanging from the high cistern.
      rod(g, [west + .2, y + 1.92, north + .57], [west + .24, y + 1.92, north + .57], .008, iron, 6)
      const pull = west + .24, chain = north + .57
      for (let i = 0; i < 24; i++) {
        const at = y + 1.92 - i * .032
        rod(g, [pull, at, chain + i % 2 * .004], [pull, at - .032, chain + (i + 1) % 2 * .004], .006, '#8b8d86', 5)
      }
      rod(g, [pull, y + 1.152, chain], [pull, y + 1.06, chain], .016, wood, 8)
    }
    solid(n, west, west + .75, north, north + .75)
    const wall = toiletEnd - .03
    if (n === 1) porcelainBasin(g, wall, y, north + .85, bay)
    else wallBasin(g, wall, y, north + .85, -1, true)
    solid(n, wall - .28, wall, north + .71, north + .99)
    if (n === 1) showerRose(g, wall, y, north + .38)
    else shower(g, wall, y, north + .38, -1, true)
    if (n >= rationedFrom || (n + bay) % 3) {
      if (n === 1) washPail(g, wall - .22, y, north + .25)
      else bucketAndScoop(g, wall - .22, y, north + .25, .03)
      solid(n, wall - .38, wall - .06, north + .09, north + .41)
    }
  })
}
