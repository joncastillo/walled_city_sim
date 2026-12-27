import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'

// What fills a shop's preserve jars: salted plums, dried tangerine peel and haw flakes, heaped so each piece rests
// on the ones below. Units are metres; the heap stands on y = 0 about the jar's axis.
export type Preserve = 'plum' | 'peel' | 'hawthorn'

// The dried skin close up: fine wandering creases, dark at the bottom, and crumbs of salt. Drawn pale, to be
// coloured by each fruit; it also raises the surface.
let wrinkles: T.Texture | undefined
function plumSkin() {
  return wrinkles ??= canvasMap(512, 256, c => {
    let s = 9871
    const r = () => (s = s * 16807 % 2147483647) / 2147483647
    c.fillStyle = '#d2c8c0'
    c.fillRect(0, 0, 512, 256)
    c.lineCap = 'round'
    for (let i = 0; i < 420; i++) {
      let x = r() * 512, y = r() * 256, a = (r() - .5) * 1.6 + (i % 4 ? 1.57 : 0)
      c.strokeStyle = i % 3 ? '#4a3a3270' : '#f4ece460'
      c.lineWidth = 1 + r() * 3.5
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 5; k++) {
        a += (r() - .5) * 1.1
        x += Math.cos(a) * 7; y += Math.sin(a) * 7
        c.lineTo(x, y)
      }
      c.stroke()
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 5 ? '#ffffffb0' : '#2a1a1480'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5)
    }
  })
}

// A wrinkled, slightly flat fruit, pale where the salt has dried on the ridges.
function plum(rnd: () => number) {
  const raw = new T.IcosahedronGeometry(.0145, 3)
  raw.deleteAttribute('normal'); raw.deleteAttribute('uv')
  const geo = mergeVertices(raw), at = geo.getAttribute('position'), tint: number[] = [], p = new T.Vector3()
  const phase = rnd() * 7, dark = new T.Color('#36130b').lerp(new T.Color('#632a15'), rnd()), salt = new T.Color('#d0b49c')
  const around: number[] = []
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const n = p.clone().normalize()
    around.push(Math.atan2(n.z, n.x) / (Math.PI * 2) + .5, Math.asin(T.MathUtils.clamp(n.y, -1, 1)) / Math.PI + .5)
    // A soft, uneven body, drawn into narrow furrows that wander from end to end.
    const lump = Math.sin(n.x * 4 + phase) * Math.sin(n.y * 3 + phase * 2) * Math.sin(n.z * 5 - phase)
    const furrow = 1 - Math.abs(Math.sin(Math.atan2(n.z, n.x) * 4 + Math.sin(n.y * 6 + phase) * 1.8 + phase))
    const deep = furrow ** 3 * (1 - n.y * n.y)
    p.multiplyScalar(1 + lump * .2 - deep * .17)
    at.setXYZ(i, p.x, p.y * .76, p.z * .9)
    const c = dark.clone().lerp(salt, T.MathUtils.clamp((lump - .15) * 1.1, 0, .6)).multiplyScalar(1 - deep * .45)
    tint.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(around, 2))
  geo.computeVertexNormals()
  // Split the faces so that those crossing the back seam can carry on past the edge of the skin.
  const open = geo.toNonIndexed(), uv = open.getAttribute('uv'), slide = rnd()
  for (let i = 0; i < uv.count; i += 3) {
    const u = [uv.getX(i), uv.getX(i + 1), uv.getX(i + 2)], wraps = Math.max(...u) - Math.min(...u) > .5
    u.forEach((value, k) => uv.setX(i + k, value + (wraps && value < .5 ? 1 : 0) + slide))
  }
  return open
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
      piece.translate(Math.cos(a) * d, rise * (layer + .65) + (rnd() - .5) * rise * .4, Math.sin(a) * d)
      parts.push(piece.index ? piece.toNonIndexed() : piece)
    }
  }
  const skin = kind === 'plum' ? { map: plumSkin(), bumpMap: plumSkin(), bumpScale: 1.4 } : {}
  return new T.Mesh(mergeGeometries(parts)!, new T.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'peel' ? .7 : .42, ...skin }))
}
