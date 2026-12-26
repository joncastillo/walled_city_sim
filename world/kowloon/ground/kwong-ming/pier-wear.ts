import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { crack, spall } from '../../../../components/architecture/wall-decay'
import { plinth } from '../../../../components/architecture/wall-decay/plinth'
import { broken, mortar } from '../../../../components/architecture/wall-decay/finishes'
import { tier } from '../../../../engine/quality'
import { laneHeight } from './grade'
import { aged } from '../../../../materials/oxidation'

type Ring = (y: number) => number[]
// A cast block lofted up through its levels, each corner cut back by its own amount. The offsets are along x
// (toward the lane when d is 1) and z. Faces stay flat and nothing grows past them. Cuts deeper than `raw` go to
// the second geometry, so broken arrises can show bare material.
function cast(levels: number[], d: number, back: number, front: number, half: number, cuts: Ring, top: boolean, raw = Infinity) {
  const skins = [0, 1].map(() => ({ position: [] as number[], uv: [] as number[], shade: [] as number[] }))
  const ring = (y: number) => {
    const [a, b, c, e] = cuts(y), near = d > 0 ? front : back, far = d > 0 ? -back : -front
    return [[far + e, half], [near - a, half], [near, half - a], [near, -half + b],
      [near - b, -half], [far + c, -half], [far, -half + c], [far, half - e]]
  }
  const put = (skin: number, x: number, y: number, z: number, u: number, v: number, shade = 1) => {
    skins[skin].position.push(x, y, z)
    skins[skin].uv.push(u, v)
    skins[skin].shade.push(shade, shade, shade)
  }
  for (let j = 1; j < levels.length; j++) {
    const y0 = levels[j - 1], y1 = levels[j], low = ring(y0), high = ring(y1), c0 = cuts(y0), c1 = cuts(y1)
    let along = 0
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8, a = low[i], b = low[k], c = high[k], e = high[i]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]), corner = (i - 1) / 2
      const skin = i % 2 && Math.max(c0[corner], c1[corner]) > raw ? 1 : 0
      const u0 = along, u1 = along += long
      put(skin, a[0], y0, a[1], u0, y0); put(skin, b[0], y0, b[1], u1, y0); put(skin, c[0], y1, c[1], u1, y1)
      put(skin, a[0], y0, a[1], u0, y0); put(skin, c[0], y1, c[1], u1, y1); put(skin, e[0], y1, e[1], u0, y1)
    }
  }
  if (top) {
    const y = levels[levels.length - 1], lid = ring(y)
    for (let i = 1; i < 7; i++) for (const [x, z] of [lid[0], lid[i], lid[i + 1]]) put(0, x, y, z, x, z, .86)
  }
  return skins.map(({ position, uv, shade }) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
    g.computeVertexNormals()
    return g
  })
}

// Where carts and shoulders have knocked pieces off the pier's four arrises. The first two face the lane.
function knocks(seed: number, d: number, keep: [from: number, to: number, most: number][]): Ring {
  const r = random(seed + 90)
  const corners = [0, 1, 2, 3].map(corner => {
    const lane = d > 0 ? corner < 2 : corner > 1
    return Array.from({ length: lane ? 11 : 4 }, (_, i) => ({
      at: i < 5 && lane ? .25 + r() * .95 : .2 + r() * 2.85, half: .018 + r() ** 2 * .11, deep: (lane ? .008 : .004) + r() * .016,
    }))
  })
  // A broken edge is uneven at the size of its stones: smooth noise along the height, not a regular ripple.
  const lumps = Array.from({ length: 97 }, r)
  const rough = (v: number) => {
    const i = Math.floor(v), t = v - i
    return T.MathUtils.lerp(lumps[i % 97], lumps[(i + 1) % 97], t)
  }
  return y => corners.map((bites, corner) => {
    let cut = .0045 + .0016 * Math.sin(y * 41 + corner * 2.3 + seed)
    for (const { at, half, deep } of bites) {
      const t = Math.abs(y - at) / half
      if (t < 1) cut = Math.max(cut, deep * (1 - t ** 4) * (.45 + .4 * rough(y * 23 + corner * 31) + .3 * rough(y * 61 + corner * 17)))
    }
    for (const [from, to, most] of keep) if (y > from && y < to) cut = Math.min(cut, most)
    return cut
  })
}

