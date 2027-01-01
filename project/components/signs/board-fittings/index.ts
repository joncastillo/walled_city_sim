import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// The ironwork and cloth among a wall of hung name boards: the angle irons that carry them, the hooded lamp over a
// shop's board, awnings rolled up under them and slack wires. All are built in the frame of a wall that faces -z, in
// metres, at the places given by the caller. After the 1987 road front (public/references/study-5.jpg); sections,
// fixings and colours are inferred.
const rust = '#6b4128'
const sheet = new T.MeshStandardMaterial({ color: '#6e726c', roughness: .55, metalness: .45 })

// Two welded angle irons run across at height ys, each on strutted arms back to the wall at z = wall.
export function carryingRails(g: T.Object3D, west: number, east: number, ys: number[], z: number, wall: number, seed: number) {
  const iron = aged('#5c4636'), r = random(seed), long = east - west
  for (const [n, y] of ys.entries()) {
    // The two flanges of the angle: one upright, one flat behind its top edge.
    box(g, [west + long / 2, y, z], [long, .042, .006], iron)
    box(g, [west + long / 2, y + .024, z + .016], [long - .004, .006, .038], iron)
    for (let x = west + .08; x < east; x += .21 + r() * .12) box(g, [x, y - .002, z - .006], [.012, .012, .006], rust)
    for (const x of [west + .15 + n * .06, west + long * (.48 + n * .08), east - .07 - n * .05]) {
      rod(g, [x, y, z + .034], [x, y, wall - .008], .013, iron, 6)
      rod(g, [x, y - .3, wall - .008], [x, y - .012, z + .2], .008, iron, 6)
      box(g, [x, y - .15, wall - .006], [.075, .38, .012], iron)
    }
  }
}

// A folded tin hood with its tube under it, the tube bare, over a board `wide` across. Origin: middle of the hood's back.
export function lampHood(wide: number) {
  const g = new T.Group(), tin = sheet, iron = aged('#565349')
  box(g, [0, 0, -.05], [wide, .012, .1], tin)
  box(g, [0, -.024, -.103], [wide, .056, .006], tin)
  box(g, [0, -.024, -.004], [wide - .006, .044, .006], tin)
  for (const s of [-1, 1]) {
    box(g, [s * (wide / 2 + .004), -.022, -.052], [.006, .052, .112], tin)
    rod(g, [s * (wide / 2 - .05), -.028, -.052], [s * (wide / 2 - .11), -.028, -.052], .02, '#4a4a42', 8)
  }
  rod(g, [-wide / 2 + .11, -.028, -.052], [wide / 2 - .11, -.028, -.052], .014, '#dfe3d8', 8)
  // Screw heads and the streaks under them, along the front lip.
  for (let x = -wide / 2 + .06; x < wide / 2; x += .22) {
    rod(g, [x, -.012, -.106], [x, -.012, -.11], .006, iron, 6)
    box(g, [x, -.033, -.107], [.008, .028, .001], rust)
  }
  return g
}

const canvas: Record<string, T.Material> = {}
// Weathered awning canvas: faded along the folds, sooted, with drips down from the top.
function cloth(base: string) {
  return canvas[base] ??= new T.MeshStandardMaterial({ roughness: .94, side: T.DoubleSide, map: canvasMap(256, 128, c => {
    const r = random(base.charCodeAt(1) * 31 + base.charCodeAt(3))
    c.fillStyle = base
    c.fillRect(0, 0, 256, 128)
    for (let x = 0; x < 256; x += 18 + r() * 14) {
      const fold = c.createLinearGradient(x, 0, x + 16, 0)
      fold.addColorStop(0, '#00000000')
      fold.addColorStop(.5, r() < .5 ? '#00000055' : '#d8ceb022')
      fold.addColorStop(1, '#00000000')
      c.fillStyle = fold
      c.fillRect(x, 0, 16, 128)
    }
    for (let k = 0; k < 90; k++) {
      c.fillStyle = k % 3 ? '#14100c30' : '#b7a98a26'
      c.fillRect(r() * 256, r() * r() * 128, 1 + r() * 4, 6 + r() * 40)
    }
    // Worn fold at the hem, with dirt caught in the turned edge.
    for (let x = 0; x < 256; x++) {
      c.fillStyle = '#17141066'
      c.fillRect(x, 120 + r(), 1, 6)
      c.fillStyle = '#decda766'
      c.fillRect(x, 125 + r(), 1, 1 + r())
    }
    for (let i = 0; i < 3300; i++) {
      c.fillStyle = i % 2 ? '#0f0b092b' : '#d3c4ab12'
      c.fillRect(r() * 256, r() * 128, 1 + r() * 2, 1)
    }
  }) })
}

// Cord lay and the exposed layers at the spindle ends are inferred.
const cord = new T.MeshStandardMaterial({
  roughness: .92,
  map: canvasMap(256, 24, c => {
    const r = random(92)
    c.fillStyle = '#887354'
    c.fillRect(0, 0, 256, 24)
    for (let x = -16; x < 256; x += 4) {
      c.fillStyle = r() < .5 ? '#453324aa' : '#41322588'
      for (let y = 0; y < 24; y++) c.fillRect(x + y / 2, y, 1 + r(), 1)
    }
  }),
})

