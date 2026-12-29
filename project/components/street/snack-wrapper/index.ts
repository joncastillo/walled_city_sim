import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import url from './snack-wrapper.webp?url'

// Profile in millimetres. Sample the narrow pressed ribs more closely than the middle.
const end = [71, 74, 75, 76, 78, 79, 80, 84]
const columns = [...end.map(x => -x).reverse(), ...Array.from({ length: 21 }, (_, i) => (i - 10) * 6.7), ...end]
const rows = 20
const ridge = (distance: number, width: number) => Math.max(0, 1 - Math.abs(distance) / width)

function crushedFilm() {
  const shape = new T.BufferGeometry()
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const vertex = (x: number, y: number, z: number, u: number, v: number, dirt: number) => {
    positions.push(x * .001, y * .001, z * .001)
    uv.push(u, v)
    colors.push(1 - dirt, 1 - dirt * 1.12, 1 - dirt * 1.3)
    return positions.length / 3 - 1
  }

  // Both skins meet along a single perimeter. Lift the bent corner with its underside.
  const front: number[] = [], back: number[] = []
  for (let j = 0; j <= rows; j++) {
    const v = j / rows, t = 2 * v - 1
    for (const x of columns) {
      const u = .5 + x / 168, edge = Math.abs(x) === 84
      const middle = Math.max(0, Math.min(1, (74 - Math.abs(x)) / 12))
      const curl = Math.max(0, (x - 57) / 27 + t - 1)
      const bite = edge ? (j % 2 ? 1 : 0) + (x < 0 && j === 6 ? 3 : 0) : 0
      const px = x - Math.sign(x) * bite - 3 * curl * curl
      const z = -42.5 * t + middle * (1.8 * Math.sin(x * .09 + t) + 1.1 * Math.cos(x * .19)) + 3 * curl * curl
      const rib = Math.abs(x) === 75 || Math.abs(x) === 79
      const base = .18 + 9 * curl * curl + (1 - middle) * (1 + Math.sin(t * 6 + x * .04)) * .43
      const dirt = .07 + .24 * ridge(x + 37 + t * 21, 24) * v + .15 * Math.abs(t) ** 5
      if (edge || j === 0 || j === rows) {
        const rim = vertex(px, base + .32, z, u, v, dirt)
        front.push(rim)
        back.push(rim)
        continue
      }

      // A flattened patch interrupts the long buckle. Short diagonal folds run out to the seams.
      const pressed = ridge(x + 24, 44) * ridge(t - .22, .66)
      const fold = 5 * ridge(t + .17 - x * .005, .19) * ridge(x - 13, 66)
        + 4 * ridge(x + 46 - t * 22, 10) * v
        + 3 * ridge(x - 43 - t * 26, 12) * (1 - v)
      const rise = middle * (1 - t * t) * (5.5 + fold - 5 * pressed)
      front.push(vertex(px, base + (rib ? .98 : .48) + rise, z, u, v, dirt + .22 * pressed))
      back.push(vertex(px, base, z, u, v, .5))
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns.length - 1; i++) {
      const a = j * columns.length + i, b = a + 1, c = a + columns.length, d = c + 1
      // Cut each corner quad through its interior vertex so the two skins never share a triangle.
      const diagonal = (i === 0 && j === 0) || (i === columns.length - 2 && j === rows - 1)
      const pair = diagonal ? [a, b, d, a, d, c] : [a, b, c, b, d, c]
      for (const k of pair) indices.push(front[k])
      for (const k of pair.reverse()) indices.push(back[k])
    }
  }
  shape.setIndex(indices)
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  return shape
}

// Dull scuffs across damp film, with finer grit caught along the sealed ends.
function scuffs() {
  const r = random(391)
  const map = canvasMap(256, 128, c => {
    c.fillStyle = '#505050'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 850; i++) {
      const x = r() * 256, y = r() * 128
      c.fillStyle = x < 18 || x > 238 ? '#bcbcbc' : 'rgba(225,225,225,.28)'
      c.fillRect(x, y, 1 + 10 * r() ** 6, .4 + r())
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// A trodden snack packet lying face up. Origin on the floor. Brand is invented.
let face: T.MeshStandardMaterial | undefined
export function snackWrapper() {
  if (!face) {
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    face = new T.MeshStandardMaterial({ map, roughnessMap: scuffs(), vertexColors: true })
  }
  return new T.Mesh(crushedFilm(), face)
}
