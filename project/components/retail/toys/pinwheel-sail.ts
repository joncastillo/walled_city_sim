import * as T from 'three'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// A quarter of a 96 mm square. Follow the cut diagonal from the back to the front
// of the pin. Each line across the curl runs towards the same loose corner.
export function sail(sheet: number, pinAt: number, seed: number, crushed: boolean, torn: boolean) {
  const r = random(seed), steps = tier === 'low' ? 12 : 20, spans = tier === 'low' ? 6 : 10
  const reach = .048 * Math.SQRT2
  const bow = (crushed ? .020 : .029) + .003 * r()
  const lift = .002 + .006 * r(), phase = r() * Math.PI * 2
  const front: number[] = [], uv: number[] = [], index: number[] = []
  const row = spans + 1
  for (let j = 0; j <= steps; j++) {
    const s = j / steps, angle = Math.PI * s
    const turn = (1 - Math.cos(angle)) / 2
    for (let i = 0; i <= spans; i++) {
      // Leave a narrow blunt tip so the two lips never collapse onto one another.
      let t = .954 * i / spans
      if (torn && i === spans && j === steps / 2) t -= .085
      const lip = Math.sin(Math.PI * t)
      const dent = crushed ? .004 * lip * Math.exp(-70 * (s - .65) ** 2) : 0
      const curl = (bow * (1 - t) + .004 * lip) * Math.sin(angle) + .005 * turn * lip - dent
      const along = .0013 + curl
      const across = .0015 + (reach - .0015) * t
      const flutter = .00065 * lip ** 2 * Math.sin(phase + 13 * t + 4 * s)
      // Flatten the ends where the spacer and washer grip the paper.
      const z = pinAt * turn + (lift - pinAt * turn) * t ** 3 + flutter * Math.sin(angle)
      front.push((across + along) * Math.SQRT1_2, (along - across) * Math.SQRT1_2, z)
      // Interpolate in the unrolled triangle, before bending the print.
      uv.push(t + s * (1 - t), (1 + s) * (1 - t) / 2)
      if (i && j) {
        const a = (j - 1) * row + i - 1
        index.push(a, a + 1, a + row + 1, a, a + row + 1, a + row)
      }
    }
  }

  const skin = new T.BufferGeometry()
  skin.setAttribute('position', new T.Float32BufferAttribute(front, 3))
  skin.setIndex(index)
  skin.computeVertexNormals()
  const normal = skin.attributes.normal, count = normal.count
  const position = front.slice(), normals = Array.from(normal.array), maps: number[] = [], faces = index.slice()
  for (let k = 0; k < front.length; k++) {
    position.push(front[k] - normals[k] * .00027)
    normals.push(-normals[k])
  }
  for (const side of [0, 1]) for (let v = 0; v < count; v++)
    maps.push((sheet + .004 + uv[v * 2] * .992) / 4, (1 - side) * .5 + .002 + uv[v * 2 + 1] * .496)
  for (let i = 0; i < index.length; i += 3) faces.push(index[i] + count, index[i + 2] + count, index[i + 1] + count)

  // Use separate normals on the raw edge. Sample the pale border of the print
  // instead of interpolating between the two halves of the atlas.
  function edge(a: number, b: number) {
    const start = position.length / 3
    const direction = new T.Vector3().fromArray(front, b * 3).sub(new T.Vector3().fromArray(front, a * 3))
    const outward = direction.cross(new T.Vector3().fromBufferAttribute(normal, a)).normalize()
    for (const v of [a, a + count, b + count, b]) {
      position.push(position[3 * v], position[3 * v + 1], position[3 * v + 2])
      normals.push(outward.x, outward.y, outward.z)
      maps.push((sheet + .994) / 4, .502 + uv[2 * (v % count) + 1] * .496)
    }
    faces.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  for (let i = 0; i < spans; i++) {
    edge(i, i + 1)
    edge(count - 1 - i, count - 2 - i)
  }
  for (let j = 0; j < steps; j++) {
    edge((j + 1) * row, j * row)
    edge(j * row + spans, (j + 1) * row + spans)
  }
  skin.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  skin.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  skin.setAttribute('uv', new T.Float32BufferAttribute(maps, 2))
  skin.setIndex(faces)
  return skin
}
