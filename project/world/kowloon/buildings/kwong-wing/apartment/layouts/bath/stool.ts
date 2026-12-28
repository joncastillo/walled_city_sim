import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod } from '../../../../../../../../engine/objects'
import { metal, soft, turned } from '../../../../../../../components/household/fittings'
import { contactShadow } from '../../../../../../../components/vehicles/contact-shadow'
import { asCloth } from '../../../../../../../materials/grain'
import { finish } from '../bunk'

// Follow xstool in room-props.py. The fittings and wear by the tub are inferred.
function seat(frame: T.Group) {
  const board = new RoundedBoxGeometry(.30, .025, .26, 3, .006)
  const wood = finish('wood').clone() as T.MeshStandardMaterial
  wood.vertexColors = true
  wood.roughness = .67
  const { position, normal, uv } = board.attributes
  const tint = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    // Wrap the grain around the long edges and expose the cut ends.
    const axis = Math.floor(3 * i / position.count)
    const end = axis === 0
    uv.setXY(i, .38 + (end ? z : x) / .88, .64 + (axis === 1 ? z : y) / .88)
    const rub = Math.max(0, normal.getY(i)) * (1 - Math.abs(normal.getY(i))) * 4
    const wear = rub * (.38 + .19 * Math.sin(78 * x + 53 * z) + .12 * Math.cos(131 * z))
    const base = end ? .72 : .9
    tint.setXYZ(i, base + wear, base + wear * .85, base + wear * .61)
  }
  board.setAttribute('color', tint)
  const top = new T.Mesh(board, wood)
  top.position.y = .42
  frame.add(top)

  // Keep the thin purple cushion selected by workroom/fixings for this placement.
  const cloth = asCloth(new T.MeshStandardMaterial({ color: '#57506a', roughness: .94, vertexColors: true }))
  const pad = turned(frame, 'Seat cushion', [0, .433, 0], [
    [0, 0], [.087, 0], [.098, .002], [.102, .006], [.102, .008],
    [.104, .009], [.104, .0105], [.102, .011], [.101, .013],
    [.096, .016], [.081, .019], [.055, .018], [.025, .016], [0, .015],
  ], cloth, 48)
  const p = pad.geometry.attributes.position
  const dye = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const edge = Math.hypot(x, z) / .104
    const ripple = Math.sin(11 * Math.atan2(z, x)) * Math.cos(74 * x)
    const pinch = edge ** 8 * ripple
    p.setY(i, p.getY(i) * (1 + .08 * pinch))
    const fade = 1.35 - .55 * edge + .15 * pinch
    dye.setXYZ(i, fade, fade, fade)
  }
  pad.geometry.setAttribute('color', dye)
  pad.geometry.computeVertexNormals()
}

const pivot = .201
const slope = .51
const halfWidth = .01

// Shear the rails so the ends sit flat against the seat and rubber shoes.
function leg(frame: T.Group, x: number, direction: number) {
  const at = (y: number) => direction * slope * (y - pivot)
  const rail = soft(frame, 'Folding leg', [x, 0, 0], [.02, .389, .023], .003, finish('tube'))
  rail.geometry.applyMatrix4(new T.Matrix4().makeShear(0, 0, 0, direction * slope, 0, 0))
  rail.position.set(x, .2125, at(.2125))
  const shoe = soft(frame, 'Rubber shoe', [x, .0065, at(.0065)], [.025, .022, .029], .003, '#302c28')
  shoe.geometry.applyMatrix4(new T.Matrix4().makeShear(0, 0, 0, direction * slope, 0, 0))
  const shade = contactShadow(.048, .057, -.0053)
  shade.position.x = x
  shade.position.z = at(-.0045)
  frame.add(shade)
}

export function bathStool(prop: T.Object3D) {
  prop.clear()
  const frame = new T.Group()
  prop.add(frame)
  seat(frame)
  const brass = metal('#a78051')
  // The inner pair folds inside the outer pair with space for a washer.
  const inner = .092, outer = .116
  for (const side of [-1, 1]) {
    leg(frame, side * inner, 1)
    leg(frame, side * outer, -1)
    const washer = turned(frame, 'Pivot washer', [side * .104, pivot, 0],
      [[0, -.0016], [.008, -.0016], [.008, .0016], [0, .0016]], brass)
    washer.rotation.z = Math.PI / 2
    const cap = turned(frame, 'Peened pivot', [side * (outer + halfWidth + .0004), pivot, 0],
      [[0, 0], [.007, 0], [.007, .001], [.005, .0028], [.002, .0035], [0, .0036]], brass)
    cap.rotation.z = -side * Math.PI / 2
  }
  for (const [span, direction] of [[inner, 1], [outer, -1]]) {
    const end = span - halfWidth - .0004
    const y = .083, z = direction * slope * (y - pivot)
    rod(frame, [-end, y, z], [end, y, z], .007, finish('tube'), 16)
  }
}
