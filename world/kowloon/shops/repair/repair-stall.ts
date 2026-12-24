//<repair-bench
//<open-set
//<radio-parts
//<screwdrivers
//<repair-telephone
//<repair-stool
//<radios
//<repair-stall
import { wallClocks } from './stall-details'
import { shelfSets, type ShelvedSet } from './stall-details'
import type { Condition } from '../../../../materials/condition'
//repair-stall>
import { radioTickets } from './stall-details'
//radios>
import { stoolSeat } from './stall-details'
//repair-stool>
import { telephoneCorner } from './stall-details'
//repair-telephone>
import { driverRack } from './stall-details'
//screwdrivers>
import { valvesAndBoards } from './stall-details'
//radio-parts>
import { openSetParts } from './stall-details'
//open-set>
import { benchFittings } from './stall-details'
//repair-bench>
import { conditionFor } from '../../condition'
import { sections } from '../shared/said'
import { notice } from '../shared/notices'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { boxFan } from '../../../../components/household/box-fan'
import { crt } from '../../../../components/household/crt'
import { radio, type RadioStyle } from '../../../../components/household/radio'
import { telephone } from '../../../../components/props/telephone'
import { enamel } from '../../../../components/signs/enamel'
import { box, glow, light, paint, random, rod, wire } from '../../../../engine/objects'
import { shopFinish } from '../../../../materials/shop-finish'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { wallFinish } from '../../../../materials/wall-finish'
import { noodleBay, stallWall } from '../shared/workshop-plan'

