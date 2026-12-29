import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Work in millimetres on each dish. The first grid axis runs along the food.
function surface(rows: number, cols: number, point: (i: number, j: number) => number[]) {
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const [x, y, z, tint = 0xffffff] = point(i, j)
    positions.push(x / 1000, y / 1000, z / 1000)
    colors.push(...new T.Color(tint).toArray())
    uv.push(i / rows, j / cols)
    if (i && j) {
      const d = i * (cols + 1) + j, a = d - cols - 2
      indices.push(a, a + 1, d - 1, a + 1, d, d - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

let starch: T.MeshStandardMaterial | undefined
function cookedRice() {
  if (starch) return starch
  const map = canvasMap(256, 256, c => {
    const r = random(347)
    c.fillStyle = '#ac926a'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1700; i++) {
      const x = r() * 256, y = r() * 256
      c.save()
      c.translate(x, y)
      c.rotate(r() * Math.PI)
      const grain = c.createLinearGradient(0, -4, 0, 4)
      grain.addColorStop(0, '#cec1a4')
      grain.addColorStop(.38, i % 3 ? '#fffef1' : '#f4edd7')
      grain.addColorStop(1, '#b7aa8e')
      c.fillStyle = grain
      c.beginPath()
      c.ellipse(0, 0, 6 + r() * 4, 3.6, 0, 0, 2 * Math.PI)
      c.fill()
      c.restore()
    }
  })
  return starch = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0012, roughness: .43, vertexColors: true })
}

export function rice(seed: number) {
  const r = random(seed)
  // The perimeter follows the inside of the bowl just below the blue lip.
  const geo = surface(16, 48, (i, j) => {
    const t = i / 16, a = j * Math.PI / 24, radius = t * 47
    const scoop = Math.max(0, Math.cos(a + seed)) ** 3 * Math.sin(t * Math.PI)
    const y = 36 + (1 - t * t) * (seed === 1 ? 19 : 12) - 10 * scoop
    return [radius * Math.cos(a), y + (i && i < 16 && j % 48 ? r() * 3 - 1.5 : 0),
      radius * Math.sin(a), i === 16 ? 0xc6b798 : 0xffffff]
  })
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) geo.getAttribute('uv').setXY(i, .5 + p.getX(i) * 10, .5 + p.getZ(i) * 10)
  return new T.Mesh(geo, cookedRice())
}

export function greens() {
  const bunch = new T.Group()
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, side: T.DoubleSide })
  // Each stem widens into a folded blade. Keep the cut ends within the flat well of the plate.
  for (let k = 0; k < 5; k++) {
    const leaf = surface(24, 10, (i, j) => {
      const u = i / 24, v = j / 5 - 1, blade = Math.sin(Math.PI * Math.min(1, u / .64)) ** .65
      const wave = Math.sin(i * 1.48 + k + v)
      const width = 2.6 + blade * (4.1 + wave)
      const x = (u - .5) * [72, -92, 100, 84, -69][k] + [6, 3, -2, -6, 1][k]
      const z = (k - 2) * 17 + width * v + 2.8 * Math.sin(x / 14) + Math.sin(u * 5 + k) * 1.4
      const y = 7.55 + Math.hypot(x, z) / 55 + (k % 3 + 2) * Math.sin(u * Math.PI) + (1 - v * v) * 3.5
        + blade * (Math.abs(v) * (5 + 2 * wave) + (j === 5 ? 1.4 : 0))
      const tint = u > .64 ? 0xb2bf64 : j === 5 ? 0x739139 : wave > 0 ? 0x456d24 : 0x274c19
      return [x, y, z, tint]
    })
    bunch.add(new T.Mesh(leaf, skin))
  }
  return bunch
}

// Nose to fork, with half width, underside and thickness above the plate.
const sections = [
  [-65, 0, 16, 0], [-61, 10, 11, 10], [-53, 16, 9, 18], [-45, 19, 8.2, 22],
  [-39, 20, 8.1, 23], [-37, 19, 8.1, 22], [-34, 21, 8.1, 24],
  [-24, 23, 8, 26], [-12, 24, 7.7, 27], [0, 23, 7.5, 26], [12, 21, 7.7, 24],
  [24, 17, 8, 20], [35, 12, 8, 14], [44, 8, 8, 9], [49, 6, 8.2, 6],
  [56, 10, 9, 3], [64, 15, 11, 2], [73, 19, 16.5, 0],
]

let fishSkin: T.MeshStandardMaterial | undefined
function skin() {
  if (fishSkin) return fishSkin
  const map = canvasMap(512, 256, c => {
    c.fillStyle = '#fff8e4'
    c.fillRect(0, 0, 512, 256)
    const r = random(94)
    for (let row = 0; row < 32; row++) for (let x = 188; x < 413; x += 14) {
      c.strokeStyle = r() < .6 ? '#463c2955' : '#6d674533'
      c.lineWidth = 1 + r()
      c.beginPath()
      c.arc(x + row % 2 * 7, row * 8, 6, -1, 1)
      c.stroke()
    }
    for (let y = 0; y < 256; y += 5) {
      c.strokeStyle = '#493b2766'
      c.beginPath()
      c.moveTo(432, y)
      c.lineTo(512, y + 2)
      c.stroke()
    }
  })
  return fishSkin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0006, vertexColors: true, roughness: .26 })
}

export function steamedFish() {
  const g = new T.Group()
  const body = surface(sections.length - 1, 32, (i, j) => {
    const [x, width, base, h] = sections[i]
    const a = j * Math.PI / 16, across = Math.sin(a)
    const fork = Math.max(0, i - 15) * 6 * (1 - Math.abs(across))
    const y = base + h * (.5 + .5 * Math.cos(a))
    const tint = i >= 15 ? 0xb09b78 : i === 5 ? 0x775645 : across < -.45 ? 0x646357 : across > .5 ? 0xf3e5cd : 0xbcb7a6
    return [x - fork, y, width * across, tint]
  })
  g.add(new T.Mesh(body, skin()))
  // The cloudy eye rests on the crown of the head.
  const eye = new T.Mesh(new T.SphereGeometry(.0036, 16, 10), new T.MeshStandardMaterial({ color: 0xefe6cb, roughness: .2 }))
  eye.scale.y = .55
  eye.rotation.z = .36
  eye.position.set(-.053, .0291, 0)
  g.add(eye)
  // Thin scallion slivers follow the same cross sections as the skin.
  const garnish = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .31 })
  for (let k = 0; k < 6; k++) {
    const strip = surface(1, 8, (i, j) => {
      const row = k + 6, bend = Math.sin(j * .55 + k * 2)
      const t = .35 + i * .21 + .21 * bend + (k % 2 ? .15 : -.13)
      const col = j + [-6, -3, -5, -4, -6, -3][k]
      const a = row * 33 + (col + 32) % 32
      const p = body.getAttribute('position')
      const mix = (axis: number) => 1000 * T.MathUtils.lerp(p.getComponent(a, axis), p.getComponent(a + 33, axis), t)
      return [mix(0), mix(1) + .3 + Math.sin(j * .39) ** 2 * (k % 3 + 1), mix(2), k % 3 ? 0x70943a : 0xe3e2af]
    })
    g.add(new T.Mesh(strip, garnish))
  }
  return g
}
