import { alleyMouth } from './alley-mouth'
import { photoCutouts } from './photo-cutouts'
import { fableZone } from '../fable-zone'
import { fableStart } from '../fable-start'
import { pavementThings } from './pavement-things'
import { city4Street } from './city4-street'
import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { scan } from '../../../../../materials/scans'
import { paintedAsphalt, paintedPaving } from '../../../../../materials/street'
import { canvasMap } from '../../../../../materials/surfaces'
import { frontage } from './frontage'
import { distantStreet } from './distance'
import { roadWear } from './roadwork'
import { streetWear, wornEast } from './street-wear'
import { parked, railings, road, sharedShift, stalls } from './plan'
import { stallKitchenware } from './stall-kitchenware'
import { farSide } from '../../../north-block/farside'
import { lampPost } from '../../../../../components/street/lamp-post'
import { kerb } from '../../../../../components/street/kerb'
import { laneDash } from '../../../../../components/street/kerb/lane-line'
import { pavementWear } from '../../../../../components/street/pavement-wear'
import { guardRail } from '../../../../../components/street/guard-rail'
import { taxi } from '../../../../../components/vehicles/taxi'
import { marketStall } from '../../../../../components/street/market-stall'
import { bottleTray, produceTray } from '../../../../../components/street/market-stall/wares'
import { counterThings, handBalance, stallLamp, stool } from '../../../../../components/street/market-stall/fittings'
import { bananas, coolingBasin, empties } from '../../../../../components/street/market-stall/extras'
import { slatCrate } from '../../../../../components/props/slat-crate'

const gullies = [-14.6, -9.6, -2.6, 2.7, 11.45, 15.74]
const lintelWidth = .54

export function roadside(g: T.Group, _scene: T.Scene) {
  for (const _ of roadsideSteps(g));
}

// The same a part at a time, for when it is built during play.
export function* roadsideSteps(g: T.Group) {
  distantStreet(g)
  yield
  const cab = taxi(undefined, true)
  cab.position.set(parked.x, 0, parked.z)
  cab.rotation.y = Math.PI
  g.add(tag(cab, 'road-taxi-parked'))
  const shade = canvasMap(128, 64, (c) => {
    c.scale(2, 1)
    const fade = c.createRadialGradient(32, 32, 9, 32, 32, 32)
    fade.addColorStop(0, '#130f0be8')
    fade.addColorStop(1, '#130f0b00')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 64)
  })
  const contact = new T.Mesh(new T.PlaneGeometry(5.95, 2.95),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
  contact.rotation.x = -Math.PI / 2
  contact.position.set(parked.x, 0.004, parked.z)
  g.add(contact)
  yield
  const { curb, farCurb, farWalk } = road
  // The west post stands clear of the board on the end shop.
  for (const lx of [-16.9, -6.5, 3.5, 13.5]) {
    const lamp = lampPost(1.6)
    // Far enough in from the kerb that the flange clears the guard rail.
    lamp.position.set(lx, 0, curb + .4)
    lamp.rotation.y = Math.PI
    g.add(tag(lamp, 'road-lamp-post'))
  }
  const slabs = paintedPaving()
  yield
  const metal = aged('#686558')
  // The stage runs from x -29 to 57: the original 58 m and the 28 m of the Fable zone.
  const run = 58, east = 57, whole = east + 29, mid = (east - 29) / 2
  about(g, 'road-asphalt', () => { box(g, [mid, -0.07, (curb + farCurb) / 2], [whole, 0.14, curb - farCurb], paintedAsphalt())
  roadWear(g, curb, farCurb, run, wornEast) })
  let walks!: [T.Mesh, T.Mesh]
  about(g, 'road-pavement', () => { walks = [box(g, [mid, -0.065, curb / 2], [whole, 0.13, -curb], slabs),
    box(g, [mid, -0.062, (farCurb + farWalk) / 2 - .4], [whole, 0.124, farCurb - farWalk + .8], slabs)] })
  streetWear(g, -29, ...walks)
  for (const [near, far, shop, seed] of [[curb + .16, 0, 0, 1], [farWalk, farCurb - .16, farWalk, 2]])
    g.add(tag(pavementWear(-28.6, east, near, far, shop, seed, wornEast), 'road-pavement'))
  about(g, 'road-pavement', () => pavementThings(g, curb))
  yield
  // The last full joint before the east extension is at x 17.16.
  const count = 72
  const inlets = gullies.map(x => ({ x, width: lintelWidth + .012, recess: .038 }))
  g.add(tag(kerb(-28.6, east, curb + .078, -1, { count, inlets }), 'road-kerb'))
  g.add(tag(kerb(-28.6, east, farCurb - .078, 1, { count, inlets: [] }), 'road-kerb'))
  for (let n = 0, x = -27; x < east; n++, x += 4.35) {
    // Three lines part the four lanes; the middle one is doubled.
    for (const [k, z] of [(road.lanes[0] + road.lanes[1]) / 2, (curb + farCurb) / 2 + .09, (curb + farCurb) / 2 - .09, (road.lanes[2] + road.lanes[3]) / 2].entries()) {
      const dash = laneDash(n + k)
      dash.position.set(x + (k % 3 ? 0 : 1.1), .0046, z)
      g.add(tag(dash, 'road-lane-markings'))
    }
  }
  about(g, 'road-drain', () => { for (const x of gullies) drain(g, x, curb - 0.16) })
  // On the city kerb the green railing of P03, boarded on the lengths by the junction; on stones, so its feet ride
  // a little high. Under the estate the grey tube rail, on the paving behind the kerb.
  for (const [i, fence] of railings.entries()) {
    const city = fence.north > road.farCurb + 1
    g.add(tag(guardRail(fence.west, fence.east, (fence.north + fence.south) / 2, i,
      city ? { kind: 'city', ground: .026, boards: i === 1 || i === 3 } : { kind: 'estate' }), 'road-railing'))
  }
  frontage(g)
  yield
  about(g, 'ttt-alley-mouths', () => alleyMouth(g))
  yield
  streetStalls(g)
  yield
  photoCutouts(g, estate(g))
  yield
  city4Street(g)
  yield
  fableZone(g)
  yield
  fableStart(g)
}

