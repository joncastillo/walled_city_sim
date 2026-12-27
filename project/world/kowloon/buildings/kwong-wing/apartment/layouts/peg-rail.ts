// Clothes hanging flat against the wall next to the bunk.
import * as T from 'three'
import { hangingShirt } from '../../../../../../components/household/clothesline/shirt'
import { box, random, rod, wire } from '../../../../../../../engine/objects'
import { reclaimed } from '../../../../../../materials/reclaimed'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { bays } from '../../plan'

const twill = new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: T.DoubleSide })
const hook = '#625e4c'
const shirts = [['#e1d3ad', '#5f8297'], ['#bd8373', '#7e9074'], ['#96adae', '#c9ac75']]

// The shared shirts carry their colour on the vertices. Add a small
// slub weave to them and the trousers with a single batched material.
function weave(piece: T.Mesh) {
  if (!twill.map) {
    const r = random(87)
    twill.map = canvasMap(128, 128, c => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 128; i += 2) {
        c.fillStyle = 'rgba(68,59,52,' + (.11 + r() * .16) + ')'
        c.fillRect(0, i, 128, 1)
        c.fillRect(i, 0, 1, 128)
      }
    })
  }
  const geo = piece.geometry, { position } = geo.attributes
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = (position.getX(i) + .5 * position.getZ(i)) / .19
    uv[i * 2 + 1] = position.getY(i) / .19
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  piece.material = twill
}

// A pair of cotton work trousers clipped at the waistband. Shape both
// creased legs on rings, closing the inside seam above the crotch.
function trousers(g: T.Object3D, seed: number) {
  const dye = new T.Color(['#494652', '#715640', '#48555c'][seed % 3])
  const points: number[] = [], faces: number[] = [], colours: number[] = []
  const sides = 16, rows = 24
  for (const side of [-1, 1]) {
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, leg = Math.max(0, (v - .25) / .75)
      for (let k = 0; k < sides; k++) {
        const a = 2 * Math.PI * k / sides
        const crease = Math.sin(5 * a + .7 * Math.sin(9 * v + seed)) + .53 * Math.cos(13 * a + v * 8)
        const width = .06 - .016 * leg - .006 * Math.max(0, 1 - j / 3)
        const x = side * (width + .019 * leg) + width * Math.cos(a)
        const y = 1.695 - .677 * v + .006 * v * Math.sin(2 * a + side)
        const z = .065 + (.021 - .007 * leg) * Math.sin(a) + .004 * crease + .009 * Math.sin(v * 8 + side) * v
        const f = points.length / 3, next = k === sides - 1 ? f + 1 - sides : f + 1
        points.push(x, y, z)
        const light = (.87 + .14 * crease) * (j === 1 || j === rows - 1 ? .53 : 1)
        colours.push(dye.r * light, dye.g * light, dye.b * light)
        if (j) faces.push(f - sides, next - sides, f, next - sides, next, f)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const pair = new T.Mesh(geo, twill)
  weave(pair)
  pair.name = 'Pressed work trousers'
  g.add(pair)
  rod(g, [-.116, 1.71, .065], [.116, 1.71, .065], .006, '#886040')
  wire(g, [[0, 1.71, .065], [0, 1.756, .065], [0, 1.785, .05],
    [0, 1.803, .065], [0, 1.788, .08]], .0024, hook)
  for (const x of [-.082, .082])
    rod(g, [x, 1.71, .065], [x, 1.674, .087], .008, '#bb9a62', 6)
  rod(g, [0, 1.68, .065], [0, 1.68, .084], .007, '#b7ac8e', 10)
}

export function pegRail(g: T.Object3D, seed: number) {
  g.clear()
  // The object origin is in front of the plaster, so measure back to the wall.
  const south = bays.find(([a, b]) => g.position.z >= a && g.position.z <= b)![1]
  const back = g.position.z - (south - .05)
  const batten = box(g, [0, 1.817, back + .011], [.882, .102, .022], reclaimed(seed % 4))
  batten.userData.excludeFromBake = true
  for (const x of [-.406, .406])
    rod(g, [x, 1.817, back + .022], [x, 1.817, back + .025], .007, '#b2a27f', 8)
  for (const x of [-.34, 0, .34]) {
    const y = x === 0 ? 1.79 : x < 0 ? 1.844 : 1.825
    rod(g, [x, y, back + .022], [x, y, .091], .0105, hook)
    rod(g, [x, y, .088], [x, y, .095], .014, hook)
    if (!x) {
      trousers(g, seed)
      continue
    }
    const shirt = hangingShirt(shirts[seed % 3][x > 0 ? 1 : 0], seed + Math.sign(x))
    for (const panel of shirt.children)
      if (panel instanceof T.Mesh && panel.geometry.hasAttribute('color')) weave(panel)
    shirt.scale.set(.79, x > 0 ? .82 : .91, .77)
    shirt.position.set(x, y - .006, .054)
    g.add(shirt)
  }
}
