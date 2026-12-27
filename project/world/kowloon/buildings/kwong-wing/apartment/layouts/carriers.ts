// Crinkled shopping bags reused for bedside storage, as in study-6.
import * as T from 'three'
import { box, rod, wire } from '../../../../../../../engine/objects'
import { bays } from '../../plan'
import { lightGraphics } from '../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'

const colours = ['#9e4134', '#e0bd6d', '#416b77', '#ded4be', '#ae7067']
const film = new Map<number, T.MeshStandardMaterial>()

function plastic(index: number) {
  const key = index % colours.length
  if (film.has(key)) return film.get(key)!
  const map = canvasMap(256, 192, c => {
    c.fillStyle = colours[key]
    c.fillRect(0, 0, 256, 192)
    c.fillStyle = key === 1 || key === 3 ? '#a4372b' : '#fff2c7'
    c.textAlign = 'center'
    c.font = 'bold 20px sans-serif'
    for (const x of [64, 192]) {
      c.fillRect(x - 44, 79, 88, 2)
      c.fillRect(x - 44, 112, 88, 2)
      c.fillText(['MARKET', 'FRESH', 'FOOD', 'RICE', 'STORE'][key], x, 104)
    }
  })
  const m = new T.MeshStandardMaterial({ map, roughness: .4, vertexColors: true })
  film.set(key, m)
  return m
}

// Local origin is the hook. The upper third gathers into twin handles.
export function carrier(g: T.Object3D, x: number, y: number, z: number, radius: number, index: number) {
  const material = plastic(index)
  const geo = new T.SphereGeometry(1, lightGraphics ? 14 : 26, lightGraphics ? 10 : 17)
  const p = geo.attributes.position, colour = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i), a = Math.atan2(w, u)
    const ripple = Math.sin(a * 7 + v * 3 + index) + .56 * Math.sin(a * 12 - v * 6)
    const crease = (1 - v * v) * ripple
    const width = (.87 - .27 * v) * (1 + .09 * crease)
    p.setXYZ(i, radius * (width * u + .08 * (1 - v * v)), radius * (1.32 * v - 2.13 + .058 * crease),
      radius * (width * w * .69 + .19 * (1 - v)))
    const shade = .81 + .12 * crease - .25 * v
    colour.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  const bag = new T.Mesh(geo, material)
  bag.position.set(x, y, z)
  g.add(bag)
  for (const side of [-1, 1]) {
    const reach = side * .31 * radius
    wire(g, [[x, y, z], [x + reach * .6, y - radius * .39, z],
      [x + reach, y - radius * 1.15, z + .005]], .007, colours[index % colours.length])
  }
}

export function pegs(g: T.Object3D, seed: number) {
  g.clear()
  // The batten backs onto the partition. The wall sits beyond the bag origin.
  const south = bays.find(([a, b]) => g.position.z >= a && g.position.z <= b)![1]
  const back = g.position.z - (south - .05)
  box(g, [0, 1.86, back + .021], [.864, .055, .042], '#785034')
  for (const [i, x] of [-.299, -.085, .105, .308].entries()) {
    rod(g, [x, 1.86, back + .042], [x, 1.882, .069], .009, '#b4a282', 8)
    carrier(g, x, 1.88, .066, [.096, .082, .09, .097][i], i + seed)
  }
}
