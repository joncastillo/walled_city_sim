import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const peel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .68 })
const stone = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .29, clearcoat: .34 })

// Keep only the surviving vertices so the missing half cannot prop up a tipped shell.
export function fallenShell(outer: T.BufferGeometry, variant: number) {
  const { position, color } = outer.attributes
  const points: number[] = [], colours: number[] = [], faces: number[] = []
  const vertices = new Map<number, number>()
  const lining = new T.Color('#c59c82'), bruise = new T.Color('#81503a')
  const vertex = (source: number) => {
    const found = vertices.get(source)
    if (found !== undefined) return found
    const i = points.length / 3
    vertices.set(source, i)
    const x = position.getX(source), y = position.getY(source) - .5, z = position.getZ(source)
    // A compressed cheek and curled lip on the older peel. The lining follows the same folds.
    const fold = Math.sin(11 * x + variant) * Math.cos(9 * z - variant)
    const width = 1 + (.5 + y) * fold * .12
    const px = x * width * (variant === 2 ? .027 : .035), py = y * .036, pz = z * .035
    const inner = .922 + .014 * fold
    points.push(px, py, pz, px * inner, py * inner, pz * inner)
    const fleck = Math.sin(73 * x + 39 * z) * Math.cos(81 * y - variant)
    const stain = .25 + .18 * fold + .11 * fleck + (variant % 2 ? 0 : .26)
    const tone = lining.clone().lerp(bruise, stain)
    colours.push(color.getX(source), color.getY(source), color.getZ(source), tone.r, tone.g, tone.b)
    return i
  }

  // Paired edges cancel. Bridge each remaining torn edge to its matching inner edge.
  const rim = new Map<string, [number, number]>()
  const index = outer.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = vertex(index.getX(i)), b = vertex(index.getX(i + 1)), c = vertex(index.getX(i + 2))
    faces.push(a, b, c, c + 1, b + 1, a + 1)
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      if (!rim.delete(v + ',' + u)) rim.set(u + ',' + v, [u, v])
    }
  }
  // Give the exposed fibre its own normals so the skin ends sharply at the tear.
  const lip = new Map<number, number>()
  const tornEdge = (v: number) => {
    const found = lip.get(v)
    if (found !== undefined) return found
    const start = v * 3, end = start + 3
    const i = points.length / 3
    points.push(...points.slice(start, end + 3))
    const fibre = new T.Color().fromArray(colours, end).lerp(bruise, variant % 2 ? .18 : .45)
    colours.push(fibre.r, fibre.g, fibre.b, ...colours.slice(end, end + 3))
    lip.set(v, i)
    return i
  }
  for (const [u, v] of rim.values()) {
    const a = tornEdge(u), b = tornEdge(v)
    faces.push(b, a, a + 1, b, a + 1, b + 1)
  }
  outer.dispose()
  const shell = new T.BufferGeometry()
  shell.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shell.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  shell.setIndex(faces)
  shell.computeVertexNormals()
  return new T.Mesh(shell, peel)
}

// Taper the stone away from the pale attachment scar. Recess the scar in the same skin.
export function lycheeStone(variant: number) {
  const sphere = new T.SphereGeometry(1, 18, 16)
  sphere.deleteAttribute('uv')
  sphere.deleteAttribute('normal')
  const body = mergeVertices(sphere), p = body.attributes.position
  sphere.dispose()
  const colours: number[] = []
  const chestnut = new T.Color('#612b17'), dark = new T.Color('#301108'), scar = new T.Color('#b38d60')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const grain = Math.sin(x * 19 + z * 7 + variant)
    const width = 1 + .19 * y + .024 * grain
    const end = T.MathUtils.smoothstep(y, .90, .98)
    p.setXYZ(i, .0058 * x * width, -.0051 * z * width, y * (.009 + variant * .0006) - .0007 * end)
    const tone = dark.clone().lerp(chestnut, .46 + .23 * grain + .24 * y).lerp(scar, end)
    colours.push(tone.r, tone.g, tone.b)
  }
  body.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  body.computeVertexNormals()
  return new T.Mesh(body, stone)
}

const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: .87 })

// A fallen stalk in metres. Split the last ring along a diameter so both arms
// share the crotch edge and the bark stays continuous through the fork.
export function fallenStalk(variant: number) {
  const points: number[] = [], colours: number[] = [], faces: number[] = []
  const brown = new T.Color(['#705036', '#574427', '#765434'][variant])
  const pith = new T.Color('#c19865')
  const bend = [1.6, -2.1, .9][variant]
  const add = (x: number, y: number, z: number, tone: T.Color) => {
    colours.push(tone.r, tone.g, tone.b)
    return points.push(x / 1000, y / 1000, z / 1000) / 3 - 1
  }
  const ring = (x: number, y: number, z: number, radius: number, side = 0, broken = false) => {
    const count = side ? 5 : 8
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count - (side ? .2 : 0)) * Math.PI * 2 + (side < 0 ? Math.PI : 0)
      const grain = Math.sin(i * 13.7 + variant * 5 + side)
      const r = radius * (1 + .09 * grain)
      const tone = brown.clone().multiplyScalar(.84 + .25 * grain + .15 * Math.cos(x + i))
      if (broken) tone.lerp(pith, .25 + .14 * grain)
      return add(x + (broken ? grain * .42 : 0), y + r * Math.cos(a), z + r * Math.sin(a), tone)
    })
  }
  const join = (a: number[], b: number[]) => {
    a.forEach((v, i) => {
      const j = (i + 1) % a.length
      faces.push(v, a[j], b[i], b[i], a[j], b[j])
    })
    return b
  }
  const cap = (edge: number[], x: number, y: number, z: number) => {
    const core = add(x, y, z, pith)
    edge.forEach((v, i) => faces.push(core, v, edge[(i + 1) % edge.length]))
  }

  const start = -27 + variant * 2
  const base = ring(start, 1.65, bend, 1.55, 0, true)
  cap([...base].reverse(), start + .25, 1.65, bend)
  let stem = join(base, ring(start + 1, 1.7, bend, 1.58))
  stem = join(stem, ring(-14, 2.3, bend * 1.3, 1.45))
  stem = join(stem, ring(-4, 2, 0, 1.6))
  const fork = join(stem, ring(0, 2, 0, 1.96))
  for (const side of [-1, 1]) {
    const half = side > 0 ? fork.slice(0, 5) : [...fork.slice(4), fork[0]]
    const length = side > 0 ? 19 - variant * 3 : 21 + variant
    const spread = side * (9 + variant * side)
    let arm = join(half, ring(3, 1.85, side * 1.95, 1.22, side))
    arm = join(arm, ring(length * .62, 1.4, spread * .73, .99, side))
    arm = join(arm, ring(length - 2, 1.13, spread, 1.09, side))
    const tip = join(arm, ring(length, 1.13, spread, .91, side, true))
    cap(tip, length - .2, 1.13, spread)
  }
  const stalk = new T.BufferGeometry()
  stalk.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  stalk.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  stalk.setIndex(faces)
  stalk.computeVertexNormals()
  return new T.Mesh(stalk, bark)
}
