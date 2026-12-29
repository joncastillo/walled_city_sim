import { painted } from '../../../../materials/painted'
import { mesh } from '../../ground/south/walk/lane-goods-kit'
import { T } from './kit'

// The load flattens the middle of each sack. Only the shoulders and
// folded ends can sag into the space between layers.
function filledSack(length: number, height: number, depth: number, phase: number) {
  const geometry = new T.CylinderGeometry(1, 1, 2, 32, 40)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getY(i), v = position.getZ(i), w = -position.getX(i)
    const end = Math.abs(u)
    const tuck = T.MathUtils.smoothstep(end, .64, .95)
    const gather = 1 - T.MathUtils.smoothstep(end, .85, 1)
    const fold = gather * Math.sin(15 * v + 7 * u + phase)
    const wrinkle = gather * Math.sin(24 * u + 3 * v + phase) * Math.sin(9 * u - 5 * v)
    const profile = Math.sqrt(Math.max(0, 1 - v ** 6))
    const crown = Math.min(1, profile * 1.04) * Math.sign(w)
    const fullness = (1 - .91 * tuck) * (1 - .085 * v * v * (1 + wrinkle))
    const x = u * length / 2 + gather * (.005 * Math.sin(4 * v + phase) + .007 * u * v * v)
    const y = crown * height / 2 * fullness + tuck * (.005 * fold - .009 + .006 * v)
    const z = v * depth / 2 * (1 - .16 * tuck + .045 * wrinkle) + .003 * Math.sin(5 * u + phase)
    position.setXYZ(i, x, y, z)
    uv.setXY(i, uv.getX(i) * .9 + phase, uv.getY(i) * length / .42)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function pavementSacks(g: T.Group) {
  const jute = painted('hessian', '#cfb28b')
  const pale = painted('sacking', '#efe4cf')
  const paper = painted('papersack')
  // Leave the broom stand behind the stack and the date basket to its right.
  let base = .006
  for (const [i, [x, length, height, depth, material]] of ([
    [.153, .39, .078, .132, jute],
    [.137, .365, .073, .125, pale],
    [.163, .35, .084, .131, jute],
    [.142, .33, .094, .12, paper],
  ] as const).entries()) {
    const shape = filledSack(length, height, depth, 2.3 * i)
    mesh(g, shape, material, x, base + height / 2, .683)
    base += height + .001
  }
}

// No legible copy on record. A pressed fold opens into a rolled lower corner.
export function paperSlip(g: T.Group, cordEnd: T.Vector3, paper: T.MeshStandardMaterial) {
  const sheet = new T.PlaneGeometry(.154, .218, 16, 24)
  const { position, uv } = sheet.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1, drop = 1 - uv.getY(i)
    const curl = Math.max(0, drop + .32 * u - 1)
    const crease = .008 * Math.abs(u) + .012 * Math.min(drop, 1 - drop)
    const lift = .16 * curl * curl
    position.setXYZ(i, position.getX(i) + .009 * drop - lift / 2,
      -.218 * drop + lift + .004 * u, crease + .014 * drop + lift * 2)
  }
  sheet.computeVertexNormals()
  paper.side = T.DoubleSide
  paper.bumpScale = .08
  mesh(g, sheet, paper, cordEnd.x, cordEnd.y - .004, cordEnd.z)
}
