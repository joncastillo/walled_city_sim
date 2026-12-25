import { T, light, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { packingPlastic } from './packing-plastic'
import { packingTable } from './packing-table'
import { floorContact } from './contact'
import { packingRoom, RIGHT, LEFT } from './packing-room'
import { passageFront } from './passage-front'
import { passageTable } from './passage-table'
import { passageWorkshop } from './passage-workshop'
import { passageFloor } from './passage-floor'
import { passagePeople, backWorker } from '../../../../components/characters/people/passage-people'
import { wrappingGirl } from '../../../../components/characters/people/wrappers-crew'
import { canvasMap } from '../../../../materials/canvas-map'
import { loadPeople, loadCrowd } from '../../../../components/characters/people'
import { packingCrew } from '../../../../components/characters/people/packers'
import { honeyCarton } from '../../../../components/props/honey-carton'

// Women packing food at a table along the lane, under rigged plastic, after P36. The mouth of the bay is the
// passage corner of city2 (passage-front.ts).
export async function packingFigures() {
  await loadPeople(true)
  await loadCrowd()
}

const matte = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness })

export function packing(): Shop {
  const g = new T.Group()
  const said = sections(tag(g, 'lane-packing'))
  const right = RIGHT, left = LEFT
  packingRoom(g)

  said('lane-packing')
  packingTable(g, honeyCarton(.35, .31, .26, true))

  said('lane-packing-table')
  said('lane-packing')
  packingPlastic(g, left, right)
  said('lane-packing-plastic')
  light(g, [.0, 1.7, -3.4], '#ffc070', 2.6, 4)
  light(g, [-.2, 1.8, -.4], '#fff2e0', 2.6, 4)
  light(g, [-.3, 2.0, -1.9], '#f4ead8', 1.3, 3)

  said('lane-packing')
  // Three at the table and two men talking by the ladder.
  g.add(...packingCrew())
  said('lane-packing-people')
  passageFront(g)
  said('lane-passage-corner')
  const table = passageTable()
  table.position.set(-.596, 0, -1.168)
  table.rotation.y = .6435
  g.add(table)
  said('lane-passage-table')
  const { walker, folder, blue } = passagePeople()
  // Each a direct child of the shop, so the bake leaves them out. They face the way atan2(x, z) gives.
  for (const [who, x, z, yaw] of [[walker, -.92, -.42, -.2], [folder, .31, -.64, .6435], [blue, -.82, -1.5, .6435]] as const) {
    who.position.set(x, 0, z)
    who.rotation.y = yaw
    g.add(who)
  }
  said('lane-passage-people')
  // The back workshop through the far door.
  passageWorkshop(g, backWorker())
  said('lane-packing')
  // The girl of city2 on the middle stool of the lane's wrapping set (lane-studies-goods.ts), which stands in
  // front of this bay: her hands work over its sweet tray, short of the cartons.
  const girl = wrappingGirl({ seat: .355, reach: .15, high: .65 })
  girl.position.set(.168, 0, .116)
  g.add(girl)
  g.add(passageFloor())
  said('shop-wrapping-stools')
  floorContact(g)
  return { group: g, footprint: { width: 2.4, depth: 5.9 }, solids: [[.0, .7, -3.1, -1.1], [-.05, .7, -.15, .45], [-.5, .0, -2.5, -1.4], [-1.45, -.95, -3.05, -2.4]] }
}
