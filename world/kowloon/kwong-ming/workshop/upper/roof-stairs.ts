import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { roof } from './ascent'
import { hall } from './plan'
import { block } from '../../../south/frontage/block'
import { aerials } from './aerials'
import { roofMast } from '../../../../../components/electrical/roof-mast'
import { stairCore } from './stair-core'
import { tradeRooms } from './trades'
import { pigeonLoft } from '../../../../../components/architecture/pigeon-loft'

export function roofStairs(g: T.Group, concrete: T.Material) {
  about(g, 'home-core-walls', () => { stairCore(g, concrete) })
  tradeRooms(g, concrete)
  const { west, east, north, south, y } = roof
  const x = (west+east)/2, z = (north+south)/2
  const old = wallFinish('exterior', 44, '#979383', .93)
  about(g, 'home-roof-floor', () => { box(g, [x,y-.11,z], [east-west,.22,south-north], concrete) })
  about(g, 'home-roof-parapet', () => { for (const edge of [north,south])
    box(g, [x,y+.43,edge], [east-west,.86,.16], old)
  for (const [edge,a,b] of [[west,north+.08,south-.08], [east-.08,north+.08,hall[0]-.14],
    [east-.08,hall[1]+.14,south-.08]])
    box(g, [edge,y+.43,(a+b)/2], [.16,.86,b-a], old) })
  const opposite = block()
  opposite.rotation.y = Math.PI/2
  opposite.position.set(west-5.7,0,z)
  g.add(tag(opposite, 'home-roof-neighbour-block'))
  const loft = pigeonLoft(61)
  loft.position.set(west + 1.4, y, north + .62)
  g.add(tag(loft, 'home-pigeon-loft'))
  aerials(g,y)
  // The lashed cluster of aerials with its tarpaulin, after the City of Darkness rooftop photograph. Which roof it
  // stood on is not recorded. Its front faces the stair head; upperRoute keeps Mei out of its feet.
  const mast = roofMast()
  mast.position.set(west + 3.2, y, 1.7)
  mast.rotation.y = Math.PI
  about(g, 'home-aerials', () => { g.add(mast) })
}
