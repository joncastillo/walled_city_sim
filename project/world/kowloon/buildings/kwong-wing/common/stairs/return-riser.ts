import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

const columns = 34
export const courses = 5
const lipHeight = .018 // Full diameter of the half-round in entry-stair.ts.

// The front replaces the box face. Stop at the preceding tread, leaving
// the buried part of the box unpainted. All relief cuts into the step.
export function returnRiser(box: T.BoxGeometry, rise: number, step: number) {
  const { width, height, depth } = box.parameters
  const r = random(4913 + step)
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const pitch = depth / columns, course = (rise - lipHeight) / courses
  function point(across: number, down: number, recess: number) {
    positions.push(width / 2 - recess, height / 2 - lipHeight - down, across - depth / 2)
    const u = T.MathUtils.clamp(across / depth, .001, .999)
    const v = T.MathUtils.clamp(down / (rise - lipHeight), .01, .99)
    uv.push(u, 1 - (step + v) / 8)
  }

  // Close the open back of the stone lip.
  point(0, -lipHeight, 0)
  point(depth, -lipHeight, 0)
  point(depth, 0, 0)
  point(0, 0, 0)
  indices.push(0, 1, 2, 0, 2, 3)

  for (let j = 0; j < columns; j++) for (let k = 0; k < courses; k++) {
    const start = positions.length / 3
    const bed = .00008 + r() * .00028
    const chipped = r() < .045 ? Math.floor(4 * r()) : -1
    // Shared valley, rolled glaze edge and nearly flat tile face.
    for (let ring = 0; ring < 3; ring++) {
      for (let corner = 0; corner < 4; corner++) {
        const right = corner === 1 || corner === 2, bottom = corner >= 2
        const col = j + Number(right), row = k + Number(bottom)
        const perimeter = !col || col === columns || !row || row === courses
        const chip = corner === chipped ? .0016 : 0
        const inset = ring === 0 ? 0 : ring * .001 + chip
        const recess = ring === 0 ? (perimeter ? 0 : .00145) : bed + (ring === 1 ? .00034 + chip * .4 : 0)
        point(col * pitch + (right ? -inset : inset), row * course + (bottom ? -inset : inset), recess)
        if (ring) {
          const a = start + (ring - 1) * 4 + corner
          const b = corner === 3 ? a - 3 : a + 1
          indices.push(a, b, b + 4, a, b + 4, a + 4)
        }
      }
    }
    indices.push(start + 8, start + 9, start + 10, start + 8, start + 10, start + 11)
  }
  const surface = new T.BufferGeometry()
  surface.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  surface.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  return surface
}

export function returnRoughness() {
  const r = random(6391)
  const map = canvasMap(544, 768, c => {
    c.fillStyle = '#ddd'
    c.fillRect(0, 0, 544, 768)
    const h = 96 / courses
    for (let i = 0; i < 8; i++) for (let j = 0; j < columns; j++) for (let k = 0; k < courses; k++) {
      const x = 16 * j, y = 96 * i + h * k
      const glaze = Math.round(75 + 39 * r() + (k === courses - 1 ? 32 : 0))
      c.fillStyle = 'rgb(0,' + glaze + ',0)'
      c.fillRect(x + .8, y + 1, 14.4, h - 2)
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}
