import { T, light, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { packingPlastic } from './packing-plastic'
import { packingTable } from './packing-table'
import { floorContact } from './contact'
import { packingRoom, RIGHT, LEFT } from './packing-room'
import { canvasMap } from '../../../../materials/canvas-map'
import { loadPeople, loadCrowd } from '../../../../components/characters/people'
import { packingCrew } from '../../../../components/characters/people/packers'

// Women packing food at a table along the lane, under rigged plastic, after P36.
export async function packingFigures() {
  await loadPeople(true)
  await loadCrowd()
}

const matte = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness })

// A carton printed with oranges and the word on its front, as in the photograph.
function honeyCarton() {
  const face = canvasMap(384, 320, c => {
    c.fillStyle = '#d8d2bc'
    c.fillRect(0, 0, 384, 320)
    c.fillStyle = '#c9761f'
    for (const [x, y, r] of [[300, 60, 38], [315, 250, 44], [70, 275, 26], [62, 40, 20]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }
    c.fillStyle = '#4f7236'
    for (const [x, y] of [[268, 40], [284, 222], [96, 258]]) { c.beginPath(); c.ellipse(x, y, 26, 11, -.6, 0, Math.PI * 2); c.fill() }
    c.fillStyle = '#2b2620'
    c.fillRect(132, 12, 104, 296)
    c.save()
    c.translate(184, 160)
    c.rotate(Math.PI / 2)
    c.fillStyle = '#d9c9a0'
    c.font = 'bold 84px Impact, "Arial Black", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('HONEY', 0, 4, 280)
    c.restore()
  })
  const card = matte('#cfc8b0'), front = new T.MeshStandardMaterial({ map: face, roughness: .7 })
  return new T.Mesh(new T.BoxGeometry(.35, .31, .26), [card, card, card, card, front, card])
}

export function packing(): Shop {
  const g = new T.Group()
  const said = sections(tag(g, 'lane-packing'))
  const right = RIGHT, left = LEFT
  packingRoom(g)

  said('lane-packing')
  packingTable(g, honeyCarton())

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
  floorContact(g)
  return { group: g, footprint: { width: 2.4, depth: 5.0 }, solids: [[.0, .7, -3.1, -1.1], [-.5, .0, -2.5, -1.4], [-1.45, -.95, -3.05, -2.4]] }
}
