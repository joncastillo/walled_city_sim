import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { stool } from '../../props/stool'
import { contactShadow } from '../../vehicles/contact-shadow'
import { timber } from './timber'
import { chipped, plain, scuffs, softBox } from '../worn-kit'
import { baize } from './felt'
import { things } from './things'
import { tiles, tileSize, type Laid } from './tiles'

// A square mahjong table in the middle of a game: a baize top in a raised timber rim, a drawer for counters on
// each side, folding steel legs, the walls, four hands and the discards, and four stools.
export function mahjongTable(stools: [number, number][] = [[0, -.62], [0, .62], [-.62, 0], [.62, 0]]) {
  const g = new T.Group(), wood = timber(), rim = timber(true), steel = chipped('#5d625c')
  const top = .72
  softBox(g, [0, top - .022, 0], [.8, .036, .8], wood)
  for (const s of [-1, 1]) {
    softBox(g, [s * .387, top + .008, 0], [.038, .0236, .812], rim, .011)
    softBox(g, [0, top + .008, s * .387], [.7356, .0236, .038], rim, .011)
  }
  // The apron and its four drawers, each with a brass knob rubbed bright.
  for (let side = 0; side < 4; side++) {
    const face = new T.Group()
    face.rotation.y = side * Math.PI / 2
    softBox(face, [0, top - .0635, .362], [.7, .046, .018], wood)
    softBox(face, [0, top - .0635, .3752], [.19, .033, .008], rim, .003)
    rod(face, [0, top - .0635, .3793], [0, top - .0635, .386], .007, plain('#a8894a', .3, .8), 12)
    g.add(face)
  }
  // Legs with a hinge bracket, a slanted brace under the top and a rubber shoe.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const foot: [number, number, number] = [x * .332, .0326, z * .332]
    rod(g, foot, [x * .318, top - .079, z * .318], .016, steel, 14)
    rod(g, [foot[0], .0002, foot[2]], [foot[0], .032, foot[2]], .02, plain('#201e1c', .9), 14)
    softBox(g, [x * .318, top - .0595, z * .318], [.05, .038, .05], steel)
    rod(g, [x * .302, top - .24, z * .322], [x * .2, top - .043, z * .318], .006, steel, 8)
  }
  const laid: Laid[] = [], { wide, thick } = tileSize, y = top - .0034, step = wide + .0006
  for (let side = 0; side < 4; side++) {
    // Each row is a little out of square, as pushed into place by hand.
    const a = side * Math.PI / 2, skew = [.05, -.03, .02, -.06][side]
    const place = (along: number, out: number) => {
      const turn = a + skew
      return { x: Math.sin(turn) * out + Math.cos(turn) * along, z: Math.cos(turn) * out - Math.sin(turn) * along, yaw: turn }
    }
    // The wall, two high, partly drawn.
    const stacks = [9, 9, 9, 7][side]
    for (let i = 0; i < stacks; i++) for (let level = 0; level < 2; level++) {
      if (level && i === stacks - 1 && side === 3) continue
      laid.push({ ...place((i - 4) * step, .188), y: y + level * (thick + .0001), pose: 'down' })
    }
    // The hand, standing with its faces to the player and the newest tile set a little apart.
    const count = side === 0 ? 10 : 13
    for (let i = 0; i < count; i++) {
      laid.push({ ...place((i - 6) * step + (i === count - 1 ? .008 : 0), .308), y, pose: 'standing' })
    }
    if (side === 0) {
      for (let i = 0; i < 3; i++) laid.push({ ...place(.125 + i * step, .305), y, pose: 'up', face: 13 })
    }
  }
  // Discards, face up and every which way.
  for (let i = 0; i < 17; i++) laid.push({
    x: -.096 + (i % 5) * .048 + Math.sin(i * 7) * .002,
    z: -.072 + Math.floor(i / 5) * .048 + Math.cos(i * 5) * .002, y,
    yaw: Math.sin(i * 13) * .5 + (i % 7 === 3 ? Math.PI / 2 : 0), pose: 'up',
  })
  const cloth = new T.Mesh(new T.PlaneGeometry(.73, .73), baize(laid))
  cloth.rotation.x = -Math.PI / 2
  cloth.position.y = y - .0001
  g.add(cloth, tiles(laid))
  things(g, y)
  const shade = contactShadow(.94, .94, .003)
  g.add(shade)
  for (const [i, [x, z]] of stools.entries()) {
    const seat = stool(wood, .435, .135, scuffs())
    seat.position.set(x, 0, z)
    seat.rotation.y = .35 * Math.sin(i * 2.6)
    g.add(seat)
    const patch = contactShadow(.3, .3)
    patch.position.set(x, .005, z)
    g.add(patch)
  }
  return g
}
