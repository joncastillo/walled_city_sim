// The clinic's two drip stands, made of the operating room's stand and bottle (components/household/theatre): one in
// use by the examining table, with a roll of plaster on its free hook, and a spare by the couch with its spent tube
// looped over a hook. Both show a taped clamp and the marks of being dragged about. Details are inferred.
import * as T from 'three'
import { flat, Parts } from '../../props/parts'
import { dripBottle } from '../theatre/drip-bottle'
import { dripFloor, dripStand, plaster } from '../theatre/drip-stand'
import { bottle } from './kit'

function stand(extra: (p: Parts) => void) {
  const p = new Parts()
  dripStand(p)
  extra(p)
  const g = p.group()
  g.traverse(o => { o.castShadow = o.receiveShadow = true })
  g.add(dripFloor())
  return g
}

// A roll of sticking plaster slung on the left hook by its card core, the loose end hanging.
function plasterRoll(p: Parts) {
  const at: [number, number, number] = [-.095, 1.842, 0]
  const ring = [[.018, -.01], [.031, -.01], [.032, -.008], [.032, .008], [.031, .01], [.018, .01], [.018, -.01]]
  p.add(flat('#d6c9a2', .85), new T.LatheGeometry(ring.map(([x, y]) => new T.Vector2(x, y)), 32).rotateZ(Math.PI / 2), at)
  const card = flat('#8a6a42', .9)
  for (const s of [-1, 1]) p.add(card, new T.TorusGeometry(.0192, .0014, 6, 28).rotateY(Math.PI / 2), [at[0] + s * .01, at[1], at[2]])
  plaster(p, [at[0], at[1], .0322], .05, .1, .02)
}

export const drip = () => stand(p => {
  dripBottle(p)
  plasterRoll(p)
  // Two strips torn ready and stuck by one end to the pole.
  plaster(p, [-.006, 1.13, .0136], .055, .2)
  plaster(p, [.007, 1.115, .0135], .045, .34)
})

export const spareDrip = () => stand(p => {
  // The used tube, rolled twice round the left hook, its needle cap hanging.
  const tube = flat('#c4c8b6', .25)
  for (const [dx, drop] of [[0, .19], [.014, .15]] as const)
    p.cord(tube, [[-.12 + dx, 1.8, .012], [-.165 + dx, 1.8 - drop * .55, .016], [-.125 + dx, 1.8 - drop, .012],
      [-.085 + dx, 1.8 - drop * .55, .008], [-.12 + dx, 1.8, -.012]], .0032)
  p.cord(tube, [[-.125, 1.61, .012], [-.14, 1.47, .02], [-.128, 1.36, .018]], .0032)
  p.add(flat('#b4532c', .5), new T.CylinderGeometry(.006, .008, .035, 10), [-.128, 1.343, .018])
  // Plaster wound round the slipping clamp, one end come unstuck.
  p.add(flat('#cdbd94', .8), new T.CylinderGeometry(.0228, .0228, .026, 24, 1, true), [0, 1.19, 0])
  plaster(p, [-.004, 1.2, .0232], .045, .3, .016)
  // A bottle of water for injection left in a wire ring clipped to the pole.
  const wire = flat('#7e807a', .48, .7)
  for (const y of [.87, .92]) {
    p.add(wire, new T.TorusGeometry(.036, .0028, 8, 28).rotateX(Math.PI / 2), [.052, y, 0])
    p.add(wire, new T.CylinderGeometry(.0164, .0164, .009, 18, 1, true), [0, y, 0])
  }
  for (const s of [-1, 1]) p.bar(wire, [.016, .92, s * .004], [.052, .85, s * .034], .0028)
  p.bar(wire, [.052, .852, -.036], [.052, .852, .036], .0028)
  bottle(p, [.052, .855, 0], .03, .15, 7, '#b9cfc4', '#b9bbb2', -Math.PI / 2)
})
