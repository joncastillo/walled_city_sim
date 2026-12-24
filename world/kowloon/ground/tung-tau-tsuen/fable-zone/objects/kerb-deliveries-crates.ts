import * as T from 'three'
import { cellUV, parts, seeded, type Parts } from './canvas-lorry-kit'
import { bake } from './kerb-bikes-parts'
import { cell, kerbSkins, within, type Cell } from './kerb-deliveries-skins'

// A wooden soft drink crate of twenty-four small bottles, as bottlers sent them out and took them back: slatted
// floor, two boards a side with the bottler's stencil on the upper one, a hand gap in each end, thin wooden
// partitions and a galvanised band nailed round the top. Sizes are typical, not measured; the bottler is invented.
export const CRATE = { long: .456, wide: .314, high: .262 }
const WALL = .012, PITCH = .0705, FLOOR = .017

// The crate's boards into a collector, moved by place. Its middle stands on the origin, long along x.
export function crate(k: Parts, place: T.Matrix4, seed: number) {
  const { goods } = kerbSkins(), r = seeded(seed), box = parts(), { long: L, wide: W, high: H } = CRATE
  const grain = (wide = .5, tall = .25) => { const u = r() * (1 - wide), v = r() * (1 - tall); return within('wood', u, v, u + wide, v + tall) }
  const board = (uv: number[], x: number, y: number, z: number, w: number, h: number, d: number, skew = 0) => box.put(goods, cellUV(new T.BoxGeometry(w, h, d), uv), [x, y, z], [0, 0, skew])
  // Floor slats on two runners.
  for (const z of [-1, 0, 1]) board(grain(), 0, FLOOR - .006, z * (W / 2 - .055), L - .006, .012, .094)
  for (const x of [-1, 1]) board(grain(.2), x * (L / 2 - .06), .0045, 0, .04, .009, W - .004)
  // Long sides: a plain lower board and the stencilled upper one, with a finger's gap between.
  for (const z of [-1, 1]) {
    board(grain(), 0, .066, z * (W / 2 - WALL / 2), L, .098, WALL, (r() - .5) * .008)
    board(cell('stencil'), 0, .198, z * (W / 2 - WALL / 2), L, .124, WALL, (r() - .5) * .006).rotateY(z < 0 ? Math.PI : 0)
  }
  // Ends: a lower board and a top rail, the gap between them the hand hold; posts in the corners.
  for (const x of [-1, 1]) {
    board(grain(.35), x * (L / 2 - WALL / 2), .078, 0, WALL, .122, W - WALL * 2 - .001)
    board(grain(.35, .12), x * (L / 2 - WALL / 2), .232, 0, WALL, .056, W - WALL * 2 - .001)
    for (const z of [-1, 1]) board(grain(.1), x * (L / 2 - WALL - .011), H / 2 + .008, z * (W / 2 - WALL - .011), .022, H - .018, .022)
  }
  // Partitions: thin slats halved together, five across and three along.
  for (let i = 1; i < 6; i++) board(grain(.3, .1), (i - 3) * PITCH, .075, 0, .004, .1, W - WALL * 2 - .004)
  for (let j = 1; j < 4; j++) board(grain(.5, .1), 0, .075, (j - 2) * PITCH, L - WALL * 2 - .004, .1, .004)
  // The band round the top, nailed.
  for (const z of [-1, 1]) board(cell('band'), 0, H - .014, z * (W / 2 + .0008), L + .003, .018, .0016)
  for (const x of [-1, 1]) board(within('band', 0, 0, .68, 1), x * (L / 2 + .0008), H - .014, 0, .0016, .018, W + .003)
  bake(k, box.finish('crate'), place)
}

// Where the twenty-four bottles stand in a crate, leaving out the slots listed (0 to 23).
export function bottleSpots(place: T.Matrix4, seed: number, empty: number[] = []) {
  const r = seeded(seed), out: T.Matrix4[] = []
  for (let n = 0; n < 24; n++) {
    if (empty.includes(n)) continue
    const i = n % 6, j = Math.floor(n / 6)
    // Each leans a hair against its partition and is turned its own way.
    const local = new T.Matrix4().compose(new T.Vector3((i - 2.5) * PITCH + (r() - .5) * .006, FLOOR, (j - 1.5) * PITCH + (r() - .5) * .006), new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * .05, r() * 6.3, (r() - .5) * .05)), new T.Vector3(1, 1, 1))
    out.push(place.clone().multiply(local))
  }
  return out
}

// All the bottles of one drink as one instanced mesh. A small returnable bottle, 23 cm tall, crown capped.
export function bottles(drink: Extract<Cell, 'orange' | 'sarsi'>, spots: T.Matrix4[]) {
  const profile: [number, number][] = [[0, 0], [.026, 0], [.0285, .005], [.0285, .112], [.026, .136], [.0165, .182], [.0125, .198], [.0125, .214], [.0142, .216], [.0146, .225], [.0135, .229], [0, .2295]]
  const [u0, v0, u1, v1] = cell(drink), geo = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 12), uv = geo.attributes.uv, p = geo.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * Math.min(1, p.getY(i) / .2295))
  const mesh = new T.InstancedMesh(geo, kerbSkins().gloss, spots.length)
  mesh.name = 'kerb-bottles-' + drink
  spots.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.instanceMatrix.needsUpdate = true
  return mesh
}
