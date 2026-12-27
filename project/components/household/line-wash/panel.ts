import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let weave: T.Texture | undefined
// Washed cotton: threads both ways, slubs and uneven fading. Vertex colours dye it.
function cotton() {
  return weave ??= canvasMap(512, 512, c => {
    const r = random(311)
    c.fillStyle = '#e9e7e2'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(70,60,50,.045)'
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, 12 + r() * 60, 8 + r() * 30, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    for (let a = 0; a < 512; a += 3) {
      c.fillStyle = 'rgba(40,32,24,' + r() * .14 + ')'
      c.fillRect(0, a, 512, 1)
      c.fillRect(a, 0, 1, 512)
      c.fillStyle = 'rgba(255,255,255,' + r() * .2 + ')'
      c.fillRect(0, a + 1, 512, 1)
    }
  })
}

let dyed: T.MeshStandardMaterial | undefined
export const fabric = () => dyed ??= new T.MeshStandardMaterial({ map: cotton(), vertexColors: true,
  roughness: .96, side: T.DoubleSide })

export type Cut = {
  // Left and right edges, in metres from the garment's middle, at depth v from 0 to 1.
  edges: (v: number) => [number, number]
  // Depth below the line at the panel's top and bottom.
  from: number, to: number
  colour: (u: number, v: number) => T.Color
  // Layers that overlap stand apart by at least a few millimetres; negative is toward the roof.
  lift?: number
  columns?: number
}

// How far the cloth stands out of the line's plane at x across a garment and depth below the line.
export const foldAt = (x: number, depth: number, seed: number) =>
  (Math.sin(x * 31 + seed + depth * 3) * .014 + Math.sin(x * 67 - depth * 9 + seed * 2) * .005 +
    Math.sin(depth * 37 + x * 13 + seed) * .0025) * Math.min(1, depth / .3)

// One piece of a garment. All pieces of one garment take the same folds, so their seams meet.
export function panel(g: T.Object3D, at: number, line: (x: number) => number, z: number, seed: number, cut: Cut) {
  const columns = cut.columns ?? 20, rows = Math.max(4, Math.ceil((cut.to - cut.from) / .022))
  const points: number[] = [], colours: number[] = [], uvs: number[] = [], faces: number[] = []
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
    const u = col / columns, v = row / rows
    const [left, right] = cut.edges(v)
    const x = left + (right - left) * u, depth = cut.from + (cut.to - cut.from) * v
    const fall = Math.min(1, depth / .3)
    const fold = foldAt(x, depth, seed)
    // The pegs hold the top; between them the edge droops a little.
    const droop = .014 * Math.sin(Math.min(1, Math.abs(x) * 5) * Math.PI) * (1 - fall)
    points.push(at + x, line(at + x) - depth - droop + .004,
      z + .006 + (cut.lift ?? 0) + fold)
    const shade = .93 + fold * 4
    const tint = cut.colour(u, v)
    colours.push(tint.r * shade, tint.g * shade, tint.b * shade)
    uvs.push(x * 4, -depth * 4)
    if (row && col) {
      const k = row * (columns + 1) + col, up = k - columns - 1
      faces.push(up - 1, k - 1, up, up, k - 1, k)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, fabric())
  mesh.userData.excludeFromBake = true
  g.add(mesh)
  return mesh
}
