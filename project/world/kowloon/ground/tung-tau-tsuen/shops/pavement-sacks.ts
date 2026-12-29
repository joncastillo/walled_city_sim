import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { bag } from '../../../../../components/props/rubbish'
import { contact } from '../../../../../components/props/rubbish/contact'

const whites = ['#d9d7cf', '#c9c6bb', '#e3e0d6', '#b9ab8c', '#cbd0d2']
const films = new Map<T.Material, T.Material>()

// Keep the film maps and leave the shared rubbish materials alone.
function dustyFilm(source: T.Material) {
  let film = films.get(source)
  if (!film) {
    film = source.clone()
    film.vertexColors = true
    films.set(source, film)
  }
  return film
}

// The loaded bags flatten against the paving and each other. Compress the
// ends smoothly so the folds survive even on the broad bearing surfaces.
function press(t: number) {
  return t * t * (3 - 2 * t)
}

function fitBag(shape: T.BufferGeometry, width: number, height: number, depth: number, upper: boolean) {
  shape.computeBoundingBox()
  const bounds = shape.boundingBox!, size = bounds.getSize(new T.Vector3())
  const at = shape.attributes.position, colour = new T.BufferAttribute(new Float32Array(at.count * 3), 3)
  for (let i = 0; i < at.count; i++) {
    const u = (at.getX(i) - bounds.min.x) / size.x
    const v = (at.getY(i) - bounds.min.y) / size.y
    const w = (at.getZ(i) - bounds.min.z) / size.z
    const y = upper ? v * v * (2 - v) : press(press(v))
    const x = (u - .5) * width, z = (w - .5) * depth
    at.setXYZ(i, x, y * height, z)

    // A broken tide mark round the foot. Only the lower bags touch street dirt.
    const line = .038 + .009 * Math.sin(77 * x + 23 * z) + .005 * Math.cos(131 * z)
    const dirt = upper ? 0 : 1 - T.MathUtils.smoothstep(y * height, .003, line)
    const shade = .68 + .32 * T.MathUtils.smoothstep(y, 0, .24)
    colour.setXYZ(i, shade - dirt * .17, shade - dirt * .21, shade - dirt * .26)
  }
  shape.setAttribute('color', colour)
  shape.computeVertexNormals()
  shape.computeBoundingBox()
  shape.computeBoundingSphere()
}

// The white heaps beside the cart and at the right of city4. The packing is
// inferred. Each pair on its side supports one upright bag across the join.
// Metres, centred on the plan position, with the pavement at y = 0.
export function pavementSacks(seed: number, width: number, depth: number) {
  const g = new T.Group(), r = random(seed)
  const edges = [0, .29 + r() * .07, .64 + r() * .07, 1]
  for (let column = 0; column < 3; column++) {
    const span = width * (edges[column + 1] - edges[column])
    const centre = width * (edges[column] - .5) + span / 2
    const split = depth * (r() - .5) * .14
    const base = .16 + r() * .055
    for (let row = 0; row < 3; row++) {
      const upper = row === 2, n = column * 3 + row
      const kind = (['bag-0', 'bag-1', 'bag-2'] as const)[(column + row + seed) % 3]
      const made = bag(g, kind, whites[(n + seed) % whites.length])
      const shape = made.geometry
      if (!upper) shape.rotateZ(Math.PI * (row ? .5 : -.5))
      shape.rotateY(r() * Math.PI * 2)
      const wide = span - .003 - (upper ? .033 : 0)
      const deep = upper ? depth * (.48 + r() * .1) : depth / 2 + (row ? -split : split) - .003
      const high = upper ? .19 + r() * .105 : base
      const x = centre + (upper ? (r() - .5) * .03 : 0)
      const z = upper ? split + (r() - .5) * .065 : split / 2 + (row ? 1 : -1) * depth / 4
      fitBag(shape, wide, high, deep, upper)
      made.material = dustyFilm(made.material)
      made.position.set(x, upper ? base + .004 : .003, z)
      if (!upper) contact(g, wide, deep, .002).position.set(x, .002, z)
    }
  }
  return g
}
