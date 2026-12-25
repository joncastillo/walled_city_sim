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
import { flexHank } from './stall-details'
import type { Condition } from '../../../../materials/condition'
//repair-stall>
import { radioTickets } from './stall-details'
//radios>
import { repairStool } from './repair-stool'
import { floorScraps } from './floor-scraps'
//repair-stool>
import { telephoneCorner } from './telephone-corner'
//repair-telephone>
import { driverRack } from './screwdriver-rack'
//screwdrivers>
import { radioParts } from './radio-parts'
//radio-parts>
import { openSet } from './open-set'
//open-set>
import { repairBench } from './bench'
import { stallLight, stallWiring } from './stall-fittings'
//repair-bench>
import { sections } from '../shared/said'
import { notice } from '../shared/notices'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { benchLamp, lampPool } from '../../../../components/household/bench-lamp'
import { boxFan } from '../../../../components/household/box-fan'
import { crt } from '../../../../components/household/crt'
import { snowScreen } from '../../../../components/household/crt/test-screen'
import { radio, radioSizes, radioTop, type RadioStyle } from '../../../../components/household/radio'
import { repairSign, repairSignBack } from './repair-sign'
import { box, light, paint, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { wallFinish } from '../../../../materials/wall-finish'
import { noodleBay, stallWall } from '../shared/workshop-plan'

// Clock, radio and television repairs. Trade and fittings are inferred.
// signX is where a free sign hangs, signWall the x of a wall it is fixed to, lamp the point light's strength (0 for none); the north block sets both.
// shift moves the whole stall north or south from the position it was laid out in.
export function repairStall(parent: T.Group, scene: T.Scene, { signX = .882, signWall = undefined as number | undefined, lamp: strength = 4.4, tube = 2.4, shift = 0 } = {}) {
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
  let made = 0
  // A stacked set casts a tighter shade, so none of it hangs past the case below.
  const set = (stacked = false): T.Group => {
    const styles: [RadioStyle, string][] = [['portable', '#2f2f2c'], ['cassette', '#8d8d88'], ['valve', '#5f3a1f'], ['portable', '#9c2f22'], ['cassette', '#33322f'], ['portable', '#cfc6ac']]
    const [style, color] = styles[Math.floor(r() * styles.length)]
    const piece = radio(style, color, { stowed: true, worn: true, seed: made++ }), [wide, , deep] = radioSizes[style]
    piece.add(contactShadow(wide * (stacked ? 1.15 : 1.55), deep * (stacked ? 1.3 : 2.1), .0012))
    Object.assign(piece.userData, { style, top: radioTop(style) })
    return piece
  }
  said('shop-repair-stall')
  //<repair-bench
  repairBench(g)
  //repair-bench>
  said('shop-repair-bench')
  const waiting: T.Group[] = []
  const stock = (x: number, y: number, z: number, yaw: number, piece: T.Group) => {
    put(piece, x, y, z, yaw)
    waiting.push(piece)
    return piece
  }
  // Two rows under the bench, on its lower shelf and the board above it, and two sets stacked on the top.
  for (let i = 0; i < 5; i++) { const piece = set(); stock(2.46 + i * .46, .255, -5.02, (r() - .5) * .3, piece) }
  for (let i = 0; i < 4; i++) { const piece = set(); stock(2.5 + i * .44, .505, -5.05, (r() - .5) * .2, piece) }
  const under = stock(2.42, .845, -5.08, .15, set())
  stock(2.43, .845 + under.userData.top, -5.09, -.06, set(true))
  //<radios
  radioTickets([0, 1, 2, 3, 4, 5, 7, 8, 10].map(i => waiting[i]))
  //radios>
  said('shop-radios')
  // A set with its back off, in pieces on newspaper.
  //<open-set
  openSet(g)
  //open-set>
  said('shop-open-set')
  //<radio-parts
  radioParts(g, r)
  //radio-parts>
  said('shop-radio-parts')
  //<screwdrivers
  driverRack(g)
  //screwdrivers>
  said('shop-screwdrivers')
  // The bench lamp stands at the back and leans out over the open set.
  const { fixed, lit: lamp } = benchLamp([-.16, .28])
  put(fixed, 3.95, .845, -5.22)
  lamp.position.set(3.95, .845, -5.22)
  lamp.name = 'bench-lamp'
  tag(lamp, 'lamp')
  loose.add(lamp)
  const beam = lampPool()
  beam.position.set(3.79,.858,-4.94)
  beam.name = 'bench-beam'
  tag(beam, 'lamp')
  loose.add(beam)
  said('lamp')
  //<repair-telephone
  telephoneCorner(g)
  //repair-telephone>
  said('shop-repair-telephone')
  //<repair-stool
  repairStool(g)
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
      } else for (let k = 0, rest = 0; k < 2; k++) {
        const piece = set(k > 0)
        put(piece, 5.16 + r() * .05, y + rest, z, -Math.PI / 2 + (r() - .5) * .3)
        rest += piece.userData.top
      }
    }
  }
  for (const z of [-5.28, -3.12]) box(g, [4.97, 1.25, z], [.05, 2.5, .04], iron)
  shelfSets(g, shelved)
  said('shop-televisions')
  // One set is being tested and shows only snow.
  const tested = crt()
  const screen = snowScreen(.348, .284, r)
  screen.position.set(-.052, .23, .1712)
  tested.add(screen)
  tested.position.set(4.27,.845,-4.99)
  tested.rotation.y = -.36
  tag(tested, 'tv')
  loose.add(tested)
  // The dividing wall carries spares, belts and coils of wire.
  for (const y of [1.5, 1.86, 2.2]) {
    box(g, [3.25, y, south - .12], [2.6, .025, .23], wood)
    // Each stands clear of the one before; a set that would pass the end of the board is left out.
    for (let x = 2.1, edge = 1.95; x < 4.4; x += .3 + r() * .14) {
      const piece = set(), yaw = Math.PI + (r() - .5) * .25, [wide] = radioSizes[piece.userData.style as RadioStyle]
      const at = Math.max(x, edge + wide / 2 + .02)
      if (at + wide / 2 > 4.58) continue
      put(piece, at, y + .0125, south - .12, yaw)
      edge = at + wide / 2
    }
  }
  said('shop-radios')
  for (let i = 0; i < 9; i++) {
    const x = 2.1 + i * .27, size = .07 + r() * .05
    // Four draws are taken per hank, so what is placed after the coils stays where it was.
    const lay = [r(), r(), r(), r()]
    flexHank(g, i, x, south, size, lay)
  }
  said('shop-wire-coils')
  put(boxFan(.42, undefined, false), 4.6, 0, south - .12, Math.PI)
  // Its flex trails along the foot of the wall toward the bench.
  wire(g, [[4.78, .06, south - .04], [4.82, .008, south - .15], [4.55, .006, south - .28], [4.2, .006, south - .06], [3.7, .006, south - .09]], .0045, '#24201a')
  said('fan')
  const fan = boxFan(.36, '#9a8f74')
  fan.name = 'bench-fan'
  tag(fan, 'fan')
  fan.position.set(4.6,.42,south-.12)
  fan.rotation.y = Math.PI + .1
  loose.add(fan)
  //<repair-stall
  wallClocks(g)
  said('shop-repair-stall')
  //repair-stall>
  // On a wall the board stands just proud of it; otherwise it hangs over the lane edge, lettered on both faces.
  const hung = signWall === undefined
  const sign = repairSign(hung)
  sign.position.set(hung ? signX : signWall - repairSignBack, 2.34, -3.53)
  sign.rotation.y = -Math.PI / 2
  tag(sign, 'repair')
  notice(parent,sign,'repair','Repairs / Clocks, radios and televisions',1.04,.236)
  g.add(sign)
  said('repair')
  stallLight(g, tube)
  said('shop-tube-light')
  stallWiring(g)
  floorScraps(g)
  said('shop-repair-stall')
  if (strength) light(loose, [3.35, 2.1, -4.2], '#ffcd88', strength, 4.2)
}
