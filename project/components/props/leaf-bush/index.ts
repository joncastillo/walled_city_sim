import * as T from 'three'
import { random, rod } from '../../../../engine/objects'

// A dense bush or trailing plant grown from a tin or a crack: woody stems and many separate pointed leaves, a few
// pale blooms if asked. Origin: where the stems start; it spreads up, sideways and toward +z.
let blade: T.BufferGeometry | undefined
function leaf() {
  if (blade) return blade
  const s = new T.Shape()
  s.moveTo(0, 0).quadraticCurveTo(.42, .28, 0, 1).quadraticCurveTo(-.42, .28, 0, 0)
  blade = new T.ShapeGeometry(s, 4)
  const p = blade.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .3 - p.getY(i) * p.getY(i) * .22)
  blade.computeVertexNormals()
  return blade
}
const skins = new Map<string, T.MeshLambertMaterial>()
const skin = (c: string) => skins.get(c) ?? skins.set(c, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide })).get(c)!

export function leafBush({ width, height, depth, seed, leaves = 260, size = .075, blooms = 0, tones = ['#3d5a2c', '#4f6d35', '#5d7a3c', '#33492a'] }:
  { width: number, height: number, depth: number, seed: number, leaves?: number, size?: number, blooms?: number, tones?: string[] }) {
  const g = new T.Group(), r = random(seed * 101 + 9), wood = skin('#4a3a28')
  const one = (at: T.Vector3, scale: number, c: string) => {
    const m = new T.Mesh(leaf(), skin(c))
    m.position.copy(at)
    m.scale.setScalar(scale)
    m.rotation.set((r() - .3) * 1.8, (r() - .5) * 2, r() * 6.3)
    g.add(m)
  }
  const tips: T.Vector3[] = []
  for (let i = 0; i < 14; i++) {
    const tip = new T.Vector3((r() - .5) * width * .85, height * (.2 + r() * .72), size + r() * Math.max(0, depth - size * 2))
    const mid: [number, number, number] = [tip.x * .4, tip.y * .65, tip.z * .45]
    rod(g, [0, 0, .02], mid, .006, wood, 5)
    rod(g, mid, tip.toArray(), .0035, wood, 4)
    tips.push(tip)
  }
  for (let i = 0; i < leaves; i++) {
    const tip = tips[i % tips.length], spread = () => (r() - .5) * Math.min(width, height) * .36
    const at = tip.clone().add(new T.Vector3(spread(), spread(), spread() * .7))
    at.z = Math.max(size * .8, Math.min(depth, at.z))
    one(at, size * (.65 + r() * .6), tones[Math.floor(r() * tones.length)])
  }
  for (let i = 0; i < blooms; i++) {
    const at = tips[i % tips.length].clone().add(new T.Vector3((r() - .5) * .12, (r() - .5) * .12, .05))
    at.z = Math.min(depth, at.z)
    for (let k = 0; k < 4; k++) {
      const petal = new T.Mesh(leaf(), skin('#d9d2bc'))
      petal.position.copy(at); petal.scale.setScalar(.032); petal.rotation.set(0, 0, k * 1.57 + r())
      g.add(petal)
    }
  }
  return g
}
