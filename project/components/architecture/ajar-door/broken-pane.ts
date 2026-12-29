import * as T from 'three'
import { random } from '../../../../engine/objects'
import { pebbled } from '../../../materials/pebbled-glass'

// Opening in metres, centred on the leaf. The break and glass thickness are estimates.
export function brokenPane(width: number, height: number, seed: number) {
  const pane = new T.Group()
  const clearance = .0005, depth = .004
  const w = width - 2 * clearance, h = height - 2 * clearance
  // Keep the lower right seated. Short changes of direction chip the long fracture facets.
  const outline = [
    [0, .34], [.056, .283], [.069, .288], [.145, .244], [.179, .18],
    [.193, .171], [.201, .184], [.302, .116], [.343, .102], [.36, .076],
    [.387, .084], [.441, .027], [.462, .021], [.47, 0], [1, 0], [1, 1], [0, 1]
  ]
  const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2((u - .5) * w, (v - .5) * h)))
  const sheet = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  const { position, uv } = sheet.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / w + .5, v = position.getY(i) / h + .5
    // Recess the front of the fracture so a sliver of each cut face catches the light.
    if (position.getZ(i) > 0 && u < .47 && v > .001 && v < .4) {
      position.setY(i, position.getY(i) + .002 + .0012 * Math.sin(u * 85))
    }
    uv.setXY(i, u, position.getY(i) / h + .5)
  }
  sheet.computeVertexNormals()
  const glass = pebbled(random(seed), .82, .46, w, h, undefined, .55)
  glass.emissive.set('#ffb474')
  glass.transparent = true
  glass.opacity = .8
  const edge = new T.MeshStandardMaterial({
    color: '#83a99a', roughness: .19, envMap: glass.envMap, emissive: '#45584d'
  })
  pane.add(new T.Mesh(sheet, [glass, edge]))

  // Sloped putty between the steel and the outer face, mitred at the corners.
  const putty = new T.MeshStandardMaterial({
    color: '#756955', map: glass.map, roughness: .88, bumpMap: glass.roughnessMap, bumpScale: .12
  })
  const x = w / 2, y = h / 2, lip = .007
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const points: number[] = [], indices: number[] = [], coords: number[] = []
  for (const [i, [sx, sy]] of corners.entries()) {
    points.push(sx * x, sy * y, depth + .007, sx * (x - lip), sy * (y - lip), depth + .0003)
    coords.push((sx + 1) / 2, (sy + 1) / 2, .5 + sx * .46, .5 + sy * .46)
    const a = i * 2, b = (a + 2) % 8
    indices.push(a, b, a + 1, a + 1, b, b + 1)
  }
  const bead = new T.BufferGeometry()
  bead.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  bead.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  bead.setIndex(indices)
  const faces = bead.toNonIndexed()
  faces.computeVertexNormals()
  pane.add(new T.Mesh(faces, putty))
  return pane
}
