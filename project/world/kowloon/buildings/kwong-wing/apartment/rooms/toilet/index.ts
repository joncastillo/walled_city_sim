import * as T from 'three'
import { rod } from '../../../../../../../../engine/objects'
import { about } from '../../../../../../../../engine/tag'
import { aged } from '../../../../../../../materials/oxidation'
import { bucketAndScoop, rationedFrom, shower, wallBasin } from '../../../../../../../components/plumbing/wet-kit'
import { bays, corridor, toiletEnd, toiletSide, top } from '../../../plan'
import { toiletCeiling } from './ceiling'
import { inlet, cistern, floorPan, porcelainBasin, showerRose, washPail } from './wash'
import { bend, soft } from '../../../../../../../components/household/fittings'
import { squatPan } from '../../../../../interiors/washroom'
import type { Room } from '../../module'
import { washPlaster } from './wash-plaster'
import { liftedWash } from './lifted-wash'
import { highVent } from './high-vent'
import { mouldedPan } from './moulded-pan'

// The toilet by the door: its own walls to the ceiling, a door, a squat pan, a high cistern and a bucket.
export function toilet({ kit, n, bay, y, ceiling }: Room) {
  const { g, bare, tiles, wood, iron, span, solid, wallZ, washCoat } = kit
  const north = bays[bay][0] + .05, side = toiletSide(bay), west = corridor + .05
  about(g, 'wing-toilet', () => {
    const firstFlat = n === 1 && bay === 0
    const plaster = firstFlat ? washPlaster(true) : washCoat
    const partition = n === top - 1 ? bare : plaster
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
    const lining = n === top - 1 ? tiles : plaster
    span(west, west + .012, north, side - .03, y, y + 1.6, lining)
    span(west + .012, toiletEnd - .03, north, north + .012, y, y + 1.6, lining)
    if (firstFlat) liftedWash(g, west, y, north + .012)
    // U15: a raised pan, ribbed foot rests and two high vent grilles.
    const pan = new T.Group()
    let plinth = 0
    if (n === 1 && (bay === 0 || bay === 1)) {
      // The moulded pan includes its own bedding joint.
      pan.add(mouldedPan(bay === 1 ? '1B' : '1A'))
    } else if (n === 1) {
      plinth = .002
      span(west + .207, west + .743, north + .176, north + .724, y, y + plinth, '#514b41')
      floorPan(pan)
    } else {
      plinth = .072
      span(west + .2, west + .75, north + .17, north + .73, y, y + plinth, tiles)
      squatPan(pan, 0, 0)
    }
    pan.rotation.y = Math.PI / 2
    pan.position.set(west + .475, y + plinth, north + .45)
    g.add(pan)
    for (const z of [north + .28, north + .52]) {
      if (n === 1 && bay === 1) {
        highVent(g, west, y + 2.27, z, z === north + .52 ? 'left' : 'right')
        continue
      }
      span(west, west + .012, z - .10, z + .10, y + 2.18, y + 2.36, '#252825')
      for (let i = 0; i < 5; i++) {
        const at = y + 2.2 + i * .034
        span(west + .012, west + .023, z - .10, z + .10, at, at + .009, iron)
      }
    }
    const tankZ = north + .4
    if (n === 1 && bay === 2) {
      const finish = toiletCeiling(toiletEnd - .03 - west, side - .03 - north, inlet.x, tankZ + inlet.z - north, inlet.radius)
      finish.position.set(west, ceiling, north)
      g.add(finish)
    }
    if (n === 1) cistern(g, west, y, tankZ, ceiling, bay)
    else span(west, west + .2, north + .2, north + .6, y + 1.8, y + 2.08, '#dcd8ca')
    // The low plinth takes a concealed feed. Turn below the floor like U15.
    const foot = n === 1 ? y : y + .05
    rod(g, [west + .08, foot, north + .4], [west + .08, y + 1.8, north + .4], .018, iron, n === 1 ? 10 : 6)
    if (n === 1) {
      rod(g, [west + .08, y, north + .4], [west + .08, y + .028, north + .4], .031, iron, 14)
    } else {
      rod(g, [west + .08, foot, north + .4], [west + .2, foot, north + .4], .018, iron, 6)
    }
    // U15 shows a thin pull cord hanging from a high side lever.
    const cord = n === 1
    const pull = west + (cord ? .137 : .24), chain = north + (cord ? .13 : .57)
    const height = cord ? 2.023 : 1.92
    if (cord) {
      bend(g, 'Flush lever', [
        [pull, y + 2.018, north + .198], [pull, y + 2.03, north + .16],
        [pull, y + 2.03, north + .136], [pull, y + height, chain],
      ], .006, iron)
    } else {
      rod(g, [west + .2, y + height, chain], [pull, y + height, chain], .008, iron, 6)
    }
    const step = (height - 1.152) / 24
    const offset = (i: number) => cord ? .002 * Math.sin(i * Math.PI / 12) : i % 2 * .004
    for (let i = 0; i < 24; i++) {
      const at = y + height - i * step
      rod(g, [pull, at, chain + offset(i)], [pull, at - step, chain + offset(i + 1)],
        cord ? .0018 : .006, cord ? '#675c4c' : '#8b8d86', 5)
    }
    rod(g, [pull, y + 1.152, chain], [pull, y + 1.06, chain], cord ? .009 : .016, wood, 8)
    solid(n, west, west + .75, north, north + .75)
    const wall = toiletEnd - .03
    if (n === 1) porcelainBasin(g, wall, y, north + .85, bay)
    else wallBasin(g, wall, y, north + .85, -1, true)
    solid(n, wall - .28, wall, north + .71, north + .99)
    if (n === 1) showerRose(g, wall, y, north + .38, bay)
    else shower(g, wall, y, north + .38, -1, true)
    if (n >= rationedFrom || (n + bay) % 3) {
      if (n === 1) washPail(g, wall - .22, y, north + .25, bay)
      else bucketAndScoop(g, wall - .22, y, north + .25, .03)
      solid(n, wall - .38, wall - .06, north + .09, north + .41)
    }
  })
}
