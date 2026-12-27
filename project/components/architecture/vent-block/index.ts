// A screen of precast ventilation blocks as laid in a stair well: separate blocks, each a square frame round a
// diagonal web cast with it, bedded in mortar that stands back from their faces. No two edges are alike: the arrises
// are rounded, nibbled and here and there knocked off. It faces +x, its back at x 0, standing on y 0, centred on z 0.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { paintedMap } from '../../../materials/painted'
import { weathered } from '../b1-parts/weather'

export const VENT_CELL = .19
const joint = .01, side = VENT_CELL - joint, rim = .024, hole = side - 2 * rim, arris = .0028

// Cement gone grey-brown: paler and darker casts, blow holes, black mould in blotches and soot lying on the ledges.
const cast = `
  float broad = wFbm(wearAt * 6.), grain = wNoise(wearAt * 310.);
  float blow = smoothstep(.77, .86, wNoise(wearAt * 150.) * .8 + wNoise(wearAt * 57.) * .2);
  float mould = smoothstep(.55, .68, wFbm(wearAt * vec3(9., 5., 9.) + 17.) + (wNoise(wearAt * 75.) - .5) * .14);
  float ledge = smoothstep(.55, .9, wearUp.y);
  diffuseColor.rgb *= (.66 + .7 * broad) * (.84 + .32 * grain);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.34, .37, .27), mould * .8);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .062, .045) * (.6 + .8 * grain), ledge * smoothstep(.2, .65, broad));
  diffuseColor.rgb *= 1. - .38 * blow;
  wearBump = .0011 * grain + .0022 * wFbm(wearAt * 70.) - .0017 * blow;
  wearRough = .96;
`

let finishes: { block: T.Material, mortar: T.Material } | undefined
function materials() {
  if (finishes) return finishes
  const made = (color: string, key: string) => weathered(new T.MeshStandardMaterial({ map: paintedMap('barecement', 'color'),
    normalMap: paintedMap('barecement', 'normal'), color, roughness: .95 }), key, cast)
  return finishes = { block: made('#a7a294', 'ventblock'), mortar: made('#7d776a', 'ventmortar') }
}

type Point = [number, number]
// The outline of a polygon broken into short lengths, each point pushed into the material by the wear on it.
// 'into' is +1 when the material lies to the left of the direction of travel.
function ragged(corners: Point[], into: 1 | -1, r: () => number) {
  const step = lightGraphics ? .06 : .022, out: T.Vector2[] = []
  for (const [i, [ax, ay]] of corners.entries()) {
    const [bx, by] = corners[(i + 1) % corners.length], dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy)
    const parts = Math.max(1, Math.round(long / step)), nx = -dy / long * into, ny = dx / long * into
    for (let k = 0; k < parts; k++) {
      const t = k / parts
      // A corner moves along the diagonal, so it rounds off without crossing its neighbours.
      const nibble = r() * .001 + (r() > .94 ? .0018 + r() * .0032 : 0)
      const [px, py] = corners[(i + corners.length - 1) % corners.length]
      const before = Math.hypot(ax - px, ay - py)
      const mx = k ? nx : nx - (ay - py) / before * into, my = k ? ny : ny + (ax - px) / before * into
      out.push(new T.Vector2(ax + dx * t + mx * nibble, ay + dy * t + my * nibble))
    }
  }
  return out
}

/** A cast piece between x = back and x = front, its outline drawn in (across, up). */
function slab(outline: Point[], holes: Point[][], back: number, front: number, r: () => number) {
  const shape = new T.Shape(ragged(outline, 1, r))
  shape.holes = holes.map(points => new T.Path(ragged(points, -1, r)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: front - back - arris * 2, bevelEnabled: true,
    bevelThickness: arris, bevelSize: arris, bevelOffset: -arris, bevelSegments: 1, curveSegments: 1 })
  geometry.translate(0, 0, back + arris)
  // Turned to face +x: across runs toward -z.
  return geometry.rotateY(Math.PI / 2)
}

const square = (half: number): Point[] => [[-half, -half], [half, -half], [half, half], [-half, half]]
// A bar of the web, along the diagonal that rises or falls, from 'from' to 'to' measured from the block's middle.
function bar(rising: 1 | -1, from: number, to: number): Point[] {
  const c = Math.SQRT1_2, at = (along: number, off: number): Point => [along * c - off * rising * c, along * rising * c + off * c]
  return [at(from, -.008), at(to, -.008), at(to, .008), at(from, .008)]
}

/** across x up blocks; 'broken' picks the blocks that have lost one bar of their web. */
export function ventScreen(across: number, up: number, seed: number, broken: (i: number, j: number) => boolean) {
  const r = random(4021 + seed * 97), wide = across * VENT_CELL, high = up * VENT_CELL
  const blocks: T.BufferGeometry[] = [], bed: T.BufferGeometry[] = [], reach = .112
  for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) {
    const z = -wide / 2 + (i + .5) * VENT_CELL, y = (j + .5) * VENT_CELL
    // Laid by hand: each sits a millimetre or two proud or shy of its neighbours.
    const set = (r() - .5) * .004
    const pieces = [slab(square(side / 2), [square(hole / 2)], .006 + set, .051 + set, r),
      // The two bars differ in depth, so their faces never share a plane where they cross.
      slab(bar(-1, -reach, reach), [], .0095 + set, .0255 + set, r)]
    if (broken(i, j)) for (const [from, to] of [[-reach, -.062], [.07, reach]]) pieces.push(slab(bar(1, from, to), [], .008 + set, .027 + set, r))
    else pieces.push(slab(bar(1, -reach, reach), [], .008 + set, .027 + set, r))
    for (const piece of pieces) {
      // Each block takes its own part of the cement picture, at true scale.
      const uv = piece.attributes.uv, du = r(), dv = r()
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 1.1 + du, uv.getY(k) / 1.1 + dv)
      blocks.push(piece.translate(0, y, z))
    }
  }
  const mortar = (x: number, deep: number, tall: number, long: number, y: number, z: number) => {
    const box = new T.BoxGeometry(deep, tall, long).translate(x, y, z)
    bed.push(box.toNonIndexed())
    box.dispose()
  }
  // Uprights stand proud of the courses and each course stops inside them, so that no two faces share a plane.
  for (let i = 0; i <= across; i++) mortar(.0243, .0375, high + .012, .016, high / 2, -wide / 2 + i * VENT_CELL)
  for (let j = 0; j <= up; j++) mortar(.0238, .0345, .016, wide + .012, j * VENT_CELL, 0)

  const { block, mortar: joints } = materials(), screen = new T.Group()
  for (const [parts, material] of [[blocks, block], [bed, joints]] as const) {
    screen.add(new T.Mesh(mergeGeometries(parts), material))
    for (const part of parts) part.dispose()
  }
  return screen
}

/** The cast sill under a screen: 9 cm deep and 4 cm thick, its top at y 0 and its front edge knocked about. */
export function ventSill(long: number, seed: number) {
  const r = random(771 + seed * 31), half = long / 2
  // Drawn in plan as (along, out), then laid flat.
  const shape = new T.Shape(ragged([[-half, 0], [half, 0], [half, .09], [-half, .09]], 1, r))
  const geometry = new T.ExtrudeGeometry(shape, { depth: .04 - arris * 2, bevelEnabled: true, bevelThickness: arris,
    bevelSize: arris, bevelOffset: -arris, bevelSegments: 1 })
  geometry.translate(0, 0, arris - .04).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2)
  return new T.Mesh(geometry, materials().block)
}
