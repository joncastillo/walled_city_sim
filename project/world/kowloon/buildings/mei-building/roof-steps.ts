// Offcuts laid across the last concrete flights in lieu of the tiled stair finish: thick boards screwed down, their
// front edges rounded pale by feet, ends sawn at odd lengths, one or two patched with tin. All of it is inferred.
import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { paintedMap } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { inner, stair } from './plan'
import { riser } from './stair-risers'

let worn: T.MeshStandardMaterial | undefined, joint: T.Material | undefined, head: T.Material | undefined
let tin: T.Material | undefined

// Everything added here is lit live: the plank boxes alone belong to the floor's baked light.
function lay(g: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number, turn = 0) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(x, y, z)
  mesh.rotation.y = turn
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = mesh.castShadow = true
  g.add(mesh)
  return mesh
}

// The front edge of a board: a half round along z, its timber bleached and polished where soles catch it.
function nose(long: number) {
  if (!worn) {
    worn = reclaimed(0).clone()
    worn.color.set('#fff0d0')
    worn.roughness = .55
    worn.name = 'worn timber edge'
  }
  const shape = new T.CylinderGeometry(.013, .013, long, 9, 8), at = shape.attributes.position
  // Dished in the middle, where most feet land, with a few bites out of it.
  for (let i = 0; i < at.count; i++) {
    const v = at.getY(i) / long + .5, x = at.getX(i)
    const dish = Math.sin(Math.PI * v) * .0035 + Math.max(0, Math.sin(v * 41 + long * 90) - .8) * .012
    if (Math.abs(x) > .001) at.setX(i, x * (1 - dish / .013))
  }
  // The grain runs along the edge, at the scan's own scale.
  const uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getY(i) / long + .5) * long / 1.8, uv.getX(i) * .045)
  shape.computeVertexNormals()
  return shape.rotateX(Math.PI / 2)
}

function step(g: T.Group, i: number, x: number, z: number, h: number, wide: number, front: 1 | -1, ends: boolean) {
  const t = stair.tread, r = random(i * 71 + 5)
  joint ??= new T.MeshStandardMaterial({ color: '#160f09', roughness: 1 })
  head ??= new T.MeshStandardMaterial({ color: '#57493d', roughness: .5, metalness: .7 })
  const top = h + .018, edge = x + front * (t - .007) / 2
  const lip = nose(wide - .012)
  lay(g, lip, worn!, edge, top - .0128, z)
  // Two or three boards to a tread: the dark joints between them, not quite straight.
  const boards = i % 3 === 0 ? 2 : 3
  for (let k = 1; k < boards; k++) {
    const off = -(t - .02) / 2 + k * (t - .02) / boards + (r() - .5) * .014
    lay(g, new T.BoxGeometry(.0045, .0016, wide - .006), joint, x + off, top + .0003, z, (r() - .5) * .016)
  }
  // Screws and nails in two rows over the bearers, some sunk in a rust stain.
  for (const side of [-1, 1]) for (let k = 0; k < boards; k++) {
    const px = x - (t - .02) / 2 + (k + .5) * (t - .02) / boards + (r() - .5) * .02
    lay(g, new T.CylinderGeometry(.0062, .007, .0028, 8), head, px, top + .0012, z + side * (wide / 2 - .075 + (r() - .5) * .025))
  }
  // Sawn ends stand out past the step at the open side, no two alike.
  const open = i < 8 ? 1 : -1
  for (let k = 0; ends && k < boards; k++) {
    const w = (t - .02) / boards, out = .006 + r() * .032
    const px = x - (t - .02) / 2 + (k + .5) * w
    lay(g, new T.BoxGeometry(w - .006, .017, out), reclaimed(i + k + 1), px, h + .0088, z + open * (wide / 2 + out / 2))
  }
  // Where a board has split, a flattened kerosene tin is nailed over it.
  if (i % 6 === 2) {
    tin ??= new T.MeshStandardMaterial({ map: paintedMap('iron', 'color'), color: '#e4e8da', roughness: .5, metalness: .12 })
    const long = .2 + r() * .14, deep = t * .62, at = z + (r() - .5) * .2
    lay(g, new T.BoxGeometry(deep, .0022, long), tin, x - front * .03, top + .0012, at, (r() - .5) * .12)
    for (const a of [-1, 1]) for (const b of [-1, 1])
      lay(g, new T.CylinderGeometry(.0048, .0055, .003, 7), head, x - front * .03 + a * (deep / 2 - .016), top + .0032, at + b * (long / 2 - .018))
  }
}

