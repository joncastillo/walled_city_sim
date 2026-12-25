// The clinic's two drip stands, made of the operating room's stand and bottle (components/household/theatre): one in
// use by the examining table, and a spare by the couch with its spent tube looped over a hook. Both show the wear of
// being dragged about: rust at the feet, a taped join and the marks left on the floor.
import * as T from 'three'
import { flat, Parts } from '../../props/parts'
import { dripBottle, dripStand } from '../theatre/trolley'
import { bottle, shade } from './kit'

function stand(extra: (p: Parts) => void) {
  const p = new Parts()
  dripStand(p)
  const rust = flat('#6e4326', .85, .2), tape = flat('#cdbd94', .8)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + .3
    p.ball(rust, [.03, .016, .03], [Math.cos(a) * .2, .064, Math.sin(a) * .2], 8)
  }
  p.add(rust, new T.CylinderGeometry(.0148, .0148, .05, 14, 1, true), [0, .24, 0])
  // Sticking plaster wound round the slipping collar.
  p.add(tape, new T.CylinderGeometry(.0232, .0232, .022, 16, 1, true), [0, 1.232, 0])
  extra(p)
  const g = p.group()
  g.traverse(o => { o.castShadow = o.receiveShadow = true })
  const floor = shade('#120c06', .75, .62, .62, false, 25)
  floor.position.y = .004
  g.add(floor)
  return g
}

export const drip = () => stand(p => dripBottle(p))

export const spareDrip = () => stand(p => {
  // The used tube, rolled twice round the left hook, its needle cap hanging.
  const tube = flat('#c4c8b6', .25)
  for (const [dx, drop] of [[0, .19], [.014, .15]] as const)
    p.cord(tube, [[-.12 + dx, 1.8, .012], [-.165 + dx, 1.8 - drop * .55, .016], [-.125 + dx, 1.8 - drop, .012], [-.085 + dx, 1.8 - drop * .55, .008], [-.12 + dx, 1.8, -.012]], .0032)
  p.cord(tube, [[-.125, 1.61, .012], [-.14, 1.47, .02], [-.128, 1.36, .018]], .0032)
  p.add(flat('#b4532c', .5), new T.CylinderGeometry(.006, .008, .035, 10), [-.128, 1.343, .018])
  // A bottle of water for injection left in a wire ring on the pole.
  const wire = flat('#7e807a', .48, .7)
  p.add(wire, new T.TorusGeometry(.036, .0028, 8, 28).rotateX(Math.PI / 2), [.052, .92, 0])
  p.add(wire, new T.TorusGeometry(.036, .0028, 8, 28).rotateX(Math.PI / 2), [.052, .87, 0])
  for (const s of [-1, 1]) p.bar(wire, [.016, .92, s * .004], [.052, .85, s * .034], .0028)
  p.bar(wire, [.052, .852, -.036], [.052, .852, .036], .0028)
  bottle(p, [.052, .855, 0], .03, .15, 7, '#b9cfc4', '#b9bbb2', -Math.PI / 2)
})
