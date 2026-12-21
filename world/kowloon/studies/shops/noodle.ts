import { tag } from '../../../../engine/tag'
import { sections } from '../../kwong-ming/workshop/said'
import { T, box, rod, plaster, place, label, random, shell, glow, light, wire, tube, drum, type Shop } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { flourFloor } from '../../../../components/props/flour-bag'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grimy, floured, wallWear, sheetMap } from './flour-wear'
import { flourDust } from '../../kwong-ming/workshop/flour-dust'
import { loadRubbish } from '../../../../components/props/rubbish'
import { bag } from './crumple'
import { bobbed } from './child'
import { wallFan } from '../../../../components/household/wall-fan'
import { telephone } from '../../../../components/props/telephone'
import { person, loadPeople, loadCrowd } from '../../../../components/characters/people'

import { room } from './noodle-room'
import { bench, gather } from './noodle-bench'
import { cast } from './noodle-people'
export { noodleFigures } from './noodle-people'

// A family noodle workshop, after study-8 (also P29), with the desk corner of study-7.
// Sizes are read from the man at the table, about 1.65 m: table top .9 m, roller bars at chest height,
// flour sacks about .7 m long. The documented workshop on Kwong Ming Street was about 18.6 m2.
export function noodleWorks(): Shop {
  const g = new T.Group(), iron = aged('#3b372e'), dim = plaster('#5d5a47', 75, 2.8)
  const W = 4.0, D = 5.2, H = 2.7
  const said = sections(g)
  shell(g, W, D, H, dim)
  said('shop-noodle-workroom')
  room(g, W, D)
  bench(g)
  gather(g)
  wallWear(g, W, D, H)
  said('shop-noodle-workroom')
  // Flour over everything, as in the photograph: floor, walls, machines, table and telephones.
  flourDust(g, -.58)
  cast(g)
  return { group: g, footprint: { width: 4.24, depth: 5.32 }, solids: [[-2, -.65, -2.1, -1.0], [.5, 2, -3.55, -1.55], [-2, -1.3, -4.0, -3.1], [-2, 2, -5.2, -4.0], [1.35, 2, -1.18, -.28], [.02, .3, -1.82, -1.5]] }
}