// The treads of the last flights. `timber` is for the flights that are all carpentry (roofStepTimber): no concrete
// face shows under them, and no board end stands out where a rail post passes.
export function plankSteps(g: T.Group, y: number, rise: number, lastHalf = false, timber = false) {
  const t = stair.tread
  for (let i = lastHalf ? 8 : 0; i < 16; i++) {
    const x = i < 8 ? stair.entry - (i + .5) * t : stair.turn + (i - 7.5) * t
    const z = stair.mid + (i < 8 ? -.59 : .53), h = y + (i + 1) * rise, wide = i < 8 ? .78 : .92
    box(g, [x, h + .009, z], [t - .007, .018, wide], reclaimed(i))
    for (const side of [-1, 1]) rod(g, [x, h + .018, z + side * .32], [x, h + .021, z + side * .32], .009, '#4d382d', 6)
    step(g, i, x, z, h, wide, i < 8 ? 1 : -1, !(timber && (i === 9 || i === 12)))
    if (timber) continue
    // The concrete face below, across the whole width of the flight.
    const [north, south] = i < 8 ? [inner.north + .004, stair.mid - .05] : [stair.mid + .05, stair.south - .004]
    const face = i < 8 ? stair.entry - i * t : stair.turn + (i - 8) * t
    riser(g, i, face, h, rise, (north + south) / 2, south - north, i < 8 ? 1 : -1)
  }
}

