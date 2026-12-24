import { T, box, rod, light, wire, bag, random, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { packingTable } from './packing-table'
import { floorContact } from './contact'
import { packingRoom, RIGHT, LEFT } from './packing-room'
import { reclaimed } from '../../../../materials/reclaimed'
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

// A sheet of plastic slung overhead, sagging and creased.
function sheet(g: T.Object3D, w: number, d: number, sag: number, seed: number, material: T.Material) {
  const geometry = new T.PlaneGeometry(w, d, 24, 24), at = geometry.attributes.position, r = random(seed), phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, v = at.getY(i) / d
    at.setZ(i, -sag * (1 - 4 * u * u) * (1 - 2 * v * v) + .025 * Math.sin(u * 31 + phase) * Math.sin(v * 9) + .03 * Math.abs(Math.sin(v * 23 + u * 13 + phase)) + .014 * Math.sin(v * 57 - u * 29))
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  g.add(mesh)
  // Creases that run every way, so no two folds repeat.
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + .018 * Math.sin(at.getX(i) * 43 + at.getY(i) * 29 + seed) * Math.sin(at.getY(i) * 61 - at.getX(i) * 17) + (r() - .5) * .014)
  geometry.computeVertexNormals()
  return mesh
}

export function packing(): Shop {
  const g = new T.Group(), r = random(36), wood = reclaimed(5), dark = matte('#2a2118')
  const said = sections(tag(g, 'lane-packing'))
  const right = RIGHT, left = LEFT
  packingRoom(g)

  said('lane-packing')
  packingTable(g, honeyCarton())

  said('lane-packing-table')
  said('lane-packing')
  // Plastic and sacking rigged overhead to catch the drips, on cords and poles, with a timber box beam.
  const brown = new T.MeshStandardMaterial({ color: '#4a3220', roughness: .55, transparent: true, opacity: .84, side: T.DoubleSide, depthWrite: false })
  const clear = new T.MeshStandardMaterial({ color: '#8f8a78', roughness: .5, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false })
  sheet(g, .9, 1.3, .26, 3, brown).position.set(-.92, 2.02, -2.0)
  sheet(g, .8, .9, .2, 5, clear).position.set(-.55, 2.14, -3.0)
  sheet(g, .7, 1.0, .18, 9, brown).position.set(-1.0, 2.2, -3.4)
  const hang = sheet(g, .5, 1.1, .12, 11, brown)
  hang.rotation.set(0, Math.PI / 2 - .2, 0)
  hang.position.set(-1.28, 1.75, -1.75)
  for (const [z, y] of [[-1.4, 2.12], [-2.2, 2.2], [-3.1, 2.3]] as const) rod(g, [left, y, z], [right, y + .08, z], .016, dark, 8)
  for (let i = 0; i < 14; i++) wire(g, [[left + r() * 2, 2.55, -1 - r() * 2.6], [left + .2 + r() * 1.7, 2.0 + r() * .3, -1.2 - r() * 2.4], [left + r() * 2, 2.5, -1.5 - r() * 2]], .004, '#17130e')
  box(g, [.08, 2.08, -3.0], [.8, .2, .5], wood)
  box(g, [.42, 2.0, -2.75], [.56, .1, .4], matte('#8a6030', .6)).rotation.z = -.35
  said('lane-packing-plastic')
  light(g, [.0, 1.7, -3.4], '#ffc070', 2.6, 4)
  light(g, [-.2, 1.8, -.4], '#fff2e0', 2.6, 4)
  light(g, [-.3, 2.0, -1.9], '#f4ead8', 1.3, 3)

  // Bundles of sacking and a red bag lashed up under the plastic on the left, and a cloth thrown on the table.
  bag(g, -.92, 1.78, -1.95, .2, .32, '#5a2c1c', 91)
  bag(g, -.72, 1.9, -2.3, .17, .26, '#4a3a24', 92)
  bag(g, -1.05, 1.72, -2.55, .14, .24, '#6a5434', 93)
  for (const [x, z] of [[-.92, -1.95], [-.72, -2.3], [-1.05, -2.55]] as const) wire(g, [[x, 2.0, z], [x + .06, 2.5, z]], .006, '#17130e')

  said('lane-packing')
  // Three at the table and two men talking by the ladder.
  g.add(...packingCrew())
  said('lane-packing-people')
  floorContact(g)
  return { group: g, footprint: { width: 2.4, depth: 5.0 }, solids: [[.0, .7, -3.1, -1.1], [-.5, .0, -2.5, -1.4], [-1.45, -.95, -3.05, -2.4]] }
}
