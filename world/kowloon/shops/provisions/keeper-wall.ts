import { sections } from '../shared/said'
import * as T from 'three'
import { boxFan } from '../../../../components/household/box-fan'
import { cigaretteCase } from '../../../../components/retail/cigarette-case'
import { plankShelf } from '../../../../components/retail/plank-shelf'
import { jarLid } from '../../../../components/retail/jar-lid'
import { enamel } from '../../../../components/signs/enamel'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { iceChest } from './ice-chest'

// The wall behind the keeper follows a store photographed by Greg Girard.
export function keeperWall(g: T.Group) {
  // It stops short of the side shelves in the corner.
  const shelves = plankShelf(2.1, [
    { y: 1.24, kind: 'flat', stack: 4 }, { y: 1.52, kind: 'tins', stack: 2 },
    { y: 1.83, kind: 'boxes', stack: 3 }, { y: 2.12, kind: 'paper', stack: 2 },
  ], .21, 4)
  shelves.position.set(4.63, 0, 2.438)
  shelves.rotation.y = Math.PI
  const said = sections(g)
  g.add(shelves)
  said('shop-back-shelves')
  // An old ice chest carries the cigarettes.
  const chest = iceChest()
  chest.position.set(2.09, 0, 2.2)
  g.add(chest)
  said('shop-ice-chest')
  const cigarettes = cigaretteCase()
  cigarettes.position.set(2.09, .888, 2.434)
  cigarettes.rotation.y = Math.PI
  g.add(cigarettes)
  said('shop-cigarettes')
  const crate = [4.23, 2.21]
  box(g, [crate[0], .26, crate[1]], [.5, .52, .36], '#6f4a2a')
  for (const y of [.1, .26, .42]) box(g, [crate[0], y, crate[1] - .187], [.508, .12, .012], '#8a6036')
  const fan = boxFan()
  fan.position.set(crate[0], .52, crate[1])
  fan.rotation.y = Math.PI
  g.add(fan)
  said('shop-box-fan')
  wire(g, [[4.3, .6, 2.34], [4.44, .3, 2.4], [4.5, .02, 2.3], [4.62, .9, 2.42]], .004, '#2c2822')
  said('shop-power-cables')
}

// Jars and tins crowd the counter, as in the photograph.
export function counterClutter(g: T.Group) {
  const r = random(41), top = .888
  const clear = new T.MeshPhongMaterial({ color: '#d8d6c4', transparent: true, opacity: .24, depthWrite: false, shininess: 70 })
  const said = sections(g)
  for (const [x, z, tone] of [[2.8, 1.35, '#7b4a26'], [3.72, 1.6, '#9a6a35']] as const) {
    rod(g, [x, top + .004, z], [x, top + .13, z], .062, tone, 20)
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.3, d = Math.sqrt(r()) * .05
      box(g, [x + Math.cos(a) * d, top + .128 + r() * .012, z + Math.sin(a) * d], [.018, .012, .03], tone).rotation.set(r(), r() * 6, r())
    }
    rod(g, [x, top, z], [x, top + .185, z], .07, clear, 24)
    const lid = jarLid(.064)
    lid.position.set(x, top + .183, z)
    g.add(lid)
  }
  said('shop-dried-jars')
  const tea = enamel('\u{9f8d}\u{4e95}', .13, .17, '#3f5a2c', '#e6cf8d', 0)
  box(g, [2.83, top + .105, 1.58], [.14, .21, .14], aged('#5d7438'))
  tea.position.set(2.83, top + .1, 1.508)
  tea.rotation.y = Math.PI
  g.add(tea)
  said('shop-longjing')
  rod(g, [3.19, top, 1.6], [3.19, top + .085, 1.6], .036, '#4fa6a0', 20)
  wire(g, [[3.226, top + .07, 1.6], [3.256, top + .062, 1.6], [3.252, top + .025, 1.6], [3.224, top + .016, 1.6]], .005, '#4fa6a0')
  said('shop-enamel-mug')
}
