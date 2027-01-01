import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { stairViewMaterial } from '../stair-view'

// The street trim stands 70 mm proud of the wall. Leave the centre clear behind the reveal.
const back = .072
const front = .16
const cheek = .2
const sill = .06

function surface(glazed: boolean) {
  const r = random(glazed ? 315 : 764)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = glazed ? '#fffcf7' : '#948c7c'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 240; i++) {
      const x = r() * 256, y = r() * 256, radius = 3 + r() ** 3 * 50
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, glazed ? '#795b3716' : i % 3 ? '#281f1640' : '#ede5d350')
      stain.addColorStop(1, '#76583900')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = glazed ? '#573f2816' : i % 2 ? '#1f1a1455' : '#fff4de55'
      c.fillRect(r() * 256, r() * 256, r() * 2, r() * 1.6)
    }
  })
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: glazed ? .0004 : .0016,
    roughness: glazed ? .32 : .91, vertexColors: glazed,
  })
}

// Cut the corner before bevelling so only the fracture exposes the clay body.
function ceramic(width: number, height: number, chip: number) {
  const x = width / 2 - .003, y = height / 2 - .003
  const outline = new T.Shape()
  outline.moveTo(-x, -y)
  if (chip) outline.lineTo(x - chip, -y)
  outline.lineTo(x, chip * .73 - y)
  outline.lineTo(x, y)
  outline.lineTo(-x, y)
  outline.closePath()
  return new T.ExtrudeGeometry(outline, {
    depth: .004, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2,
  }).translate(0, 0, -.002)
}

// Two columns as described for study-5.jpg. Continue each course around the inside corner.
function facing(opening: number, high: number) {
  const pieces: T.BufferGeometry[] = []
  const r = random(123)
  const rows = Math.round((high - sill) / (cheek / 2))
  const pitch = (high - sill) / rows
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      const y = sill + (row + .5) * pitch
      for (const col of [-1, 0, 1]) {
        const turn = col === -1
        const width = turn ? front - back : cheek / 2
        const light = (row + col + (side > 0 ? 1 : 0)) % 2 !== 0
        const tint = new T.Color(light ? '#e1ddcd' : '#282624').multiplyScalar(.84 + r() * .24)
        const u = r(), v = r(), colors = []
        const chip = r() < (y < .65 ? .18 : .035) ? .004 + r() * .009 : 0
        const tile = ceramic(width, pitch, chip)
        const { position, uv, normal } = tile.attributes
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), h = position.getY(i)
          const broken = chip > 0 && normal.getX(i) > .16 && normal.getY(i) < -.16
          uv.setXY(i, u + x * 3, v + h * 3)
          const damp = Math.exp(-(y + h - sill) * 5)
          const shade = (turn ? .6 : 1) * (1 - .53 * damp)
          const color = broken ? new T.Color('#a89173') : tint
          colors.push(color.r * shade, color.g * shade * (1 - .08 * damp), color.b * shade * (1 - .2 * damp))
        }
        tile.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        const offset = .0038 + r() * .0006
        if (turn) {
          tile.rotateY(-side * Math.PI / 2)
          tile.translate(side * (opening / 2 - offset), y, (front + back) / 2)
        } else {
          tile.translate(side * (opening / 2 + (col + .5) * cheek / 2), y, front + offset)
        }
        pieces.push(tile)
      }
    }
  }
  return new T.Mesh(mergeGeometries(pieces), surface(true))
}

function stoneSlab(width: number, height: number, depth: number, radius: number, stone: T.Material) {
  const shape = new RoundedBoxGeometry(width, height, depth, 2, radius)
  const { position, normal, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const u = Math.abs(normal.getX(i)) > .7 ? z : x
    const v = Math.abs(normal.getY(i)) > .7 ? z : y
    uv.setXY(i, u * 3, v * 3)
  }
  return new T.Mesh(shape, stone)
}

// Metres, facing +Z. Preview the city4 instance with tiledJamb(.2, 2.3).
export function tiledJamb(opening = .2, high = 2.4) {
  const g = new T.Group()
  const stone = surface(false)
  const mortar = stone.clone()
  mortar.color.set('#aba496')
  const height = high - sill - .002
  const mid = (high + sill) / 2
  for (const side of [-1, 1]) {
    const x = side * (opening + cheek) / 2
    box(g, [x, mid, (front + .001) / 2], [cheek, height, front - .001], mortar)
  }
  g.add(facing(opening, high))

  // Only a sliver of the inferred stairwell is visible between the two returns.
  const well = Math.max(.9, opening)
  const pane = new T.PlaneGeometry(opening - .001, height)
  const uv = pane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, .5 + (uv.getX(i) - .5) * opening / well)
  const view = new T.Mesh(pane, stairViewMaterial(well, height, stone.map!))
  view.position.set(0, mid, back)
  g.add(view)

  const span = opening + 2 * cheek
  const step = stoneSlab(span + .02, sill - .001, .16, .006, stone)
  step.position.set(0, (sill + .001) / 2, back + .08)
  const head = stoneSlab(span + .04, .12, .11, .003, stone)
  head.position.set(0, high + .06, back + .055)
  g.add(step, head)
  return g
}
