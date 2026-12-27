import { loadCrowd } from '../../../../components/characters/people'
import { alive } from '../../../../../engine/ready-made/alive'
import { sections } from '../shared/said'
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, rod, paint } from '../../../../../engine/objects'
import { bicycle, bicycleShade } from '../../../../components/street/bicycle'
import { flatTyre, floorPump, handPump, priceTag, spanner, stain } from '../../../../components/props/cycle-shop'
import { flowerGate, jambStrip } from '../../../../components/architecture/flower-gate'
import { carton, greaseTin, oilCan, partsTray, rag, spokedWheel } from '../../../../components/props/cycle-shop/goods'
import { cycleDay } from './mechanic-day'

// A soft patch of shade where each thing meets the floor.
function under(g: T.Group, x: number, z: number, w: number, d: number, turn = 0) {
  const map = canvasMap(64, 64, c => {
    const fade = c.createRadialGradient(32, 32, 6, 32, 32, 32)
    fade.addColorStop(0, 'rgba(0,0,0,.7)'); fade.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 64, 64)
  })
  const patch = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  patch.position.set(x, .008, z)
  patch.rotation.y = turn
  g.add(patch)
}

// Inside the cycle shop: x across (counter on the left), z from the street to the back wall.
// Placement and prices are inferred from photographs of Hong Kong bicycle repair stalls.
export function cycleClutter(g: T.Group, withMechanic = true) {
  const said = sections(g)
  if (withMechanic) cycleMechanic(g)
  said('shop-bike-mechanic')
  const iron = '#3a3834', cloths = ['#a9a28f', '#6d7f84', '#b6a27a']
  // Folding flower gates, bunched at the left jamb and half drawn on the right.
  const stack = flowerGate(1.2, 2.2, .22)
  stack.position.set(-1.28, 0, .16)
  g.add(stack)
  const half = flowerGate(1.3, 2.2, .62)
  half.position.set(.1, 0, .2)
  g.add(half)
  for (const x of [1.31, -1.31]) {
    const strip = jambStrip(2.2)
    strip.position.set(x, 1.15, .14)
    g.add(strip)
  }
  said('shop-flower-gate')
  // Two bicycles for sale on the right, each with a paper tag tied to its handlebar.
  const sale = bicycle('#7a2f2a', true)
  sale.position.set(1.12, 0, 2.95)
  sale.rotation.y = Math.PI / 2
  sale.add(bicycleShade())
  g.add(sale)
  under(g, 1.12, 2.95, .4, 1.6); under(g, 1.12, 1.36, .4, 1.6)
  said('bicycle')
  for (const [z, price] of [[1.36, '480'], [2.95, '560']] as const) {
    const tag = priceTag(price)
    tag.scale.setScalar(1.7)
    tag.position.set(1.1 + .06, 1.01, z - .4)
    tag.rotation.y = Math.PI
    g.add(tag)
    said('shop-price-' + price)
  }
  // A customer's bicycle upside down on its saddle, with the mechanic bent over it.
  g.add(repairBike())
  under(g, .04, 2.12, 1.5, .5)
  said('bicycle')
  // On the floor around him.
  const tyre = flatTyre()
  tyre.position.set(-.08, 0, 3.06)
  tyre.rotation.y = .5
  g.add(tyre)
  // A bare rim beside it.
  const rim = spokedWheel(.31, false)
  rim.rotation.x = Math.PI / 2
  rim.position.set(.62, .024, 2.86)
  g.add(rim)
  said('shop-tyres')
  for (const [x, z, turn] of [[.05, 2.1, .4], [-.55, 1.75, 1.9], [-.2, 2.72, -.5]] as const) {
    const w = spanner(.16 + (x > 0 ? .06 : 0))
    w.position.set(x, .006, z)
    w.rotation.y = turn
    g.add(w)
  }
  said('shop-spanners')
  for (const [x, z, size] of [[-.15, 2.2, .8], [.4, 2.9, .55], [-.65, 1.35, .5]] as const) {
    const spill = stain(size)
    spill.position.set(x, .004, z)
    g.add(spill)
  }
  said('shop-oil-stains')
  const pump = floorPump()
  pump.position.set(.35, 0, 3.62)
  pump.rotation.set(0, .3, -.1)
  g.add(pump)
  for (const [y, z] of [[1.45, 1.95], [1.45, 2.25], [1.28, 2.6]] as const) {
    const hand = handPump()
    hand.position.set(1.65, y, z)
    hand.rotation.z = Math.PI / 2 + .08
    g.add(hand)
  }
  said('shop-pumps')
  // Inner tubes and a chain hung on nails over the back corner.
  for (const [x, y, size] of [[-.35, 1.9, .13], [-.2, 1.85, .11], [1.05, 1.7, .12]] as const) {
    const tube = new T.Mesh(new T.TorusGeometry(size, .012, 6, 24), paint('#222321'))
    tube.position.set(x, y, 3.7)
    g.add(tube)
    rod(g, [x, y + size, 3.71], [x, y + size + .02, 3.73], .008, iron, 5)
  }
  said('shop-inner-tubes')
  // The counter: tools, a grease tin, an oil can, rags and a tray of loose parts.
  const top = .85
  for (const [x, z, turn] of [[-1.12, 1.0, .4], [-1.19, 1.08, 2.3]] as const) {
    const tin = greaseTin()
    tin.position.set(x, top, z)
    tin.rotation.y = turn
    g.add(tin)
  }
  const can = oilCan()
  can.position.set(-1.08, top, 1.9)
  can.rotation.y = -.6
  g.add(can)
  said('shop-grease-tins')
  for (const [i, z] of [1.3, 2.7].entries()) {
    const cloth = rag(cloths[i])
    cloth.position.set(-1.1 + i * .03, top, z)
    cloth.rotation.y = i
    g.add(cloth)
  }
  said('shop-rags')
  // The mechanic's own spanner and rag lie between these: see mechanic-day.ts.
  for (const [x, z, turn] of [[-1.0, 1.55, .3], [-1.05, 2.9, 1.2]] as const) {
    const w = spanner(.18)
    w.position.set(x, top + .006, z)
    w.rotation.y = turn
    g.add(w)
  }
  said('shop-spanners')
  const tray = partsTray()
  tray.position.set(-1.05, top, 2.5)
  tray.rotation.y = Math.PI / 2 - .08
  g.add(tray)
  said('shop-bike-parts')
  // Cartons of spares stacked in the back corner, against the counter.
  const spares = (x: number, y: number, z: number, w: number, h: number, d: number, turn: number, kind: number) => {
    const [words, small] = [['\u{8ECA}\u{93C8}', 'CHAIN 24 PCS'], ['\u{5167}\u{80CE}', 'INNER TUBE 26'], ['\u{9234}', 'BELLS 2 DOZ'], ['\u{8E0F}\u{677F}', 'PEDALS']][kind % 4]
    const b = carton(w, h, d, words, small)
    b.position.set(x, y + h / 2, z)
    b.rotation.y = turn
    g.add(b)
    if (y === 0) under(g, x, z, w * 1.35, d * 1.35, turn)
    // Brown gummed tape over the lid seam, its ends folded down the sides and one corner peeling.
    const tape = new T.MeshStandardMaterial({ color: kind % 2 ? '#7d5a30' : '#a88e5c', roughness: .35 })
    const strip = (sx: number, sy: number, sz: number, px: number, py: number, pz: number) => {
      const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), tape)
      m.position.set(px, py, pz)
      b.add(m)
      return m
    }
    strip(w + .004, .002, .055, 0, h / 2 + .002, 0)
    for (const side of [-1, 1]) strip(.002, h * .28, .055, side * (w / 2 + .002), h * .36, 0)
    strip(.05, .002, .05, w * .42, h / 2 + .012, .012).rotation.z = .45
  }
  // Their printed faces turn to the street.
  for (const [i, [x, y, z, w, d, h]] of ([[-1.05, 0, 3.35, .5, .4, .32], [-.95, .32, 3.35, .42, .36, .27], [-.3, 0, 3.45, .4, .3, .26]] as const).entries())
    spares(x, y, z, w, h, d, Math.PI + x * .1, i)
  said('shop-bike-cartons')
  // One old frame by the door. Each bicycle has its own floor: the sale pair end to end on the right, the repair
  // in the middle.
  const old = bicycle('#4d5a4a', false)
  old.position.set(-.45, 0, .95)
  old.rotation.set(.12, Math.PI / 2, 0, 'YXZ') // Turned first, then leaned sideways: the wheels stay on the floor.
  g.add(old)
  under(g, -.45, .95, 1.6, .36)
  said('bicycle')
  for (const [i, [x, z, w, d, h, turn]] of ([[-.7, 1.6, .4, .4, .3, .2], [-.68, 3.05, .35, .4, .5, -.3], [.1, 3.3, .5, .35, .25, .1], [.58, 3.36, .36, .36, .45, .4]] as const).entries())
    spares(x, 0, z, w, h, d, Math.PI + turn, i + 1)
  said('shop-bike-cartons')
  for (const [x, z] of [[-.3, 1.45], [-.1, 3.1], [.65, 1.85], [.95, 2.2]] as const) {
    const spill = stain(.45)
    spill.position.set(x, .005, z)
    g.add(spill)
  }
  said('shop-oil-stains')
  // Spare wheels leaning against the counter front.
  for (const [x, z] of [[-.78, 1.0], [-.74, 1.12]] as const) {
    const wheel = spokedWheel()
    wheel.position.set(x, .34, z)
    wheel.rotation.y = Math.PI / 2 - .12
    g.add(wheel)
  }
  said('shop-spare-wheels')
}

// Call after cycleClutter: he works on its upturned bicycle.
export const cycleMechanic = alive('cycle-mechanic', (g: T.Group) => {
  if (!g.getObjectByName('cycle-repair')) g.add(repairBike())
  cycleDay(g)
}, { load: loadCrowd })

function repairBike() {
  const repair = bicycle('#2d2f31', false)
  repair.position.set(.04, .97, 2.12)
  repair.rotation.set(0, 0, Math.PI)
  repair.name = 'cycle-repair'
  repair.userData.live = true
  return repair
}
