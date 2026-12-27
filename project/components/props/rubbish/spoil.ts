import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'

// What a market stall and a builder throw out. Metres, resting on y = 0. r() gives 0 to 1.
type Rand = () => number
const made = new Map<string, T.MeshStandardMaterial>()
const finish = (color: string, roughness: number) => {
  const key = color + roughness
  if (!made.has(key)) made.set(key, new T.MeshStandardMaterial({ color, roughness }))
  return made.get(key)!
}
const add = (g: T.Object3D, geometry: T.BufferGeometry, material: T.Material) => {
  const mesh = new T.Mesh(geometry, material)
  g.add(mesh)
  return mesh
}

// Bruised oranges, a split one, and a head of choy trimmed off with its pale stalks.
export function produce(g: T.Object3D, r: Rand) {
  for (let i = 0; i < 3; i++) {
    const size = .028 + r() * .012, fruit = new T.SphereGeometry(size, 18, 12), at = fruit.attributes.position
    for (let k = 0; k < at.count; k++) {
      const x = at.getX(k), y = at.getY(k), z = at.getZ(k)
      const sunk = 1 - .22 * Math.max(0, (x * .7 + z * .7) / size - .6) - .012 * Math.sin(x * 600) * Math.sin(y * 640 + z * 590)
      at.setXYZ(k, x * sunk, y * sunk * .86, z * sunk)
    }
    fruit.computeVertexNormals()
    const x = (r() - .5) * .14, z = (r() - .5) * .12
    add(g, fruit, finish(['#b5651a', '#a87a1e', '#7d4a1c'][i], .55)).position.set(x, size * .84, z)
    rod(g, [x, size * 1.66, z], [x + .002, size * 1.76, z], .0045, '#4a4a22', 6)
  }
  const stalks = finish('#c3c79c', .6), greens = finish('#3f5b28', .65)
  for (let i = 0; i < 6; i++) {
    const turn = (i - 2.5) * .24 + (r() - .5) * .15, long = .1 + r() * .05
    const path = new T.CatmullRomCurve3([[0, .016, 0], [long * .5, .022 + r() * .02, turn * long * .3], [long, .012 + r() * .022, turn * long * .8]]
      .map(([x, y, z]) => new T.Vector3(x - .08, y, z + .09)))
    add(g, new T.TubeGeometry(path, 10, .0075, 7), stalks)
    const leaf = new T.SphereGeometry(1, 14, 8), at = leaf.attributes.position
    for (let k = 0; k < at.count; k++) {
      const x = at.getX(k), y = at.getY(k), z = at.getZ(k), crinkle = 1 + .2 * Math.sin(x * 9 + i) * Math.sin(z * 11)
      at.setXYZ(k, x * .048 * crinkle, y * .004 + (x * x + z * z) * .009, z * .032 * crinkle)
    }
    leaf.computeVertexNormals()
    const blade = add(g, leaf, greens)
    blade.position.copy(path.getPoint(1)).x += .03
    blade.rotation.set((r() - .5) * .6, -turn, (r() - .5) * .5)
  }
}

// A split bamboo basket: upright staves with the weft woven in and out round them.
export function wovenBasket(g: T.Object3D, r: Rand) {
  const tones = ['#8a6730', '#a07f42', '#74561f'], staves = 22, high = .2
  const wide = (y: number) => .11 + .055 * (y / high) ** .7
  for (let i = 0; i < staves; i++) {
    const a = i / staves * Math.PI * 2, p = (y: number) => [Math.cos(a) * wide(y), y, Math.sin(a) * wide(y)] as [number, number, number]
    wire(g, [p(.004), p(high * .5), p(high * (i % 9 === 4 ? .75 : 1.02))], .0042, tones[i % 3])
  }
  for (let row = 0; row < 14; row++) {
    const y = .012 + row * .0135, points = Array.from({ length: staves * 2 + 1 }, (_, k) => {
      const a = k / (staves * 2) * Math.PI * 2, out = wide(y) + ((Math.floor(k / 2) + row) % 2 ? .0055 : -.0055)
      return [Math.cos(a) * out, y + (r() - .5) * .002, Math.sin(a) * out] as [number, number, number]
    })
    // The last rows have sprung open where the rim gave way.
    wire(g, row > 11 ? points.slice(0, staves + 8) : points, .0052, tones[(row * 2) % 3])
  }
  add(g, new T.CircleGeometry(.108, 24).rotateX(-Math.PI / 2).translate(0, .006, 0), finish('#4f3b18', .9))
}

