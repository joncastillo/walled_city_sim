import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// A heap of loose rice as it stands in a barrel: a painted bed of grains with real grains lying on it,
// scooped out on one side. Long grain is slender and faintly yellow; sticky rice is short, plump and chalk white.
export type Grain = 'long' | 'sticky'

const kinds = {
  long: { long: .0074, wide: .0021, ground: '#c9bd9c', tones: ['#ece2c4', '#e2d5b2', '#f3ead0', '#d8c9a2'], gloss: .42 },
  sticky: { long: .0058, wide: .0032, ground: '#d6d2c4', tones: ['#f6f3e8', '#ffffff', '#ebe6d6', '#f1ecdc'], gloss: .68 },
}
// One painted tile covers this much of the heap.
const TILE = .16

const beds = new Map<Grain, T.MeshStandardMaterial>()
function bed(grain: Grain) {
  let made = beds.get(grain)
  if (made) return made
  const kind = kinds[grain], px = 512 / TILE
  const paint = (relief: boolean) => canvasMap(512, 512, c => {
    const r = random(grain === 'long' ? 911 : 577)
    c.fillStyle = relief ? '#303030' : kind.ground
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < (grain === 'long' ? 3800 : 3400); i++) {
      const x = r() * 512, y = r() * 512, a = r() * Math.PI, rx = kind.long * px / 2, ry = kind.wide * px / 2
      const level = 90 + Math.floor(r() * 165), tone = kind.tones[Math.floor(r() * 4)]
      // Drawn again across each edge, so the tile wraps without a seam.
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        if (x + dx < -rx || x + dx > 512 + rx || y + dy < -rx || y + dy > 512 + rx) continue
        c.fillStyle = relief ? '#00000040' : '#5a4a2a30'
        c.beginPath(); c.ellipse(x + dx + 1.5, y + dy + 2, rx, ry, a, 0, 7); c.fill()
        c.fillStyle = relief ? `rgb(${level},${level},${level})` : tone
        c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, a, 0, 7); c.fill()
      }
    }
  }, false)
  const map = paint(false), bump = paint(true)
  map.wrapS = map.wrapT = bump.wrapS = bump.wrapT = T.RepeatWrapping
  bump.colorSpace = T.NoColorSpace
  made = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.4, roughness: kind.gloss, envMapIntensity: .2 })
  beds.set(grain, made)
  return made
}

const loose = new Map<Grain, T.MeshStandardMaterial>()

// The heap's height above the barrel rim's level, shared so scoops and price slips can stand on it.
export function heapHeight(x: number, z: number, radius: number, seed: number) {
  const d = Math.min(1, Math.hypot(x, z) / radius), phase = seed * 1.7
  const cone = .062 * (1 - d ** 1.7)
  const lumps = (Math.sin(x * 38 + phase) * Math.sin(z * 31 - phase) * .006 + Math.sin((x + z) * 71 + phase) * .0022) * (1 - d * d)
  // Where the scoop has been working, toward the front.
  const dug = Math.exp(-((x - radius * .3) ** 2 + (z - radius * .38) ** 2) / (radius * radius * .09))
  return cone + lumps - dug * .032
}

// `outline` moves a point of the round heap to fit another mouth, such as a sack's.
export function grainHeap(grain: Grain, radius: number, seed = 1, outline: (x: number, z: number) => [number, number] = (x, z) => [x, z]) {
  const g = new T.Group(), kind = kinds[grain], rings = 22, turns = 56
  const at: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= turns; j++) {
    const d = radius * i / rings, a = j / turns * Math.PI * 2
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    const [wx, wz] = outline(x, z)
    at.push(wx, heapHeight(x, z, radius, seed), wz)
    uv.push(wx / TILE, wz / TILE)
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) {
    const k = i * (turns + 1) + j, n = k + turns + 1
    index.push(k, n + 1, n, k, k + 1, n + 1)
  }
  const ground = new T.BufferGeometry()
  ground.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  ground.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  ground.setIndex(index)
  ground.computeVertexNormals()
  g.add(new T.Mesh(ground, bed(grain)))

  // Loose grains on top break the smooth outline and catch the light singly.
  const r = random(seed * 131 + 7), count = tier === 'low' ? 500 : 2600
  const points: number[] = [], shades: number[] = [], faces: number[] = []
  const shape = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  const tris = [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5]
  const v = new T.Vector3(), turn = new T.Euler(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const d = Math.sqrt(r()) * radius * .985, a = r() * Math.PI * 2
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = heapHeight(x, z, radius, seed)
    const slopeX = (heapHeight(x + .004, z, radius, seed) - y) / .004, slopeZ = (heapHeight(x, z + .004, radius, seed) - y) / .004
    turn.set(-Math.atan(slopeZ) + (r() - .5) * .5, r() * Math.PI, Math.atan(slopeX) + (r() - .5) * .5, 'XZY')
    tone.set(kind.tones[Math.floor(r() * 4)])
    const base = points.length / 3, size = .85 + r() * .3, [wx, wz] = outline(x, z)
    for (const [sx, sy, sz] of shape) {
      v.set(sx * kind.long / 2, sy * kind.wide / 2, sz * kind.wide / 2).multiplyScalar(size).applyEuler(turn)
      points.push(wx + v.x, y + v.y + kind.wide * .3, wz + v.z)
      shades.push(tone.r, tone.g, tone.b)
    }
    for (const t of tris) faces.push(base + t)
  }
  const grains = new T.BufferGeometry()
  grains.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  grains.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  grains.setIndex(faces)
  grains.computeVertexNormals()
  let surface = loose.get(grain)
  if (!surface) loose.set(grain, surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: kind.gloss, envMapIntensity: .2 }))
  g.add(new T.Mesh(grains, surface))
  return g
}
