import * as T from 'three'
import { about, tag } from '../../../../../../engine/tag'
import { rod } from '../../../../../../engine/objects'
import { reclaimed } from '../../../../../materials/reclaimed'
import { ceilingFan } from '../../../../../components/household/ceiling-fan'
import { sewingMachine } from '../../../../../components/household/sewing-machine'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'
import { birdCage } from '../../../../../components/household/bird-cage'
import { mahjongTable } from '../../../../../components/household/mahjong'
import { foldingTable } from '../../../../../components/household/folding-table'
import { hungBags } from '../../../../../components/household/hung-bags'
import { hungBed } from '../../../../../components/household/hung-bed'
import { umbrella } from '../../../../../components/household/umbrella'
import { cat } from '../../../../../components/animals/cat'
import { household } from './households'
import { firstY, homeY } from './plan'
import { mahjong, sewing, sideTable } from './things-plan'
import { westCrate } from '../plan'

// Things the section drawings (P61 to P66) show in homes and upper-floor workrooms that the lane did not have.
// Their rooms and places are chosen for this lane; the drawings give no address for them.
export function things(g: T.Group) {
  const put = <O extends T.Object3D>(piece: O, id: string, x: number, y: number, z: number, yaw = 0) => {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(tag(piece, id))
    return piece
  }
  // The open room on 2/F: sewing along the east wall, mahjong and a table by the west bench.
  const floor = household(1, 0).y, ceiling = floor + 2.4
  for (const [i, { x, z }] of sewing.entries()) {
    put(sewingMachine('#6e4527', i + 1), 'thing-sewing-machine', x, floor, z, -Math.PI / 2)
    about(g, 'thing-sewing-machine', () => {
      const seat = x - .38
      rod(g, [seat, floor + .39, z], [seat, floor + .425, z], .125, i ? '#35604c' : '#8a3a2a', 20)
      for (const dx of [-.07, .07]) for (const dz of [-.07, .07]) rod(g, [seat + dx * 1.25, floor, z + dz * 1.25], [seat + dx, floor + .39, z + dz], .012, '#8a8880', 6)
      const shade = contactShadow(.62, .96)
      shade.position.set(x, floor + .004, z)
      g.add(shade)
    })
  }
  put(mahjongTable(), 'thing-mahjong', mahjong.x, floor, mahjong.z, .08)
  put(foldingTable(), 'thing-folding-table', sideTable.x, floor, sideTable.z, .5)
  put(ceilingFan(.2, .4), 'thing-ceiling-fan', -10.1, ceiling, .35)
  put(ceilingFan(.2, 1.5, 1.7), 'thing-ceiling-fan', -8.75, ceiling, .7)
  put(birdCage(.24), 'thing-bird-cage', -12.2, ceiling, 2.9, .7)
  put(hungBags(4, 11), 'thing-hung-bags', -10.1, floor + 1.72, -.66)
  put(umbrella(), 'thing-umbrella', -8.4, floor + 1.72, -.615)
  put(cat(2, 1.2), 'thing-cat', -11.62, floor + .875, 3.82, -Math.PI / 2)

  // Fans in two top floor homes, a shop fan, bags and a cage.
  for (const [level, bay] of [[3, 1], [4, 2]] as const) {
    const room = household(level, bay)
    put(ceilingFan(.14, level, 1.8), 'thing-ceiling-fan', room.x, room.y + 2.4, .25)
  }
  put(ceilingFan(.1, 2.2, 2.4), 'thing-ceiling-fan', 3.4, 3, -5.6)
  put(hungBags(3, 29), 'thing-hung-bags', household(3, 1).x - household(3, 1).width / 2 + .07, firstY + 3 * 2.72 + 1.7, 1.55, Math.PI / 2)
  put(birdCage(.16), 'thing-bird-cage', household(4, 1).x - .45, household(4, 1).y + 2.4, 3.7, 2.2)

  // A second bed slung above a single one, where the ceiling leaves room.
  for (const [level, bay] of [[3, 1], [4, 0]] as const) {
    const room = household(level, bay)
    put(hungBed(reclaimed(1), .66, 1.7, .8), 'thing-hung-bed', room.bed, room.y + 1.6, 2.21)
  }

  // By the door of Mei's flat, and on the crates in the lane.
  put(umbrella('#7a2a30', .72, 1), 'thing-umbrella', -8.55, homeY + 1.66, -2.275, Math.PI)
  const [a, b, c, d] = westCrate
  put(cat(1, .5), 'thing-cat', b - .13, .682, (c + d) / 2, -Math.PI / 2)
}
