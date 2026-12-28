import * as T from 'three'
import { fbm, smooth } from '../../../../../../../materials/lattice-noise'
import { scan } from '../../../../../../../materials/scans'

// Concentrate four short intervals either side of the pipe. The outer
// rows follow the walls, with a millimetre of clearance at the return.
function stations(length: number, pipe: number) {
  const edge = .001, reach = .056
  const points = [edge]
  function to(end: number, count: number) {
    const start = points[points.length - 1]
    for (let i = 1; i <= count; i++) points.push(start + (end - start) * i / count)
  }
  to(pipe - reach, Math.ceil((pipe - reach - edge) / .032))
  const centre = points.length - 1 + 4
  to(pipe + reach, 8)
  to(length - .012, Math.ceil((length - .012 - pipe - reach) / .032))
  points.push(length - edge)
  return { points, centre }
}

// Metres from the north-west corner. U15 describes corner losses in a
// wet room. The thin overhead coat and the repair around the feed are inferred.
export function toiletCeiling(width: number, depth: number, pipeX: number, pipeZ: number, radius: number) {
  const xs = stations(width, pipeX), zs = stations(depth, pipeZ)
  const stride = xs.points.length
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], faces: number[] = []
  for (const [j, row] of zs.points.entries()) {
    for (const [i, column] of xs.points.entries()) {
      const dx = i - xs.centre, dz = j - zs.centre
      const ring = Math.max(Math.abs(dx), Math.abs(dz))
      let x = column, z = row
      // Round the opening and turn the broken lip back towards the slab.
      // The eight chords must clear the full pipe, including at midspan.
      if (ring === 1) {
        const scale = (radius + .0006) / (Math.cos(Math.PI / 8) * Math.hypot(dx, dz))
        x = pipeX + dx * scale
        z = pipeZ + dz * scale
      }
      const edge = Math.min(x, z, width - x, depth - z)
      const distance = Math.hypot(x - pipeX, z - pipeZ)
      const wash = fbm(x, z, 3, 3, 172)
      const grit = fbm(x, z, 16, 16, 193, 2)
      const joint = 1 - smooth(0, .045, edge)
      const patch = 1 - smooth(.025, .088, distance + .038 * (grit - .5))
      const stain = 1 - smooth(.04, .24, Math.hypot(x * .8, z * .6) + .18 * (wash - .5) + .06 * (grit - .5))
      const loss = smooth(.62, .78, grit * .55 + wash * .28 + patch * .28 + joint * .09)
      const drop = .003 + .002 * wash + .001 * grit + .0014 * joint + .001 * patch - .002 * loss
      positions.push(x, ring === 1 ? -.0007 : -drop, z)
      uv.push(x / 2, z / 2)
      const tone = ring === 1 ? .23 : .94 + .12 * wash - .19 * joint - .14 * patch - .39 * loss
      colours.push(tone * (1 - .16 * stain), tone * (1 - .22 * stain), tone * (1 - .34 * stain))

      // Omit the four cells incident on the centre vertex.
      if (!i || !j || ((dx === 0 || dx === 1) && (dz === 0 || dz === 1))) continue
      const k = j * stride + i
      faces.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const plaster = new T.MeshStandardMaterial({
    ...scan('plastered_wall'), vertexColors: true, color: '#c9c4b8',
    roughness: .94, normalScale: new T.Vector2(.45, .45),
  })
  const ceiling = new T.Mesh(geometry, plaster)
  ceiling.name = '1C toilet ceiling'
  return ceiling
}
