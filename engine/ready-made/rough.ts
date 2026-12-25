import * as T from 'three'
import { pictureColours } from './pictures'
import type { Part } from './parts'

// The rough shape of a piece: plain boxes in the colours of what stands there. A phone shows them until the piece itself has
// arrived (blocks.ts). The piece is divided into cells, and each cell gives one box, drawn tightly round the surfaces in it.
// So a wall becomes a thin slab and a cupboard its own size, and nothing stands where she can walk.
const cell = .4, finest = cell / 2
// The cells stand a little to the side, as many walls stand on a round number.
const aside = .013
const placeOf = (at: T.Vector3) => at.toArray().map(value => Math.floor((value + aside) / cell))
// A box counts when the surfaces in it could cover at least this share of its largest side. Wires and railings do not.
const filled = .5, smallest = .015
// Boxes in a row become one if their other sides agree to 3 cm and their colours are this near.
const level = .03, alike = .06

// 'light' is what a baked light map adds, as a share of the colour. A room lit that way has few lamps of its own.
type Box = { low: number[], high: number[], area: number, colour: number[], light: number }

const empty = (): Box => ({ low: Array(3).fill(Infinity), high: Array(3).fill(-Infinity), area: 0, colour: [0, 0, 0], light: 0 })

export function roughOf(parts: Part[]): Box[] {
  const cells = new Map<string, Box>(), points = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  // The place on the picture and the place on the light map, together.
  const uvs = [new T.Vector4(), new T.Vector4(), new T.Vector4()], middle = new T.Vector3(), uv = new T.Vector4()
  const one = new T.Vector3(), two = new T.Vector3()
  for (const { still: { shape, material }, faces } of parts) {
    if (material.transparent || material.alphaTest > 0 || (material as T.MeshStandardMaterial).alphaMap) continue
    const { position, uv: places, uv1, color } = shape.attributes, order = shape.index!.array
    const paint = painter(material), glow = lightOf(material)
    const tint = material.vertexColors ? color : undefined
    type P = T.Vector3
    type Q = T.Vector4
    const add = (a: P, b: P, c: P, u: Q, v: Q, w: Q, shade: number[]) => {
      // A long triangle is halved until it fits a cell.
      const sides = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], longest = Math.max(...sides)
      if (longest > finest) {
        const [p, q, r, i, j, k] = longest === sides[0] ? [a, b, c, u, v, w]
          : longest === sides[1] ? [b, c, a, v, w, u] : [c, a, b, w, u, v]
        const half = p.clone().lerp(q, .5), at = i.clone().lerp(j, .5)
        add(p, half, r, i, at, k, shade)
        add(half, q, r, at, j, k, shade)
        return
      }
      const area = one.subVectors(b, a).cross(two.subVectors(c, a)).length() / 2
      if (!area) return
      middle.copy(a).add(b).add(c).divideScalar(3)
      // It counts for the cell its middle is in, and reaches into the cells beside it as far as it goes.
      const home = placeOf(middle), low = one.copy(a).min(b).min(c), high = two.copy(a).max(b).max(c)
      const first = placeOf(low), last = placeOf(high)
      let box: Box | undefined
      for (let x = first[0]; x <= last[0]; x++) for (let y = first[1]; y <= last[1]; y++) for (let z = first[2]; z <= last[2]; z++) {
        const at = [x, y, z], key = at.join()
        let here = cells.get(key)
        if (!here) cells.set(key, here = empty())
        if (x === home[0] && y === home[1] && z === home[2]) box = here
        for (let n = 0; n < 3; n++) {
          here.low[n] = Math.min(here.low[n], Math.max(low.getComponent(n), at[n] * cell - aside))
          here.high[n] = Math.max(here.high[n], Math.min(high.getComponent(n), (at[n] + 1) * cell - aside))
        }
      }
      if (!box) return
      const colour = paint(uv.copy(u).add(v).add(w).divideScalar(3))
      for (let n = 0; n < 3; n++) box.colour[n] += colour[n] * shade[n] * area
      box.light += glow(uv) * area
      box.area += area
    }
    for (const face of faces) {
      const shade = [1, 1, 1]
      for (let k = 0; k < 3; k++) {
        const corner = order[face * 3 + k]
        points[k].fromBufferAttribute(position, corner)
        uvs[k].set(places?.getX(corner) ?? 0, places?.getY(corner) ?? 0, uv1?.getX(corner) ?? 0, uv1?.getY(corner) ?? 0)
        if (tint && !k) for (let n = 0; n < 3; n++) shade[n] = tint.getComponent(corner, n)
      }
      add(points[0], points[1], points[2], uvs[0], uvs[1], uvs[2], shade)
    }
  }
  let boxes = [...cells.values()].filter(({ low, high, area }) => {
    const [a, b] = low.map((value, n) => high[n] - value).sort((x, y) => y - x)
    return area > smallest && area > a * b * filled
  })
  for (const box of boxes) {
    box.colour = box.colour.map(value => value / box.area)
    box.light /= box.area
  }
  for (const axis of [0, 2, 1]) boxes = joined(boxes, axis)
  return boxes
}

