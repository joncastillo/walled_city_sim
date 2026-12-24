import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// What fills a shop's preserve jars: salted plums, dried tangerine peel and haw flakes, heaped so each piece rests
// on the ones below. Units are metres; the heap stands on y = 0 about the jar's axis.
export type Preserve = 'plum' | 'peel' | 'hawthorn'

// A wrinkled, slightly flat fruit, pale where the salt has dried on the ridges.
function plum(rnd: () => number) {
  const raw = new T.IcosahedronGeometry(.0145, 2)
  raw.deleteAttribute('normal'); raw.deleteAttribute('uv')
  const geo = mergeVertices(raw), at = geo.getAttribute('position'), tint: number[] = [], p = new T.Vector3()
  const phase = rnd() * 7, dark = new T.Color('#2a0f09').lerp(new T.Color('#4f2010'), rnd()), salt = new T.Color('#b59a86')
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const n = p.clone().normalize()
    const fold = Math.sin(n.x * 9 + phase) * Math.sin(n.y * 11 + phase * 2) * Math.sin(n.z * 8 - phase) + .35 * Math.sin((n.x + n.y - n.z) * 17 + phase)
    p.multiplyScalar(1 + fold * .3)
    at.setXYZ(i, p.x, p.y * .76, p.z * .9)
    const c = dark.clone().lerp(salt, Math.max(0, fold - .12) * 1.5)
    tint.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.computeVertexNormals()
  return geo
}

// A curl of peel: orange skin outside, pale pith inside.
function peel(rnd: () => number) {
  const geo = new T.BoxGeometry(.036, .0028, .013, 8, 1, 3), at = geo.getAttribute('position'), tint: number[] = []
  const curl = 45 + rnd() * 45, twist = (rnd() - .5) * 40
  const skin = new T.Color('#713208').lerp(new T.Color('#401c06'), rnd()), pith = new T.Color('#a87434')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i) * (1 - Math.abs(x) * 20)
    const c = y > 0 ? skin : pith
    tint.push(c.r, c.g, c.b)
    at.setXYZ(i, x, y + x * x * curl + x * z * twist, z)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.deleteAttribute('uv')
  geo.computeVertexNormals()
  return geo
}

// A haw flake: a thin pressed disc.
function flake(rnd: () => number) {
  const edge = [[0, -.0017], [.0108, -.0017], [.0118, 0], [.0108, .0017], [0, .0017]].map(([x, y]) => new T.Vector2(x, y))
  const geo = new T.LatheGeometry(edge, 14), c = new T.Color('#4a0906').lerp(new T.Color('#701812'), rnd())
  geo.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: geo.getAttribute('position').count }, () => c.toArray()).flat(), 3))
  geo.deleteAttribute('uv')
  return geo
}

export function preserve(kind: Preserve, radius: number, height: number, rnd: () => number) {
  const [make, width, rise, tilt] = kind === 'plum' ? [plum, .026, .017, 1.2] as const
    : kind === 'peel' ? [peel, .022, .0075, .7] as const : [flake, .022, .004, .28] as const
  const parts: T.BufferGeometry[] = []
  for (let layer = 0; layer * rise < height; layer++) {
    const reach = radius - width * .55, count = Math.floor((radius * radius) / (width * width) * 3.6)
    for (let i = 0; i < count; i++) {
      // Sunflower spacing, turned on each layer so pieces sit in the gaps below.
      const d = Math.sqrt((i + .5) / count) * reach, a = i * 2.39996 + layer * 1.3
      // Pieces buried in the middle are never seen through the glass.
      if (d < reach * .55 && (layer + 2) * rise < height) continue
      const size = .74 + rnd() * .5
      const piece = make(rnd).scale(size * (.9 + rnd() * .35), size * (.8 + rnd() * .3), size).rotateY(rnd() * 6.28).rotateX((rnd() - .5) * tilt).rotateZ((rnd() - .5) * tilt)
      parts.push(piece.translate(Math.cos(a) * d, rise * (layer + .65) + (rnd() - .5) * rise * .4, Math.sin(a) * d).toNonIndexed())
    }
  }
  return new T.Mesh(mergeGeometries(parts)!, new T.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'peel' ? .7 : .48 }))
}