// Iron strap bolted round three sides of the pier, behind the drain, bellied out over the cables on one flank.
// The cables drop from a sleeve under the cap into a terminal box.
function services(g: T.Group, x: number, z: number, d: number, way: number, seed: number) {
  const r = random(seed + 40), iron = aged('#4a2e1e'), tin = aged('#55564c'), y = 2.25, thick = .0024
  const add = <O extends T.Object3D>(o: O) => tag(o, 'lane-wall-pier')
  // a: from the pier's middle toward the lane. b: from its middle toward the cable flank.
  const at = (a: number, up: number, b: number): [number, number, number] => [x + d * a, up, z + way * b]
  const path: [number, number][] = [[-.074, -.0932], [.0832, -.0932], [.0832, .0932], [.058, .0932], [.046, .118], [-.046, .118], [-.058, .0932], [-.074, .0932]]
  const outer: [number, number][] = [[-.074, -.0932 - thick], [.0832 + thick, -.0932 - thick], [.0832 + thick, .0932 + thick],
    [.0595, .0932 + thick], [.0475, .118 + thick], [-.0475, .118 + thick], [-.0595, .0932 + thick], [-.074, .0932 + thick]]
  const shape = new T.Shape([...path, ...outer.reverse()].map(([a, b]) => new T.Vector2(d * a, -way * b)))
  const strap = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: false }).rotateX(-Math.PI / 2), iron)
  strap.position.set(x, y - .02, z)
  g.add(add(strap))
  for (const b of [-1, 1]) {
    add(rod(g, at(-.064, y, b * .0956), at(-.064, y, b * .0975), .012, iron, 12))
    add(rod(g, at(-.064, y, b * .0975), at(-.064, y, b * .104), .0075, tin, 6))
  }
  for (const [a, color] of [[-.028, '#171614'], [0, '#3a3a36'], [.026, '#171614']] as const) {
    const sag = (r() - .5) * .012
    add(wire(g, [at(a, 3.115, .1095), at(a + sag, 2.75, .1095 + r() * .006), at(a, y + .04, .1095), at(a, y - .03, .1095),
      at(a - sag, 2.1, .109 + r() * .006), at(a * .8, 1.955, .108)], .0065, color))
  }
  add(box(g, at(0, 3.114, .1165), [.09, .046, .027], iron))
  add(box(g, at(0, 1.9, .1075), [.105, .14, .033], tin))
  add(box(g, at(0, 1.9, .126), [.092, .126, .004], tin))
  for (const up of [1.85, 1.95]) add(rod(g, at(0, up, .128), at(0, up, .131), .006, iron, 8))
}

