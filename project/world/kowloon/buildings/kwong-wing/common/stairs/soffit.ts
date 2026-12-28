import * as T from 'three'
import { lot, stair } from '../../plan'

export const stepDepth = .2
type Point = [x: number, y: number, z: number, tone: number]

// Look up from the entrance flight or across the well from wingHall1.
// Work uphill in metres, from the wall towards the open side on both runs.
export function firstFloorSoffits(group: T.Group, floor: number, height: number, cement: T.MeshStandardMaterial) {
  cement.vertexColors = true
  const rise = height / 16
  for (const back of [false, true]) {
    const direction = back ? -1 : 1
    const start = back ? stair.turn : stair.landing
    const wall = back ? lot.south - .002 : stair.inner + .062
    const edge = stair.divide - direction * .052
    const width = Math.abs(edge - wall)
    const low = floor + (back ? height / 2 : 0)
    const positions: number[] = [], colours: number[] = [], uv: number[] = []

    function quad(a: Point, b: Point, c: Point, d: Point) {
      for (const [x, y, z, tone] of [a, b, c, a, c, d]) {
        positions.push(start + direction * x, low + y, wall + direction * z)
        colours.push(tone, tone, tone)
        if (a[0] === c[0]) uv.push(z, y)
        else uv.push(x, z + y)
      }
    }

    // The broken arris and darker wall margin are inferred. Cut the chips
    // into the profile so they change the outline in grazing views.
    const chips = back ? [.31, .89, 1.64] : [.56, 1.21, 1.87]
    function section(x: number): Point[] {
      const y = x * rise / stair.tread - .22
      const grain = Math.sin(397 * x + direction) * Math.cos(93 * x)
      const loss = Math.max(...chips.map(at => Math.max(0, 1 - Math.abs(x - at) / .043)))
      const cut = .004 + grain * .001 + loss * (.009 + .003 * grain)
      const stain = .71 + .08 * grain + .09 * Math.sin(11 * x + direction)
      return [
        [x, y, 0, stain * .74],
        [x, y, .026, stain],
        [x, y, .105 + .023 * grain, .97],
        [x, y, width - .042, 1],
        [x, y, width - cut, .96 - .23 * loss],
        [x, y + cut * .34, width - cut * .31, 1 - .31 * loss],
        [x, y + cut, width, .97 - .19 * loss],
      ]
    }

    // The boxes own their bottom faces and the vertical step between them.
    // Only the two cheeks and the sloping underside are exposed here.
    const divisions = 16
    let left = section(0)
    for (let i = 0; i < 8; i++) {
      const seat = (i + 1) * rise - stepDepth
      for (let j = 1; j <= divisions; j++) {
        const right = section((i + j / divisions) * stair.tread)
        for (let k = 1; k < left.length; k++) {
          quad(left[k - 1], right[k - 1], right[k], left[k])
        }
        const top = ([x, , z]: Point): Point => [x, seat, z, .79]
        const a = left[left.length - 1], b = right[right.length - 1]
        quad(a, b, top(b), top(a))
        quad(right[0], left[0], top(left[0]), top(right[0]))
        left = right
      }
    }

    // Close only the strips below the adjoining slabs. The half landing
    // is 180 mm deep and the floor slab is 200 mm deep.
    for (const high of [false, true]) {
      const row = section(high ? 8 * stair.tread : 0)
      const limit = high ? 8 * rise - stepDepth : -(back ? .18 : stepDepth)
      const end = ([x, , z]: Point): Point => [x, limit, z, .73]
      if (high) row.reverse()
      for (let k = 1; k < row.length; k++) {
        const a = row[k - 1], b = row[k]
        quad(a, b, end(b), end(a))
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, cement)
    mesh.name = (back ? 'Return' : 'Ascending') + ' stair soffit'
    group.add(mesh)
  }
}
