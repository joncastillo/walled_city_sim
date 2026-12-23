import * as T from 'three'
import { random } from '../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'

export type PatchKind = 'hollowblock' | 'oldhall' | 'stairplaster' | 'plaster' | 'lanefloor' | 'gate'

// A broken outline, not a star: corners wander, and fine chips bite every edge.
function ragged(width: number, height: number, r: () => number) {
  const n = 96, points: T.Vector2[] = []
  const phase = [r() * 7, r() * 7, r() * 7]
  const box = 2.6 + r() * 2
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const square = Math.pow(Math.abs(c) ** box + Math.abs(s) ** box, -1 / box)
    const far = square * (.82 + .09 * Math.sin(a * 2 + phase[0]) + .07 * Math.sin(a * 5 + phase[1])
      + .04 * Math.sin(a * 11 + phase[2]) + (r() - .5) * .032)
    points.push(new T.Vector2(c * width / 2 * far, s * height / 2 * far))
  }
  return points
}

// Where a wall has been patched: a skin standing a few millimetres proud, with a thickness and a shadow.
export function patch(kind: PatchKind, width: number, height: number, seed: number, tint: string) {
  const r = random(seed), points = ragged(width, height, r), proud = .0022
  const material = new T.MeshStandardMaterial({ map: paintedMap(kind, 'color'), normalMap: paintedMap(kind, 'normal'),
    roughnessMap: paintedMap(kind, 'rough'), color: tint, roughness: 1 })
  const skin = new T.ShapeGeometry(new T.Shape(points))
  const uv = skin.attributes.uv, dx = r(), dy = r()
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.1 + dx, uv.getY(i) / 1.1 + dy)
  skin.translate(0, 0, proud)
  const mesh = new T.Mesh(skin, material)
  const sides: number[] = [], colours: number[] = [], shadow: number[] = []
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]
    sides.push(a.x, a.y, proud, a.x, a.y, -.004, b.x, b.y, -.004, a.x, a.y, proud, b.x, b.y, -.004, b.x, b.y, proud)
    // Lit from above: the upper broken edge is pale, the lower one dark.
    const tone = b.x - a.x < 0 ? .78 : .2
    for (let k = 0; k < 6; k++) colours.push(tone, tone * .92, tone * .8)
    if (b.x > a.x) {
      const drop = .009
      shadow.push(a.x, a.y - drop, .001, b.x, b.y - drop, .001, b.x, b.y, .001, a.x, a.y - drop, .001, b.x, b.y, .001, a.x, a.y, .001)
    }
  })
  const flat = (values: number[]) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3))
    geometry.computeVertexNormals()
    return geometry
  }
  const edge = flat(sides)
  edge.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  mesh.add(new T.Mesh(edge, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })))
  mesh.add(new T.Mesh(flat(shadow), new T.MeshBasicMaterial({ color: '#0d0a07', transparent: true, opacity: .45, depthWrite: false })))
  return mesh
}
