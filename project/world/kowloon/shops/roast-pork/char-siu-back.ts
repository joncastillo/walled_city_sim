import { hungTube } from '../../../../components/household/hung-tube'
import { sections } from '../shared/said'
import * as T from 'three'
import { drumOven, gasCylinder } from '../../../../components/props/drum'
import { cleaver, porkCut } from '../../../../components/props/pork/cuts'
import { canvasMap } from '../../../../materials/canvas-map'
import { charSiu, roastDuck, siuYuk } from '../../../../components/props/pork/roast'
import { box, light, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { butchers } from '../../../../components/characters/people/butcher'

// A baked box keeps its patch of the light map unseen while a modelled fitting stands in its place.
const unseen = new T.MeshStandardMaterial({ visible: false })

// The deep end of Kam Kee: a brick range with big pots, roast pork on a rail, a steel prep table and two workers.
export function roastKitchen(g: T.Group, scene: T.Scene, x: number, face: number, back: number, staff = true) {
  const said = sections(g)
  const brick = '#5b4a3e', soot = aged('#2e2b27'), steel = aged('#9a9d96')
  const range = back - .8
  const embers = new T.MeshBasicMaterial({ map: canvasMap(64, 40, c => {
    c.fillStyle = '#1a0703'; c.fillRect(0, 0, 64, 40)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = ['#ff7a1e', '#c23a0a', '#ffb347', '#5a1a06'][i % 4]
      c.beginPath(); c.ellipse((i * 29) % 64, 40 - (i * 17) % 23, 2 + i % 4, 1.5 + i % 3, 0, 0, 7); c.fill()
    }
  }) })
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
    box(g, [x + px, .35, range - .455], [.34, .26, .014], soot)
    box(g, [x + px, .33, range - .466], [.24, .15, .008], embers)
    for (let k = -2; k <= 2; k++) box(g, [x + px + k * .045, .33, range - .473], [.012, .17, .006], soot)
  }
  said('shop-range')
  // Hood and flue over the range.
  // A folded sheet canopy: sloping sides, a turned lip and the flue above.
  const canopy = new T.Mesh(new T.CylinderGeometry(.42, Math.SQRT1_2, .46, 4, 1, true).rotateY(Math.PI / 4).scale(2.1, 1, 1.05), soot.clone())
  canopy.material.side = T.DoubleSide
  canopy.position.set(x - .45, 2.02, range)
  g.add(canopy)
  for (const s of [-1, 1]) {
    box(g, [x - .45, 1.79, range + s * .525], [2.11, .04, .02], steel)
    box(g, [x - .45 + s * 1.05, 1.79, range], [.02, .04, 1.05], steel)
  }
  rod(g, [x - .45, 2.25, range], [x - .45, 2.56, range], .2, soot, 14)
  said('shop-range-hood')
  light(scene, [x - .45, .6, range - .7], '#ff8a3a', 2.4, 3.2)
  light(scene, [x, 2.15, face + 5.3], '#ffd9a6', 1.4, 3.6)
  box(g, [x, 2.45, face + 5.3], [1.1, .05, .1], unseen)
  const tube = hungTube(1.06, 1.3, .06)
  tube.position.set(x, 2.44, face + 5.3)
  tube.rotation.y = Math.PI / 2
  g.add(tube)
  said('shop-tube-light')
  // Roast pork across the room on a rail.
  rod(g, [x - 1.3, 2.18, face + 4.4], [x + .3, 2.18, face + 4.4], .02, steel, 8)
  for (const dx of [-1.28, .28]) rod(g, [x + dx, 2.18, face + 4.4], [x + dx, 2.5, face + 4.4], .008, steel, 6)
  const hang = (meat: T.Group, dx: number, turn: number) => {
    meat.position.set(x + dx, 2.18, face + 4.4)
    meat.rotation.y = turn
    g.add(meat)
  }
  // Char siu in a row, with two slabs of crisp belly among them.
  for (let i = 0; i < 11; i++) {
    const dx = -1.18 + i * .135
    if (i === 3 || i === 8) hang(siuYuk(i), dx, (i - 5) * .04)
    else if (i !== 4 && i !== 9) hang(charSiu(.34 + (i * 7 % 5) * .035, i * 2.1), dx, Math.sin(i * 2.7) * .5)
  }
  said('shop-roast-pork')
  // Prep table with cut pieces, a cleaver and a pail.
  const table: [number, number] = [x - .5, face + 5.15]
  box(g, [table[0], .72, table[1]], [.75, .06, 1.35], steel)
  for (const sx of [-.3, .3]) for (const sz of [-.6, .6]) rod(g, [table[0] + sx, 0, table[1] + sz], [table[0] + sx, .69, table[1] + sz], .03, steel, 8)
  for (let i = 0; i < 5; i++) {
    // The one at this table works where these two would lie.
    if (staff && (i === 2 || i === 3)) continue
    const cut = porkCut(.2 + i % 2 * .05, .13 + i % 3 * .012, .055, i * 1.3)
    cut.position.set(table[0] - .12 + (i % 2) * .22, .75, table[1] - .5 + i * .22)
    g.add(cut)
  }
  const knife = cleaver()
  knife.position.set(table[0] + (staff ? .25 : .16), .75, table[1] + (staff ? -.45 : .2))
  knife.rotation.y = 2.2
  g.add(knife)
  rod(g, [x - 1.05, 0, face + 5.1], [x - 1.05, .38, face + 5.1], .22, '#2f4f78', 20)
  said('shop-prep-table')
  // After Girard's barbecued meat factory: black drum ovens, gas cylinders, hanging buckets and ducks.
  const smoked = drumOven(.33, 1.45, '#2a2925')
  smoked.position.set(x + 1.07, 0, face + 5.0)
  smoked.rotation.y = -Math.PI / 2 - .3
  g.add(smoked)
  said('shop-drum-oven')
  for (const [i, dz] of [3.3, 3.63, 3.96].entries()) {
    const bottle = gasCylinder(.15, .6 + i * .02)
    bottle.position.set(x - 1.28, 0, face + dz)
    bottle.rotation.y = i * 2.3
    g.add(bottle)
  }
  said('shop-gas-cylinders')
  for (const dz of [.9, 1.3, 1.7]) {
    const duck = roastDuck()
    duck.position.set(x - 1.33, 2.08, face + 2.6 + dz)
    duck.rotation.y = Math.PI / 2 + (dz - 1.3) * .5
    g.add(duck)
  }
  rod(g, [x - 1.4, 2.12, face + 3.3], [x - 1.4, 2.12, face + 4.7], .015, steel, 6)
  for (const dz of [3.32, 4.68]) rod(g, [x - 1.4, 2.12, face + dz], [x - 1.4, 2.5, face + dz], .007, steel, 6)
  // Two workers. One chops at the block by the door, one trims at the table.
  said('shop-roast-duck')
  if (!staff) return
  butchers(g, [x + 1.1, face + 1.45], table, said)
}
