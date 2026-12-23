import { estateMarket } from './estate-market'
import { roadKerbside } from './road-kerbside'
import { roadPhotoFittings } from './road-photo-fittings'
import { roadShops } from './road-shops'
import { roadVehicles } from './road-vehicles'
import { streetProps } from './street-props'
import { handcart, sackTruck } from '../../../components/street/handcart'
import { tag } from '../../../engine/tag'
import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { loadProduce, heap, type Produce } from '../../../components/retail/produce'
import { shops } from './shops'

// Hawker stalls and carts on the pavement in front of the block (city4, study-5, moma90, blue0: trestle tables under
// striped cloth, produce in trays, a bare bulb on a wire). Stalls stand on the road kerb and push carts against the wall,
// leaving the middle of the pavement free. None sits within 3 m of alley B's mouth (x 0) or a shop door.
// The repair stall and noodle front in kwong-ming are built into that workshop's plan, so they are not reused here.
const low = tier === 'low'

const mat = (color: string, rough = .85) => new T.MeshStandardMaterial({ color, roughness: rough })
const wood = mat('#7a5a3a'), iron = mat('#3a3a38', .6), crate = mat('#a8854e'), sack = mat('#8a7a5c', 1)
const bulbGlow = new T.MeshBasicMaterial({ color: '#ffe2a0' })
const cloths = [['#b3261e', '#ece7d6'], ['#2d5a8c', '#ece7d6'], ['#2f7a4a', '#e8dfb0'], ['#c98a1a', '#ece7d6']]

function striped(a: string, b: string, w: number, d: number) {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 8
  const g = c.getContext('2d')!
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 16, 0, 16, 8) }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(w / 1.2, 1)
  return new T.MeshLambertMaterial({ map: t, side: T.DoubleSide })
}

function bx(g: T.Group, m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}

function bulb(g: T.Group, x: number, y: number, z: number) {
  bx(g, iron, x, y + .12, z, .01, .24, .01)
  const b = new T.Mesh(new T.SphereGeometry(.045, 8, 6), bulbGlow)
  b.position.set(x, y, z)
  g.add(b)
}

// Trestle table with a striped canopy on four poles, produce trays, a hanging bulb. Front faces +z (toward the pavement).
function stall(kind: Produce[], seed: number, width = 1.8) {
  const g = new T.Group(), r = random(seed), d = .8, [a, b] = cloths[seed % cloths.length]
  bx(g, wood, 0, .8, 0, width, .05, d)
  for (const sx of [-1, 1]) {
    bx(g, wood, sx * (width / 2 - .1), .4, -d / 2 + .1, .05, .8, .05)
    bx(g, wood, sx * (width / 2 - .1), .4, d / 2 - .1, .05, .8, .05)
    bx(g, iron, sx * (width / 2 + .05), 1.05, -d / 2, .03, 2.1, .03)
    bx(g, iron, sx * (width / 2 + .05), .85, d / 2, .03, 1.7, .03)
  }
  const top = new T.Mesh(new T.PlaneGeometry(width + .4, d + .5), striped(a, b, width + .4, d))
  top.position.set(0, 1.95, .02)
  top.rotation.x = -Math.PI / 2 + .22
  g.add(top)
  // A scalloped valance in alternating stripes hangs off the front edge and sways into folds (U22-03).
  const n = Math.round((width + .4) / .17), front = .02 + Math.cos(.22) * (d + .5) / 2, edge = 1.95 - Math.sin(.22) * (d + .5) / 2
  for (let k = 0; k < n; k++) {
    const sw = (width + .4) / n, m = new T.MeshLambertMaterial({ color: k % 2 ? a : b, side: T.DoubleSide })
    const flap = new T.Mesh(new T.CircleGeometry(sw / 2, 8, Math.PI, Math.PI), m), drop = new T.Mesh(new T.PlaneGeometry(sw, .11), m)
    const x = -(width + .4) / 2 + (k + .5) * sw, z = front + (k % 2 ? .012 : -.012)
    drop.position.set(x, edge - .055, z); flap.position.set(x, edge - .11, z)
    g.add(drop, flap)
  }
  bulb(g, (r() - .5) * width * .5, 1.8, .1)
  const trays = Math.max(2, Math.floor(width / .6))
  for (let i = 0; i < trays; i++) {
    const tx = (i - (trays - 1) / 2) * (width / trays)
    bx(g, crate, tx, .86, 0, width / trays - .06, .09, d - .16)
    if (!low || i < 2) heap(g, kind[i % kind.length], [tx, .9, 0], [width / trays - .12, d - .24], low ? 1 : 2, r)
  }
  // A slatted crate and a tied sack under the table, clear of the kerb.
  const cx = -width / 2 + .42
  for (const y of [.05, .15, .25]) for (const s of [-1, 1]) {
    bx(g, crate, cx, y, s * .17, .48, .07, .02)
    bx(g, crate, cx + s * .23, y, 0, .02, .07, .32)
  }
  for (const sx of [-.23, .23]) for (const sz of [-.17, .17]) bx(g, wood, cx + sx, .15, sz, .035, .3, .035)
  for (const [top, bottom, h, y] of [[.15, .2, .34, .17], [.05, .15, .09, .385], [.075, .045, .06, .46]]) {
    const part = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 10), sack)
    part.position.set(width / 2 - .42, y, 0)
    g.add(part)
  }
  return g
}

