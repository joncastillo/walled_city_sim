import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { metal, soft, turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// Inferred 1B fitting. Dimensions in metres, measured from the finished wall.
const reach = .115
const width = .135
const thickness = .014
const edgeRadius = .0025
const gap = .00015
const flange = .01

// Dried splash edges dull the glaze around the 30 mm cup foot. Keep the
// existing brown enamel visible through the deposits and along the nose.
function glazeMask() {
  const mask = canvasMap(384, 448, c => {
    const r = random(221)
    c.fillStyle = '#ededed'
    c.fillRect(0, 0, 384, 448)
    c.scale(384 / reach, 448 / width)
    c.translate(reach - .077, width / 2)
    for (let i = 0; i < 86; i++) {
      const a = r() * Math.PI * 2
      const radius = .0305 + .003 * r() ** 2
      c.beginPath()
      c.arc(0, 0, radius, a, a + .04 + r() * .38)
      c.strokeStyle = '#77675740'
      c.lineWidth = .00022 + r() * .00065
      c.stroke()
    }
    for (let i = 0; i < 130; i++) {
      const x = r() * .106 - .034, y = (r() - .5) * .12
      if (Math.hypot(x, y) < .031) continue
      c.beginPath()
      c.arc(x, y, .00035 + r() ** 3 * .002, 0, 2 * Math.PI)
      c.lineWidth = .00028
      c.strokeStyle = '#655d524d'
      c.stroke()
    }
  })
  mask.colorSpace = T.NoColorSpace
  return mask
}

// Three groups vertices in 0.01-unit cells. Use millimetres while
// smoothing to keep the opposite sides of a narrow bevel distinct.
function smooth(geo: T.BufferGeometry, angle: number) {
  return toCreasedNormals(geo.scale(1000, 1000, 1000), angle).scale(.001, .001, .001)
}

function ledgeTop(enamel: T.MeshPhongMaterial) {
  // Broad front corners, tight returns against the wall. Leave a flat
  // bearing surface beyond the cup foot even after rounding the edge.
  const bevel = edgeRadius
  const front = -reach + bevel, back = -gap - bevel
  const half = width / 2 - bevel, radius = .022
  const plan = new T.Shape()
  plan.moveTo(back, -half)
  plan.lineTo(front + radius, -half)
  plan.absarc(front + radius, -half + radius, radius, -Math.PI / 2, -Math.PI, true)
  plan.lineTo(front, half - radius)
  plan.absarc(front + radius, half - radius, radius, Math.PI, Math.PI / 2, true)
  plan.lineTo(back, half)
  plan.closePath()
  const geo = smooth(new T.ExtrudeGeometry(plan, {
    depth: thickness - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 6,
  }), .65)
  const { position, uv } = geo.attributes
  // ExtrudeGeometry puts both caps first. Use the same physical grain
  // scale on the edge without squeezing the entire map into its height.
  const caps = geo.groups[0].count
  for (let i = 0; i < position.count; i++) {
    if (i < caps) uv.setXY(i, 1 + position.getX(i) / reach, .5 + position.getY(i) / width)
    else uv.setXY(i, .5 + uv.getX(i) / reach, .5 + position.getZ(i) / width)
  }
  const glaze = enamel.clone()
  glaze.specularMap = glaze.bumpMap = glazeMask()
  glaze.bumpScale = .00018
  // Extrusion puts both caps in one group. Only the upper face carries water marks.
  geo.clearGroups()
  geo.addGroup(0, caps / 2, 0)
  geo.addGroup(caps / 2, caps / 2, 1)
  geo.addGroup(caps, position.count - caps, 0)
  const top = new T.Mesh(geo, [enamel, glaze])
  top.name = 'Tumbler ledge'
  top.rotation.x = -Math.PI / 2
  return top
}

function ribGeometry() {
  const bevel = .0009
  const top = -thickness - gap - bevel, rear = -flange - gap - bevel
  const shape = new T.Shape()
  shape.moveTo(rear, top)
  shape.lineTo(-.084, top)
  shape.quadraticCurveTo(-.085, -.019, -.079, -.02)
  shape.bezierCurveTo(-.042, -.023, -.021, -.034, -.017, -.06)
  shape.quadraticCurveTo(-.016, -.064, rear, -.064)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: .005, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 12,
  })
  const { position, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    const side = i >= geo.groups[0].count
    uv.setXY(i, .9 + (side ? uv.getX(i) : position.getX(i)) / reach,
      .7 + (side ? position.getZ(i) : position.getY(i)) / width)
  }
  return smooth(geo, .75)
}

function screwHead() {
  // Two chamfered cheeks leave an open screwdriver slot down to the seat.
  const half = new T.Shape()
  half.absarc(0, 0, .0041, .24, Math.PI - .24, false)
  half.closePath()
  const geo = new T.ExtrudeGeometry(half, {
    depth: .0006, bevelSize: .0004, bevelThickness: .0004, bevelSegments: 3, curveSegments: 10,
  })
  const { position, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, .5 + position.getX(i) * 100, .5 + position.getY(i) * 100)
  return geo
}

export function brownLedge(g: T.Group, wall: number, base: number, cz: number, map: T.Texture) {
  const enamel = new T.MeshPhongMaterial({ map, shininess: 29, specular: '#807668' })
  const top = ledgeTop(enamel)
  top.position.set(wall, base - gap - thickness + edgeRadius, cz)
  g.add(top)
  soft(g, 'Shelf mounting flange', [wall - (flange + gap) / 2, base - thickness - gap * 2 - .03, cz],
    [flange - gap, .06, .118], .002, enamel)
  const rib = ribGeometry(), head = screwHead()
  for (const sign of [-1, 1]) {
    const support = new T.Mesh(rib, enamel)
    support.name = 'Shelf rib'
    support.position.set(wall, base - gap, cz + sign * .029 - .0025)
    g.add(support)
    const x = wall - flange - gap, y = base - .056, z = cz + sign * .044
    const seat = turned(g, 'Shelf screw seat', [x, y, z], [
      [0, 0], [.0048, 0], [.005, .0004], [.0049, .001], [.0046, .0014], [0, .0014],
    ], metal('#534330'), 32)
    seat.rotation.z = Math.PI / 2
    for (const angle of [0, Math.PI]) {
      const cheek = new T.Mesh(head, metal('#947a50'))
      cheek.name = 'Shelf screw head'
      cheek.position.set(x - .00185, y, z)
      cheek.rotation.set(angle + (sign > 0 ? .58 : -.91), -Math.PI / 2, 0)
      g.add(cheek)
    }
  }
}
