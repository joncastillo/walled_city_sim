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
    const stain = .24 + .18 * fold + (variant % 2 ? 0 : .26)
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
  for (const [a, b] of rim.values()) faces.push(b, a, a + 1, b, a + 1, b + 1)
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