// A concrete pier: cast footing, a cap block, knocked arrises, and cover blown off the steel where the drain beside it leaks.
export function pierWear(g: T.Group, pier: T.Mesh, side: number, z: number) {
  const x = pier.position.x, seed = Math.round(Math.abs(z * 37 + side * 11)), d = -side
  const r = random(seed), concrete = mortar('#8f897d'), rust = aged('#7a4a30')
  const ground = laneHeight(x, z)
  // Replace the sharp box. face() and the damage below still read the box's sizes from `parameters`.
  const { parameters } = pier.geometry as T.BoxGeometry
  const step = tier === 'low' ? .05 : .018, count = Math.ceil(3.22 / step)
  const levels = Array.from({ length: count + 1 }, (_, i) => 3.22 * i / count - pier.position.y)
  // Shallow where the drain clips, the strap and the flank damage sit on the arrises.
  const cuts = knocks(seed, d, [[.47, .53, .009], [1.27, 1.33, .009], [2.07, 2.13, .009], [2.87, 2.93, .009], [2.21, 2.29, .0045], [ground + .15, 1.8, .013]])
  const [skin, scars] = cast(levels, d, .08, .08, .09, y => cuts(y + pier.position.y), false, .0085)
  skin.deleteAttribute('color')
  pier.geometry.dispose()
  pier.geometry = Object.assign(skin, { parameters })
  const piece = (geometry: T.BufferGeometry, finish: T.Material, y = 0) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(tag(mesh, 'lane-wall-pier'))
  }
  piece(scars, broken('#cfc6b4'), pier.position.y)
  // Footing and cap stop inside the lane face, where the drain stands, and just short of the wall behind.
  const block = (ys: number[], half: number, edge: number[]) =>
    piece(cast(ys, d, .088, .078, half, y => Array(4).fill(edge[ys.indexOf(y)]), true)[0], concrete)
  block([ground - .03, ground + .112, ground + .136, ground + .15], .115, [.008, .009, .016, .03])
  block([3.14, 3.152, 3.235, 3.26], .11, [.016, .007, .009, .028])
  // The drain stands before the lane face, so the damage is on the flanks seen walking past.
  for (const way of [-1, 1]) {
    const flank = way > 0 ? '+z' : '-z', low = Math.max(.5, ground + .36) + r() * .5, long = .34 + r() * .3, face = z + way * .09
    plinth(pier, flank, -.074, .074, -pier.position.y + ground + .15, .14, seed + way, '#8a857a')
    spall(pier, flank, { u: (r() - .5) * .024, v: low + long / 2 - pier.position.y, w: .1, h: long, seed: seed + 2 + way, tint: '#8f877a' }, .009)
    for (const s of [-.02, .022])
      tag(rod(g, [x + s, low + .04, face + way * .004], [x + s + (r() - .5) * .008, low + long - .04, face + way * .004], .0055, rust, 8), 'lane-wall-pier')
    for (let y = low + .08; y < low + long - .05; y += .11)
      tag(rod(g, [x - .034, y, face + way * .006], [x + .034, y + (r() - .5) * .012, face + way * .006], .0032, rust, 6), 'lane-wall-pier')
  }
  // The cables take the flank away from the meter beside a pier.
  services(g, x, z, d, z === -4.38 ? -1 : 1, seed)
}

// A bay's return wall: an angle iron guards the arris that carts strike, with damage on the outer flank.
export function returnWear(g: T.Group, piece: T.Mesh, side: number, end: number, depth: number) {
  const { x, z } = piece.position, front = x - side * (depth - .008) / 2, outer = z + end * .031
  const rust = aged('#6b4432'), seed = Math.round(Math.abs(z * 41)) + 570
  const put = (at: [number, number, number], size: [number, number, number]) =>
    tag(box(g, at, size, rust), 'lane-wall-return')
  put([front - side * .004, .83, outer - end * .022], [.008, 1.5, .052])
  put([front + side * .022, .83, outer + end * .004], [.052, 1.496, .008])
  for (const y of [.2, .62, 1.04, 1.5])
    tag(rod(g, [front + side * .03, y, outer + end * .006], [front + side * .03, y, outer + end * .016], .009, rust, 8), 'lane-wall-return')
  const flank = end > 0 ? '+z' : '-z', wide = depth - .09, r = random(seed)
  plinth(piece, flank, -wide / 2, wide / 2, -piece.position.y + .004, .24, seed, '#9a9284')
  spall(piece, flank, { u: (r() - .5) * .08, v: .2 + r() * .4, w: wide * .55, h: .42, seed: seed + 1 }, .012)
  crack(piece, flank, [-wide * .3, 1.4 - r() * .3], [wide * .2, .75], seed + 2, .006)
}
