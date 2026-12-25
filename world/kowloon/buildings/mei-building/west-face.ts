import * as T from 'three'
import { downpipe } from '../../../../components/plumbing/downpipe'
import { box, random, rod, wire } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { laneFinish } from './lane-finish'
import { floorY, inner, lot, top } from './plan'

// The outside of the west wall. It faces the next block across a slot of about 0.1 to 0.45 m, open at both
// ends, so it was never painted: the concrete frame shows, with rendered and brick infill between.
// All of it is inferred; no photograph of this face is on record. It stands on the plain wall of build.ts,
// which is left as it was for the light bake, so everything here is lit live.

const west = lot.west
// How far each thing stands off the wall. They differ so that no two faces lie in one plane. The slot is
// narrowest at the north end, so nothing that runs that far stands more than 6 cm out.
const off = { mortar: .003, block: .005, brick: .011, render: .007, column: .025, slab: .036, footing: .055, cable: .052, pipe: .105 }
const columns = [[lot.north, lot.north + .2], [-.64, -.42], [lot.south - .2, lot.south]] as const
const panels = [[columns[0][1], columns[1][0]], [columns[1][1], columns[2][0]]] as const

export function westFace(parent: T.Object3D) {
  const finish = (kind: 'cement' | 'bare' | 'plaster', seed: number, tint: string) =>
    withRelief(laneFinish(wallFinish(kind, seed, tint, .9)))
  const frame = finish('cement', 34, '#97948a'), slab = finish('cement', 47, '#aaa598')
  const renders = [finish('plaster', 23, '#c2bba6'), finish('bare', 71, '#8b877c'), finish('cement', 19, '#b7ab91')]
  const mortar = finish('cement', 66, '#57534a')
  const bricks = [finish('cement', 81, '#a5735a'), finish('cement', 82, '#8f6a55'), finish('cement', 83, '#8d897d')]
  const rust = aged('#5e3c28'), iron = aged('#4d4a45')

  // A thin piece standing on the wall, from z a to b and from height low to high.
  const slip = (g: T.Object3D, a: number, b: number, low: number, high: number, deep: number, material: T.Material) =>
    box(g, [west - deep / 2, (low + high) / 2, (a + b) / 2], [deep, high - low, b - a], material)

  // A patch with a broken edge, about the middle (z, y). Its shape runs along the wall and its depth out of it.
  function ragged(g: T.Object3D, r: () => number, z: number, y: number, wide: number, high: number, deep: number, material: T.Material) {
    const points = Array.from({ length: 18 }, (_, i) => {
      const a = i / 18 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      // Squarish, as render comes away along its courses, then bitten.
      const bite = .76 + r() * .24
      return new T.Vector2(Math.sign(c) * Math.abs(c) ** .5 * wide / 2 * bite, Math.sign(s) * Math.abs(s) ** .5 * high / 2 * bite)
    })
    const geometry = new T.ExtrudeGeometry(new T.Shape(points), { depth: deep, bevelEnabled: false })
    geometry.rotateY(-Math.PI / 2)
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(west, y, z)
    g.add(mesh)
  }

  // Where the render has dropped off: the mortar bed and the courses of brick in it.
  function spall(g: T.Object3D, r: () => number, z: number, y: number, wide: number, high: number) {
    ragged(g, r, z, y, wide * 1.3, high * 1.3, off.mortar, mortar)
    const course = .075, long = .215, rows = Math.floor(high / course)
    for (let row = 0; row < rows; row++) {
      const across = (row + .5) / rows * 2 - 1, half = wide / 2 * (1 - .4 * across * across) - r() * .08
      const at = y - high / 2 + row * course
      for (let from = z - half - (row % 2) * long / 2; from < z + half - .06; from += long) {
        const a = Math.max(from, z - half), b = Math.min(from + long - .012, z + half)
        if (b - a > .04) slip(g, a, b, at, at + course - .012, off.brick - r() * .003, bricks[r() < .12 ? 2 : r() < .5 ? 1 : 0])
      }
    }
  }

  // A square air vent: a dark back and four sloping louvres.
  function vent(g: T.Object3D, z: number, y: number) {
    slip(g, z - .13, z + .13, y - .11, y + .11, .009, iron)
    for (let i = 0; i < 4; i++) slip(g, z - .11, z + .11, y - .08 + i * .048, y - .066 + i * .048, .022, slab)
  }

  // Blockwork left bare, as on the storey the tenants added on the old roof: only the joints stand out.
  function blockwork(g: T.Object3D, r: () => number, a: number, b: number, low: number, high: number) {
    for (let row = 0, y = low + .2; y < high; row++, y += .2) {
      slip(g, a, b, y, y + .014, off.block, mortar)
      for (let z = a + (row % 2 ? .2 : .4); z < b - .05; z += .4) slip(g, z + r() * .012, z + .013 + r() * .012, y - .186, y, off.block - .001, mortar)
    }
  }

  for (let n = 0; n <= top; n++) {
    const g = new T.Group(), r = random(7100 + n * 131)
    g.userData.storey = n
    const low = floorY(n), high = n === top ? low + 1 : floorY(n + 1) - .2

    // The slab's edge, poured in lengths that do not quite meet.
    if (n) {
      let z = lot.north
      for (const [i, end] of [-1.9 + r() * .5, .7 + r() * .6, lot.south].entries()) {
        slip(g, z, end - (i < 2 ? .008 : 0), low - .2 - r() * .018, low + r() * .008, off.slab + r() * .01, slab)
        z = end
      }
    }

    // The columns, each storey's shutter set a little off the one below. The parapet hides their tops.
    if (n < top) for (const [i, [a, b]] of columns.entries()) {
      const shift = (r() - .5) * .024
      slip(g, i ? a + shift : a, i < 2 ? b + shift : b, low, high, off.column + r() * .005, frame)
    }

    if (n < top) for (const [a, b] of panels) {
      const mid = (a + b) / 2, span = b - a - .3
      if (n === 10) { blockwork(g, r, a + .02, b - .02, low, high); continue }
      const height = high - low, what = r()
      const z = mid + (r() - .5) * span * .4, y = low + height * (.3 + r() * .4)
      if (what < .34) spall(g, r, z, y, .7 + r() * .9, .45 + r() * .6)
      else ragged(g, r, z, y, .8 + r() * 1.6, .7 + r() * 1.1, off.render + r() * .003, renders[Math.floor(r() * 3)])
      // A vent high up, clear of the patch or standing through it.
      if (r() < .3) vent(g, mid + (r() - .5) * span, high - .28)
    }

    if (n === 0) {
      // A rough footing along the ground, and what has been thrown down the slot and lodged against it.
      slip(g, lot.north, lot.south, 0, .16, off.footing, frame)
      const litter = ['#8f8975', '#6e5b3c', '#4f5a52', '#77382e', '#2c2a25'].map(color => new T.MeshStandardMaterial({ color, roughness: .95 }))
      const scrap = new T.CircleGeometry(1, 5).rotateX(-Math.PI / 2)
      for (let i = 0; i < 110; i++) {
        const piece = new T.Mesh(scrap, litter[i % litter.length])
        piece.position.set(west - off.footing - .005 - r() * r() * .09, .012 + r() * .02, lot.north + .1 + r() * (lot.south - lot.north - .2))
        piece.rotation.set((r() - .5) * .3, r() * 6, (r() - .5) * .3)
        piece.scale.set(.015 + r() * .05, 1, .012 + r() * .035)
        g.add(piece)
      }
    }

    if (n === top) {
      // A cement coping on the parapet, cracked into lengths.
      for (let z = lot.north; z < lot.south - .01;) {
        const end = lot.south - z < 1.7 ? lot.south : z + .9 + r() * .6
        const from = west - .045, to = inner.west + .008
        box(g, [(from + to) / 2, high + .025 + r() * .003, (z + end) / 2], [to - from, .05, end - z - .009], slab)
        z = end
      }
      // Bars left standing out of the columns, for a storey that was not built.
      for (const [a, b] of columns) for (const z of [a + .05, b - .05]) {
        const x = west + .07, bend: [number, number, number] = [x + (r() - .5) * .05, high + .18 + r() * .1, z + (r() - .5) * .05]
        rod(g, [x, high + .03, z], bend, .007, rust, 6)
        rod(g, bend, [bend[0] + (r() - .5) * .16, bend[1] + .05 + r() * .12, bend[2] + (r() - .5) * .16], .007, rust, 6)
      }
    }

    g.traverse(o => { o.userData.excludeFromBake = true; if (o instanceof T.Mesh) o.receiveShadow = true })
    parent.add(tag(g, 'home-walls'))
  }

  // Cables clipped along the face, sagging between their staples, and one dropping down past the floors.
  const cables = new T.Group()
  const x = west - off.cable
  for (const [y, sag, radius] of [[floorY(2) + .5, .09, .008], [floorY(2) + .44, .15, .005], [floorY(4) + 1.9, .11, .006], [floorY(7) + .7, .13, .007]]) {
    const points: [number, number, number][] = []
    for (let i = 0; i <= 10; i++) {
      const z = lot.north + .06 + i * (lot.south - lot.north - .12) / 10
      points.push([x, y - (i % 2 ? sag * (.6 + (i % 3) * .2) : 0), z])
      if (!(i % 2)) box(cables, [west - off.cable / 2, y, z], [off.cable, .022, .018], rust)
    }
    wire(cables, points, radius)
  }
  wire(cables, [[x, floorY(7) + .7, 2.36], [x, floorY(5), 2.42], [x, floorY(4) + 1.9, 2.34], [x, floorY(2) + .5, 2.4], [x, .2, 2.33]], .006)
  cables.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(tag(cables, 'home-walls'))

  // The roof deck drains through the parapet into a hopper and down a pipe at the open south end.
  const drain = new T.Group(), z = lot.south - .42, deck = floorY(top), radius = .04
  const pipe = downpipe(deck - .05, radius)
  pipe.rotation.y = -Math.PI / 2
  pipe.position.set(west - off.pipe, 0, z)
  drain.add(pipe)
  // Packing under each of the pipe's clips, back to the wall.
  for (let y = .35; y < deck - .15; y += 1.5) slip(drain, z - .025, z + .025, y - radius * 1.6 - .012, y - radius * 1.6 + .012, off.pipe - radius * .95, rust)
  slip(drain, z - .09, z + .09, deck - .09, deck - .05, .165, iron)
  for (const side of [-.085, .085]) slip(drain, z + side - .006, z + side + .006, deck - .05, deck + .11, .165, iron)
  box(drain, [west - .162, deck + .03, z], [.008, .16, .18], iron)
  slip(drain, z - .045, z + .045, deck + .12, deck + .15, .12, rust)
  box(drain, [inner.west + .003, deck + .09, z], [.006, .11, .15], new T.MeshStandardMaterial({ color: '#14110d', roughness: 1 }))
  drain.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(tag(drain, 'shop-drainpipe'))
}