// Glazed wall tiles stripped out in a refit: broken squares, biscuit body under a white or green face.
export function brokenTiles(g: T.Object3D, r: Rand) {
  const glaze = finish(['#aeb3a8', '#5f7d68', '#b5ac94'][Math.floor(r() * 3)], .18), body = finish('#8d7a60', .95)
  for (let i = 0; i < 6; i++) {
    const half = .03 + r() * .022
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new T.Vector2(x * half * (.55 + r() * .5), z * half * (.55 + r() * .5)))
    const tile = new T.ExtrudeGeometry(new T.Shape(corners), { depth: .007, bevelEnabled: false }).rotateX(-Math.PI / 2)
    const piece = new T.Group()
    g.add(piece)
    add(piece, tile, body)
    add(piece, new T.ShapeGeometry(new T.Shape(corners)).rotateX(-Math.PI / 2).translate(0, .0074, 0), glaze)
    piece.position.set((r() - .5) * .2, .004 + i * .004, (r() - .5) * .18)
    piece.rotation.set((r() - .5) * .5, r() * 6.3, (r() - .5) * .5)
  }
}

// The top of a used tin: rolled rim, a sunk lid gone to rust, runs of dried paint and the wire bail.
export function openTin(g: T.Object3D, x: number, y: number, z: number, tone: string) {
  const metal = new T.MeshStandardMaterial({ color: '#8c8b82', metalness: .7, roughness: .45 })
  for (const size of [.087, .062]) add(g, new T.TorusGeometry(size, .0045, 6, 36).rotateX(Math.PI / 2), metal).position.set(x, y, z)
  add(g, new T.CircleGeometry(.028, 16).rotateX(-Math.PI / 2), finish('#5a3a22', .8)).position.set(x + .018, y + .001, z - .01)
  for (const [turn, long] of [[.4, .08], [1.5, .12], [2.3, .05]]) {
    const at = (h: number) => [x + Math.cos(turn) * .0875, h, z + Math.sin(turn) * .0875] as [number, number, number]
    rod(g, at(y), at(y - long), .0055, '#3f6b5e', 6)
  }
  wire(g, [[x - .086, y - .02, z], [x - .07, y - .06, z + .08], [x, y - .085, z + .105], [x + .07, y - .06, z + .08], [x + .086, y - .02, z]], .0025, tone)
}

// Paint run out across the paving in an uneven pool.
export function spill(g: T.Object3D, x: number, z: number, tone: string) {
  const edge = Array.from({ length: 40 }, (_, i) => {
    const a = i / 40 * Math.PI * 2, far = .09 * (1 + .32 * Math.sin(a * 3 + 1) + .17 * Math.sin(a * 7)) * (Math.cos(a - 1.4) > .8 ? 1.6 : 1)
    return new T.Vector2(Math.cos(a) * far, Math.sin(a) * far)
  })
  add(g, new T.ShapeGeometry(new T.Shape(edge)).rotateX(-Math.PI / 2), finish(tone, .2)).position.set(x, .007, z)
}

let mounds = 0
// Old mortar and lime tipped out of a sack: a low ragged cone, gritty, with lumps in it.
export function mortarHeap(g: T.Object3D, radius: number) {
  const r = random(700 + mounds++), heap = new T.ConeGeometry(radius, radius * .42, 40, 9), at = heap.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i) + radius * .21, z = at.getZ(i), a = Math.atan2(z, x)
    const spread = 1 + .2 * Math.sin(a * 3 + 1) + .12 * Math.sin(a * 7)
    const rough = .006 * Math.sin(x * 140 + z * 90) * Math.sin(z * 170 - x * 60)
    at.setXYZ(i, x * spread, Math.max(.001, y * (1 - y / radius) * 1.3 + rough), z * spread)
  }
  heap.computeVertexNormals()
  const lime = finish('#77726a', 1)
  add(g, heap, lime)
  for (let i = 0; i < 40; i++) {
    const a = r() * 6.3, far = radius * (.3 + r() * .95), size = .005 + r() * r() * .024
    const lump = add(g, new T.DodecahedronGeometry(size), lime)
    lump.position.set(Math.cos(a) * far, size * .5 + Math.max(0, 1 - far / radius) * radius * .18, Math.sin(a) * far)
    lump.rotation.set(r() * 3, r() * 3, r() * 3)
  }
}
