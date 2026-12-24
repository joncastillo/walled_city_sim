import * as T from 'three'
import { washerWoman } from '../../../../components/characters/people/washer'
import { random } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { washOut } from './plan'
import { wallFinish } from '../../../../materials/wall-finish'
import { castHeap, toothCard } from '../../../../components/props/dental-casts'

// Extras for the clinic studies: the washer at the standpipe (cutout clinic-2) and the casts and tooth cards in the left
// window (clinic-3). Positions are in street metres.

// The left show window as P19 has it: casts heaped on the shelf, cards of false teeth leaning on the front of the
// pile and a crumpled paper bag thrown on top. It takes the place of the model's own casts and cards (index.ts).
function casts(low: boolean) {
  const g = new T.Group(), shelf = .838
  const heap = castHeap({ width: 1.09, depth: .36, height: low ? .17 : .23, detail: low ? 0 : 1, lift: .06 })
  heap.position.set(13.1, shelf, 4.63)
  g.add(heap)
  // Black card stands behind the pile, as in the photograph, so the pale plaster reads against it.
  const backing = new T.Mesh(new T.BoxGeometry(1.1, .2, .008), new T.MeshStandardMaterial({ color: '#1b1915', roughness: .85 }))
  backing.position.set(13.1, shelf + .1, 4.436)
  g.add(backing)
  const r = random(53)
  for (let i = 0; i < 4; i++) {
    const card = toothCard({ width: .232, height: .122, teeth: [6, 8, 8, 8][i], seed: i, upsideDown: i === 2, label: i === 3 ? 'TOM · DIATORICS' : undefined, detail: low ? 0 : 1 })
    // Each leans back on the pile, none quite square to its neighbour.
    card.position.set(12.725 + i * .25, shelf + .062, 4.843 + r() * .006)
    card.rotation.set(-.2 - r() * .12, (r() - .5) * .08, (r() - .5) * .07)
    g.add(card)
  }
  const bag = new T.IcosahedronGeometry(.048, low ? 2 : 6), at = bag.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    // Soft creased folds, gathered more sharply towards one twisted end.
    const k = 1 + Math.sin(x * 95 + z * 40) * Math.sin(y * 110 + 2) * .17 + (Math.abs(Math.sin((z + x * .6 - y) * 120)) - .6) * .13
    at.setXYZ(i, x * k, y * k, z * k)
  }
  bag.computeVertexNormals()
  const paper = new T.Mesh(bag, new T.MeshStandardMaterial({ color: '#ded8ca', roughness: .34 }))
  paper.scale.set(1.15, .72, .8)
  paper.position.set(13.5, shelf + (low ? .17 : .22), 4.54)
  g.add(paper)
  return g
}

function washer() {
  const woman = washerWoman()
  woman.model.position.set(16.28, 0, 5.5 + washOut)
  woman.model.rotation.y = Math.PI
  woman.model.userData.live = true
  return woman
}

// The pavement and the sunk washing trough, after P05: cracked raised concrete running out from the clinic's step,
// the trough set into it with a kerb round a rusty wet floor.
function pavement() {
  const g = new T.Group()
  const concrete = wallFinish('cement', 47, '#e4ddcc', 1.1), kerb = wallFinish('cement', 91, '#c4bdab', 1.4)
  const rust = wallFinish('cement', 12, '#c98a52', .8)
  const slab = (x0: number, x1: number, z0: number, z1: number, top: number, finish: T.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(x1 - x0, top + .02, z1 - z0), finish)
    m.position.set((x0 + x1) / 2, (top - .02) / 2, (z0 + z1) / 2)
    m.receiveShadow = true
    g.add(m)
  }
  const west = 14.82, east = 17.18, north = 5.28 + washOut, south = 6.62 + washOut, end = south + .55
  slab(12.1, west, 5.16, end, .1, concrete)
  slab(east, 18.2, 5.16, end, .1, concrete)
  slab(west, east, 5.16, north, .1, concrete)
  slab(west, east, south, end, .1, concrete)
  slab(12.1, 18.2, end, end + .22, .05, concrete)
  slab(west, east, north, north + .16, .17, kerb)
  slab(west, east, south - .16, south, .17, kerb)
  slab(west, west + .16, north + .16, south - .16, .17, kerb)
  slab(east - .16, east, north + .16, south - .16, .17, kerb)
  slab(west + .16, east - .16, north + .16, south - .16, .006, rust)
  return g
}

export function laneClinic(low: boolean) {
  const g = new T.Group()
  g.add(tag(pavement(), 'shop-dentist-doorstep'))
  const woman = washer(), at = new T.Vector3()
  g.add(tag(casts(low), 'shop-dentist-casts'), tag(woman.model, 'shop-washer-woman'))
  g.userData.tickers = [(time: number, dt: number, eye: T.Vector3) => {
    if (woman.model.getWorldPosition(at).distanceToSquared(eye) < 100) woman.update(time, dt, eye)
  }]
  // Posed once before anyone is near, so she is never seen standing to attention.
  woman.update(0, .5, at.set(0, -100, 0))
  return g
}