// The stair up to the roof is carpentry the tenants put up themselves: cut strings, set-back riser boards, a boarded
// half landing and posts for the rail. The treads are plankSteps above. Inferred; no photo shows it.
// y is the floor the two flights start from, rise one step. Metres. All of it is outside the baked light.
export function roofStepTimber(g: T.Group, y: number, rise: number) {
  const from = g.children.length, t = stair.tread, r = random(1010), iron = aged('#4a342a')
  const half = y + rise * 8
  const flights = [
    { foot: stair.entry, way: -1, base: y, sides: [inner.north + .065, stair.mid - .25] },
    { foot: stair.turn, way: 1, base: half, sides: [stair.mid + .125, stair.south - .055] },
  ]
  for (const { foot, way, base, sides: [near, far] } of flights) {
    // A board string cut to the steps, its underside following the slope.
    const slope = rise / t, deep = .17
    const shape = new T.Shape()
    shape.moveTo(0, 0)
    for (let i = 0; i < 8; i++) {
      shape.lineTo(i * t, (i + 1) * rise - .002)
      shape.lineTo((i + 1) * t, (i + 1) * rise - .002)
    }
    shape.lineTo(8 * t, 8 * rise - deep)
    shape.lineTo(deep / slope, 0)
    for (const [k, z] of [near, far].entries()) {
      const geometry = new T.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false }).translate(0, 0, -.0225)
      const string = new T.Mesh(geometry, reclaimed(3 - k * 2))
      string.position.set(foot, base, z)
      string.scale.x = way
      if (way < 0) string.material = mirrored(3 - k * 2)
      g.add(string)
    }
    const width = far - near - .047
    for (let i = 0; i < 8; i++) {
      const x = foot + way * (i * t + .026), low = base + i * rise + .03 + r() * .012, high = base + (i + 1) * rise - .002
      box(g, [x, (low + high) / 2, (near + far) / 2], [.016, high - low, width], reclaimed(i + 1))
      for (const z of [near + .045, far - .045])
        rod(g, [x - way * .0085, high - .03, z], [x - way * .012, high - .03, z], .006, iron, 6)
    }
  }
  // Feet have scoured the varnish grey down the middle of each tread and tracked roof grit on to it.
  const scoured = new T.MeshStandardMaterial({ map: scuffs(), transparent: true, depthWrite: false, roughness: .95,
    polygonOffset: true, polygonOffsetFactor: -2 })
  const patch = new T.PlaneGeometry(t - .03, .52).rotateX(-Math.PI / 2)
  for (const [k, { foot, way, base, sides }] of flights.entries())
    for (let i = 0; i < 8; i++) {
      const wear = new T.Mesh(patch, scoured)
      wear.position.set(foot + way * (i + .5) * t, base + (i + 1) * rise + .0192, (sides[0] + sides[1]) / 2 + (r() - .5) * .14)
      wear.rotation.y = (i + k) % 2 ? Math.PI : 0
      g.add(wear)
    }
  // Boards across the half landing on two bearers.
  const wide = stair.turn - stair.west - .004, deep = stair.south - inner.north - .006, z = (inner.north + stair.south) / 2
  for (let i = 0; i < 5; i++) {
    const x = stair.west + .002 + (i + .5) * wide / 5
    box(g, [x, half - .016, z], [wide / 5 - .006, .03, deep - (i % 2) * .008], reclaimed(i))
    for (const at of [inner.north + .1, stair.south - .1]) rod(g, [x, half - .001, at], [x, half + .002, at], .008, iron, 6)
  }
  for (const x of [stair.west + .06, stair.turn - .06]) box(g, [x, half - .082, z], [.075, .1, deep - .012], reclaimed(3))
  // Posts carry the rail, each cleated back to the inner string.
  const [first, second] = flights
  for (const [{ foot, way, base }, z, string] of [[first, stair.mid - .09, first.sides[1]], [second, stair.mid + .094, second.sides[0]]] as const)
    for (const i of [1, 4]) {
      const x = foot + way * (i + .5) * t, step = base + (i + 1) * rise
      const rail = base + .9 + (i + .5) * rise - .025
      box(g, [x, (step - .14 + rail) / 2, z], [.045, rail - step + .14, .045], reclaimed(i))
      const gap = z - string
      box(g, [x, step - .07, string + gap / 2], [.035, .05, Math.abs(gap) - .03], reclaimed(2))
    }
  for (const part of g.children.slice(from)) part.traverse(o => { o.userData.excludeFromBake = true })
}

// A string mirrored by its scale shows its faces inside out unless both sides are drawn.
const flipped = new Map<number, T.MeshStandardMaterial>()
function mirrored(variant: number) {
  let made = flipped.get(variant % 4)
  if (!made) {
    made = reclaimed(variant).clone()
    made.side = T.DoubleSide
    flipped.set(variant % 4, made)
  }
  return made
}

let scuffed: T.CanvasTexture | undefined
function scuffs() {
  if (scuffed) return scuffed
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const c = canvas.getContext('2d')!, r = random(77)
  for (let i = 0; i < 1500; i++) {
    // Thickest toward the nosing and the middle.
    const x = 64 + (r() * 2 - 1) * 60, y = 128 + (r() + r() - 1) * 120, long = 2 + r() * 12
    const fade = Math.max(0, 1 - Math.hypot((x - 64) / 64, (y - 128) / 128))
    c.strokeStyle = i % 3 ? `rgba(150,132,104,${fade * .13})` : `rgba(32,24,16,${fade * .45})`
    c.lineWidth = .6 + r() * 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + long, y + (r() - .5) * 3)
    c.stroke()
  }
  scuffed = new T.CanvasTexture(canvas)
  scuffed.colorSpace = T.SRGBColorSpace
  return scuffed
}
