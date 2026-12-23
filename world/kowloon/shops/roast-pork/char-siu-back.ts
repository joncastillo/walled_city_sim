import { sections } from '../shared/said'
import * as T from 'three'
import { carcass } from '../../../../components/props/pork'
import { box, glow, light, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { hire } from '../../../../components/characters/laborer'
import { cleaver, fireMouth, gasCylinder, meatCut, roastDuck, waterDrum } from '../../../../components/props/workshop-goods'

// The deep end of Kam Kee: a brick range with big pots, roast pork on a rail, a steel prep table and two workers.
export function roastKitchen(g: T.Group, scene: T.Scene, x: number, face: number, back: number, staff = true) {
  const said = sections(g)
  const brick = '#5b4a3e', soot = aged('#2e2b27'), steel = aged('#9a9d96')
  const range = back - .8
  box(g, [x - .45, .45, range], [1.9, .9, .9], brick)
  box(g, [x - .45, .91, range], [1.94, .03, .94], soot)
  for (const [i, px] of [-.95, -.3, .35].entries()) {
    const wide = i === 1 ? .34 : .3
    const profile = [[0, 0], [wide * .85, 0], [wide, .06], [wide * 1.02, .42], [wide * 1.08, .45], [wide * .98, .45], [wide * .94, .4]]
    const pot = new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 30), i === 1 ? steel : soot)
    pot.position.set(x + px, .925, range)
    g.add(pot)
    const lid = new T.Mesh(new T.CylinderGeometry(wide * 1.02, wide * 1.02, .03, 28), steel)
    lid.position.set(x + px + (i === 2 ? .12 : 0), .925 + .47, range + (i === 2 ? .1 : 0))
    lid.rotation.z = i === 2 ? .35 : 0
    g.add(lid)
    const mouth = fireMouth(.3, .22)
    mouth.position.set(x + px, .35, range - .455)
    g.add(mouth)
  }
  said('shop-range')
  // Hood and flue over the range.
  box(g, [x - .45, 2.0, range], [2.1, .5, 1.05], soot)
  rod(g, [x - .45, 2.25, range], [x - .45, 2.56, range], .2, soot, 14)
  said('shop-range-hood')
  light(scene, [x - .45, .6, range - .7], '#ff8a3a', 2.4, 3.2)
  light(scene, [x, 2.15, face + 5.3], '#ffd9a6', 1.4, 3.6)
  box(g, [x, 2.45, face + 5.3], [1.1, .05, .1], '#4a463c')
  box(g, [x, 2.42, face + 5.3], [1.06, .02, .07], glow('#fff0d6', .8))
  for (const dx of [-.45, .45]) box(g, [x + dx, 2.49, face + 5.3], [.012, .03, .012], '#4a463c')
  said('shop-tube-light')
  // Roast pork across the room on a rail.
  rod(g, [x - 1.3, 2.18, face + 4.4], [x + .3, 2.18, face + 4.4], .02, steel, 8)
  for (const dx of [-1.28, .28]) rod(g, [x + dx, 2.18, face + 4.4], [x + dx, 2.5, face + 4.4], .008, steel, 6)
  for (const [i, dx] of [-1, -.55, -.1, .25].entries()) {
    const pig = carcass('hanging', 'roast')
    pig.position.set(x + dx, 2.165, face + 4.4)
    pig.rotation.y = Math.PI / 2 + (i % 2 ? .3 : -.2)
    pig.scale.setScalar(.82 + (i % 3) * .06)
    g.add(pig)
  }
  said('shop-roast-pork')
  // Prep table with cut pieces, a cleaver and a pail.
  const table: [number, number] = [x - .5, face + 5.15]
  box(g, [table[0], .72, table[1]], [.75, .06, 1.35], steel)
  for (const sx of [-.3, .3]) for (const sz of [-.6, .6]) rod(g, [table[0] + sx, 0, table[1] + sz], [table[0] + sx, .69, table[1] + sz], .03, steel, 8)
  for (let i = 0; i < 5; i++) {
    const cut = meatCut(.24 + i % 2 * .05, .11, .055, i % 3 === 2 ? 'belly' : 'raw', 90 + i)
    cut.position.set(table[0] - .1 + (i % 2) * .22, .75, table[1] - .5 + i * .22)
    cut.rotation.y = i * 1.3
    g.add(cut)
  }
  const knife = cleaver()
  knife.position.set(table[0] + .12, .75, table[1] + .5)
  knife.rotation.y = 2.4
  g.add(knife)
  const pail = waterDrum(.22, .38)
  pail.position.set(x - 1.05, 0, face + 5.1)
  g.add(pail)
  said('shop-prep-table')
  // After Girard's barbecued meat factory: black drum ovens, gas cylinders, hanging buckets and ducks.
  const black = aged('#1d1d1b')
  for (const dx of [.8, 1.25]) rod(g, [x + dx, 0, back - .5], [x + dx, 1.75, back - .5], .34, black, 22)
  said('shop-drum-oven')
  for (const [i, dz] of [-.2, .08, .36].entries()) {
    const bottle = gasCylinder(.135, .72 + i * .02)
    bottle.position.set(x - 1.3, 0, back - 1.2 + dz)
    bottle.rotation.y = i * 1.7
    g.add(bottle)
  }
  said('shop-gas-cylinders')
  for (const dz of [.9, 1.3, 1.7]) {
    const duck = roastDuck(Math.round(dz * 10))
    duck.position.set(x - 1.38, 2.08, face + 2.6 + dz)
    duck.rotation.y = Math.PI / 2 + (dz - 1.3) * .8
    g.add(duck)
  }
  rod(g, [x - 1.4, 2.12, face + 3.3], [x - 1.4, 2.12, face + 4.7], .015, steel, 6)
  for (const dz of [3.32, 4.68]) rod(g, [x - 1.4, 2.12, face + dz], [x - 1.4, 2.5, face + dz], .007, steel, 6)
  // Two workers. One chops at the block by the door, one trims at the table.
  said('shop-roast-duck')
  if (!staff) return
  hire(g, 'clerk', 'butcher', { vest: 'trousers', bare: true, boots: true, top: '#d9d4c4', bottom: '#a89f88' }, [x + .5, face + 1.45], -Math.PI / 2)
  said('shop-butcher-chopper')
  hire(g, 'porter', 'butcher', { vest: 'shorts', boots: true, top: '#8e948f', bottom: '#7d7a6c' }, [x + .13, table[1]], Math.PI / 2)
  said('shop-butcher-trimmer')
}
