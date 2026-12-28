import * as T from 'three'
import { group, place, soft, tube, type Parts } from '../../../../../../../components/household/crowded-wall'
import { SHADE, shade } from '../../../../../../../components/household/crowded-wall/finishes'
import { rolledMat, settled } from '../../../../../../../components/household/crowded-wall/rolled-mat'
import { reclaimed } from '../../../../../../../materials/reclaimed'

// Flat 1A, above the bunk. Metres from the south wall towards the room.
// Keep the two rows from crowdedWall (P60 and P65). The joinery is inferred.
const lower = 2.114, upper = 2.42
const iron = '#514940|tin', blue = '#344e66|enamel', ivory = '#e3d9bf|enamel'

function plank(top: number, depth: number, variant: number) {
  const h = .028, bevel = .002
  const outline = new T.Shape()
  outline.moveTo(-1.098, -bevel)
  outline.lineTo(1.098, -bevel)
  outline.lineTo(1.098, bevel - h)
  // Small losses on the lower arris between supports.
  const chip = variant ? .72 : -.59
  for (const [dx, rise] of [[.051, 0], [.023, .001], [.017, .003], [-.009, .002], [-.034, 0]]) {
    outline.lineTo(chip + dx, bevel - h + rise)
  }
  outline.lineTo(-1.098, bevel - h)
  outline.closePath()
  const geo = new T.ExtrudeGeometry(outline, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
  })
  const { position, normal, uv } = geo.attributes
  const tones = new Float32Array(position.count * 3)
  const tint = new T.Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i) + bevel
    const end = Math.abs(normal.getX(i)) > .7
    const flat = Math.abs(normal.getY(i)) > .7
    uv.setXY(i, (end ? z : x) / 1.8, (flat ? z : y) / 1.8 + variant * .31)
    // Rubbed front arris, darker end grain and a sheltered strip against the wall.
    const worn = z > depth - .003 && y > -.003
    tint.setScalar(end ? .61 : z < .001 ? .56 : .91)
    if (worn || (Math.abs(x - chip) < .03 && y < -.02)) tint.setRGB(1.45, 1.32, 1.14)
    tint.toArray(tones, 3 * i)
  }
  geo.setAttribute('color', new T.BufferAttribute(tones, 3))
  const timber = reclaimed(variant).clone()
  timber.vertexColors = true
  const board = new T.Mesh(geo, timber)
  board.position.set(0, top, .002 + bevel)
  return board
}

// Cut the triangular opening out of one profile so the brace has mitred ends.
function bracket(parts: Parts, x: number, top: number, reach: number) {
  const drop = reach * .78
  const profile = new T.Shape()
  profile.moveTo(0, 0)
  profile.lineTo(reach, 0)
  profile.lineTo(reach, -.006)
  profile.lineTo(reach - .015, -.006)
  profile.lineTo(.006, .024 - drop)
  profile.lineTo(.006, -drop)
  profile.lineTo(0, -drop)
  profile.closePath()
  const hole = new T.Path()
  hole.moveTo(.006, -.006)
  hole.lineTo(.006, .036 - drop)
  hole.lineTo(reach - .031, -.006)
  hole.closePath()
  profile.holes.push(hole)
  const support = new T.ExtrudeGeometry(profile, {
    depth: .021, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 2,
  }).rotateY(-Math.PI / 2)
  const y = top - .029
  place(parts, iron, support, [x + .0105, y, .002])
  for (const offset of [.021, drop - .012]) {
    const head = tube(.005, .002, 16, .006).rotateX(Math.PI / 2)
    place(parts, '#978978|tin', head, [x, y - offset, .0098])
    place(parts, '#302922|tin', soft(.007, .0013, .0005, .0002), [x, y - offset, .0112], x + offset * 6)
  }
}

function turn(profile: number[][]) {
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 36)
}

// The foot of each bowl sits inside the one below. Return down the inside of the lip.
function bowls(parts: Parts, x: number, z: number, count: number, radius: number) {
  const bowl = turn([
    [0, .004], [.032, .004], [.032, 0], [.037, 0], [.038, .005], [.05, .011],
    [radius - .006, .032], [radius, .042], [radius, .044], [radius - .003, .045],
    [radius - .009, .034], [.047, .015], [.036, .01], [0, .01],
  ])
  for (let i = 0; i < count; i++) {
    place(parts, i % 3 === 1 ? '#9fb2a4|enamel' : ivory, bowl, [x, lower + .0005 + i * .011, z])
  }
}

function pot(parts: Parts, x: number, top: number, scale: number) {
  const at: T.Vector3Tuple = [x, top + .0005, top === upper ? .078 : .112]
  const body = turn([
    [0, 0], [.058, 0], [.067, .004], [.082, .026], [.084, .062], [.074, .091],
    [.066, .099], [.068, .104], [.068, .108], [.059, .108], [.059, .101], [0, .101],
  ])
  const lid = turn([
    [0, .1085], [.069, .1085], [.07, .112], [.065, .116], [.042, .124],
    [.012, .127], [.01, .133], [.017, .14], [.015, .147], [0, .148],
  ])
  place(parts, ivory, body.scale(scale, scale, scale), at)
  place(parts, blue, lid.scale(scale, scale, scale), at)
}

function mat(parts: Parts, x: number, top: number, radius: number, tape: string) {
  const roll = rolledMat(radius, .202)
  const at: T.Vector3Tuple = [x, top + radius * settled + .0006, top === upper ? .079 : .118]
  place(parts, '#b99a60|straw', roll.rush, at)
  for (const edge of roll.binding) place(parts, tape, edge, at)
  for (const tie of roll.string) {
    // Compress the cord against the same flat base as the rush.
    const p = tie.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), -radius * settled))
    place(parts, '#735533|straw', tie, at)
  }
}

function carton(parts: Parts, x: number, top: number, h: number, depth: number) {
  const z = depth / 2 + .012
  place(parts, '#8c5039|cloth', soft(.206, h, depth, .004), [x, top + .0005 + h / 2, z])
  place(parts, '#a66a4a|cloth', soft(.214, .016, depth + .008, .003), [x, top + h + .009, z])
}

export function westShelf() {
  const parts: Parts = new Map()
  for (const top of [lower, upper]) {
    shade(parts, place, 0, top - .119, 2.22, .17)
    parts.get(SHADE)!.at(-1)!.translate(0, 0, -.0025)
    for (const x of [-1.045, -.365, .366, 1.045]) bracket(parts, x, top, top === upper ? .13 : .193)
  }
  for (const [i, x] of [-.96, -.69, .12, .39, .93].entries()) {
    mat(parts, x, upper, .04 + i * .001, i % 2 ? '#526f83' : '#994e3e')
  }
  pot(parts, -.425, upper, .54)
  carton(parts, -.155, upper, .054, .123)
  mat(parts, .66, upper, .042, '#948366')

  bowls(parts, -.956, .108, 4, .079)
  mat(parts, -.714, lower, .063, '#607986')
  bowls(parts, -.486, .117, 3, .073)
  bowls(parts, -.248, .102, 5, .082)
  carton(parts, .004, lower, .113, .17)
  bowls(parts, .253, .126, 2, .075)
  bowls(parts, .508, .099, 4, .081)
  pot(parts, .746, lower, 1)
  bowls(parts, .986, .114, 3, .074)

  const shelf = group(parts)
  shelf.name = '1A / Upper shelf west'
  shelf.add(plank(lower, .22, 0), plank(upper, .15, 1))
  return shelf
}
