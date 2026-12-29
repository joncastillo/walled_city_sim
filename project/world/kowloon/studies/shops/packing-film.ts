// Inferred wear on the clear drip sheets over the packing table. Coordinates run from -1 to 1.
import { T, canvasMap, random } from './kit'
import { glossy } from '../../../../materials/shop-reflection'

// Keep the water mark on the same off-centre hollow as the extra weight of the water.
function basin(u: number, v: number, seed: number) {
  const x = u - .11 * Math.sin(seed) + .024 * Math.sin(15 * v + seed)
  const y = v - .08 * Math.cos(seed) + .03 * Math.sin(9 * u)
  return Math.hypot(x, y * 1.28 + x * .26)
}

export function filmSurface(hung: (u: number, v: number) => T.Vector3, seed: number) {
  return (u: number, v: number) => {
    const p = hung(u, v)
    const edge = Math.max(Math.abs(u), Math.abs(v))
    const free = 1 - (u * v) ** 2
    const curl = edge ** 14 * free
    const ripple = Math.sin(17 * u + 21 * v + seed) + .45 * Math.sin(39 * v - 28 * u)
    p.x += .004 * curl * ripple * u
    p.z -= .004 * curl * ripple * v
    p.y += curl * (.005 + .008 * ripple)
    p.y -= .024 * Math.exp(-9 * basin(u, v, seed) ** 2)
    // Two partly flattened packing folds, buckled under tension.
    const across = u + .31 + .036 * Math.sin(5 * v + seed)
    const along = v - .17 + .045 * Math.sin(6 * u + seed)
    p.y += free * (.007 * Math.exp(-32 * Math.abs(across)) - .005 * Math.exp(-29 * Math.abs(along)))
    return p
  }
}

export function clearFilm(seed: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(seed * 97)
    const pixels = c.createImageData(512, 512)
    const rgba = pixels.data
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const u = x / 256 - 1, v = 1 - y / 256
      const radius = basin(u, v, seed)
      const rim = Math.max(0, 1 - Math.abs(radius - .32) * 65) * (.35 + r() * .65)
      const dust = rim + (radius < .32 ? r() ** 5 * .45 : 0)
      const haze = Math.max(Math.abs(u), Math.abs(v)) ** 48
      const i = 4 * (512 * y + x)
      rgba[i] = 163 - dust * 65
      rgba[i + 1] = 194 - dust * 103
      rgba[i + 2] = 202 - dust * 133
      rgba[i + 3] = 42 + 96 * dust + 53 * haze + r() * 8
    }
    c.putImageData(pixels, 0, 0)
  })
  // Fine tension wrinkles break up reflected light without painting white strokes on the film.
  const bumpMap = canvasMap(256, 256, c => {
    const r = random(seed * 53)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 256, 256)
    for (const x of [0, 256]) for (const y of [0, 256]) for (let i = 0; i < 26; i++) {
      const angle = r() * Math.PI / 2, length = 30 + r() * 125
      const dx = Math.cos(angle) * length * (x ? -1 : 1)
      const dy = Math.sin(angle) * length * (y ? -1 : 1)
      c.strokeStyle = i % 2 ? '#ffffff40' : '#00000040'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + dx * .45, y + dy * .55, x + dx, y + dy)
      c.stroke()
    }
  })
  bumpMap.colorSpace = T.NoColorSpace
  return glossy({
    map, bumpMap, bumpScale: .42, side: T.DoubleSide, shininess: 115, specular: '#dbe9ee',
    transparent: true, depthWrite: false, forceSinglePass: true, combine: T.AddOperation,
  }, .48)
}

// Open at the top so the wet rim rests on a single triangle of the underside.
const bead = new T.LatheGeometry([
  new T.Vector2(0, -1.9), new T.Vector2(.65, -1.68), new T.Vector2(.97, -1.16),
  new T.Vector2(1, -.8), new T.Vector2(.74, -.25), new T.Vector2(.66, 0),
], 10)

export function condensation(g: T.Object3D, sheet: T.PlaneGeometry, r: () => number, water: T.Material) {
  const { widthSegments: cols, heightSegments: rows } = sheet.parameters
  const face = new T.Triangle()
  const occupied: T.Vector3[] = []
  const up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < 14; i++) {
    const col = Math.floor((.33 + r() * .34) * cols)
    const row = Math.floor((.33 + r() * .34) * rows)
    const size = .0012 + r() ** 2 * .003
    const index = (row * cols + col) * 6 + (i % 2) * 3
    const ids = sheet.index!
    face.setFromAttributeAndIndices(sheet.attributes.position, ids.getX(index), ids.getX(index + 1), ids.getX(index + 2))
    const centre = face.getMidpoint(new T.Vector3())
    if (occupied.some(p => p.distanceTo(centre) < .011)) continue
    occupied.push(centre)
    const drop = new T.Mesh(bead, water)
    drop.position.copy(centre)
    drop.quaternion.setFromUnitVectors(up, face.getNormal(new T.Vector3()))
    drop.scale.setScalar(size)
    g.add(drop)
  }
}
