import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { socketRun } from './socket-run'
import { aged } from '../../../materials/oxidation'

// Pipes drawn over a photograph. Each run is one continuous painted tube, so its paint does not restart at every
// corner; fittings show only where a real pipe would have one: a cast elbow at a sharp turn, a union here and there.

// Old oil paint on galvanised pipe: an even coat, fine pitting, dust streaked along the length and rust in seams.
const coats = new Map<string, T.MeshStandardMaterial>()
function coat(color: string) {
  let made = coats.get(color)
  if (made) return made
  const r = random(parseInt(color.slice(1), 16) + 11)
  const map = canvasMap(128, 512, c => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 3 ? '#14100d2c' : '#e6e2d418'
      c.fillRect(r() * 128, r() * 512, 1 + r() * 1.6, 1 + r() * 1.6)
    }
    // Streaks run round the pipe (across this picture), where water crept and dried.
    for (let i = 0; i < 70; i++) {
      c.fillStyle = ['#17120e26', '#d8d4c810', '#4c2c1a22'][i % 3]
      c.fillRect(r() * 128, r() * 512, 20 + r() * 90, 1 + r() * r() * 5)
    }
    for (let i = 0; i < 11; i++) {
      const x = r() * 128, y = r() * 512, s = 6 + r() * 26
      const spot = c.createRadialGradient(x, y, 0, x, y, s)
      spot.addColorStop(0, i % 3 ? '#16110c60' : '#6a361c80')
      spot.addColorStop(1, '#00000000')
      c.fillStyle = spot; c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .52, metalness: .2, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
  coats.set(color, made)
  return made
}

let socketPaint: T.MeshStandardMaterial | undefined

// A straight run from a wall to a plugged end. Joint is measured from the wall in metres.
export function wallRun(g: T.Group, start: XYZ, end: XYZ, radius: number, color: string, joint: number, seed: number) {
  if (!socketPaint) {
    socketPaint = coat('#ffffff').clone()
    socketPaint.vertexColors = true
    socketPaint.emissiveIntensity = 0
    socketPaint.roughness = .76
  }
  const axis = new T.Vector3(...end).sub(new T.Vector3(...start))
  const mesh = new T.Mesh(socketRun(axis.length(), radius, joint, color, seed), socketPaint)
  mesh.position.set(...start)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), axis.normalize())
  g.add(mesh)
}

const UNIT = new T.Vector3(1, 1, 1)

