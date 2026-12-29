import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

let finish: T.MeshStandardMaterial | undefined

// The lap is part of the strip. Its short return and the rolled edges share vertices
// with the face, so there is no second skin under the rivets.
export function wornHoop(outer: (y: number) => number, y: number, turn: number, iron: T.MeshStandardMaterial) {
  if (!finish) {
    finish = iron.clone()
    finish.vertexColors = true
    finish.roughness = .46
  }
  // Height from centre, stand-off from wood, and wear. Bright steel shows at the shoulders.
  const profile = [
    [-.012, .0006, .55], [-.012, .002, 1.25], [-.0114, .0027, 2.4], [-.0106, .0029, 1.6],
    [-.008, .0029, 1.1], [0, .0029, 1.45], [.008, .0029, 1.15],
    [.0106, .0029, 1.7], [.0114, .0027, 2.65], [.012, .002, 1.4], [.012, .0006, .65],
  ]
  const at: number[] = [], uv: number[] = [], tint: number[] = [], index: number[] = []
  const angles = Array.from({ length: 129 }, (_, i) => Math.PI * (i / 64 - 1))
  angles.push(-.19, -.16, .168, .17, .176, .178)
  angles.sort((a, b) => a - b)
  const n = profile.length
  angles.forEach((a, i) => {
    const lap = a >= -.16 && a <= .17 ? .002 : 0
    const edge = a === .17 || a === .176
    for (const [j, [dy, depth, wear]] of profile.entries()) {
      const d = outer(y + dy) + depth + (j === 0 || j === n - 1 ? 0 : lap)
      at.push(Math.sin(a) * d, y + dy, Math.cos(a) * d)
      uv.push(.5 + a / (2 * Math.PI) + turn, .5 + dy / .024)
      const value = wear * (edge ? .48 : 1)
      tint.push(value, value, value)
      if (!i || !j) continue
      const p = i * n + j
      index.push(p - n - 1, p - 1, p, p - n - 1, p, p - n)
    }
  })
  const band = new T.BufferGeometry()
  band.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  band.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  band.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  band.setIndex(index)
  band.computeVertexNormals()

  // Shallow domes seated tangent to the taper. Sample a small patch of the iron per head.
  const slope = (outer(y + .008) - outer(y - .008)) / .016
  const heads = [-.105, .103].map(a => {
    const head = new T.SphereGeometry(.005, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2)
    const { position, uv } = head.attributes
    const colour: number[] = []
    for (let i = 0; i < position.count; i++) {
      const bright = .7 + 2.4 * position.getY(i) / .005
      colour.push(bright, bright, bright)
      uv.setXY(i, .5 + turn + a + position.getX(i), .5 + position.getZ(i) / .024)
    }
    head.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    head.scale(1, .48, 1)
    head.rotateX(Math.PI / 2 + Math.atan(slope))
    head.translate(0, y, outer(y) + .005)
    return head.rotateY(a)
  })
  const mesh = new T.Mesh(mergeGeometries([band, ...heads]), finish)
  mesh.rotation.y = turn
  return mesh
}
