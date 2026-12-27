import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { stool } from '../../props/stool'
import { contactShadow } from '../../vehicles/contact-shadow'
import { chipped, lacquer, plain, scuffs, softBox } from '../worn-kit'
import { baize } from './felt'
import { things } from './things'
import { tiles, tileSize, type Laid } from './tiles'

// A square mahjong table in the middle of a game: a baize top in a raised timber rim, a drawer for counters on
// each side, folding steel legs, the walls, four hands and the discards, and four stools.
export function mahjongTable(stools: [number, number][] = [[0, -.62], [0, .62], [-.62, 0], [.62, 0]]) {
  const g = new T.Group(), wood = lacquer('#f0b48c'), rim = lacquer('#d89674', .4), steel = chipped('#5d625c')
  const top = .72
  softBox(g, [0, top - .022, 0], [.8, .036, .8], wood)
  const cloth = new T.Mesh(new T.PlaneGeometry(.73, .73), baize())
  cloth.rotation.x = -Math.PI / 2
  cloth.position.y = top - .0035
  g.add(cloth)
  for (const s of [-1, 1]) {
    softBox(g, [s * .387, top + .004, 0], [.038, .032, .812], rim, .011)
    softBox(g, [0, top + .0038, s * .387], [.736, .0316, .038], rim, .011)
  }
  // The apron and its four drawers, each with a brass knob rubbed bright.
  for (let side = 0; side < 4; side++) {
    const face = new T.Group()
    face.rotation.y = side * Math.PI / 2
    softBox(face, [0, top - .062, .362], [.7, .046, .018], wood)
    softBox(face, [0, top - .062, .373], [.19, .033, .008], rim, .003)
    rod(face, [0, top - .062, .376], [0, top - .062, .386], .007, plain('#a8894a', .3, .8), 12)
    for (const x of [-.402, .402]) rod(face, [x, top - .004, .402], [x, top + .014, .402], .006, plain('#6e6a5c', .4, .7), 8)
    g.add(face)
  }
  // Legs with a hinge bracket, a slanted brace under the top and a rubber shoe.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const foot: [number, number, number] = [x * .332, .012, z * .332]
    rod(g, foot, [x * .318, top - .07, z * .318], .016, steel, 14)
    rod(g, [foot[0], 0, foot[2]], [foot[0], .032, foot[2]], .02, plain('#201e1c', .9), 14)
    softBox(g, [x * .318, top - .058, z * .318], [.05, .038, .05], steel)
    rod(g, [x * .322, top - .24, z * .322], [x * .2, top - .046, z * .318], .006, steel, 8)
  }
  const laid: Laid[] = [], { wide, thick } = tileSize, y = top - .0035, step = wide + .0006
  for (let side = 0; side < 4; side++) {
    // Each row is a little out of square, as pushed into place by hand.
    const a = side * Math.PI / 2, skew = [.05, -.03, .02, -.06][side]
    const place = (along: number, out: number) => {
      const turn = a + skew
      return { x: Math.sin(turn) * out + Math.cos(turn) * along, z: Math.cos(turn) * out - Math.sin(turn) * along, yaw: turn }
    }
    // The wall, two high, partly drawn.
    const stacks = [12, 9, 12, 7][side]
    for (let i = 0; i < stacks; i++) for (let level = 0; level < 2; level++) {
      if (level && i === stacks - 1 && side % 2) continue
      laid.push({ ...place((i - 5.5) * step, .188), y: y + level * thick, pose: 'down' })
    }
    // The hand, standing with its faces to the player and the newest tile set a little apart.
    for (let i = 0; i < 13; i++) laid.push({ ...place((i - 6) * step + (i === 12 ? .008 : 0), .308), y, pose: 'standing' })
  }
  // Discards, face up and every which way, and one set of three laid out.
  for (let i = 0; i < 17; i++) laid.push({
    x: -.084 + (i % 5) * .042 + Math.sin(i * 7) * .007, z: -.078 + Math.floor(i / 5) * .047 + Math.cos(i * 5) * .007, y,
    yaw: Math.sin(i * 13) * .5 + (i % 7 === 3 ? Math.PI / 2 : 0), pose: 'up',
  })
  for (let i = 0; i < 3; i++) laid.push({ x: .15 + i * step, z: .25, y, yaw: .02, pose: 'up', face: 13 })
  g.add(tiles(laid))
  things(g, y)
  const shade = contactShadow(.94, .94, .003)
  g.add(shade)
  for (const [i, [x, z]] of stools.entries()) {
    const seat = stool(lacquer('#e0b490', .65), .435, .135, scuffs())
    seat.position.set(x, 0, z)
    seat.rotation.y = .35 * Math.sin(i * 2.6)
    g.add(seat)
    const patch = contactShadow(.3, .3)
    patch.position.set(x, .005, z)
    g.add(patch)
  }
  return g
}