// A tube along a polyline, its frame carried from point to point; u runs round it and v along it in metres.
function tube(path: T.Vector3[], radius: number, sides: number) {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = []
  const tangent = new T.Vector3(), previous = new T.Vector3(), side = new T.Vector3(), other = new T.Vector3(), turn = new T.Quaternion()
  let along = 0
  path.forEach((p, i) => {
    tangent.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize()
    if (!i) side.crossVectors(tangent, Math.abs(tangent.y) < .9 ? new T.Vector3(0, 1, 0) : UNIT).normalize()
    else { side.applyQuaternion(turn.setFromUnitVectors(previous, tangent)); along += p.distanceTo(path[i - 1]) }
    previous.copy(tangent)
    other.crossVectors(tangent, side)
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * Math.PI * 2, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a))
      normal.push(n.x, n.y, n.z)
      position.push(p.x + n.x * radius, p.y + n.y * radius, p.z + n.z * radius)
      uv.push(k / sides, along / 1.6)
    }
    if (i) for (let k = 0; k < sides; k++) {
      const a = (i - 1) * (sides + 1) + k, b = i * (sides + 1) + k
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

export function tracedRun(g: T.Object3D, points: XYZ[], radius: number, color: string, bend = radius * 2.6) {
  const paint = coat(color), iron = aged('#4b443c')
  const p = points.map(v => new T.Vector3(...v)), path = [p[0]]
  const sides = radius < .012 ? 7 : radius < .025 ? 10 : 16
  // A socket ring: a short fat length with a thin lip each side.
  const socket = (at: T.Vector3, along: T.Vector3, long: number, material: T.Material) => {
    const a = at.clone().addScaledVector(along, -long / 2), b = at.clone().addScaledVector(along, long / 2)
    rod(g, a.toArray(), b.toArray(), radius * 1.16, material, sides)
    for (const end of [a, b]) rod(g, end.clone().addScaledVector(along, -.004).toArray(), end.clone().addScaledVector(along, .004).toArray(), radius * 1.24, material, sides)
  }
  for (let i = 1; i < p.length - 1; i++) {
    const at = p[i], before = at.clone().sub(p[i - 1]), after = p[i + 1].clone().sub(at)
    const angle = before.angleTo(after)
    const cut = Math.min(bend, before.length() * .45, after.length() * .45)
    before.normalize(); after.normalize()
    const a = at.clone().addScaledVector(before, -cut), b = at.clone().addScaledVector(after, cut)
    const curve = new T.QuadraticBezierCurve3(a, at, b)
    for (let k = 0; k <= 8; k++) path.push(curve.getPoint(k / 8))
    if (angle > 1.05 && radius > .012) { socket(a, before, radius * 1.3, paint); socket(b, after, radius * 1.3, paint) }
  }
  path.push(p[p.length - 1])
  // Drop points that sit on their neighbour, which would leave the frame without a direction.
  const clean = path.filter((v, i) => !i || v.distanceTo(path[i - 1]) > 1e-4)
  g.add(new T.Mesh(tube(clean, radius, sides), paint))
  // Open ends are plugged.
  for (const [end, from] of [[clean[0], clean[1]], [clean[clean.length - 1], clean[clean.length - 2]]]) {
    const out = end.clone().sub(from).normalize()
    rod(g, end.clone().addScaledVector(out, -.012).toArray(), end.clone().addScaledVector(out, .006).toArray(), radius * 1.1, iron, sides)
  }
  // A union on some long lengths, placed by where the run starts.
  const r = random(Math.abs(Math.round(p[0].x * 913 + p[0].y * 571 + p[0].z * 317)) + 3)
  for (let i = 1; i < p.length; i++) {
    const span = p[i].clone().sub(p[i - 1]), length = span.length()
    if (length < .7 || radius < .014 || r() > .5) continue
    socket(p[i - 1].clone().addScaledVector(span, .25 + r() * .5), span.normalize(), radius * 2, r() < .6 ? paint : iron)
  }
}

// A cloth caught over a pipe: hanging in soft folds, its foot uneven. The origin is the middle of the held edge.
export function snaggedCloth(width: number, drop: number, color: string, seed: number) {
  const r = random(seed), a = r() * 6, b = r() * 6
  const geometry = new T.PlaneGeometry(width, drop, 28, 22).translate(0, -drop / 2, 0)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width, v = -at.getY(i) / drop
    const fold = Math.sin(u * 17 + a + v * 3) * .6 + Math.sin(u * 31 + b - v * 5) * .25
    at.setXYZ(i, at.getX(i) * (1 - .35 * Math.sin(v * 2.6)) + Math.sin(v * 5 + a) * width * .05,
      at.getY(i) * (.72 + .28 * Math.abs(Math.sin(u * 5.3 + b))),
      fold * width * .13 * (.35 + v) + Math.sin(v * Math.PI) * width * .16)
  }
  geometry.computeVertexNormals()
  const weave = canvasMap(128, 128, c => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = '#ffffff0c'; c.fillRect(i, 0, 1, 128); c.fillStyle = '#00000022'; c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 3 ? '#0c0a0828' : '#8a826c20'; c.beginPath(); c.arc(r() * 128, r() * 128, 2 + r() * 12, 0, 7); c.fill() }
  })
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map: weave, roughness: .97, side: T.DoubleSide }))
}