// A cast iron gully grating in its frame, silted and littered, with a throat cut into the kerb behind it.
let castIron: T.Material | undefined, wetPatch: T.Material | undefined
function drain(g: T.Group, x: number, z: number) {
  castIron ??= new T.MeshStandardMaterial({ color: '#4a4740', roughness: .55, metalness: .6 })
  const q = random(Math.round(x * 10) + 700)
  box(g, [x, .0016, z], [.52, .003, .29], '#0d0d0b')
  for (const s of [-1, 1]) {
    box(g, [x, .007, z + s * .134], [.54, .014, .028], castIron)
    box(g, [x + s * .256, .007, z], [.028, .013, .24], castIron)
  }
  box(g, [x, .006, z], [.484, .011, .018], castIron)
  for (let i = 0; i < 8; i++) for (const s of [-1, 1])
    rod(g, [x - .208 + i * .059 - s * .012, .008, z + .008 * s], [x - .208 + i * .059 + s * .012, .008, z + .122 * s], .0085, castIron, 8)
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(g, [x + s * .256, .012, z + d * .134], [x + s * .256, .018, z + d * .134], .011, '#6a5138', 8)
  box(g, [x, .0125, z + .172], [.46, .025, .03], '#121210')
  box(g, [x, .029, z + .174], [lintelWidth, .009, .042], castIron)
  // Grey water standing over the silted end, and the dark tide it leaves round the frame.
  wetPatch ??= new T.MeshStandardMaterial({ color: '#14130f', roughness: .06, metalness: .3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    alphaMap: canvasMap(128, 128, c => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128)
      const w = random(5)
      for (let i = 0; i < 46; i++) {
        const px = 64 + (w() - .5) * 74, py = 64 + (w() - .5) * 46, f = c.createRadialGradient(px, py, 0, px, py, 9 + w() * 22)
        f.addColorStop(0, 'rgba(255,255,255,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = f; c.fillRect(0, 0, 128, 128)
      }
    }) })
  const water = new T.Mesh(new T.PlaneGeometry(1.15, .36), wetPatch)
  water.rotation.x = -Math.PI / 2
  water.position.set(x - .12 + q() * .1, .016, z - .07)
  g.add(water)
  for (let i = 0; i < 34; i++) {
    const bit = box(g, [x + (q() - .5) * .66, .015 + q() * .004, z + (q() - .5) * .25], [.008 + q() * .04, .003 + q() * .005, .006 + q() * .018],
      ['#6e5a34', '#3d3424', '#8d8062', '#4c5230', '#c9c2a8'][Math.floor(q() * q() * 5)])
    bit.rotation.y = q() * 3
  }
}

