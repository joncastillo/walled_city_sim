import * as T from 'three'
import { box, rod, paint } from '../../../../engine/objects'
import { bicycle } from '../../../../components/street/bicycle'
import { flatTyre, floorPump, handPump, priceTag, spanner, stain } from '../../../../components/props/cycle-shop'
import { flowerGate, jambStrip } from '../../../../components/architecture/flower-gate'
import { hire } from '../../../../components/characters/laborer'

// Inside the cycle shop: x across (counter on the left), z from the street to the back wall.
// Placement and prices are inferred from photographs of Hong Kong bicycle repair stalls.
export function cycleClutter(g: T.Group, clearAisle = false) {
  const rubberDark = '#161715', iron = '#3a3834', rag = ['#a9a28f', '#6d7f84', '#b6a27a']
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
  // Two bicycles for sale on the right, each with a paper tag tied to its handlebar.
  const sale = bicycle('#7a2f2a', true)
  const rearX = clearAisle ? 1.29 : 1.1
  sale.position.set(rearX, 0, 2.78)
  sale.rotation.y = Math.PI / 2
  g.add(sale)
  for (const [x, z, price] of [[1.1, 1.36, '480'], [rearX, 2.78, '560']] as const) {
    const tag = priceTag(price)
    tag.scale.setScalar(1.7)
    tag.position.set(x + .06, 1.01, z - .4)
    tag.rotation.y = Math.PI
    g.add(tag)
  }
  // In the alley shop the repair bike runs alongside the mechanic, clear of his legs.
  const repair = bicycle('#2d2f31', false)
  if (clearAisle) repair.position.set(.52, 1.02, 2.42)
  else repair.position.set(.38, .97, 2.12)
  repair.rotation.set(0, clearAisle ? Math.PI / 2 : 0, Math.PI)
  g.add(repair)
  hire(g, 'elder', 'mechanic', { top: '#a9b4b9', bottom: '#6f7377' }, clearAisle ? [-.18, 2.38] : [-.28, 2.12], -Math.PI / 2)
  // On the floor around him.
  const tyre = flatTyre()
  tyre.position.set(-.5, 0, 2.7)
  tyre.rotation.y = .5
  g.add(tyre)
  const rim = new T.Mesh(new T.TorusGeometry(.3, .012, 6, 30), paint('#a9a69a'))
  rim.rotation.x = Math.PI / 2
  rim.position.set(.1, .013, 2.9)
  g.add(rim)
  for (const [x, z, turn] of [[.05, 2.1, .4], [-.55, 1.75, 1.9], [-.2, 2.72, -.5]] as const) {
    const w = spanner(.16 + (x > 0 ? .06 : 0))
    w.position.set(x, .006, z)
    w.rotation.y = turn
    g.add(w)
  }
  for (const [x, z, size] of [[-.15, 2.2, .8], [.4, 2.9, .55], [-.65, 1.35, .5]] as const) {
    const spill = stain(size)
    spill.position.set(x, .004, z)
    g.add(spill)
  }
  const pump = floorPump()
  pump.position.set(.35, 0, 3.62)
  pump.rotation.set(0, .3, -.1)
  g.add(pump)
  for (const [y, z] of [[1.45, 1.95], [1.45, 2.25], [1.28, 2.6]] as const) {
    const hand = handPump()
    hand.position.set(1.4, y, z)
    hand.rotation.z = Math.PI / 2 + .08
    g.add(hand)
  }
  // Inner tubes and a chain hung on nails over the back corner.
  for (const [x, y, size] of [[-.35, 1.9, .13], [-.2, 1.85, .11], [1.05, 1.7, .12]] as const) {
    const tube = new T.Mesh(new T.TorusGeometry(size, .012, 6, 24), paint('#222321'))
    tube.position.set(x, y, 3.7)
    g.add(tube)
    rod(g, [x, y + size, 3.71], [x, y + size + .02, 3.73], .008, iron, 5)
  }
  // The counter: tools, a grease tin, an oil can, rags and a tray of loose parts.
  const top = .85
  const tin = new T.Mesh(new T.CylinderGeometry(.045, .045, .055, 14), paint('#b5922c'))
  tin.position.set(-1.12, top + .028, 1.0)
  g.add(tin)
  const can = new T.Mesh(new T.CylinderGeometry(.03, .03, .09, 12), paint('#8a2b22'))
  can.position.set(-1.08, top + .045, 1.9)
  g.add(can)
  rod(g, [-1.08, top + .09, 1.9], [-1.0, top + .13, 1.9], .006, '#bfb9a6', 5)
  for (const [i, z] of [1.3, 2.35, 2.7].entries()) {
    const cloth = box(g, [-1.1 + i * .03, top + .008, z], [.2, .016, .16], rag[i])
    cloth.rotation.y = i
  }
  for (const [x, z, turn] of [[-1.0, 1.55, .3], [-1.18, 2.05, -.4], [-1.05, 2.9, 1.2]] as const) {
    const w = spanner(.18)
    w.position.set(x, top + .006, z)
    w.rotation.y = turn
    g.add(w)
  }
  box(g, [-1.05, top + .02, 2.5], [.3, .04, .2], '#4a4640')
  for (let i = 0; i < 14; i++) rod(g, [-1.15 + (i % 5) * .05, top + .042, 2.42 + Math.floor(i / 5) * .06], [-1.15 + (i % 5) * .05, top + .052, 2.42 + Math.floor(i / 5) * .06], .012, '#a4a18f', 6)
  // Cartons of spares stacked in the back corner, against the counter.
  for (const [x, y, z, w, d, h] of [[-1.05, 0, 3.35, .5, .4, .32], [-.95, .32, 3.35, .42, .36, .27], [-.3, 0, 3.45, .4, .3, .26]] as const)
    box(g, [x, y + h / 2, z], [w, h, d], '#a98c60').rotation.y = x * .1
  // Old frames and a stack of tyres crammed by the door, and boxes under the counter.
  const frames = clearAisle
    ? [[-.63, .59, '#6d3b2f', -.05], [.61, .54, '#33363a', .04]] as const
    : [[-.5, .5, '#4d5a4a', .22], [-.42, .72, '#6d3b2f', -.18], [.45, .45, '#33363a', .3]] as const
  for (const [x, z, color, lean] of frames) {
    const old = bicycle(color, x > 0)
    old.position.set(x, 0, z)
    old.rotation.set(lean, Math.PI / 2 + lean * .5, 0)
    g.add(old)
  }
  for (let i = 0; i < 6; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.3, .024, 6, 28), paint(i % 2 ? rubberDark : '#2a2b29'))
    ring.rotation.x = Math.PI / 2
    ring.position.set((clearAisle ? 1.02 : .8) + (i % 2) * .02, .03 + i * .05, clearAisle ? -.16 : .55)
    g.add(ring)
  }
  for (const [x, z, w, d, h, turn] of [[-.7, 1.9, .4, .5, .3, .2], [-.72, 2.5, .35, .4, .5, -.3], [.1, 3.3, .5, .35, .25, .1], [1.0, 3.3, .4, .4, .45, .4]] as const)
    box(g, [x, h / 2, z], [w, h, d], '#9b8260').rotation.y = turn
  for (const [x, z] of [[-.3, 1.45], [-.1, 3.1], [.65, 1.85], [.95, 2.2]] as const) {
    const spill = stain(.45)
    spill.position.set(x, .005, z)
    g.add(spill)
  }
  // Spare wheels leaning against the counter front.
  for (const [x, z] of [[-.78, 1.0], [-.74, 1.12]] as const) {
    const wheel = new T.Mesh(new T.TorusGeometry(.32, .02, 6, 30), paint(iron))
    wheel.position.set(x, .34, z)
    wheel.rotation.y = Math.PI / 2 - .12
    g.add(wheel)
  }
}
