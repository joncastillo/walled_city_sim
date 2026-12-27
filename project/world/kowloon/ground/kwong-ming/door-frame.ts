import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { mortar } from '../../../../components/architecture/wall-decay/finishes'

// The mortar that beds the frame: a ragged fillet on the stall side of the timber, thick against it and feathered
// onto the plaster of both reveals and the head. It starts above the damp course.
function bedding(g: T.Group, from: number, to: number) {
  const r = random(566), back = 1.5135, under = 2.1, gap = .0007, proud = .0045
  const points: number[] = [], shades: number[] = []
  const run = (start: number, end: number, at: (t: number, deep: number, lift: number) => T.Vector3, inward: T.Vector3) => {
    const n = Math.ceil((end - start) / .025)
    let wide = .011
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      wide = T.MathUtils.clamp(wide + (r() - .5) * .006, .006, .016)
      const t = start + (end - start) * i / n, thick = proud * (.65 + .35 * r())
      return [at(t, 0, gap + thick), at(t, wide * .45, gap + thick * .7), at(t, wide, gap)]
    })
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1]
      for (let tri of [[a, b, c], [a, c, d]]) {
        if (new T.Triangle(...tri as [T.Vector3, T.Vector3, T.Vector3]).getNormal(new T.Vector3()).dot(inward) < 0) tri = [tri[0], tri[2], tri[1]]
        const tone = .9 + .2 * r()
        for (const p of tri) { points.push(p.x, p.y, p.z); shades.push(tone, tone, tone) }
      }
    }
  }
  for (const [z, inward] of [[from, 1], [to, -1]])
    run(.34, under - gap - proud, (y, deep, lift) => new T.Vector3(back + deep, y, z + inward * lift), new T.Vector3(0, 0, inward))
  // The head's fillet starts past the frame head, which reaches further into the stall than the posts, and runs
  // between the two stops, which rise to the plaster.
  run(from + .082, to - .082, (z, deep, lift) => new T.Vector3(1.514 + deep, under - lift, z), new T.Vector3(0, -1, 0))
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap((v, i) => i % 3 ? [] : [v + points[i + 2], points[i + 1] + v]), 2))
  geometry.computeVertexNormals()
  g.add(tag(new T.Mesh(geometry, mortar()), 'lane-wall-plaster'))
}

// The repair stall's doorway: a timber frame with stops and hinge straps, and an iron nosing on the step.
export function repairFrame(g: T.Group, from: number, to: number) {
  const wood = aged('#5c4330'), iron = aged('#4d4038'), r = random(565)
  const put = (at: [number, number, number], size: [number, number, number], finish = wood) =>
    tag(box(g, at, size, finish), 'lane-wall-plaster')
  const mid = (from + to) / 2, wide = to - from
  for (const [z, inward] of [[from, 1], [to, -1]]) {
    put([1.485, 1.089, z + inward * .03], [.05, 2.022, .06])
    put([1.53, 1.089, z + inward * .07], [.03, 2.022, .022])
  }
  // Its top stays just under the plaster of the head.
  put([1.485, 2.0605, mid], [.056, .075, wide - .006])
  bedding(g, from, to)
  for (const y of [.36, 1.05, 1.74]) {
    put([1.455, y, from + .03], [.008, .11, .038], iron)
    tag(rod(g, [1.448, y - .06, from + .062], [1.448, y + .06, from + .062], .008, iron, 8), 'lane-wall-plaster')
  }
  put([1.495, .083, mid], [.04, .012, wide - .1], iron)
  for (let z = from + .12; z < to - .08; z += .16)
    tag(rod(g, [1.49, .089, z], [1.49, .095, z + r() * .004], .008, iron, 8), 'lane-wall-plaster')
}