// Joins boxes that follow each other along one axis.
function joined(boxes: Box[], axis: number) {
  const rows = new Map<string, Box[]>(), across = [0, 1, 2].filter(n => n !== axis)
  for (const box of boxes) {
    const key = across.map(n => Math.floor((box.low[n] + box.high[n]) / 2 / cell)).join(), row = rows.get(key)
    if (row) row.push(box)
    else rows.set(key, [box])
  }
  const out: Box[] = []
  for (const row of rows.values()) {
    let last: Box | undefined
    for (const box of row.sort((a, b) => a.low[axis] - b.low[axis])) {
      const before = last
      if (before && box.low[axis] - before.high[axis] < level && Math.abs(box.light - before.light) < alike &&
        box.colour.every((value, n) => Math.abs(value - before.colour[n]) < alike) &&
        across.every(n => Math.abs(box.low[n] - before.low[n]) < level && Math.abs(box.high[n] - before.high[n]) < level)) {
        for (let n = 0; n < 3; n++) {
          before.low[n] = Math.min(before.low[n], box.low[n])
          before.high[n] = Math.max(before.high[n], box.high[n])
          before.colour[n] = (before.colour[n] * before.area + box.colour[n] * box.area) / (before.area + box.area)
        }
        before.light = (before.light * before.area + box.light * box.area) / (before.area + box.area)
        before.area += box.area
      } else out.push(last = box)
    }
  }
  return out
}

// The colour of a material at a place on its picture.
const white = [1, 1, 1]
function painter(material: T.Material) {
  const { color, map } = material as T.MeshStandardMaterial, own = color ? color.toArray() : white
  const colours = map && pictureColours(map)
  if (!map || !colours) return () => own
  if (map.matrixAutoUpdate) map.updateMatrix()
  const at = new T.Vector2()
  return (uv: T.Vector4) => {
    // This also puts it the right way up and repeats the picture.
    map.transformUv(at.set(uv.x, uv.y))
    const { size, list } = colours
    const x = Math.min(size - 1, Math.floor(at.x * size)), y = Math.min(size - 1, Math.floor(at.y * size)), from = (y * size + x) * 3
    return [own[0] * list[from], own[1] * list[from + 1], own[2] * list[from + 2]]
  }
}

// How much light the light map of a material gives at a place.
function lightOf(material: T.Material) {
  const { lightMap: map, lightMapIntensity: strength } = material as T.MeshStandardMaterial
  const colours = map && pictureColours(map, 128)
  if (!map || !colours) return () => 0
  return ({ z, w }: T.Vector4) => {
    const { size, list } = colours, row = map.flipY ? 1 - w : w
    const x = T.MathUtils.clamp(Math.floor(z * size), 0, size - 1), y = T.MathUtils.clamp(Math.floor(row * size), 0, size - 1)
    const from = (y * size + x) * 3
    return (list[from] + list[from + 1] + list[from + 2]) / 3 * strength / Math.PI
  }
}

// Eight whole numbers for each box: its corners in centimetres, and its colour and light, a byte each.
const boxNumbers = 8
export function writeBoxes(boxes: Box[]) {
  const out = new Int16Array(boxes.length * boxNumbers), shade = new T.Color()
  for (const [i, { low, high, colour, light }] of boxes.entries()) {
    const hex = shade.fromArray(colour).getHex()
    out.set([...low, ...high].map(value => Math.round(value * 100)), i * boxNumbers)
    // The light goes up to 4, in finer steps where it is dark.
    const glow = Math.round(Math.sqrt(Math.min(1, light / 4)) * 255)
    out.set([hex >> 8, (hex & 255) << 8 | glow], i * boxNumbers + 6)
  }
  return out
}