// Clock, radio and television repairs. Trade and fittings are inferred.
// signX is where the sign hangs, lamp the point light's strength (0 for none); the north block sets both.
// shift moves the whole stall north or south from the position it was laid out in.
export function repairStall(parent: T.Group, scene: T.Scene, { signX = .882, lamp: strength = 4.4, tube = 2.4, shift = 0 } = {}) {
  const g = new T.Group(), r = random(318), wood = reclaimed(2), iron = aged('#5a564b')
  parent.add(g)
  g.position.z = shift
  // Lamps and fittings kept out of the bake move with it.
  const loose = shift ? new T.Group() : scene
  if (shift) { loose.position.z = shift; scene.add(loose) }
  const said = sections(g)
  const { inner, rear, north } = noodleBay, south = stallWall - .06
  box(g, [(inner + rear) / 2, -.05, (north + south) / 2], [rear - inner, .1, south - north], wallFinish('cement', 31, '#8d867a', 1.1))
  function put(piece: T.Group, x: number, y: number, z: number, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
  }
  const set = (): T.Group => {
    const styles: [RadioStyle, string][] = [['portable', '#2f2f2c'], ['cassette', '#8d8d88'], ['valve', '#5f3a1f'], ['portable', '#9c2f22'], ['cassette', '#33322f'], ['portable', '#cfc6ac']]
    return radio(...styles[Math.floor(r() * styles.length)])
  }
  said('shop-repair-stall')
  // Workbench under the clocks.
  box(g, [3.4, .82, -4.97], [2.4, .05, .68], wood)
  box(g, [3.4, .24, -5.02], [2.36, .03, .56], wood)
  for (const x of [2.24, 3.4, 4.56]) for (const z of [-5.26, -4.68]) box(g, [x, .4, z], [.06, .8, .06], iron)
  //<repair-bench
  benchFittings(g)
  //repair-bench>
  said('shop-repair-bench')
  for (let i = 0; i < 5; i++) put(set(), 2.46 + i * .46, .255, -5.02, (r() - .5) * .3)
  for (let i = 0; i < 4; i++) put(set(), 2.5 + i * .44, .46 + .02 * (i % 2), -5.06, (r() - .5) * .3)
  put(set(), 2.42, .845, -5.08, .15)
  put(set(), 2.46, 1.02, -5.12, -.1)
  said('shop-radios')
  // A set with its back off, in pieces on newspaper.
  box(g, [3.36, .848, -4.9], [.62, .003, .44], '#b9b09a').rotation.y = .06
  put(crt(3, conditionFor(86, 'repair')), 3.3, .85, -4.98, 2.8)
  //<open-set
  openSetParts(g)
  //open-set>
  said('shop-open-set')
  for (let i = 0; i < 46; i++) {
    const x = 2.75 + r() * 1.35, z = -4.76 + r() * .09
    if (i % 3) box(g, [x, .853, z], [.008 + r() * .02, .009, .006 + r() * .012], ['#a44a2b', '#c3a65c', '#3e5c4a', '#7b7a72'][i % 4]).rotation.y = r() * 3
    else rod(g, [x, .85, z], [x, .868, z], .006, i % 2 ? '#9a9a90' : '#31506e', 8)
  }
  //<radio-parts
  valvesAndBoards(g)
  //radio-parts>
  said('shop-radio-parts')
  for (const [x, turn, tone] of [[2.86, .4, '#b3271e'], [2.95, -.2, '#d0a02c'], [3.82, .2, '#2a5c46']] as const)
    rod(g, [x, .858, -4.82], [x + .12 * Math.cos(turn), .858, -4.82 + .12 * Math.sin(turn)], .008, tone, 8)
  //<screwdrivers
  driverRack(g)
  //screwdrivers>
  said('shop-screwdrivers')
  wire(g, [[3.95, .85, -5.22], [3.95, 1.18, -5.2], [3.86, 1.3, -5.06], [3.8, 1.24, -4.95]], .008, iron)
  const enamelled = shopFinish('mugenamel', .3, .25, '#6f9a80', .2).clone()
  enamelled.side = T.DoubleSide
  const shade = new T.Mesh(new T.ConeGeometry(.075, .085, 20, 1, true), enamelled)
  shade.position.set(3.79, 1.22, -4.94)
  g.add(shade)
  // A rolled lip and the brass collar where the arm enters.
  const lip = new T.Mesh(new T.TorusGeometry(.075, .004, 6, 28), enamelled)
  lip.position.set(3.79, 1.1775, -4.94)
  lip.rotation.x = Math.PI / 2
  g.add(lip)
  rod(g, [3.79, 1.26, -4.94], [3.79, 1.285, -4.94], .014, shopFinish('oldbrass', .38, .75), 12)
  const lamp = rod(loose, [3.79, 1.18, -4.94], [3.79, 1.21, -4.94], .022, glow('#ffd9a0', 2.4))
  lamp.name = 'bench-lamp'
  tag(lamp, 'lamp')
  const beam = new T.Mesh(new T.CircleGeometry(.17,32), new T.MeshBasicMaterial({
    color:'#ffbd67',transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,
  }))
  beam.rotation.x = -Math.PI/2
  beam.position.set(3.79,.856,-4.94)
  beam.name = 'bench-beam'
  tag(beam, 'lamp')
  loose.add(beam)
  said('lamp')
  telephone(g, 2.86, .845, -5.1)
  //<repair-telephone
  telephoneCorner(g)
  //repair-telephone>
  said('shop-repair-telephone')
  rod(g, [3.2, 0, -4.38], [3.2, .46, -4.38], .03, iron)
  rod(g, [3.2, .46, -4.38], [3.2, .5, -4.38], .16, '#7d3a28', 24)
  //<repair-stool
  stoolSeat(g)
  //repair-stool>
  said('shop-repair-stool')
  // Televisions crowd the rear wall to the ceiling. Most wait for a part; only two have broken tubes.
  const shelved: ShelvedSet[] = []
  const faults: Condition[] = ['used', 'dirty', 'used', 'damaged', 'dirty', 'used', 'repaired', 'used', 'broken', 'dirty', 'used', 'damaged',
    'used', 'repaired', 'dirty', 'used', 'broken', 'used', 'dirty', 'used']
  for (let row = 0; row < 5; row++) {
    const y = .06 + row * .5
    box(g, [5.22, y - .015, -4.2], [.48, .03, 2.14], wood)
    for (let i = 0; i < 4; i++) {
      const z = -5 + i * .535
      if (r() < .68) {
        const x = 5.215 + r() * .015, piece = crt(row * 3 + i, faults[row * 4 + i])
        put(piece, x, y, z, -Math.PI / 2 + (r() - .5) * .05)
        shelved.push({ piece, model: (row * 3 + i) % 4, row, slot: i })
      } else for (let k = 0; k < 2; k++) put(set(), 5.16 + r() * .05, y + k * .235, z, -Math.PI / 2 + (r() - .5) * .3)
    }
  }
  for (const z of [-5.28, -3.12]) box(g, [5.0, 1.25, z], [.05, 2.5, .04], iron)
  shelfSets(g, shelved)
  said('shop-televisions')
  // One set is being tested and shows only snow.
  const snow = canvasMap(128, 96, c => {
    for (let i = 0; i < 128 * 96 / 2; i++) {
      const v = Math.floor(r() * 210)
      c.fillStyle = `rgb(${v},${v + 12},${v + 30})`
      c.fillRect(i % 64 * 2, Math.floor(i / 64), 2, 1)
    }
  })
  const tested = crt()
  const screen = new T.Mesh(new T.PlaneGeometry(.3, .23), new T.MeshBasicMaterial({ map: snow, color: '#9fb3c8' }))
  screen.name = 'test-screen'
  screen.position.set(-.05, .235, .196)
  tested.add(screen)
  tested.position.set(4.27,.845,-4.99)
  tested.rotation.y = -.36
  tag(tested, 'tv')
  loose.add(tested)
  // The dividing wall carries spares, belts and coils of wire.
  for (const y of [1.5, 1.86, 2.2]) {
    box(g, [3.25, y, south - .12], [2.6, .025, .23], wood)
    for (let x = 2.1; x < 4.4; x += .3 + r() * .14) put(set(), x, y + .0125, south - .12, Math.PI + (r() - .5) * .25)
  }
  said('shop-radios')
  for (let i = 0; i < 9; i++) {
    const x = 2.1 + i * .27, size = .07 + r() * .05
    // Four draws are taken per hank, so what is placed after the coils stays where it was.
    const lay = [r(), r(), r(), r()]
    // Each hank is one colour of flex, wound loosely so the turns cross, and tied off at two places.
    const flex = ['#2c2925', '#8c2c20', '#c7bb9b', '#2f4d6b'][i % 4], cy = 1.36 - size
    for (let k = 0; k < 9; k++) {
      const coil = new T.Mesh(new T.TorusGeometry(size * (.9 + .02 * k), .0026, 5, 40), paint(flex))
      coil.position.set(x + ((k * 7) % 5 - 2) * .0022, cy - ((k * 3) % 4) * .0028, south - .016 - (k % 5) * .006)
      coil.rotation.set(((k % 3) - 1) * .07, ((k * 2) % 3 - 1) * .09, k * .7 + lay[k % 4])
      coil.scale.x = .9 + ((k * 5) % 4) * .035
      g.add(coil)
    }
    for (const turn of [-.5, 2.4]) {
      const tx = x + Math.sin(turn) * size * .98, ty = cy + Math.cos(turn) * size * .98
      rod(g, [tx - .011, ty - .004, south - .046], [tx + .011, ty + .004, south - .046], .0045, paint('#b09a6c'), 8)
      rod(g, [tx, ty, south - .046], [tx + .004, ty - .035, south - .05], .0012, paint('#b09a6c'), 4)
    }
    // The nail it hangs from.
    rod(g, [x, 1.36, south - .05], [x, 1.366, south], .004, iron, 6)
  }
  //<radios
  radioTickets(g)
  //radios>
  said('shop-wire-coils')
  put(boxFan(.42), 4.6, 0, south - .12, Math.PI)
  said('fan')
  const fan = boxFan(.36)
  fan.name = 'bench-fan'
  tag(fan, 'fan')
  fan.position.set(4.6,.43,south-.12)
  fan.rotation.y = Math.PI + .1
  loose.add(fan)
  //<repair-stall
  wallClocks(g)
  said('shop-repair-stall')
  //repair-stall>
  const sign = enamel('\u{9418}\u{9336}\u{96fb}\u{5668}', .78, .21, '#e6dcc0', '#a22a1e', 0, 'RADIO TV CLOCKS')
  sign.position.set(signX + .031, 2.32, -3.53)
  sign.rotation.y = -Math.PI / 2
  tag(sign, 'repair')
  notice(parent,sign,'repair','Repairs / Clocks, radios and televisions',.78,.21)
  g.add(sign)
  // The board hangs over the lane edge and is lettered on both faces, so neither side reads mirrored.
  const back = sign.clone()
  back.position.x += .006
  back.rotation.y = Math.PI / 2
  sign.material.side = T.FrontSide
  g.add(back)
  said('repair')
  box(g, [3.4, 2.62, -4.4], [1.28, .07, .13], iron)
  box(g, [3.4, 2.57, -4.4], [1.24, .035, .1], glow('#fff2c9', tube))
  for (const x of [2.9, 3.9]) box(g, [x, 2.83, -4.4], [.012, .36, .012], iron)
  said('shop-tube-light')
  if (strength) light(loose, [3.35, 2.1, -4.2], '#ffcd88', strength, 4.2)
}
