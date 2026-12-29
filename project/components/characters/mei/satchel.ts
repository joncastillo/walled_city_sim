import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wire, type XYZ } from '../../../../engine/objects'
import { canvasPanel, type Cut } from './satchel-cloth'

// Work in the flat pattern first, then bend the fittings with the canvas.
function panel(bag: T.Group, size: XYZ, center: XYZ, radius: number, dye: string, cut: Cut) {
  const [w, h, depth] = size
  const shape = new T.BoxGeometry(w, h, depth, 24, 18, 8)
  const { position, normal, uv } = shape.attributes
  const point = new T.Vector3(), core = new T.Vector3()
  const limit = new T.Vector3(w, h, depth).multiplyScalar(.5).addScalar(-radius)
  const lower = limit.clone().negate()
  const steps = [24, 18, 8]
  const colors = []
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    // Keep samples across the middle of each panel as well as around its rolled edge.
    for (let axis = 0; axis < 3; axis++) {
      const half = size[axis] / 2, n = steps[axis] / 2
      const value = point.getComponent(axis), t = Math.abs(value) * n / half
      const middle = half - radius
      const dist = t < n - 3 ? middle * t / (n - 3) : middle + radius * (t - n + 3) / 3
      point.setComponent(axis, Math.sign(value) * dist)
    }
    core.copy(point).clamp(lower, limit)
    point.sub(core).normalize()
    const fade = 1 + .17 * Math.abs(point.x * point.y) - .16 * core.y / h
    colors.push(fade, fade, fade)
    const front = normal.getZ(i) > .5
    normal.setXYZ(i, point.x, point.y, point.z)
    point.multiplyScalar(radius).add(core)
    const u = front ? point.x / w : (point.x + point.z) / (w + depth)
    const v = front ? point.y / h : (point.y + point.z) / (h + depth)
    uv.setXY(i, (front ? .25 : .75) + u * .5, v + .5)
    position.setXYZ(i, point.x, point.y, point.z)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.translate(...center)
  bag.add(new T.Mesh(shape, canvasPanel(w, h, dye, cut)))
}

function buckle(bag: T.Group, x: number, leather: T.Material, brass: T.Material) {
  // The tongue rises clear of the flap before it rests on the deeper pocket.
  const strap = new T.BoxGeometry(.019, .106, .003, 6, 36, 1)
  const p = strap.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / .0095
    const end = p.getY(i) / .053
    const y = .193 + p.getY(i) - .005 * u * u * end ** 9
    const z = .216 + .020 * (1 - T.MathUtils.smoothstep(y, .188, .211))
    p.setXYZ(i, x + p.getX(i), y, z + p.getZ(i))
  }
  strap.computeVertexNormals()
  bag.add(new T.Mesh(strap, leather))
  const frame = new T.Shape()
  function loop(path: T.Path, w: number, h: number, r: number) {
    path.moveTo(-w + r, -h)
    path.lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r)
    path.lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h)
    path.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r)
    path.lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h)
  }
  loop(frame, .014, .010, .004)
  const hole = new T.Path()
  loop(hole, .0115, .0075, .0015)
  frame.holes.push(hole)
  const rim = new T.ExtrudeGeometry(frame, {
    depth: .0016, bevelThickness: .0006, bevelSize: .0006, bevelSegments: 2, curveSegments: 4,
  })
  bag.add(new T.Mesh(rim.translate(x, .168, .2384), brass))
  const pin = new RoundedBoxGeometry(.0022, .015, .002, 2, .001)
  bag.add(new T.Mesh(pin.translate(x, .168, .239), brass))
  const stud = new T.SphereGeometry(.003, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)
  stud.rotateX(Math.PI / 2).scale(1, 1, .55)
  bag.add(new T.Mesh(stud.translate(x, .234, .2176), brass))
}

export function satchel(torso: T.Group) {
  const bag = new T.Group()
  torso.add(bag)
  const leather = new T.MeshStandardMaterial({ color: '#573827', roughness: .64 })
  const brass = new T.MeshStandardMaterial({ color: '#bf9659', metalness: .54, roughness: .4 })
  const body = .195
  panel(bag, [.245, .299, .088], [0, .212, body - .044], .023, '#907952', 'body')
  panel(bag, [.208, .103, .038], [0, .139, body + .0195], .012, '#816642', 'pocket')
  panel(bag, [.22, .15, .018], [0, .271, body + .0095], .008, '#b09668', 'flap')
  for (const s of [-1, 1]) {
    buckle(bag, s * .072, leather, brass)
    const belt = wire(torso, [[s * .093, .101, .101], [s * .121, .15, .012], [s * .1, .235, -.062],
      [s * .084, .33, -.058], [s * .076, .389, -.005], [s * .075, .4035, .038],
      [s * .076, .391, .077], [s * .08, .343, .101]], .014, leather)
    // Flatten each cross section around the shoulder path.
    const p = belt.geometry.attributes.position
    const { path, radialSegments, tubularSegments } = (belt.geometry as T.TubeGeometry).parameters
    for (let i = 0; i < p.count; i++) {
      const center = path.getPointAt(Math.floor(i / (radialSegments + 1)) / tubularSegments)
      const slope = .42 * T.MathUtils.smoothstep(center.y, .34, .394)
      p.setY(i, center.y + .32 * (p.getY(i) - center.y) - slope * s * (p.getX(i) - center.x))
      p.setZ(i, center.z + .32 * (p.getZ(i) - center.z))
    }
    belt.geometry.computeVertexNormals()
  }
  const handle = wire(bag, [
    [-.041, .362, .143], [-.041, .377, .143], [-.031, .389, .143],
    [.035, .392, .143], [.046, .377, .143], [.046, .362, .143],
  ], .007, leather)
  handle.geometry.scale(1, 1, .48).translate(0, 0, .074)

  // One sag across the lower edge and a slight bulge between the straps.
  for (const part of bag.children) {
    if (!(part instanceof T.Mesh)) continue
    const { position, normal } = part.geometry.attributes
    const n = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      const u = x / .12, v = (y - .212) / .15
      const taper = 1 - .054 * v
      position.setXYZ(i, x * taper, y + .009 * u * u + .003 * u, z - .013 * u * u + .004 * (1 - v * v))
      n.fromBufferAttribute(normal, i)
      n.x = (n.x - (.15 * u + .025) * n.y + .217 * u * n.z) / taper
      n.y += .36 * x * n.x + .053 * v * n.z
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
  }
  return bag
}
