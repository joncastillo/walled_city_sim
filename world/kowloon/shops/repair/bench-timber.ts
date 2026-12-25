import * as T from 'three'
import { random } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'

// Sawn boards for the workbench: eased arrises, edges that are not quite straight, ragged end cuts and darker
// end grain. Metres, the board lies along X. `seat` is the x where the front arris has been rubbed low and pale.
export type Plank = { x: [number, number], z: [number, number], y: [number, number], seed: number, seat?: number }

const tones = new Map<string, T.Material>()
function toned(name: string, color: string, rough: number) {
  if (!tones.has(name)) {
    const made = reclaimed(2).clone()
    made.name = name
    made.color.set(color)
    made.roughness = rough
    tones.set(name, made)
  }
  return tones.get(name)!
}

export function plank(g: T.Group, { x: [x0, x1], z: [z0, z1], y: [low, top], seed, seat }: Plank) {
  const r = random(seed), c = .003, steps = 40, tile = 1.8, shift = r()
  // Round the section as [z, y], from the bottom back corner, over the front and back again.
  const section = (dip: number): [number, number][] => {
    const round = .006 + dip * .007
    return [[z0 + c, low], [z1 - c, low], [z1, low + c], [z1, top - round - dip * .002],
      [z1 - round * .3, top - round * .3 - dip * .0015], [z1 - round, top], [z0 + c, top], [z0, top - c], [z0, low + c]]
  }
  const sides = section(0).length
  const jag = [0, 1].map(() => Array.from({ length: sides }, () => (r() - .5) * .007))
  const rings = Array.from({ length: steps + 1 }, (_, s) => {
    const t = s / steps, wander = Math.sin(t * 11 + seed) * .0011 + (r() - .5) * .0009
    const dip = seat === undefined ? 0 : Math.exp(-(((x0 + (x1 - x0) * t - seat) / .32) ** 2))
    return section(dip).map(([z, y], i) => {
      const end = s === 0 ? x0 + jag[0][i] : s === steps ? x1 + jag[1][i] : x0 + (x1 - x0) * t
      return [end, y, z + (z > (z0 + z1) / 2 ? wander : wander * .4)]
    })
  })
  const mesh = (position: number[], uv: number[], index: number[], material: T.Material) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    g.add(new T.Mesh(geo, material))
  }
  // Each face of the section has its own vertices, so the arrises stay crisp.
  const faces = (picked: number[], material: T.Material) => {
    const position: number[] = [], uv: number[] = [], index: number[] = []
    let round = shift
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides, a = rings[0][i], b = rings[0][j], wide = Math.hypot(b[1] - a[1], b[2] - a[2])
      if (picked.includes(i)) {
        const from = position.length / 3
        for (const ring of rings) for (const [k, v] of [[i, round], [j, round + wide]]) {
          position.push(...ring[k])
          uv.push(ring[k][0] / tile + shift, v / tile)
        }
        for (let s = 0; s < steps; s++) {
          const at = from + s * 2
          index.push(at, at + 3, at + 1, at, at + 2, at + 3)
        }
      }
      round += wide
    }
    mesh(position, uv, index, material)
  }
  const all = Array.from({ length: sides }, (_, i) => i), arris = seat === undefined ? [] : [3, 4]
  faces(all.filter(i => !arris.includes(i)), reclaimed(2))
  if (arris.length) faces(arris, toned('rubbed timber', '#f2ddba', .72))
  for (const [ring, flip] of [[rings[0], false], [rings[steps], true]] as const) {
    const middle = [0, 1, 2].map(k => ring.reduce((sum, p) => sum + p[k], 0) / sides)
    const points = [middle, ...ring], index: number[] = []
    for (let i = 0; i < sides; i++) {
      const a = i + 1, b = (i + 1) % sides + 1
      index.push(0, flip ? b : a, flip ? a : b)
    }
    mesh(points.flat(), points.flatMap(p => [p[2] / .5 + shift, p[1] / .5]), index, toned('end grain', '#735b42', 1))
  }
}

const crack = new T.MeshStandardMaterial({ color: '#160e07', roughness: 1 })

// A drying split running in from a board end, tapering to nothing. `long` is signed: the way it runs.
export function split(g: T.Group, x: number, y: number, z: number, long: number) {
  const geo = new T.BufferGeometry(), wide = long > 0 ? .0018 : -.0018
  const points = [x, y, z - wide, x, y, z + wide, x + long * .55, y, z + .002, x + long, y, z + .0005]
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, .5, .5, 1, .5], 2))
  geo.setIndex([0, 1, 2, 2, 1, 3])
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, crack))
}