// A two wheel handcart parked along the wall with a load on it and a bulb on a stick.
function cart(kind: Produce, seed: number) {
  const g = handcart(seed), r = random(seed)
  bx(g, iron, -.58, 1.15, .25, .025, 1.0, .025)
  bulb(g, -.5, 1.55, .15)
  if (!low) heap(g, kind, [-.1, .68, 0], [.95, .44], 2, r)
  else bx(g, sack, -.1, .77, 0, .9, .14, .4)
  return g
}

export async function streetLife(scene: T.Scene) {
  await loadProduce()
  const root = new T.Group()
  root.name = 'street-life'
  const blockers: { x: number, z: number, hw: number, hd: number }[] = []
  scene.userData.blockers = blockers
  const free = (x: number) => Math.abs(x) > 3.2 && shops.every(s => Math.abs(x - s.x) > (s.kind === 'dentist' ? 6 : 3.6))
  // [x, z, kind, yaw, width]: z -2.1 is the kerb stalls (pavement edge is z -2.6), z .85 the carts against the wall.
  const kerb: [number, string, Produce[]][] = [[-24, 'a', ['apple', 'pear', 'lychee']], [-8.5, 'b', ['ginger', 'onion', 'potato']], [11, 'c', ['lime', 'lychee', 'apple']], [26, 'd', ['potato', 'ginger', 'onion']]]
  kerb.forEach(([x, , kind], i) => {
    if (low && i % 2) return
    if (!free(x)) return
    const s = stall(kind, 40 + i, 1.8 + (i % 2) * .4)
    s.position.set(x, .09, -2.05)
    blockers.push({ x, z: -2.05, hw: 1.05, hd: .75 })
    s.rotation.y = Math.PI * 0 + (i % 2 ? .04 : -.03)
    root.add(s)
  })
  const carts: [number, Produce][] = [[-15, 'pear'], [6.8, 'ginger'], [19, 'apple']]
  carts.forEach(([x, kind], i) => {
    if (low && i) return
    if (!free(x)) return
    const c = cart(kind, 70 + i)
    c.position.set(x, .09, .82)
    blockers.push({ x, z: .82, hw: .85, hd: .5 })
    c.rotation.y = i % 2 ? .05 : -.04
    root.add(tag(c, 'ttt-handcart'))
  })
  // Sack trucks left against the fronts by whoever is delivering.
  for (const [i, x] of [-23.2, 3.9, 27.9].entries()) {
    if ((low && i) || !free(x)) continue
    const truck = sackTruck(i !== 1)
    truck.position.set(x, .09, 1.02 + (x < -20 ? .5 : 0))
    truck.rotation.y = i * .08 - .06
    root.add(tag(truck, 'ttt-handcart'))
    blockers.push({ x, z: truck.position.z, hw: .3, hd: .28 })
  }
  streetProps(root, blockers, free, low)
  roadVehicles(root, blockers, low)
  roadShops(scene, root, blockers, free, low)
  roadKerbside(root, blockers, low)
  roadPhotoFittings(root, blockers, low)
  const marketProduce: Produce[][] = [['apple', 'pear', 'lime'], ['potato', 'onion', 'ginger'], ['lychee', 'apple', 'pear']]
  estateMarket(scene, root, blockers, low, i => stall(marketProduce[i % 3], 60 + i, 2))
  scene.add(root)
  return root
}