// Table, awning and finish of each pavement stall, in the order of the plan.
const looks = [
  { awning: { paint: '#75553f', stripe: '#8a3428' } },
  { skirt: '#2f5c46' },
  { awning: { paint: '#5f7560', stripe: '#31556a' } },
  { skirt: '#8c3a2c' },
]
const fruit = [
  [['apple', '\u860b\u679c', '$1'], ['lime', '\u9752\u6ab8', '5\u6beb'], ['pear', '\u96ea\u68a8', '$1'], ['potato', '\u85af\u4ed4', '$2']],
  [['potato', '\u756a\u85af', '$1'], ['onion', '\u6d0b\u8471', '8\u6beb'], ['lychee', '\u8354\u679d', '$3'], ['apple', '\u860b\u679c', '$1']],
] as const
const bottles = [
  ['sauce', { name: '\u751f\u62bd', caption: 'SOY SAUCE', ink: '#3b1c12', paper: '#e4d3a6', accent: '#a43522' }, '$3'],
  ['soda', { name: '\u6c7d\u6c34', caption: 'SODA', ink: '#1f4a6a', paper: '#e8e0c4', accent: '#c9741f' }, '7\u6beb'],
  ['jar', { name: '\u91ac\u83dc', caption: 'PICKLES', ink: '#2c4426', paper: '#e2d5ac', accent: '#8c2f22' }, '$2'],
  ['sauce', { name: '\u9ebb\u6cb9', caption: 'SESAME OIL', ink: '#4a2a10', paper: '#dcc58c', accent: '#6c2b1a' }, '$4'],
] as const

function streetStalls(g: T.Group) {
  for (const [i, stall] of stalls.entries()) {
    const x = (stall.west + stall.east) / 2
    const z = (stall.north + stall.south) / 2
    const w = stall.east - stall.west
    const d = stall.south - stall.north
    const table = marketStall({ width: w, depth: d, seed: i + 1, ...looks[i] })
    table.position.set(x, 0, z)
    // Under an awning hang a lamp and the balance; the hawker sits behind with the takings to hand.
    if ('awning' in looks[i]) table.add(handBalance(-w / 2 + .3, 2.1, -.3), stallLamp(w * .12, 2.14, -.2))
    const takings = counterThings(i + 1)
    takings.position.set((i % 2 ? -.3 : .38) * w / 2, .867, d / 2 - .09)
    const seat = stool(i + 2)
    seat.position.set(w * .22, 0, d / 2 - .12)
    table.add(takings, seat)
    if (i === 1) {
      const stack = empties(5)
      stack.position.set(w * .3, 0, -.05)
      table.add(stack)
    }
    if (i === 2) table.add(bananas(w / 2 - .22, 2.11, -.42, 3))
    if (i === 3) {
      const basin = coolingBasin(9)
      basin.position.set(w * .27, 0, -.1)
      table.add(basin)
    }
    g.add(tag(table, 'road-stall-' + (i + 1)))
    if (i === 1) about(g, 'road-stall-2', () => { stallKitchenware(g) })
    const r = random(682 + i * 31)
    for (let j = 0; j < 4; j++) {
      const xx = x + (j - 1.5) * w * 0.22
      const zz = z + r() * 0.06 - 0.02
      let tray: T.Group
      if (i === 1 || i === 3) {
        const [kind, label, price] = bottles[(j + i - 1) % 4]
        tray = bottleTray(kind, label, price, i * 7 + j + 1)
      } else {
        const [kind, name, price] = fruit[i / 2][j]
        tray = produceTray(kind, name, price, i * 7 + j + 1)
      }
      tray.position.set(xx, 0.867, zz)
      tray.rotation.y = (r() - 0.5) * 0.12
      g.add(tag(tray, i % 2 ? 'road-stall-bottles' : 'road-stall-produce'))
    }
    const crate = slatCrate(.41, .28, .43, i + 1)
    crate.position.set(x - 0.31, 0, z + 0.065)
    crate.rotation.y = (r() - .5) * .3
    g.add(tag(crate, 'road-stall-crate'))
  }
}

// Mei Tung House across the road: the podium of shops with the housing slab set back on its deck, as built for the
// traced block from the resident plan, the 1989 aerial and photographs of 2007 to 2022. Only the length this stage
// shows is built.
function estate(g: T.Group) {
  const far = new T.Group()
  far.position.z = sharedShift
  g.add(far)
  about(g, 'road-estate', () => { tag(farSide(far, { from: -66, to: 48, blockOnly: true }), 'road-estate') })
  return far
}
