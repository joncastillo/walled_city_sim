import * as T from 'three'
import { random, rod } from '../../../../../../../engine/objects'
import { jackets } from '../../../../../../components/electrical/cable-kit'
import { rustedFlat } from '../../../../../../materials/rusted-flat'

// The original passage notes cite P22/P23 for separate hangers below
// the pipes. The folded strap and fastenings are inferred.
// Leave room for the riser flanges and loose leads along the back wall.
const stations = [-17.35, -16.27, -14.55, -13.24, -11.75, -10.35, -9.13, -7.55]
const seat = 2.234
const halfWidth = .015

// Bend a 4 mm strip down against the plaster. Keep the rusted edges of
// the flat stock on the two long edges, including around the bend.
function strap(offset: number) {
  const shape = new T.Shape()
  shape.moveTo(.001, -.052)
  shape.lineTo(.001, -.011)
  shape.quadraticCurveTo(.001, 0, .012, 0)
  shape.lineTo(.158, 0)
  shape.lineTo(.158, -.004)
  shape.lineTo(.012, -.004)
  shape.quadraticCurveTo(.005, -.004, .005, -.011)
  shape.lineTo(.005, -.052)
  shape.closePath()
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 2 * halfWidth, curveSegments: 4, bevelSize: .0004, bevelThickness: .0004, bevelSegments: 1,
  })
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) + position.getY(i) + .052
    const across = position.getZ(i) / (2 * halfWidth)
    const edge = Math.min(position.getX(i), -position.getY(i))
    const v = Math.abs(normal.getZ(i)) > .9 ? .08 + edge * 24 : across
    uv.setXY(i, offset + along * 2, v)
  }
  return new T.Mesh(geometry, rustedFlat())
}

function support(g: T.Group, z: number, offset: number) {
  const strip = strap(offset)
  strip.position.set(0, seat, z - halfWidth)
  g.add(strip)
  // The stock map is sixteen times longer than it is wide. Run its long
  // axis down each shaft and sample a small patch for the exposed ends.
  function bolt(from: [number, number, number], to: [number, number, number], radius: number, sides: number) {
    const mesh = rod(g, from, to, radius, rustedFlat(), sides)
    const { position, normal, uv } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const end = Math.abs(normal.getY(i)) > .9
      const u = end ? position.getX(i) : position.getY(i)
      const v = end ? position.getZ(i) * 22 : uv.getX(i) - .5
      uv.setXY(i, .3 + offset * .7 + u * 2, .5 + v)
    }
  }
  const x = .144
  const vertical = (low: number, high: number, radius: number, sides = 12) =>
    bolt([x, low, z], [x, high, z], radius, sides)

  // Ceiling anchor, drop rod, bearing washers and the nut seen from below.
  vertical(2.514, 2.5195, .021)
  vertical(2.502, 2.5139, .010, 6)
  vertical(seat + .003, 2.5019, .0045)
  vertical(seat + .0005, seat + .0029, .011)
  vertical(seat - .007, seat - .0045, .011)
  vertical(seat - .015, seat - .0071, .009, 6)
  vertical(seat - .021, seat - .0151, .0045)
  const y = seat - .032
  bolt([.0055, y, z], [.008, y, z], .011, 12)
  bolt([.0081, y, z], [.015, y, z], .008, 6)
}

// Sweep a capped jacket along Z. Explicit rings at both edges of each
// seat keep the underside level on the steel, even on the slackest span.
function cable(x: number, radius: number, jacket: number, slack: number) {
  const roll = random(312 + jacket)
  const rings: T.Vector3[] = []
  const rest = seat + .0005 + radius
  for (const [i, z] of stations.entries()) {
    rings.push(new T.Vector3(x, rest, z - .019), new T.Vector3(x, rest, z + .019))
    if (i === stations.length - 1) break
    const length = stations[i + 1] - z - .038
    const sag = length * slack * (.8 + .4 * roll())
    const drift = (roll() - .5) * .012
    for (let j = 1; j < 20; j++) {
      const t = .5 - .5 * Math.cos(Math.PI * j / 20)
      const bow = 4 * t * (1 - t)
      rings.push(new T.Vector3(x + drift * bow, rest - sag * bow, z + .019 + length * t))
    }
  }
  const sides = 10
  const geometry = new T.CylinderGeometry(radius, radius, 1, sides, rings.length - 1).rotateX(-Math.PI / 2)
  const { position, normal } = geometry.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const row = Math.round((position.getZ(i) + .5) * (rings.length - 1))
    const centre = rings[row]
    position.setXYZ(i, centre.x + position.getX(i), centre.y + position.getY(i), centre.z)
    // Dust settles on the crown. The underside darkens at the strip.
    const top = Math.max(0, normal.getY(i))
    const contact = centre.y === rest && normal.getY(i) < 0
    const shade = contact ? .57 : .92 + .16 * roll() + top * .48
    colors.push(shade, shade, shade * (1 - .08 * top))
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const rubber = jackets[jacket].clone()
  rubber.vertexColors = true
  return new T.Mesh(geometry, rubber)
}

// Metres from the inside face of the west wall, before mountOnBack.
export function cableHangers(wall: number) {
  const g = new T.Group()
  g.name = 'Cable hangers'
  g.position.x = wall
  const roll = random(127)
  for (const z of stations) support(g, z, roll() * .55)
  g.add(cable(.112, .006, 0, .058), cable(.084, .0045, 1, .037))
  return g
}
