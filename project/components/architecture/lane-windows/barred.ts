import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow } from '../opening-light'
import { brokenMargin, reveal, splinter } from './decay'
import { hewnStone, noise } from './hewn'

type At = [number, number, number]
type Ribbon = { long: number, wide: number, turn: number, curl?: number, seed: number }

// A torn hanging strip of paper or sacking, hung by its top at 'at': ragged down both edges, curling off the flat.
function ribbon(o: T.Object3D, at: At, material: T.Material, { long, wide, turn, curl = .006, seed }: Ribbon) {
  const g = new T.PlaneGeometry(wide, long, 6, 22), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const across = p.getX(i) / wide, down = .5 - p.getY(i) / long
    const ragged = 1 + (noise(down * 17, Math.sign(across) * 3, seed) - .5) * Math.abs(across) * 2.2
    const tip = down > .99 ? (noise(across * 11, seed, 2) - .5) * long * .22 : 0
    p.setXYZ(i, across * wide * ragged * (1 - .65 * down * down) + Math.sin(down * 4 + seed) * wide * .16,
      -down * long + tip, Math.sin(across * 5 + down * 7 + seed) * curl * Math.min(1, down * 3) + down * down * curl)
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(...at); m.rotation.z = turn
  o.add(m)
}

// An old board with both ends snapped to long teeth, standing on its middle.
function brokenBoard(o: T.Object3D, at: At, wide: number, long: number, thick: number, material: T.Material, r: () => number) {
  const shape = new T.Shape(), teeth = 5
  for (let i = 0; i <= teeth; i++) shape[i ? 'lineTo' : 'moveTo'](wide * (i / teeth - .5), -long / 2 + r() * r() * .05)
  for (let i = teeth; i >= 0; i--) shape.lineTo(wide * (i / teeth - .5), long / 2 - r() * r() * .09)
  const g = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv
  g.translate(0, 0, -thick / 2)
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / wide + .5 + p.getZ(i) * 9, p.getY(i) / long + .5)
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  o.add(m)
  return m
}

// Flaking paint gone to rust: brown iron, orange bloom and dark pits, the same map raising its scabs.
function rustedIron(r: () => number) {
  const map = canvasMap(128, 256, c => {
    c.fillStyle = '#3f3129'; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['rgba(118,64,32,.4)', 'rgba(22,16,13,.45)', 'rgba(144,94,54,.25)', 'rgba(86,80,74,.35)'][i % 4]
      c.beginPath(); c.ellipse(r() * 128, r() * 256, .5 + r() * r() * r() * 7, .5 + r() * r() * r() * 9, r() * 3, 0, 7); c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: .72, metalness: .25 })
}

// Lay a finish on at true size, 'across' and 'along' metres of the part to each 'tile' of the map, not stretched over it.
function trueScale(m: T.Mesh, across: number, along: number, tile = .12) {
  const uv = m.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across / tile, uv.getY(i) * along / tile * .5)
  return m
}

