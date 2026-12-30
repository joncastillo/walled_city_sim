import * as T from 'three'
import { shopFinish } from '../../../materials/shop-finish'

// Metres, centred on the paving. Preview at ?start=road. The casting profile is inferred.
export const coverRadius = .34
const face = .0065
type Loop = T.Vector2[]

function circle(radius: number) {
  return Array.from({ length: 64 }, (_, i) => {
    const angle = i * Math.PI / 32
    return new T.Vector2(radius * Math.cos(angle), radius * Math.sin(angle))
  })
}

function oblong(x: number, y: number, width: number, length: number, bevel: number): Loop {
  const a = width / 2, b = length / 2
  return [[a - bevel, b], [-a + bevel, b], [-a, b - bevel], [-a, bevel - b],
    [bevel - a, -b], [a - bevel, -b], [a, bevel - b], [a, b - bevel]]
    .map(([u, v]) => new T.Vector2(x + u, y + v))
}

// Work face up in XY. Each successive contour owns the strip back to the previous one.
// The field stops at the feet of the ribs and the lips of the lifting slots.
export function coverGeometry() {
  const positions: number[] = [], colours: number[] = [], uv: number[] = []
  function vertex(p: T.Vector2, height: number, tint: T.Color) {
    positions.push(p.x, p.y, height)
    colours.push(tint.r, tint.g, tint.b)
    uv.push(.5 + p.x / .7, .5 + p.y / .7)
  }
  const iron = new T.Color('#c2b9aa'), rubbed = new T.Color('#fff5e3')
  const rust = new T.Color('#976749'), seam = new T.Color('#443931')
  function strip(a: Loop, h: number, tint: T.Color, b: Loop, k: number, end = tint) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      vertex(a[i], h, tint)
      vertex(a[j], h, tint)
      vertex(b[i], k, end)
      vertex(b[i], k, end)
      vertex(a[j], h, tint)
      vertex(b[j], k, end)
    }
  }
  function fill(edge: Loop, height: number, tint: T.Color, holes: Loop[] = []) {
    const points = edge.concat(...holes)
    for (const triangle of T.ShapeUtils.triangulateShape(edge, holes)) {
      for (const index of triangle) vertex(points[index], height, tint)
    }
  }

  const bed = circle(coverRadius), rim = circle(.335), lip = circle(.302)
  const gap = circle(.298), seat = circle(.291), lid = circle(.288), field = circle(.28)
  strip(bed, .0035, seam, rim, .006, rust)
  strip(rim, .006, iron, lip, .006, iron)
  strip(lip, .006, rubbed, gap, .0036, seam)
  strip(gap, .0036, seam, seat, .0036)
  strip(seat, .0036, seam, lid, .0075, rust)
  strip(lid, .0075, rubbed, field, face, iron)

  const holes: Loop[] = []
  function rib(x: number, y: number, length: number) {
    const foot = oblong(x, y, .026, length, .006)
    const crest = oblong(x, y, .019, length - .007, .004)
    holes.push(foot)
    strip(foot, face, iron, crest, .0095, rubbed)
    fill(crest, .0095, rubbed)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * .072, reach = Math.sqrt(.07 - x * x) * .8
    if (Math.abs(i) < 3) {
      rib(x, 0, reach * 2)
      continue
    }
    // Break the outside ribs around the two lifting keys.
    for (const side of [-1, 1]) rib(x, side * (reach + .018) / 2, reach - .018)
    const mouth = oblong(x, 0, .05, .018, .004)
    const bottom = oblong(x, 0, .044, .012, .003)
    holes.push(mouth)
    strip(mouth, face, rust, bottom, .0035, seam)
    fill(bottom, .0035, seam)
  }
  fill(field, face, iron, holes)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry.rotateX(-Math.PI / 2)
}

export function pavementCover() {
  const metal = shopFinish('castiron', .54, .42).clone()
  metal.vertexColors = true
  return new T.Mesh(coverGeometry(), metal)
}
