import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { barRust } from '../../../../components/architecture/lattice-gate'

// P40 lane relief, beyond the tied screen. Dimensions in metres, +z towards the lane.
export function passageGrille(o: T.Group, random: () => number) {
  const scale = barRust(424)
  const iron = new T.MeshStandardMaterial({
    color: '#58493c', map: scale, bumpMap: scale, bumpScale: .65, roughness: .64, metalness: .36,
  })
  const binding = new T.MeshStandardMaterial({ color: '#817a6c', map: scale, roughness: .42, metalness: .55 })
  const pitch = .045, radius = .0075, z = .059
  const bends = [[.55, .014], [1.25, .012]]
  const channel = new T.MeshStandardMaterial({
    color: '#63402b', map: scale, bumpMap: scale, bumpScale: .8, roughness: .8, metalness: .2,
  })
  // A folded channel catches water and scale at the feet of the bars.
  box(o, [.77, .02, z], [.6, .008, .03], channel)
  for (const side of [-1, 1]) box(o, [.77, .035, z + side * .012], [.6, .021, .006], channel)

  for (let i = 0; i < 13; i++) {
    const x = .5 + i * pitch, direction = i % 2 ? 1 : -1
    const bar = wire(o, [
      [x, .0245, z], [x + direction * bends[0][1], bends[0][0], z], [x, .9, z],
      [x + direction * bends[1][1], bends[1][0], z], [x, 1.58, z],
    ], radius, iron)
    // TubeGeometry runs U along the tube. Put the long side of the rust sheet there instead.
    const uv = bar.geometry.attributes.uv
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, uv.getY(j) + i * .37, uv.getX(j) * 4 + i * .61)
    }
    // Close the sloping cut with the tube's own rim, including the coarser phone profile.
    const tube = bar.geometry as T.TubeGeometry
    const sides = tube.parameters.radialSegments, rim = uv.count - sides - 1
    const indices = Array.from(tube.index!.array)
    for (let j = 1; j < sides - 1; j++) indices.push(rim, rim + j + 1, rim + j)
    tube.setIndex(indices)
  }
  for (const y of [.14, .9, 1.55]) {
    const rail = z + radius + .0122
    rod(o, [.46, y, rail], [1.08, y, rail], .012, iron)
    for (const x of [.469, 1.071]) {
      box(o, [x, y, .006], [.034, .06, .008], iron)
      rod(o, [x, y, .0105], [x, y, rail - .0122], .006, iron, 8)
      for (const dy of [-.02, .02]) rod(o, [x, y + dy, .0105], [x, y + dy, .015], .0045, binding, 6)
    }
  }
  // Three turns round each repaired pair. Straight runs between the bars keep the wire off both crowns.
  for (let i = 1; i < 12; i += 2) for (const [y, bow] of bends) {
    if (random() < .5) continue
    const mid = .5 + (i + .5) * pitch, half = pitch / 2 - bow
    const points: [number, number, number][] = []
    for (let k = 0; k <= 42; k++) {
      const side = k % 14 < 7 ? 1 : -1
      const angle = (k % 7 / 6 - .5) * Math.PI
      points.push([mid + side * (half + .0105 * Math.cos(angle)), y + (k - 21) * .00045, z + side * .0105 * Math.sin(angle)])
    }
    wire(o, points, .002, binding)
  }
}