// Old sacking: a coarse open weave, stiff with soot.
function sacking(r: () => number) {
  const map = canvasMap(128, 256, c => {
    c.fillStyle = '#342a1e'; c.fillRect(0, 0, 128, 256)
    for (let x = 0; x < 128; x += 4) { c.fillStyle = 'rgba(12,9,6,' + (.2 + r() * .4) + ')'; c.fillRect(x, 0, 1.6, 256) }
    for (let y = 0; y < 256; y += 4) { c.fillStyle = 'rgba(122,102,72,' + (.08 + r() * .2) + ')'; c.fillRect(0, y, 128, 1.6) }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(8,6,5,.4)'; c.beginPath(); c.arc(r() * 128, r() * 256, 1 + r() * r() * 12, 0, 7); c.fill() }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 1, side: T.DoubleSide })
}

// The barred window of P13: a ragged hole broken through old plaster, boarded and hung with torn stuff behind an
// iron guard. Built facing +z for an opening w by h; the caller gives the wall's finish and a worn paint maker.
export function barredWindow(o: T.Object3D, w: number, h: number, r: () => number,
  { wall, seed, worn }: { wall: T.Material, seed: number, worn: (base: string) => T.MeshStandardMaterial }) {
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => box(o, [x, y, z], [sx, sy, sz], m)
  const bar = (a: At, b: At, radius: number, m: T.Material) => rod(o, a, b, radius, m, 8)
  const metal = (a: At, b: At, radius: number) => trueScale(bar(a, b, radius, iron), 6.3 * radius, Math.hypot(...a.map((v, i) => v - b[i])))
  const wood = worn('#2e2318'), lit = worn('#6e5f42'), paper = worn('#827c6c'), iron = rustedIron(r)
  lit.side = paper.side = T.DoubleSide
  // The left half stands open: a dim room, barely made out. Close-set timber slats, some broken, fill the right.
  roomGlow(o, w * .5 + .02, h + .01, { x: -w * .25, z: .052, seed: seed + 3, tone: [84, 70, 56], lampAt: [.3, .58] })
  const arris = reveal(o, w, h, .076, .014, seed + 9)
  // The plaster broken back round the hole, its own thickness and the brick showing.
  const before = o.children.length
  const crumb = brokenMargin(o, arris, w, h, wall, seed + 21, -.0042)
  // The margin's sheets of mortar and plaster, for what has to lie on them. They sit untransformed in o.
  const surface = o.children.slice(before).filter(part => (part as T.Mesh).geometry.type === 'BufferGeometry')
  const chip = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const m = new T.Mesh(hewnStone(sx, sy, sz, Math.floor(r() * 1000)), crumb)
    m.position.set(x, y, z); m.rotation.z = (r() - .5) * .8
    o.add(m)
  }
  // Crumbs lie on the sloping foot of the open half.
  for (let i = 0; i < 22; i++) {
    const size = .006 + r() * r() * .014, z = .058 + r() * .012
    chip(-r() * w * .44, -h / 2 - .008 + (.076 - z) * 1.25 + size * .3, z, size * 1.4, size * .8, size)
  }
  at(w * .02, 0, .03, .03, h, .02, wood); at(w / 2 - .012, 0, .04, .024, h, .03, wood)
  for (const y of [-h / 2 + .02, -h * .12, h * .24]) at(w * .2, y, .045, w * .6, .022, .016, wood).rotation.z = (r() - .5) * .08
  for (let i = 0; i < 5; i++) {
    const x = w * .08 + i * w * .085, short = i % 3 === 1 ? .28 * h : 0
    bar([x, -h / 2, .055 + r() * .012], [x + (r() - .5) * .025, h / 2 - short, .055 + r() * .012], .005 + r() * .003, wood)
  }
  for (const y of [-h * .36, h * .02, h * .37]) metal([-w * .08, y, .072], [w / 2, y + (r() - .5) * .04, .074], .0045)
  // A frame edge and a rail just show deep in the dark half.
  const deep = new T.MeshStandardMaterial({ color: '#241c14', roughness: 1 })
  at(-w * .34, 0, .056, .012, h * .96, .003, deep); at(-w * .24, h * .12, .056, w * .46, .012, .003, deep)
  // Two broad boards with snapped ends, the nearer broken off short, its torn fibres still standing.
  const plank = worn('#2a2016')
  brokenBoard(o, [w * .14, -h * .05, .07], .052, h * .86, .011, plank, r).rotation.z = .025
  brokenBoard(o, [w * .36, -h * .14, .08], .043, h * .7, .011, plank, r).rotation.z = -.02
  for (let i = 0; i < 6; i++) splinter(o, [w * .36 - .012 + r() * .03, h * .15 + r() * .012, .08], .025 + r() * .05, (r() - .5) * .45, i % 3 ? plank : lit)
  // A patch of board nailed low on the left to a lath across the open half.
  at(-w * .25, -h * .44, .07, w * .52, .02, .012, wood).rotation.z = .03
  brokenBoard(o, [-w * .34, -h * .43, .081], .078, .092, .008, worn('#4a3a28'), r).rotation.z = .08
  for (const x of [-.022, .024]) metal([-w * .34 + x, -h * .41, .083], [-w * .34 + x, -h * .41, .089], .004)
  // Torn sacking and split boards crowd the upper right, hanging at odd lengths.
  const rag = sacking(r)
  for (let i = 0; i < 9; i++) {
    const x = w * .06 + r() * w * .36, long = h * (.14 + r() * .3)
    ribbon(o, [x, h / 2 + .02 - r() * h * .08, .11 + r() * .003], i % 3 ? rag : wood, { long, wide: .032 + r() * .022, turn: (r() - .55) * .3, curl: .004, seed: seed + i })
  }
  // A slanted length of frame across the head, a faded rag knotted to it.
  bar([-w * .5, h * .53, .1], [w * .12, h * .4, .1], .014, wood)
  const cloth = worn('#3f5752')
  cloth.side = T.DoubleSide
  const knot = new T.Mesh(new T.TorusGeometry(.015, .007, 7, 12), cloth)
  knot.position.set(-w * .2, h * .467, .1); knot.rotation.set(0, Math.PI / 2, -.23, 'ZYX'); knot.scale.z = 1.5; o.add(knot)
  ribbon(o, [-w * .21, h * .467 - .008, .118], cloth, { long: .085, wide: .03, turn: -.28, seed: 4 })
  ribbon(o, [-w * .18, h * .467 - .008, .121], cloth, { long: .125, wide: .024, turn: .16, seed: 9 })
  for (const [a, b, t] of [[[-.04, .53], [.2, .2], .013], [[.04, .55], [.22, .36], .016], [[-.12, .5], [.02, .34], .008]] as const)
    bar([a[0] * w / .4, a[1] * h / 1.06, .09], [b[0] * w / .4, b[1] * h / 1.06, .08], t, wood)
  // Pale torn paper hangs in long curling strips.
  ;([[.01, .4, .29, .04, .36, paper], [.09, .23, .31, .032, .2, paper], [.12, -.05, .3, .018, .05, lit], [.05, -.19, .22, .014, -.04, lit], [-.05, .47, .1, .058, .5, paper]] as const)
    .forEach(([x, top, long, wide, turn, m], i) => ribbon(o, [x * w / .4, top * h / 1.06, .086 + i * .0012], m, { long: long * h / 1.06, wide, turn, curl: .008, seed: seed + 30 + i }))
  // A rusted iron guard stands proud of the hole, its flats riveted to the uprights and leaded into the plaster.
  const uprights = [-.31, -.04, .24].map(x => [x * w, x * w + (r() - .5) * .012])
  for (const [low, high] of uprights) metal([low, -h * .47, .128], [high, h * .43, .128], .0065)
  for (const y of [-h * .42, -h * .08, h * .27]) {
    const tilt = (r() - .5) * .025, half = (w + .09) / 2
    trueScale(at(0, y, .134, half * 2, .018, .006, iron), half * 2, .036).rotation.z = tilt
    for (const [low, high] of uprights) {
      const x = T.MathUtils.lerp(low, high, (y / h + .47) / .9)
      metal([x, y + x * tilt, .136], [x, y + x * tilt, .141], .0048)
    }
    for (const s of [-1, 1]) {
      const x = s * (half - .004), end = y + x * tilt
      metal([x, end, .134], [x, end, .008], .0045)
      chip(x, end, .03, .026, .03, .018)
    }
  }
  // Rain has carried the rust from the lowest flat down the wall.
  const stain = canvasMap(64, 256, c => {
    for (let i = 0; i < 34; i++) {
      const x = 32 + (r() - .5) * r() * 56, long = 60 + r() * r() * 190
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(92,44,18,.55)'); run.addColorStop(1, 'rgba(92,44,18,0)')
      c.fillStyle = run; c.fillRect(x, 0, 1 + r() * 4, long)
    }
  })
  const run = new T.MeshStandardMaterial({ map: stain, roughness: .85, transparent: true, depthWrite: false })
  // Each run is laid over the broken margin point by point, so it never cuts through the slope.
  const ray = new T.Raycaster(), back = new T.Vector3(0, 0, -1)
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(.05, .4, 3, 30), p = g.attributes.position
    g.translate(s * (w / 2 + .04), -h * .42 - .2, 0)
    for (let i = 0; i < p.count; i++) {
      ray.set(new T.Vector3(p.getX(i), p.getY(i), 1), back)
      const hit = ray.intersectObjects(surface, false)[0]
      p.setZ(i, Math.max(-.0042, hit ? hit.point.z : -.0042) + .0018)
    }
    g.computeVertexNormals()
    o.add(new T.Mesh(g, run))
  }
  // Two old leads cross the head, each end stapled back to the wall.
  for (const s of [-1, 1]) {
    const left: At = [-w / 2 - .15, h / 2 + .115 + s * .03, -.002], right: At = [w / 2 + .15, h / 2 - .145 + s * .04, -.002]
    wire(o, [left, [-w / 2 - .11, h / 2 + .12 + s * .03, .09], [0, h / 2 - .02 + s * .05, .16], [w / 2 + .11, h / 2 - .14 + s * .04, .09], right], .0032, '#15110e')
    for (const [x, y] of [left, right]) at(x, y, .004, .016, .022, .012, iron)
  }
}