const sides = 32, core = .011
function radius(u: number, across: number, seed: number) {
  const slack = Math.cos(u * Math.PI * 3) ** 2
  return .06 * (1 + slack * (.19 + .04 * Math.sin(u * 37 + seed + across * 90)))
}

// Recess the grooves between turns. Match the outer ring to the roll
// and leave the bore open for the spindle.
function rollEnd(side: number, seed: number) {
  const steps = 24
  const end = new T.RingGeometry(core, .06, sides, steps)
  const p = end.attributes.position, uv = end.attributes.uv
  const colors = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  end.setAttribute('color', colors)
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / (sides + 1)), t = row / steps
    const angle = (i % (sides + 1)) * Math.PI * 2 / sides
    const a = Math.cos(angle), b = Math.sin(angle)
    const outer = radius((1 + side) / 2, .06 * b, seed)
    const ripple = Math.sin(3 * angle + seed + row * .45)
    const r = core + (outer - core) * t + .0007 * ripple * Math.sin(Math.PI * t)
    const recess = row % 2 ? .0022 + .0005 * ripple : .001 * (1 - t)
    const shade = row % 2 ? .32 : 1.15 + ripple * .12
    colors.setXYZ(i, shade, shade, shade)
    p.setXYZ(i, a * r, b * r, -recess)
    uv.setXY(i, .5 + a * r * 3, .5 + b * r * 5)
  }
  end.computeVertexNormals()
  return end
}

// The ends of a roll can lie over different shop fronts. Give each bracket its own fixing depth.
export function rolledAwning(
  west: number, east: number, y: number, z: number, wall: number | ((x: number) => number), color: string, seed: number,
) {
  const g = new T.Group(), long = east - west, iron = aged('#565349'), mat = cloth(color)
  const mid = (west + east) / 2
  // Put a ring of vertices under each binding. The cloth swells in the spaces between.
  const roll = new T.CylinderGeometry(.06, .06, long, sides, 36, true)
  const p = roll.attributes.position, tex = roll.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const u = .5 - p.getY(i) / long
    const scale = radius(u, p.getX(i), seed) / .06
    // Carry the folds across the roll and reserve the painted hem for the skirt.
    tex.setXY(i, u, .06 + tex.getX(i) * .84)
    p.setX(i, p.getX(i) * scale)
    p.setZ(i, p.getZ(i) * scale)
  }
  roll.computeVertexNormals()
  const body = new T.Mesh(roll, mat)
  body.rotation.z = Math.PI / 2
  body.position.set(mid, y, z)
  g.add(body)
  for (const x of [west + long / 6, mid, east - long / 6]) {
    const tie = new T.Mesh(new T.TorusGeometry(.0647, .0045, 8, sides), cord)
    tie.rotation.y = Math.PI / 2
    tie.position.set(x, y, z)
    g.add(tie)
  }

  // Canvas unrolls down the wall side of the bindings and curls forward at the sewn hem.
  const skirt = new T.PlaneGeometry(long - .012, 1, 36, 8)
  const q = skirt.attributes.position, uv = skirt.attributes.uv
  for (let i = 0; i < q.count; i++) {
    const u = uv.getX(i), down = 1 - uv.getY(i)
    const slack = Math.cos(3 * Math.PI * u) ** 2
    const fold = Math.sin(35 * u + seed) + .4 * Math.sin(51 * u - seed)
    const drop = .158 + .035 * slack + .009 * fold
    q.setY(i, -down * drop)
    q.setZ(i, .075 + down * down * (.018 * fold - .042) - .009 * down ** 8)
  }
  skirt.computeVertexNormals()
  const flap = new T.Mesh(skirt, mat)
  flap.position.set(mid, y, z)
  g.add(flap)

  const edges = mat.clone()
  edges.vertexColors = true
  for (const side of [-1, 1]) {
    const end = side < 0 ? west : east, x = end + side * .02
    const face = typeof wall === 'number' ? wall : wall(x)
    const back = face - .016
    box(g, [x, y - .12, face - .008], [.05, .32, .012], iron)
    const tip = z - .015
    box(g, [x, y, (tip + back) / 2], [.018, .025, back - tip], iron)
    rod(g, [x, y - .25, back - .002], [x, y - .021, z + .18], .008, iron, 6)
    const layers = new T.Mesh(rollEnd(side, seed), edges)
    layers.rotation.y = side * Math.PI / 2
    layers.position.set(end, y, z)
    g.add(layers)
    rod(g, [end - side * .003, y, z], [end + side * .01, y, z], core - .0002, iron, sides)
  }
  return g
}

// A slack supply wire through the given points.
export const slackWire = (g: T.Object3D, points: [number, number, number][], thick = .006) => wire(g, points, thick, '#1b1b18')
