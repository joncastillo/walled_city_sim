import { hungTube } from '../../../../components/household/hung-tube'
import { tag } from '../../../../../engine/tag'
import { sections } from '../../shops/shared/said'
import { wallFinish } from '../../../../materials/wall-finish'
import * as T from 'three'
import { box, rod, glow } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { tiles } from './tiles'
import { layout } from './layout'
import { plasticChair } from '../../../../components/household/plastic-chair'
import { sweep } from './sweep'
import { styling } from './styling'
import { dryer, station } from './fittings'
import { salonFinishes, salonSurfaces } from './indirect'
import { chair, chairLeather, nickel } from './chair'
import { grime } from './grime'
import { mess } from './mess'
import { mosaic } from './floor'
import { hangingTowels } from './hangers'
import { curlerStand } from './stand'
import { mirrorFrame } from './mirror-frame'

// 'fitted' gives only the furnishings, for a shop whose building brings its own walls, floor slab and front.
export function hairdresser(advance=0, fitted=false) {
  const g = new T.Group()
  const said = sections(g)
  const { depth, width, ceiling, entryStart, entryEnd } = layout
  const wall = wallFinish('paint', 41, '#b9a46a', .34),
    tile = tiles(depth + advance, .91),
    steel = aged('#78634a')
  const span = width + 0.44
  const length = depth+advance
  // A fitted shop lays its own floor, cut to its walls.
  if (!fitted) box(g, [-depth / 2, -0.055, 0], [depth, 0.11, span], mosaic(depth, span))
  const shell = new T.Group(), around = fitted ? shell : g
  box(around, [(advance-depth)/2, ceiling + 0.095, 0], [length, 0.19, span], wall)
  box(around, [advance-0.084, (3.33 + ceiling + 0.19) / 2, 0], [0.168, 3.33 - ceiling - 0.19, span], wall)
  box(around, [-depth - 0.08, ceiling / 2, 0], [0.16, ceiling, span], wall)
  for (const s of [-1, 1]) {
    const z = s * (width / 2 + 0.11)
    box(around, [(advance-depth)/2, 0.455, z], [length, 0.91, 0.22], tile)
    box(around, [(advance-depth)/2, (ceiling + 0.91) / 2, z], [length, ceiling - 0.91, 0.22], wall)
  }
  const facade=new T.Group()
  facade.position.x=advance
  facade.userData.liveLight = true
  if (!fitted) g.add(tag(facade,'shop-salon-front'))
  if(advance) box(g,[advance/2+.006,.003,0],[advance+.012,.018,width-.012],mosaic(advance,width))
  said('shop-salon-walls')
  const half = width / 2
  const frontWidth = half + entryStart
  const front = box(facade, [-0.045, 0.45, (entryStart - half) / 2], [0.09, 0.9, frontWidth], tiles(frontWidth, .9))
  const uvs = front.geometry.getAttribute('uv')
  const normals = front.geometry.getAttribute('normal')
  for (let i = 0; i < uvs.count; i++) {
    if (normals.getX(i) === 0 && normals.getZ(i) !== 0) uvs.setX(i, uvs.getX(i) * .09 / frontWidth)
  }
  box(facade, [-0.045, 0.929, (entryStart - half) / 2], [0.142, 0.058, half + entryStart], steel)
  const pier = (half + entryEnd) / 2
  box(facade, [-0.045, .455, pier], [.09, .91, half - entryEnd], tiles(half - entryEnd, .91))
  box(facade, [-0.045, (ceiling + .91) / 2, pier], [.09, ceiling - .91, half - entryEnd], wall)
  box(facade,[-.075,(ceiling+2.3)/2,pier],[.149,ceiling-2.3,half-entryEnd],wall)
  for (const z of [entryStart, entryEnd]) box(facade, [0, 1.12, z], [0.12, 2.24, 0.055], steel)
  box(facade, [0, 2.27, 0], [0.159, 0.06, width], steel)
  said('shop-salon-front')
  box(g, [-depth + 0.025, 1.43, 0], [0.05, 1.046, 3.22], steel)
  box(g, [-depth + 0.055, 1.43, 0], [0.01, 0.986, 3.16], '#68726c')
  // The mirror is two panes with a chrome strip between them (study-9).
  box(g, [-depth + .072, 1.43, .12], [.014, .99, .03], nickel).userData.excludeFromBake = true
  mirrorFrame(g)
  said('shop-salon-mirror')
  const tube = hungTube(2.17, 1.6, ceiling - 2.35)
  tube.position.set(-1.84, 2.35, .335)
  g.add(tube)
  said('shop-tube-light')
  station(g)
  said('shop-salon-counter')
  for (const z of layout.seats) dryer(g, z)
  said('shop-hood-dryer')
  styling(g)
  said('shop-barber-cape')
  sweep(g, fitted)
  const leather = chairLeather()
  for (const z of layout.seats) chair(g, layout.chairX, z, leather)
  said('shop-barber-chair')
  // Waiting chairs stand against the front wall, under the plastic sheet, facing into the shop.
  for (const [i,z] of fitted ? [] : layout.waiting.entries()){
    const seat=plasticChair(i ? '#517d75' : '#a94a32')
    seat.position.set(layout.waitingX,0,z)
    seat.rotation.y=-Math.PI/2+(i ? -.12 : .1)
    g.add(seat)
  }
  said('shop-waiting-chairs')
  grime(g, advance, fitted)
  said('shop-damp')
  mess(g, advance, fitted)
  hangingTowels(g, advance, fitted)
  said('shop-drying-towels')
  curlerStand(g, fitted ? layout.fittedStand : layout.stand)
  said('shop-curlers')
  salonFinishes(g, leather, nickel)
  // The baked light was made for the old walls.
  if (!fitted) salonSurfaces(g)
  return g
}
